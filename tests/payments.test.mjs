import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {providerStatus,publicPaymentConfig,validateCheckoutInput,stripeSessionParams,paypalOrderBody,verifyStripeSignature,orderStateFromEvent,formatMinor} from '../_server/payments.mjs';

test('no provider is live without credentials and PAYMENTS_ENABLED=1',()=>{
  const s=providerStatus({});
  assert.equal(s.enabled,false);
  for(const id of ['stripe','paypal','bkash','manual'])assert.equal(s[id].live,false,id);
  const keysOnly=providerStatus({STRIPE_SECRET_KEY:'x',STRIPE_WEBHOOK_SECRET:'y'});
  assert.equal(keysOnly.stripe.configured,true);
  assert.equal(keysOnly.stripe.live,false,'keys alone must not charge');
  assert.equal(providerStatus({PAYMENTS_ENABLED:'1',STRIPE_SECRET_KEY:'x',STRIPE_WEBHOOK_SECRET:'y'}).stripe.live,true);
});
test('public config never leaks secrets or instructions when unset',()=>{
  const c=publicPaymentConfig({STRIPE_SECRET_KEY:'sk_live_secret'});
  assert.equal(JSON.stringify(c).includes('sk_live_secret'),false);
  assert.equal(c.manualInstructions,'');
  assert.equal(c.providers.length,4);
});
test('checkout input validation',()=>{
  assert.deepEqual(validateCheckoutInput({courseId:'arena-b66',provider:'bkash',currency:'bdt'}),{courseId:'arena-b66',provider:'bkash',currency:'BDT',adFree:false});
  assert.throws(()=>validateCheckoutInput({courseId:'x',provider:'bkash',currency:'USD'}));
  assert.throws(()=>validateCheckoutInput({courseId:'../etc',provider:'stripe',currency:'USD'}));
  assert.throws(()=>validateCheckoutInput({courseId:'x',provider:'upi',currency:'USD'}));
});
test('provider payloads carry server amount and order id',()=>{
  const s=stripeSessionParams({orderId:'cn_abc',courseTitle:'Course',amountMinor:4999,currency:'USD',origin:'https://cybernest-learn.vercel.app',email:'a@b.c'});
  assert.equal(s.get('line_items[0][price_data][unit_amount]'),'4999');
  assert.equal(s.get('metadata[order_id]'),'cn_abc');
  const p=paypalOrderBody({orderId:'cn_abc',courseTitle:'Course',amountMinor:4999,currency:'USD',origin:'https://cybernest-learn.vercel.app'});
  assert.equal(p.purchase_units[0].amount.value,'49.99');
  assert.equal(formatMinor(4999,'USD'),'49.99 USD');
});
test('stripe webhook signature verification',()=>{
  const body='{"id":"evt_1"}',secret='whsec_test',t=1700000000;
  const sig=createHmac('sha256',secret).update(t+'.'+body).digest('hex');
  assert.equal(verifyStripeSignature(body,`t=${t},v1=${sig}`,secret,t),true);
  assert.equal(verifyStripeSignature(body,`t=${t},v1=${sig}`,'wrong',t),false);
  assert.equal(verifyStripeSignature(body,`t=${t},v1=${sig}`,secret,t+10000),false,'stale timestamp rejected');
  assert.equal(verifyStripeSignature(body,'',secret,t),false);
});
test('only paid provider events mark orders paid',()=>{
  assert.equal(orderStateFromEvent('stripe',{type:'checkout.session.completed',data:{object:{payment_status:'unpaid',metadata:{order_id:'cn_1'}}}}),null);
  assert.equal(orderStateFromEvent('stripe',{type:'checkout.session.completed',data:{object:{payment_status:'paid',metadata:{order_id:'cn_1'},payment_intent:'pi_1'}}}).status,'paid');
  assert.equal(orderStateFromEvent('paypal',{event_type:'CHECKOUT.ORDER.APPROVED',resource:{}}),null);
  assert.equal(orderStateFromEvent('bkash',{transactionStatus:'Initiated',merchantInvoiceNumber:'cn_1'}),null);
});
