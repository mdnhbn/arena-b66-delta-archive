// Public advertisement tags from approved units; never account credentials.
// New CyberNest Adsterra units (2026-12-12, approved): 300x250_1 ID 32814556, 320x50_1 ID 32814557, 728x90_1 ID 32814558.
// Their invoke keys were not exported yet; set ADSTERRA_ZONE_728 / ADSTERRA_ZONE_320 / ADSTERRA_ZONE_160 in Vercel env to activate without code change.
const env=(typeof process!=='undefined'&&process.env)||{};
export const BANNER_ZONES={rail:env.ADSTERRA_ZONE_160||'',desktop:env.ADSTERRA_ZONE_728||'',mobile:env.ADSTERRA_ZONE_320||''};
export function presetCode(slot,variant){const key=BANNER_ZONES[slot==='rail'?'rail':variant==='mobile'?'mobile':'desktop'];const [width,height]=(slot==='rail'?'160x600':variant==='mobile'?'320x50':'728x90').split('x').map(Number);if(!key)return '<div style="display:grid;place-items:center;width:'+width+'px;height:'+height+'px;font:13px sans-serif">বিজ্ঞাপন · Ad</div>';return '<script>atOptions={key:'+JSON.stringify(key)+',format:"iframe",width:'+width+',height:'+height+',params:{}};</script><script src="https://www.highrevenueformat.com/'+key+'/invoke.js"></script>';}
