// Public payment routes: config, checkout creation, manual reference, webhook.
// Routed as /api/payments/<action> (see api/router.js).
import {randomUUID} from 'node:crypto';
import {learningSession,profileFor,authPool,accountJSON,LEARNING_ORIGIN} from '../learning-auth.mjs';
import {limitedJSON} from '../security.mjs';
import {ARCHIVE_COURSE} from '../course-policy.mjs';
import {publicPaymentConfig,providerStatus,validateCheckoutInput,stripeSessionParams,paypalOrderBody,bkashCreateBody,verifyStripeSignature,orderStateFromEvent,formatMinor} from '../payments.mjs';

const originOf=()=>process.env.CYBERNEST_AUTH_URL||LEARNING_ORIGIN;
function sameOrigin(request){return request.headers.get('origin')===LEARNING_ORIGIN||request.headers.get('origin')===process.env.CYBERNEST_AUTH_URL;}

export async function GET(request){
  const action=new URL(request.url).pathname.split('/').pop();
  if(action==='config')return accountJSON(publicPaymentConfig());
  return accountJSON({error:'Not found'},404);
}

async function priceFor(courseId,currency,adFree){
  const kinds=adFree?['course','ad_free']:['course'];
  const {rows}=await authPool().query(
    "SELECT c.title,p.kind,p.amount_minor FROM learning.courses c JOIN learning.course_prices p ON p.course_id=c.id WHERE c.id=$1 AND COALESCE((c.payload->>'archived')::boolean,false)=false AND p.currency=$2 AND p.active=true AND p.kind=ANY($3::text[])",
    [courseId,currency,kinds]);
  if(!rows.some(r=>r.kind==='course'))return null;
  const total=rows.reduce((s,r)=>s+Number(r.amount_minor),0);
  if(!Number.isSafeInteger(total)||total<=0)return null;
  return {title:rows[0].title,totalMinor:total};
}
async function createOrder({userId,courseId,provider,currency,totalMinor}){
  const id='cn_'+randomUUID().replaceAll('-','');
  await authPool().query(
    "INSERT INTO learning.payment_orders(id,user_id,course_id,provider,currency,total_minor,status) VALUES($1,$2,$3,$4,$5,$6,'pending')",
    [id,userId,courseId,provider,currency,totalMinor]);
  return id;
}
async function providerRedirect(provider,order){
  const env=process.env,origin=originOf();
  if(provider==='stripe'){
    const r=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',
      headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':order.id},
      body:stripeSessionParams({...order,origin}),signal:AbortSignal.timeout(15000)});
    const data=await r.json().catch(()=>({}));
    if(!r.ok||!data.url)throw Error('Stripe checkout unavailable');
    return data.url;
  }
  if(provider==='paypal'){
    const base=env.PAYPAL_MODE==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
    const tokenRes=await fetch(base+'/v1/oauth2/token',{method:'POST',
      headers:{Authorization:'Basic '+Buffer.from(env.PAYPAL_CLIENT_ID+':'+env.PAYPAL_CLIENT_SECRET).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},
      body:'grant_type=client_credentials',signal:AbortSignal.timeout(15000)});
    const token=await tokenRes.json().catch(()=>({}));
    if(!tokenRes.ok||!token.access_token)throw Error('PayPal checkout unavailable');
    const r=await fetch(base+'/v2/checkout/orders',{method:'POST',
      headers:{Authorization:'Bearer '+token.access_token,'Content-Type':'application/json','PayPal-Request-Id':order.id},
      body:JSON.stringify(paypalOrderBody({...order,origin})),signal:AbortSignal.timeout(15000)});
    const data=await r.json().catch(()=>({}));
    const approve=(data.links||[]).find(l=>l.rel==='approve')?.href;
    if(!r.ok||!approve)throw Error('PayPal checkout unavailable');
    return approve;
  }
  if(provider==='bkash'){
    const base=env.BKASH_MODE==='live'?'https://tokenized.pay.bka.sh/v1.2.0-beta':'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
    const tokenRes=await fetch(base+'/tokenized/checkout/token/grant',{method:'POST',
      headers:{'Content-Type':'application/json',username:env.BKASH_USERNAME,password:env.BKASH_PASSWORD},
      body:JSON.stringify({app_key:env.BKASH_APP_KEY,app_secret:env.BKASH_APP_SECRET}),signal:AbortSignal.timeout(15000)});
    const token=await tokenRes.json().catch(()=>({}));
    if(!tokenRes.ok||!token.id_token)throw Error('bKash checkout unavailable');
    const r=await fetch(base+'/tokenized/checkout/create',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:token.id_token,'X-APP-Key':env.BKASH_APP_KEY},
      body:JSON.stringify(bkashCreateBody({...order,origin})),signal:AbortSignal.timeout(15000)});
    const data=await r.json().catch(()=>({}));
    if(!r.ok||!data.bkashURL)throw Error('bKash checkout unavailable');
    return data.bkashURL;
  }
  throw Error('Unsupported provider');
}

async function checkout(request){
  if(!sameOrigin(request))return accountJSON({error:'Forbidden'},403);
  const session=await learningSession(request);
  if(!session)return accountJSON({error:'sign_in_required',message:'Sign in first, then pay for the course.'},401);
  let input;try{input=validateCheckoutInput(await limitedJSON(request,2048));}catch{return accountJSON({error:'Invalid checkout request'},400);}
  if(input.courseId===ARCHIVE_COURSE)return accountJSON({error:'Unknown course'},404);
  const status=providerStatus();
  if(input.provider!=='manual'&&!status[input.provider].live)
    return accountJSON({error:'setup_required',message:'This payment method is not switched on yet. No money has been taken.'},503);
  if(input.provider==='manual'&&!status.manual.live)
    return accountJSON({error:'setup_required',message:'Manual payment instructions are not set yet. No money has been taken.'},503);
  try{
    const price=await priceFor(input.courseId,input.currency,input.adFree);
    if(!price)return accountJSON({error:'price_not_set',message:'Price for this course/currency is not active yet. Ask the owner to set it in Studio → Payments.'},409);
    const userId=await profileFor(session);
    const orderId=await createOrder({userId,courseId:input.courseId,provider:input.provider,currency:input.currency,totalMinor:price.totalMinor});
    if(input.provider==='manual')
      return accountJSON({orderId,status:'awaiting_manual_payment',amount:formatMinor(price.totalMinor,input.currency),
        instructions:publicPaymentConfig().manualInstructions,
        message:'Pay using the instructions, then submit your transaction reference. Access starts after owner verification.'});
    const url=await providerRedirect(input.provider,{id:orderId,courseTitle:price.title,amountMinor:price.totalMinor,currency:input.currency,email:session.user.email});
    const u=new URL(url);
    if(u.protocol!=='https:'||!/(^|\.)(stripe\.com|paypal\.com|bka\.sh)$/.test(u.hostname))throw Error('Bad redirect');
    await authPool().query("UPDATE learning.payment_orders SET status='redirected',updated_at=now() WHERE id=$1",[orderId]);
    return accountJSON({orderId,status:'redirect',url:u.href,amount:formatMinor(price.totalMinor,input.currency)});
  }catch(e){
    const setup=/payment_orders|course_prices/.test(String(e?.message))||e?.code==='42P01';
    return accountJSON({error:setup?'setup_required':'checkout_unavailable',
      message:setup?'Payment tables are not installed yet (run the payments migration). No money has been taken.':'Checkout could not be started. No money has been taken.'},503);
  }
}

async function manualReference(request){
  if(!sameOrigin(request))return accountJSON({error:'Forbidden'},403);
  const session=await learningSession(request);
  if(!session)return accountJSON({error:'sign_in_required'},401);
  let input;try{input=await limitedJSON(request,2048);}catch{return accountJSON({error:'Invalid request'},400);}
  const orderId=typeof input.orderId==='string'?input.orderId.trim():'';
  const reference=typeof input.reference==='string'?input.reference.trim().slice(0,120):'';
  if(!/^cn_[a-f0-9]{32}$/.test(orderId)||reference.length<4)return accountJSON({error:'Order ID and transaction reference are required'},400);
  try{
    const userId=await profileFor(session);
    const {rowCount}=await authPool().query(
      "UPDATE learning.payment_orders SET status='manual_review',provider_ref=$3,updated_at=now() WHERE id=$1 AND user_id=$2 AND provider='manual' AND status IN ('pending','manual_review')",
      [orderId,userId,reference]);
    if(!rowCount)return accountJSON({error:'Order not found'},404);
    return accountJSON({status:'manual_review',message:'Reference saved. The owner will verify it and approve course access.'});
  }catch{return accountJSON({error:'Could not save reference'},503);}
}

// Webhook placeholder that is safe by default: without provider secrets it
// rejects everything; with them it verifies signatures, is idempotent, and
// only marks orders paid/failed/expired. It never grants access by itself.
async function webhook(request){
  const provider=new URL(request.url).searchParams.get('provider')||'';
  const raw=await request.text().catch(()=>'');
  if(raw.length>65536)return accountJSON({error:'Too large'},413);
  let event;try{event=JSON.parse(raw||'{}');}catch{return accountJSON({error:'Invalid JSON'},400);}
  const env=process.env;
  if(provider==='stripe'){
    if(!verifyStripeSignature(raw,request.headers.get('stripe-signature'),env.STRIPE_WEBHOOK_SECRET))
      return accountJSON({error:'Signature verification failed'},400);
  }else if(provider==='paypal'){
    // PayPal verification needs their verify-webhook-signature API with the
    // transmission headers; until PAYPAL_WEBHOOK_ID is set we accept nothing.
    if(!env.PAYPAL_WEBHOOK_ID||!env.PAYPAL_CLIENT_ID||!env.PAYPAL_CLIENT_SECRET)
      return accountJSON({error:'PayPal webhook not configured'},503);
    const base=env.PAYPAL_MODE==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
    try{
      const tokenRes=await fetch(base+'/v1/oauth2/token',{method:'POST',
        headers:{Authorization:'Basic '+Buffer.from(env.PAYPAL_CLIENT_ID+':'+env.PAYPAL_CLIENT_SECRET).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},
        body:'grant_type=client_credentials',signal:AbortSignal.timeout(15000)});
      const token=await tokenRes.json().catch(()=>({}));
      const verify=await fetch(base+'/v1/notifications/verify-webhook-signature',{method:'POST',
        headers:{Authorization:'Bearer '+token.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({auth_algo:request.headers.get('paypal-auth-algo'),cert_url:request.headers.get('paypal-cert-url'),
          transmission_id:request.headers.get('paypal-transmission-id'),transmission_sig:request.headers.get('paypal-transmission-sig'),
          transmission_time:request.headers.get('paypal-transmission-time'),webhook_id:env.PAYPAL_WEBHOOK_ID,webhook_event:event}),
        signal:AbortSignal.timeout(15000)});
      const result=await verify.json().catch(()=>({}));
      if(!verify.ok||result.verification_status!=='SUCCESS')return accountJSON({error:'Signature verification failed'},400);
    }catch{return accountJSON({error:'Signature verification failed'},400);}
  }else if(provider==='bkash'){
    // bKash callback must be confirmed with the execute/query API using the
    // merchant credentials before trusting it; placeholder rejects until set.
    if(!env.BKASH_APP_KEY||!env.BKASH_APP_SECRET)return accountJSON({error:'bKash webhook not configured'},503);
    return accountJSON({error:'bKash callback requires server-side execute/query confirmation; not auto-accepted'},501);
  }else return accountJSON({error:'Unknown provider'},400);

  const change=orderStateFromEvent(provider,event);
  const eventId=String(event.id||event.event_type&&event.resource?.id||'').slice(0,200);
  try{
    const db=authPool();
    if(eventId){
      const seen=await db.query("INSERT INTO learning.payment_webhook_events(provider,event_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING event_id",[provider,eventId]);
      if(!seen.rowCount)return accountJSON({received:true,duplicate:true});
    }
    if(change?.orderId&&/^cn_[a-f0-9]{32}$/.test(change.orderId)){
      await db.query("UPDATE learning.payment_orders SET status=$2,provider_ref=COALESCE($3,provider_ref),paid_at=CASE WHEN $2='paid' THEN now() ELSE paid_at END,updated_at=now() WHERE id=$1 AND provider=$4 AND status<>'paid'",
        [change.orderId,change.status,change.providerRef?String(change.providerRef).slice(0,200):null,provider]);
    }
    return accountJSON({received:true});
  }catch{return accountJSON({error:'Webhook storage unavailable'},503);}
}

export async function POST(request){
  const action=new URL(request.url).pathname.split('/').pop();
  if(action==='checkout')return checkout(request);
  if(action==='manual')return manualReference(request);
  if(action==='webhook')return webhook(request);
  return accountJSON({error:'Not found'},404);
}
