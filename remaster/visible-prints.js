// The online build manages only public card artwork. Never cache account requests.
(() => {
  const selector='img[data-face],:is(.ic,.sic,.chat-avatar-model,.profile-art,.room-tile)[class*="plate-"]';
  const idOf=el=>el.dataset.face || Array.from(el.classList).find(x=>x.startsWith('plate-'))?.slice(6);
  const visible=new Set(), states=new WeakMap(), jobs=new Map(), waiting=[];
  const cache=window.isSecureContext && 'caches' in window ? caches.open('aick-online-prints-__PRINT_VERSION__').catch(()=>null) : Promise.resolve(null);
  let running=0;
  async function load(path,priority){
    const store=await cache;
    const saved=await store?.match(path).catch(()=>null);
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),15000);
    try {
      const res=saved || await fetch(path,{signal:controller.signal,priority,cache:'force-cache',credentials:'omit'});
      if(!res.ok) throw Error('unavailable');
      const blob=await res.blob();
      const reader=new FileReader();
      const src=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});
      const test=new Image();test.src=src;await test.decode();
      if(store && !saved) store.put(path,new Response(blob)).catch(()=>{});
      return src;
    } catch(e){if(saved)store.delete(path).catch(()=>{});throw e}
    finally{clearTimeout(timer)}
  }
  function pump(){
    while(running<6 && waiting.length){
      const job=waiting.shift();
      if(![...job.users].some(valid)){jobs.delete(job.path);job.resolve(null);continue}
      running++;
      load(job.path,job.high?'high':'auto').catch(()=>null).then(src=>{
        jobs.delete(job.path);running--;job.resolve(src);pump();
      });
    }
  }
  function valid(s){return visible.has(s.el)&&s.el.isConnected&&states.get(s.el)===s&&idOf(s.el)===s.id}
  function request(s,size){
    const path=({96:'thumb',240:'compact',768:'art'})[size]+'/'+encodeURIComponent(s.id)+'.webp';
    let job=jobs.get(path);
    if(!job){
      job={path,users:new Set(),high:s.detail};job.promise=new Promise(resolve=>job.resolve=resolve);
      jobs.set(path,job);waiting.push(job);
    }
    job.users.add(s);
    if(s.detail && waiting.includes(job)){job.high=true;waiting.splice(waiting.indexOf(job),1);waiting.unshift(job)}
    pump();
    return job.promise.then(src=>{
      if(!src || !valid(s) || s.size>=size)return;
      const el=s.el;
      if(el.dataset.face){el.src=src;el.classList.add('painted')}
      else {
        el.style.setProperty('--local-print','url("'+src+'")');
        el.style.setProperty('--local-size','cover');el.style.setProperty('background-position','center','important');
      }
      s.size=size;
    });
  }
  async function improve(s){
    if(!valid(s)||s.busy||s.size>=s.goal||document.hidden)return;
    s.busy=true;clearTimeout(s.timer);
    const tasks=[request(s,s.goal)];
    if(s.goal===768 && s.size<240)tasks.push(request(s,240));
    await Promise.all(tasks);
    if(valid(s)&&!s.size)await request(s,96);
    s.busy=false;
    if(valid(s)&&s.size<s.goal)s.timer=setTimeout(()=>improve(s),Math.min(60000,1500*2**Math.min(6,s.fail++)));
  }
  function leave(el){visible.delete(el);clearTimeout(states.get(el)?.timer)}
  const io=new IntersectionObserver(entries=>{
    for(const {target:el,isIntersecting,boundingClientRect} of entries){
      if(!isIntersecting){leave(el);continue}
      const id=idOf(el);if(!id||!/^[\w-]+$/.test(id))continue;
      const detail=el.getAttribute('width')==='768'||!!el.closest('#cineCard');
      const goal=detail||boundingClientRect.width*devicePixelRatio>240?768:240;
      let s=states.get(el);
      if(!s||s.id!==id){s={el,id,detail,goal,size:0,fail:0};states.set(el,s)}
      s.goal=goal;visible.add(el);improve(s);
    }
  },{rootMargin:'80px'});
  function scan(node){if(node.nodeType!==1)return;if(node.matches(selector))io.observe(node);node.querySelectorAll(selector).forEach(el=>io.observe(el))}
  scan(document.body);
  new MutationObserver(records=>{
    let removed=false;
    for(const r of records){
      if(r.type==='childList'){r.addedNodes.forEach(scan);removed ||= !!r.removedNodes.length;continue}
      const el=r.target,s=states.get(el);
      if(s && s.id!==idOf(el)){
        leave(el);states.delete(el);io.unobserve(el);
        for(const name of ['--local-print','--local-size','background-position'])el.style.removeProperty(name);
      }
      if(el.matches(selector))io.observe(el);
    }
    if(removed)for(const el of visible)if(!el.isConnected)leave(el);
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-face']});
  function resume(){for(const el of visible)improve(states.get(el))}
  window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);
})();
