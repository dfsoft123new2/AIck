const novaSince=Date.now(), novaSeen=new Set(), novaQueue=[];
let novaPlaying=false,novaTimer,novaResumeAt=novaSince;
function resetNovaMode(enabled){
  novaResumeAt=enabled?Infinity:Date.now();
  novaQueue.length=0;
  clearTimeout(novaTimer);
  document.querySelectorAll('.rm-nova').forEach(node=>node.remove());
  novaPlaying=false;
}
function novaTimeline(messages,hits=[]){
  if(pureMode || !hits.length)return messages;
  const start=messages.length?+new Date(messages[0].sent_at):0;
  return messages.concat(hits.filter(r=>r.ts>=start).map(r=>({novaHit:r,sent_at:Number(r.ts)}))).sort((a,b)=>new Date(a.sent_at)-new Date(b.sent_at));
}
function novaRoomRow(r){
  const time=new Date(Number(r.ts)).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
  const card=r.id==='leak'?'泄露的权重':esc(VARIANTS[r.v].name)+'版 '+modelNameHTML(modelOrLeak(r.id));
  const fresh=Date.now()-Number(r.ts)<10000 && !roomFlashed.has(r.owner+':'+r.event);
  if(fresh){roomFlashed.add(r.owner+':'+r.event);if(roomFlashed.size>256)roomFlashed.delete(roomFlashed.values().next().value)}
  return `<li class="room-nova"><section class="astral${fresh?' flare':''}">
    <div class="astral-orbit" aria-hidden="true"><svg viewBox="0 0 160 160" fill="none" stroke="currentColor"><circle cx="80" cy="80" r="65" stroke-dasharray="1 5" stroke-width="5"/><circle cx="80" cy="80" r="58"/><ellipse cx="80" cy="80" rx="86" ry="28" transform="rotate(-32 80 80)"/><path fill="currentColor" d="M123 24l2 10 10 2-10 2-2 10-2-10-10-2 10-2zM25 106l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></svg><div class="astral-face">${cardHTML(modelOrLeak(r.id),r.v)}</div></div>
    <div class="astral-info"><header><span>✦ 超级全服播报</span><time>${time}</time></header><div class="astral-who"><bdi>${esc(r.name)}</bdi> 抽到了</div><strong>${card}</strong><div class="astral-odds">单抽概率 <b>1 / ${Math.round(1/r.chance).toLocaleString('zh-CN')}</b></div></div></section></li>`;
}
const roomFlashed=new Set();
function receiveSuperHits(rows){
  const board=cloud.board;
  if(board){
    board.roomNovas=[...new Map(rows.filter(r=>r.chance>0&&r.chance<=1e-8&&r.ts>=Date.now()-86400000).map(r=>[r.owner+':'+r.event,r])).values()];
    if(chatActive()&&chatState!==null)renderChat(chatMessages);
  }
  for(const r of rows.slice().reverse()){
    const key=r.owner+':'+r.event;
    if(r.chance>1e-8 || pureMode || r.ts<novaResumeAt || r.ts<Date.now()-90000 || novaSeen.has(key)) continue;
    novaSeen.add(key);
    if(novaSeen.size>512) novaSeen.delete(novaSeen.values().next().value);
    novaQueue.push(r);
  }
  playNova();
}
function playNova(){
  if(pureMode || novaPlaying || !novaQueue.length || document.hidden) return;
  const r=novaQueue.shift(), node=document.createElement('div');
  const card=r.id==='leak'?'泄露的权重':`${esc(VARIANTS[r.v].name)}版 ${modelNameHTML(modelOrLeak(r.id))}`;
  node.className='rm-nova'; node.setAttribute('role','status');
  node.innerHTML=`<div class="nova-frame"><div class="nova-field" aria-hidden="true">${Array.from({length:38},(_,i)=>`<i style="left:${(i*37)%100}%;top:${(i*61)%100}%;animation-delay:-${i*.27}s"></i>`).join('')}</div>
  <div class="nova-print" aria-hidden="true">${cardHTML(modelOrLeak(r.id),r.v)}</div><div class="nova-copy"><div class="nova-top"><strong>超级全服播报</strong><small>1 / ${Math.round(1/r.chance).toLocaleString('zh-CN')}</small></div><div class="nova-player"><bdi>${esc(r.name)}</bdi> 抽到了</div><div class="nova-card">${card}</div></div><div class="nova-time"></div></div>`;
  document.body.append(node);
  if(node.showPopover){node.popover='manual';try{node.showPopover()}catch{node.removeAttribute('popover')}}
  novaPlaying=true;
  novaTimer=setTimeout(()=>{node.remove();novaPlaying=false;playNova()},10000);
}

let novaOnly=false;
function mountNovaTabs(){
  const list=document.getElementById('feed');
  if(!list || document.getElementById('nova-tabs')) return;
  const tabs=document.createElement('div');tabs.id='nova-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','播报类型');
  tabs.innerHTML='<button type="button" aria-pressed="true">全服播报</button><button type="button" aria-pressed="false">超级全服播报</button>';
  const heading=list.previousElementSibling?.querySelector('h3');
  if(heading?.lastChild?.nodeType===3) heading.lastChild.textContent='播报记录';
  list.before(tabs);
  Array.from(tabs.children).forEach((button,i)=>button.onclick=()=>{
    novaOnly=i===1;
    Array.from(tabs.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    renderWorld(); list.scrollTop=0;
  });
}
mountNovaTabs();

document.addEventListener('visibilitychange',playNova);
