import {PROJECT_ID} from '../security.mjs';
import {readAds} from '../ad-store.mjs';
import {PLACEMENT_IDS,bannerFormat} from '../ads.mjs';
import {presetCode} from '../../ads/presets.mjs';
import {siteFrom} from '../sites.mjs';
// Serve the banner iframe from the approved main domain itself so Adsterra
// sees cybernest-learn.vercel.app as hostname/ancestor, not the ads subdomain.
export async function GET(request){
  if(process.env.VERCEL_ENV!=='production'||process.env.VERCEL_PROJECT_ID!==PROJECT_ID)return new Response(null,{status:404});
  const params=new URL(request.url).searchParams,slot=params.get('slot'),variant=params.get('variant')||'desktop';
  if(!PLACEMENT_IDS.includes(slot)||!['desktop','mobile'].includes(variant)||slot==='rail'&&variant==='mobile')return new Response(null,{status:404});
  let site;try{site=siteFrom(request);}catch{return new Response(null,{status:400});}
  try{
    const settings=await readAds(site),p=settings.placements[slot];
    if(!settings.enabled||!p.enabled)return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
    const code=p[variant+'Code']||presetCode(slot,variant);
    if(typeof code!=='string'||code.length>20000)return new Response(null,{status:503});
    const origin=new URL(request.url).origin;
    const detector='<script>(()=>{let done=false,sentFalse=false;const send=filled=>{if(done)return;if(filled)done=true;else{if(sentFalse)return;sentFalse=true;}try{parent.postMessage({type:"cybernest-ad-fill",filled:!!filled,slot:"'+slot+'",site:"'+site+'"},'+JSON.stringify(origin)+');}catch{}};const filled=()=>{for(const el of document.body.querySelectorAll("img,iframe,canvas,video,a,div,ins")){const r=el.getBoundingClientRect(),s=getComputedStyle(el);if(r.width<40||r.height<20||s.display==="none"||s.visibility==="hidden"||s.opacity==="0")continue;if(["IMG","IFRAME","CANVAS","VIDEO"].includes(el.tagName))return true;const text=(el.textContent||"").trim();if(text&&text!=="বিজ্ঞাপন · Ad")return true;if(s.backgroundImage&&s.backgroundImage!=="none")return true;}return false;};const check=()=>{if(filled()){send(true);clearInterval(timer);observer.disconnect();}};const observer=new MutationObserver(check);observer.observe(document.body,{childList:true,subtree:true,attributes:true});const timer=setInterval(check,500);addEventListener("load",check);setTimeout(()=>{check();if(!done)send(false);},8000);setTimeout(()=>{clearInterval(timer);observer.disconnect();},300000);check();})();</script>';
    return new Response('<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="viewport" content="width=device-width,initial-scale=1"><title>বিজ্ঞাপন</title><style>html,body{margin:0;padding:0;width:100%;height:100%;background:transparent}body{display:grid;place-items:center;background:transparent}</style></head><body>'+code+detector+'</body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex,nofollow','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src https: data: blob:; script-src https: 'unsafe-inline'; style-src https: 'unsafe-inline'; img-src https: data: blob:; connect-src https: wss:; worker-src blob: https:; frame-src https:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"}});
  }catch{return new Response(null,{status:503});}
}
