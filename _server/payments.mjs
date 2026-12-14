// CyberNest payments — provider architecture.
//
// Safety model:
// - No provider is live unless BOTH its credentials are present in server env
//   AND PAYMENTS_ENABLED=1. Without that, checkout returns setup_required and
//   nothing is charged. There is no fake/demo charge path.
// - Amounts always come from learning.course_prices (active rows) on the
//   server, never from the browser.
// - Course access is never granted by the browser or by a redirect. Only a
//   signature-verified webhook marks an order paid, and access still needs
//   owner approval in Studio until course_access granting is wired to it.
// - Secrets stay in server env only. This module never returns them.
import {createHmac,timingSafeEqual} from 'node:crypto';

export const PROVIDERS=Object.freeze({
  stripe:{label:'Card (Stripe)',currencies:['USD','EUR','GBP','SAR'],regions:'International cards. Merchant account must be in a Stripe-supported country.'},
  paypal:{label:'PayPal',currencies:['USD','EUR','GBP'],regions:'International PayPal accounts where PayPal receiving is allowed.'},
  bkash:{label:'bKash',currencies:['BDT'],regions:'Bangladesh bKash merchant account.'},
  manual:{label:'Manual / bank / mobile banking',currencies:['BDT','USD','SAR','EUR','GBP'],regions:'Student pays by the instructions shown, then submits the transaction reference for owner verification.'},
});
export const CURRENCIES=Object.freeze(['BDT','USD','SAR','EUR','GBP']);

const clean=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
export function paymentsEnabled(env=process.env){return env.PAYMENTS_ENABLED==='1';}
export function providerStatus(env=process.env){
  const on=paymentsEnabled(env);
  return {
    enabled:on,
    stripe:{configured:Boolean(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET),live:on&&Boolean(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET)},
    paypal:{configured:Boolean(env.PAYPAL_CLIENT_ID&&env.PAYPAL_CLIENT_SECRET&&env.PAYPAL_WEBHOOK_ID),live:on&&Boolean(env.PAYPAL_CLIENT_ID&&env.PAYPAL_CLIENT_SECRET&&env.PAYPAL_WEBHOOK_ID),mode:env.PAYPAL_MODE==='live'?'live':'sandbox'},
    bkash:{configured:Boolean(env.BKASH_APP_KEY&&env.BKASH_APP_SECRET&&env.BKASH_USERNAME&&env.BKASH_PASSWORD),live:on&&Boolean(env.BKASH_APP_KEY&&env.BKASH_APP_SECRET&&env.BKASH_USERNAME&&env.BKASH_PASSWORD),mode:env.BKASH_MODE==='live'?'live':'sandbox'},
    manual:{configured:Boolean(clean(env.MANUAL_PAYMENT_INSTRUCTIONS,500)),live:Boolean(clean(env.MANUAL_PAYMENT_INSTRUCTIONS,500))},
  };
}
export function publicPaymentConfig(env=process.env){
  const status=providerStatus(env);
  return {
    enabled:status.enabled,
    providers:Object.entries(PROVIDERS).map(([id,p])=>({id,label:p.label,currencies:p.currencies,regions:p.regions,available:status[id].live,configured:status[id].configured})),
    manualInstructions:status.manual.live?clean(env.MANUAL_PAYMENT_INSTRUCTIONS,500):'',
    note:status.enabled?'Choose a payment method. Access is activated after verified payment and owner approval.':'Online payment is not switched on yet. No money will be taken here.',
  };
}
export function validateCheckoutInput(input){
  if(!input||typeof input!=='object')throw Error('Invalid checkout');
  const courseId=clean(input.courseId,64),provider=clean(input.provider,20),currency=clean(input.currency,3).toUpperCase();
  if(!/^[a-z0-9]+(?:-[a-z0-9]+){0,15}$/.test(courseId))throw Error('Invalid course');
  if(!PROVIDERS[provider])throw Error('Invalid provider');
  if(!PROVIDERS[provider].currencies.includes(currency))throw Error('Currency not supported by provider');
  return {courseId,provider,currency,adFree:input.adFree===true};
}
export function formatMinor(amountMinor,currency){
  if(!Number.isSafeInteger(amountMinor)||amountMinor<0)throw Error('Invalid amount');
  return (amountMinor/100).toFixed(2)+' '+currency;
}
// Stripe Checkout Session form body (server-side create; browser only redirects).
export function stripeSessionParams({orderId,courseTitle,amountMinor,currency,origin,email}){
  const p=new URLSearchParams();
  p.set('mode','payment');
  p.set('success_url',origin+'/?payment=success&order='+encodeURIComponent(orderId));
  p.set('cancel_url',origin+'/?payment=cancelled&order='+encodeURIComponent(orderId));
  p.set('client_reference_id',orderId);
  if(email)p.set('customer_email',email);
  p.set('line_items[0][quantity]','1');
  p.set('line_items[0][price_data][currency]',currency.toLowerCase());
  p.set('line_items[0][price_data][unit_amount]',String(amountMinor));
  p.set('line_items[0][price_data][product_data][name]',clean(courseTitle,120)||'CyberNest course');
  p.set('metadata[order_id]',orderId);
  return p;
}
export function paypalOrderBody({orderId,courseTitle,amountMinor,currency,origin}){
  return {intent:'CAPTURE',purchase_units:[{reference_id:orderId,custom_id:orderId,description:(clean(courseTitle,120)||'CyberNest course'),amount:{currency_code:currency,value:(amountMinor/100).toFixed(2)}}],
    application_context:{brand_name:'CyberNest',user_action:'PAY_NOW',return_url:origin+'/?payment=success&order='+encodeURIComponent(orderId),cancel_url:origin+'/?payment=cancelled&order='+encodeURIComponent(orderId)}};
}
export function bkashCreateBody({orderId,amountMinor,origin}){
  return {mode:'0011',payerReference:orderId,callbackURL:origin+'/api/payments/webhook?provider=bkash',amount:(amountMinor/100).toFixed(2),currency:'BDT',intent:'sale',merchantInvoiceNumber:orderId};
}
// Stripe webhook signature: header "t=<unix>,v1=<hex hmac of t.rawBody>".
export function verifyStripeSignature(rawBody,header,secret,nowSeconds=Math.floor(Date.now()/1000),tolerance=300){
  try{
    if(!secret||typeof header!=='string')return false;
    const parts=Object.fromEntries(header.split(',').map(s=>s.split('=').map(x=>x.trim())));
    const t=Number(parts.t);if(!Number.isSafeInteger(t)||Math.abs(nowSeconds-t)>tolerance)return false;
    const expected=createHmac('sha256',secret).update(t+'.'+rawBody).digest('hex');
    return /^[a-f0-9]{64}$/.test(parts.v1||'')&&timingSafeEqual(Buffer.from(parts.v1),Buffer.from(expected));
  }catch{return false;}
}
export function safeEqual(a,b){
  if(typeof a!=='string'||typeof b!=='string'||!a||a.length!==b.length)return false;
  return timingSafeEqual(Buffer.from(a),Buffer.from(b));
}
// Map a verified provider event to an order state change. Returns null for
// events we deliberately ignore (never grants anything by itself).
export function orderStateFromEvent(provider,event){
  if(provider==='stripe'){
    const obj=event?.data?.object||{};
    if(event?.type==='checkout.session.completed'&&obj.payment_status==='paid')return {orderId:obj.metadata?.order_id||obj.client_reference_id,status:'paid',providerRef:obj.payment_intent||obj.id};
    if(event?.type==='checkout.session.expired')return {orderId:obj.metadata?.order_id||obj.client_reference_id,status:'expired',providerRef:obj.id};
    return null;
  }
  if(provider==='paypal'){
    const r=event?.resource||{},unit=r.purchase_units?.[0]||{};
    if(event?.event_type==='PAYMENT.CAPTURE.COMPLETED')return {orderId:unit.custom_id||unit.reference_id||r.custom_id,status:'paid',providerRef:r.id};
    if(event?.event_type==='PAYMENT.CAPTURE.DENIED'||event?.event_type==='PAYMENT.CAPTURE.REFUNDED')return {orderId:unit.custom_id||unit.reference_id||r.custom_id,status:'failed',providerRef:r.id};
    return null;
  }
  if(provider==='bkash'){
    if(event?.transactionStatus==='Completed')return {orderId:event.merchantInvoiceNumber,status:'paid',providerRef:event.trxID||event.paymentID};
    if(event?.transactionStatus==='Failed'||event?.transactionStatus==='Cancelled')return {orderId:event.merchantInvoiceNumber,status:'failed',providerRef:event.paymentID};
    return null;
  }
  return null;
}
