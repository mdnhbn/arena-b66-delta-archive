// Public advertisement tags from approved units; never account credentials.
// New CyberNest Adsterra units (2026-12-12, approved): 300x250_1 ID 32814556, 320x50_1 ID 32814557, 728x90_1 ID 32814558.
// Their invoke keys were not exported yet; set ADSTERRA_KEY_728 / ADSTERRA_KEY_320 / ADSTERRA_KEY_160 in Vercel env to activate without code change.
const env=(typeof process!=='undefined'&&process.env)||{};
export const BANNER_KEYS={rail:env.ADSTERRA_KEY_160||'9df6658e36e4c5ac63ba406a0e797256',desktop:env.ADSTERRA_KEY_728||'b2c5b06169c8273ba52e23aad3a66a8b',mobile:env.ADSTERRA_KEY_320||'a56d352fbe5656d3ba8494ee997c592c'};
export function presetCode(slot,variant){const key=BANNER_KEYS[slot==='rail'?'rail':variant==='mobile'?'mobile':'desktop'];const [width,height]=(slot==='rail'?'160x600':variant==='mobile'?'320x50':'728x90').split('x').map(Number);return '<script>atOptions={key:'+JSON.stringify(key)+',format:"iframe",width:'+width+',height:'+height+',params:{}};</script><script src="https://www.highrevenueformat.com/'+key+'/invoke.js"></script>';}
