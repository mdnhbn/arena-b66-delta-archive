// Three isolated banner positions shared by all public archive routes.
(()=>{
  const ids=['middle','footer'],origin='https://arena-b66-delta-ads.vercel.app';let settings=null,operationsEnabled=true;const mounted=new Map();
  const element=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
  function dispose(id){const item=mounted.get(id);if(!item)return;clearTimeout(item.timer);clearTimeout(item.fillTimer);if(item.onMessage)window.removeEventListener('message',item.onMessage);item.observer?.disconnect();item.frame.removeAttribute('src');item.target.replaceChildren();item.target.hidden=true;mounted.delete(id);}
  function mount(target,id){
    const previous=mounted.get(id);
    const hide=()=>{dispose(id);target.hidden=true;};
    if(!settings?.enabled||!settings.placements?.[id]?.enabled){hide();return;}
    if(id==='rail'&&document.documentElement.clientWidth<=760){hide();return;}
    target.hidden=false;
    const space=id==='rail'?180:target.getBoundingClientRect().width,mobile=id!=='rail'&&space<750,variant=mobile?'mobile':'desktop';
    const width=id==='rail'?160:mobile?320:728,height=id==='rail'?600:mobile?50:90;
    
    if(previous?.target===target&&previous.variant===variant)return;dispose(id);target.hidden=false;
    const caption=element('div',null,'sponsor-caption'),label=element('span','ADVERTISEMENT · SPONSORED','ad-label'),controls=element('div',null,'ad-controls'),toggle=element('button','Minimize','ad-toggle'),close=element('button','×','ad-close'),frame=element('iframe',null,'ad-banner');
    toggle.type=close.type='button';close.setAttribute('aria-label','বিজ্ঞাপন বন্ধ করুন');
    frame.id='banner-'+id;frame.title='বিজ্ঞাপন';frame.width=width;frame.height=height;frame.style.width=width+'px';frame.style.height=height+'px';frame.style.background='transparent';frame.style.opacity='0';frame.style.visibility='hidden';frame.style.pointerEvents='none';frame.dataset.fill='pending';frame.setAttribute('allowtransparency','true');
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');frame.setAttribute('allow',"autoplay 'none'; camera 'none'; microphone 'none'; geolocation 'none'");toggle.setAttribute('aria-controls',frame.id);
    controls.append(toggle,close);caption.append(label,controls);const house=element('a',null,'ad-house');house.href='/#classes';house.setAttribute('aria-label','Arena Web Security classes — view classes');const ht=element('strong','Arena Web Security classes'),hd=element('span','Watch the CEHF class archive with notes under every video. View classes →');house.append(ht,hd);const wrap=element('div',null,'ad-frame-wrap');wrap.append(house,frame);target.append(caption,wrap);target.hidden=false;
    const item={target,frame,variant,observer:null,visible:false,loaded:false,rotation:0,step:0,networks:['adsterra','advertica','monetag'],timer:null,fillTimer:null,onMessage:null};mounted.set(id,item);
    const setFill=filled=>{frame.dataset.fill=filled?'true':'false';frame.style.opacity=filled?'1':'0';frame.style.visibility=filled?'visible':'hidden';frame.style.pointerEvents=filled?'auto':'none';house.style.visibility=filled?'hidden':'visible';};
    // Waterfall: try Adsterra, then Advertica, then Monetag, 9s each.
    // House fallback shows only after all three fail in one cycle; a filled
    // creative (including a late fill) always shows and stops the waterfall.
    const scheduleCycle=()=>{clearTimeout(item.timer);item.timer=setTimeout(rotate,300000+(id==='middle'?20000:id==='footer'?40000:0));};
    const tryNetwork=()=>{setFill(false);frame.dataset.fill='pending';const network=item.networks[item.step];frame.dataset.network=network;frame.dataset.rotation=String(item.rotation);frame.src=origin+'/api/custom?'+new URLSearchParams({slot:id,variant,r:item.rotation,network});clearTimeout(item.fillTimer);item.fillTimer=setTimeout(advance,9000);};
    const advance=()=>{if(frame.dataset.fill==='true')return;if(item.step<item.networks.length-1){item.step++;tryNetwork();}else{setFill(false);scheduleCycle();}};
    item.onMessage=event=>{if(event.origin!==origin||event.source!==frame.contentWindow)return;const data=event.data;if(!data||data.type!=='cybernest-ad-fill'||data.slot!==id||data.site!=='archive')return;if(data.network&&data.network!==frame.dataset.network)return;if(data.filled===true){clearTimeout(item.fillTimer);setFill(true);scheduleCycle();}else if(frame.dataset.fill!=='true'){clearTimeout(item.fillTimer);advance();}};
    window.addEventListener('message',item.onMessage);
    const rotate=()=>{if(document.visibilityState==='visible'&&item.visible&&!frame.hidden&&item.loaded){item.rotation++;item.step=0;tryNetwork();}else scheduleCycle();};
    const load=()=>{if(item.visible&&!frame.hidden&&!item.loaded){item.loaded=true;item.step=0;tryNetwork();}};
    function expanded(value){toggle.setAttribute('aria-expanded',String(value));toggle.textContent=value?'Minimize':'Show ad';frame.hidden=!value;wrap.hidden=!value;wrap.style.display=value?'grid':'none';if(value)load();}
    toggle.addEventListener('click',()=>expanded(toggle.getAttribute('aria-expanded')!=='true'));
    close.addEventListener('click',()=>{dispose(id);});
    expanded(settings.defaultExpanded!==false);
    if('IntersectionObserver' in window){item.observer=new IntersectionObserver(entries=>{item.visible=entries.some(entry=>entry.isIntersecting);load();},{threshold:0.01,rootMargin:'300px 0px'});item.observer.observe(target);}else{item.visible=true;load();}
  }
  function render(){if(!operationsEnabled){for(const id of ids)dispose(id);return;}for(const id of ids){const target=document.querySelector('[data-ad-position="'+id+'"]');if(!document.body.classList.contains('public-banner-layout')||!target){dispose(id);continue;}mount(target,id);}}
  window.addEventListener('cybernest:operations',e=>{operationsEnabled=e.detail.enabled.ads&&e.detail.enabled.site;render();});window.addEventListener('delta:page',load);window.addEventListener('resize',render);
  function load(){const courseId=/^#class\//.test(location.hash)?'arena-b66-delta':'';fetch('/api/ads-config?'+new URLSearchParams({courseId}),{cache:'no-store',credentials:'same-origin'}).then(async response=>{if(response.ok){settings=await response.json();render();}}).catch(()=>{});}
window.addEventListener('learning:account',load);load();
})();
