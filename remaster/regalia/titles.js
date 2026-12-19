function mountRegalia(host,preview=false){
 const modal=document.createElement('dialog');modal.className='rg-hall';modal.setAttribute('aria-label','称号图鉴');
 modal.innerHTML=`<div class="rg-head"><h2>称号图鉴</h2><span></span><button type="button" aria-label="关闭">×</button></div>
 <div class="rg-scroll"><div class="rg-scene"></div><div class="rg-actions"><div class="rg-trial"></div><button type="button" class="rg-play">▷ 重播</button><button type="button" class="rg-wear" hidden>佩戴</button></div>
 <div class="rg-tabs">${['全部','产出','战力','抽卡','评分'].map(g=>`<button type="button" data-group="${g}">${g}</button>`).join('')}<button type="button" class="rg-display" aria-pressed="false">看铭牌</button></div>
 <div class="rg-grid">${regalia.map(t=>`<button type="button" class="rg-tile ${t.style}" data-id="${t.id}"><span class="rg-art"></span><strong>${t.name}</strong><small>${t.group} · ${t.goal}</small><i></i><span class="rg-mounted" aria-hidden="true">${regaliaBadge(t)}</span></button>`).join('')}</div>
 <div class="rg-note" role="status"></div></div>`;
 document.body.append(modal);
 const el=q=>modal.querySelector(q),scene=el('.rg-scene'),wear=el('.rg-wear'),scroller=el('.rg-scroll');
 let current=regalia[10],filter='全部',pending=null,last=null;
 function inventory(){return preview||!titleAccount||titleAccount!==cloud.uid?null:titleList;}
 function refresh(){
   if(!modal.open)return;
   const list=inventory(),saving=!preview&&titleSaving,status=preview?'':ownTitleStatus.textContent;
   if(last&&last.list===list&&last.current===current&&last.filter===filter&&last.saving===saving&&last.status===status)return;
   last={list,current,filter,saving,status};
   const owned=t=>list?.find(a=>a.name===t.name),item=owned(current);
   el('.rg-head span').textContent=list?`已获得 ${regalia.filter(owned).length} / 11`:'全系预览 · 11 枚';
   for(const b of modal.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',b.dataset.group===filter);
   for(const b of modal.querySelectorAll('[data-id]')){
     const t=regalia[b.dataset.id],a=owned(t);
     b.hidden=filter!=='全部'&&t.group!==filter;
     b.setAttribute('aria-pressed',t===current);
     b.querySelector('i').textContent=a?.equipped?'佩戴中':a?'已获得':'';
   }
   wear.hidden=!item;wear.disabled=!!item&&(titleSaving||item.equipped);wear.textContent=item?.equipped?'佩戴中':item&&titleSaving?'更换中':'佩戴';
   el('.rg-note').textContent=status;
 }
 function select(t,unlocked=false){
   current=t;
   scene.innerHTML=`<div class="rg-stage ${t.style}"><div class="rg-art"></div><div class="rg-orbit"></div><div class="rg-flash"></div><div class="rg-copy"><small>${unlocked?'新称号解锁　':''}${t.group} · ${t.goal}</small><strong>${t.name}</strong><svg aria-hidden="true" class="rg-divider" viewBox="0 0 300 14"><path d="M0 7H130L136 4H141M159 4H164L170 7H300M50 10H128L134 7H141M159 7H166L172 10H250" fill="none" stroke="currentColor" stroke-width=".7"/><path d="M143 7 150 1 157 7 150 13Z M147 7 150 10 153 7 150 4Z" fill="currentColor" fill-rule="evenodd"/></svg><span>${t.lore}</span></div></div>`;
   el('.rg-trial').innerHTML=regaliaBadge(t);refresh();scroller.scrollTop=0;
 }
 function open(){
   const chosen=pending||regalia.find(t=>inventory()?.some(a=>a.equipped&&a.name===t.name))||current;
   filter='全部';last=null;modal.showModal();select(chosen,!!pending);pending=null;host.textContent='称号图鉴';
 }
 host.addEventListener('click',open);
 el('.rg-head button').onclick=()=>modal.close();
 modal.addEventListener('close',()=>{scene.replaceChildren();if(pending)host.textContent='新称号 · '+pending.name;});
 modal.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.id!==undefined)select(regalia[b.dataset.id]);
   if(b.dataset.group){filter=b.dataset.group;if(filter!=='全部'&&current.group!==filter)select(regalia.find(t=>t.group===filter));else refresh();}
   if(b.classList.contains('rg-display')){
     const compact=el('.rg-grid').classList.toggle('rg-plates');
     b.setAttribute('aria-pressed',String(compact));b.textContent=compact?'看原画':'看铭牌';
   }
   if(b.classList.contains('rg-play'))select(current);
 });
 wear.onclick=async()=>{
   const item=inventory()?.find(a=>a.name===current.name);
   if(!item||item.equipped||titleSaving)return;
   ownTitleChoice.value=item.id;if(ownTitleChoice.value!==String(item.id))return;
   const saving=ownTitleChoice.onchange();refresh();await saving;refresh();
 };
 if(preview)open();
 return {refresh,reset(){last=null;pending=null;host.textContent='称号图鉴';refresh();},notify(t){
   if(!t)return;
   if(modal.open){filter='全部';select(t,true);}else{pending=t;host.textContent='新称号 · '+t.name;}
 }};
}
