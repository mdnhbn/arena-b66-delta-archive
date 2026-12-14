(()=>{'use strict';
 // CyberNest checkout UI. Loaded by account.js. Talks only to /api/payments/*;
 // card details are entered on Stripe/PayPal/bKash hosted pages, never here.
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 async function api(path,body){const r=await fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},credentials:'same-origin',cache:'no-store',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)});let d;try{d=await r.json();}catch{d={};}if(!r.ok)throw Error(d.message||'Payment request failed. No money has been taken.');return d;}
 const style=el('style');style.textContent='.checkout-dialog{max-width:520px;width:calc(100% - 32px);border:1px solid #2b3a42;border-radius:16px;padding:22px;background:#0e1a20;color:#e8f2f2}.checkout-dialog::backdrop{background:rgba(0,0,0,.6)}.checkout-dialog select,.checkout-dialog input{width:100%;padding:11px;margin:6px 0 12px;border-radius:10px;border:1px solid #35505c;background:#12262e;color:inherit;font-size:16px}.checkout-provider{display:block;width:100%;text-align:left;padding:12px;margin:8px 0;border-radius:12px;border:1px solid #2b7a78;background:#12303a;color:inherit;cursor:pointer}.checkout-provider:disabled{opacity:.45;cursor:not-allowed}.checkout-note{opacity:.85;font-size:.92em;line-height:1.5}';
 document.head.append(style);
 async function open(courseId,title='এই কোর্স'){
  document.querySelector('.checkout-dialog')?.close();
  const d=el('dialog',undefined,'checkout-dialog'),x=el('button','×','dialog-close');x.type='button';x.setAttribute('aria-label','বন্ধ করুন');x.onclick=()=>d.close();
  d.append(x,el('p','CYBERNEST CHECKOUT','eyebrow'),el('h2',title));
  const body=el('div'),status=el('p','','account-status');status.setAttribute('role','status');
  d.append(body,status);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();
  let config;try{config=await api('/api/payments/config');}catch(e){status.textContent=e.message;return;}
  body.append(el('p',config.note,'checkout-note'));
  const currencyLabel=el('label','Currency / মুদ্রা'),currency=el('select');currencyLabel.append(currency);body.append(currencyLabel);
  const currencies=[...new Set(config.providers.flatMap(p=>p.currencies))];
  for(const c of currencies)currency.append(new Option(c,c));
  const adFreeLabel=el('label'),adFree=el('input');adFree.type='checkbox';adFreeLabel.append(adFree,document.createTextNode(' Ad-free access যোগ করুন (যদি মূল্য সেট থাকে)'));body.append(adFreeLabel);
  const list=el('div');body.append(list);
  function draw(){
   list.replaceChildren();
   for(const p of config.providers){
    const supported=p.currencies.includes(currency.value);
    const b=el('button',undefined,'checkout-provider');b.type='button';b.disabled=!p.available||!supported;
    b.append(el('strong',p.label),el('div',p.regions,'checkout-note'),
      el('div',!supported?'এই currency-তে চলবে না':p.available?'Pay securely →':'এখনো চালু হয়নি (merchant account setup বাকি)','checkout-note'));
    b.onclick=()=>pay(p.id);list.append(b);
   }
  }
  currency.onchange=draw;draw();
  async function pay(provider){
   status.textContent='Checkout তৈরি হচ্ছে…';
   try{
    const r=await api('/api/payments/checkout',{courseId,provider,currency:currency.value,adFree:adFree.checked});
    if(r.url){status.textContent='Secure payment page-এ যাচ্ছেন…';location.assign(r.url);return;}
    body.replaceChildren(el('h3','Manual payment'),el('p','Amount: '+r.amount),el('p',r.instructions,'checkout-note'),el('p',r.message,'checkout-note'),el('p','Order ID: '+r.orderId,'checkout-note'));
    const refLabel=el('label','Transaction reference / TrxID'),ref=el('input');ref.maxLength=120;refLabel.append(ref);
    const send=el('button','Reference জমা দিন','button primary');send.type='button';
    send.onclick=async()=>{send.disabled=true;try{const m=await api('/api/payments/manual',{orderId:r.orderId,reference:ref.value});status.textContent=m.message;}catch(e){status.textContent=e.message;send.disabled=false;}};
    body.append(refLabel,send);status.textContent='';
   }catch(e){status.textContent=e.message;}
  }
 }
 window.CyberNestCheckout={open};
 // Return-from-provider notice (informational only; access needs verified webhook + owner approval).
 const q=new URLSearchParams(location.search);
 if(q.get('payment')==='success')setTimeout(()=>alert('Payment submitted. Verified হলে owner course access approve করবেন। Order: '+(q.get('order')||'')),600);
 if(q.get('payment')==='cancelled')setTimeout(()=>alert('Payment cancelled. কোনো টাকা কাটা হয়নি।'),600);
})();
