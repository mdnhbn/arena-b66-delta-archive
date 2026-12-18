// Public advertisement tags from approved units; never account credentials.
// New CyberNest Adsterra units (2026-12-12, approved): 300x250_1 ID 32814556, 320x50_1 ID 32814557, 728x90_1 ID 32814558.
// Invoke keys exported from Adsterra GET CODE 2026-12-14; env vars can override.
const env=(typeof process!=='undefined'&&process.env)||{};
export const BANNER_ZONES={rail:env.ADSTERRA_ZONE_160||'',desktop:env.ADSTERRA_ZONE_728||'4ca28f8264f678b8af15eea66cbad077',mobile:env.ADSTERRA_ZONE_320||'9739daccbe461e83a8ea1aad473c9cbc'};
export function presetCode(slot,variant){const key=BANNER_ZONES[slot==='rail'?'rail':variant==='mobile'?'mobile':'desktop'];const [width,height]=(slot==='rail'?'160x600':variant==='mobile'?'320x50':'728x90').split('x').map(Number);if(!key)return '<div style="display:grid;place-items:center;width:'+width+'px;height:'+height+'px;font:13px sans-serif">বিজ্ঞাপন · Ad</div>';return '<script>atOptions={key:'+JSON.stringify(key)+',format:"iframe",width:'+width+',height:'+height+',params:{}};</script><script src="https://www.highrevenueformat.com/'+key+'/invoke.js"></script>';}

// Rotation networks (5 min each, same labelled slots): Advertica -> Monetag -> Adsterra.
// Advertica/Monetag tags are account-specific: owner generates banner-only tags in
// each dashboard and sets these env vars in Vercel (never popunder/push/vignette).
// Until a network's code is set, that turn falls back to the Adsterra preset so
// the slot never shows blank; response reports the network actually served.
export const ROTATION_NETWORKS=Object.freeze(['advertica','monetag','adsterra']);
const NETWORK_CODES={
  advertica:{desktop:env.ADVERTICA_CODE_728||'',mobile:env.ADVERTICA_CODE_320||'',rail:env.ADVERTICA_CODE_160||''},
  monetag:{desktop:env.MONETAG_CODE_728||'',mobile:env.MONETAG_CODE_320||'',rail:env.MONETAG_CODE_160||''},
};
export function networkCode(network,slot,variant){
  if(network==='adsterra')return {code:presetCode(slot,variant),network:'adsterra'};
  const code=NETWORK_CODES[network]?.[slot==='rail'?'rail':variant==='mobile'?'mobile':'desktop'];
  if(code&&code.length<=20000&&!/\bpopunder\b|window\s*\.\s*open\s*\(/i.test(code))return {code,network};
  return {code:presetCode(slot,variant),network:'adsterra',fallbackFrom:network};
}
