/* CyberNest theme: Light / Dark only. Old six-theme values migrate by mode. */
(()=>{'use strict';
 const MODES={light:{color:'#f7f8fa'},dark:{color:'#0b1220'}};
 const OLD_DARK=new Set(['terminal','github','cyberpunk','dark']);
 function stored(){try{const v=localStorage.getItem('cybernest-theme');if(v==='light'||v==='dark')return v;if(OLD_DARK.has(v))return 'dark';if(v)return 'light';const legacy=localStorage.getItem('delta-theme');if(legacy==='dark'||legacy==='light')return legacy;}catch{}return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
 function apply(mode,persist=true){
  const next=mode==='dark'?'dark':'light';
  document.documentElement.dataset.theme=next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',MODES[next].color);
  if(persist){try{localStorage.setItem('cybernest-theme',next);localStorage.setItem('delta-theme',next);}catch{}}
  document.querySelectorAll('#theme-toggle').forEach(b=>{const dark=next==='dark';b.textContent=dark?'☀ Light mode':'☾ Dark mode';b.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');b.setAttribute('aria-pressed',String(dark));});
  return next;
 }
 apply(stored(),false);
 window.CyberNestThemes={list:['light','dark'],apply,current:()=>document.documentElement.dataset.theme,toggle:()=>apply(document.documentElement.dataset.theme==='dark'?'light':'dark')};
 document.addEventListener('DOMContentLoaded',()=>{
  apply(document.documentElement.dataset.theme,false);
  document.getElementById('theme-toggle')?.addEventListener('click',()=>window.CyberNestThemes.toggle());
 });
})();
