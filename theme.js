/* CyberNest theme picker: six themes, persisted per visitor.
   Runs in <head> to set the theme before first paint, then injects pickers.
   Also syncs the legacy light/dark key so the vault library keeps working. */
(()=>{'use strict';
 const THEMES=[
  {id:'clean',label:'Clean Light',mode:'light',color:'#f7f8fa',swatch:'#2563eb'},
  {id:'terminal',label:'Dark Terminal',mode:'dark',color:'#050807',swatch:'#4ade80'},
  {id:'modern',label:'Modern Color',mode:'light',color:'#f5f6fb',swatch:'#7c3aed'},
  {id:'github',label:'GitHub Dark',mode:'dark',color:'#0d1117',swatch:'#2f81f7'},
  {id:'paper',label:'Warm Paper',mode:'light',color:'#f6efe0',swatch:'#9a5b13'},
  {id:'cyberpunk',label:'Cyberpunk',mode:'dark',color:'#12081f',swatch:'#22d3ee'}
 ];
 const byId=id=>THEMES.find(t=>t.id===id);
 function stored(){try{const v=localStorage.getItem('cybernest-theme');if(byId(v))return v;const legacy=localStorage.getItem('delta-theme');if(legacy==='dark')return 'github';if(legacy==='light')return 'clean';}catch{}return 'clean';}
 function apply(id,persist=true){
  const theme=byId(id)||THEMES[0];
  document.documentElement.dataset.theme=theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme.color);
  if(persist){try{localStorage.setItem('cybernest-theme',theme.id);localStorage.setItem('delta-theme',theme.mode);}catch{}}
  document.querySelectorAll('.theme-picker select').forEach(s=>{s.value=theme.id;});
  document.querySelectorAll('.theme-swatches button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeId===theme.id)));
  return theme.id;
 }
 apply(stored(),false);
 window.CyberNestThemes={list:THEMES.map(t=>t.id),apply,current:()=>document.documentElement.dataset.theme};
 function picker(withSwatches){
  const wrap=document.createElement('div');wrap.className='theme-picker';
  const label=document.createElement('label');label.className='theme-picker-label';label.textContent='Theme';
  const select=document.createElement('select');select.setAttribute('aria-label','Choose theme');
  for(const t of THEMES){const o=document.createElement('option');o.value=t.id;o.textContent=t.label;select.append(o);}
  select.value=document.documentElement.dataset.theme;
  select.addEventListener('change',()=>apply(select.value));
  wrap.append(label,select);
  if(withSwatches){
   const row=document.createElement('div');row.className='theme-swatches';row.setAttribute('role','group');row.setAttribute('aria-label','Theme colours');
   for(const t of THEMES){const b=document.createElement('button');b.type='button';b.dataset.themeId=t.id;b.title=t.label;b.setAttribute('aria-label',t.label+' theme');b.setAttribute('aria-pressed',String(t.id===document.documentElement.dataset.theme));b.style.background=t.swatch;b.addEventListener('click',()=>apply(t.id));row.append(b);}
   wrap.append(row);
  }
  return wrap;
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const toggle=document.getElementById('theme-toggle');
  if(toggle)toggle.replaceWith(picker(false));
  const bottom=document.querySelector('.sidebar-bottom');
  if(bottom)bottom.prepend(picker(true));
 });
})();
