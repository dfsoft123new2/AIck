const dmActs={dice:['⚄','比点数'],rps:['✌','随机猜拳'],luck:['✦','欧气对决'],high:['🙌','击掌'],poke:['☞','戳一戳'],hug:['🫂','抱一抱'],tea:['🧋','请奶茶'],star:['🌠','送欧气'],flower:['💐','送花'],fortune:['✧','抽星签'],coin:['◐','抛硬币']};
function dmPlayHTML(m){
 const p=m.play;if(!p||!Object.hasOwn(dmActs,p.kind))return faceText(m.body);
 const [icon,title]=dmActs[p.kind];let detail=esc(m.body),button='';
 if(p.pending){detail=m.mine?'等待对方回应':detail;if(!m.mine)button=`<button type="button" data-accept="${esc(m.id)}">${p.kind==='high'?'击掌回应':'立即应战'} ›</button>`}
 else if(p.done)detail='已回应 · 结果见下方';
 else if(p.ref&&p.kind!=='high'){
 const [x,y]=m.mine?[p.b,p.a]:[p.a,p.b],hand=n=>p.kind==='rps'?['','石头','剪刀','布'][n]:p.kind==='luck'?n+' 分':n+' 点';
 const win=p.kind==='rps'?(y-x+3)%3===1:x>y;
 detail=`你 ${hand(x)}　对方 ${hand(y)}<br><b>${x===y?'平局':win?'你赢了！':'对方胜出'}</b>`;
 }
 if(!p.pending&&!p.done&&(!m.mine||p.ref))button=`<button type="button" data-play="${p.kind}">${p.ref?'再来一次':'回送同款'} ›</button>`;
 return `<span class="dm-play"><b>${icon}　${title}</b><span>${detail}</span>${button}</span>`;
}
const dmBox=document.createElement('dialog'),dmButton=document.createElement('button');
dmBox.id='dm-box';dmBox.setAttribute('aria-label','私信');document.body.append(dmBox);
dmButton.type='button';dmButton.className='btn ghost small';dmButton.textContent='私信';$('#roomShow').before(dmButton);
let dmSeq=0,dmOwner=null,dmRefresh=null,dmBusy=false,dmNext=0;
async function dmRPC(op,args={}){return unwrap(await communityClient().rpc('frontier_direct',{p_op:op,...args}))}
function dmClose(){if(dmBox.open)facePicker.close();dmSeq++;dmRefresh=null;dmBox.close();dmBox.replaceChildren();dmOwner=null;dmNext=0;dmButton.textContent='私信'}
dmBox.oncancel=e=>{e.preventDefault();dmClose()};
function dmOpen(peer='',name=''){
 const seq=++dmSeq,uid=dmOwner=cloud.uid,live=()=>seq===dmSeq&&uid===cloud.uid&&dmBox.open;
 dmBusy=false;dmBox.innerHTML=`<header><button type="button" class="btn ghost small">${peer?'‹ 收件箱':'刷新'}</button><strong>${peer?esc(name):'私信箱'}</strong><button type="button" class="btn ghost small" aria-label="关闭私信">×</button></header><section>正在读取…</section><small role="status"></small>${peer?`<footer><aside hidden><small>双人挑战 · 随机结算，不影响游戏收益</small><nav>${Object.entries(dmActs).map(([k,[i,t]],n)=>`${n===4?'</nav><small>轻互动</small><nav>':''}<button type="button" data-play="${k}">${i} ${t}</button>`).join('')}</nav></aside><div><button type="button" aria-expanded="false" data-toggle>✦ 互动</button><button type="button">恭喜出货！</button><button type="button">接好运 ✦</button><button type="button">谢谢你！</button><button type="button" disabled>屏蔽</button></div><form><input class="input" required autocomplete="off" maxlength="300" aria-label="私信内容" placeholder="仅发送给对方"><button class="btn" disabled>发送</button></form></footer>`:''}`;
 if(peer){const emoji=document.createElement('button');emoji.type='button';emoji.className='dm-emoji';emoji.textContent='☺';emoji.setAttribute('aria-label','发送表情');emoji.onclick=()=>composeFaces(dmBox.querySelector('input'));dmBox.querySelector('[data-toggle]').before(emoji)}
 if(!dmBox.open)dmBox.showModal();const [back,close]=dmBox.querySelectorAll('header button'),list=dmBox.querySelector('section'),note=dmBox.querySelector('small'),input=dmBox.querySelector('input'),send=dmBox.querySelector('form button'),block=dmBox.querySelector('footer div button:last-child');
 back.onclick=()=>dmOpen();close.onclick=dmClose;let last='',blocked=false;
 async function load(op=peer?'read':'inbox',ref=null){
 const play=op.startsWith('play:');
 if(!live()||dmBusy)return;dmBusy=true;const text=input?.value.trim();
 try{const data=await dmRPC(op,{p_peer:peer||null,...(op==='send'||play?{p_id:newEventId(),p_text:play?ref:text}:{})});if(!live())return;
 if(!peer){const recent=new Map();for(const m of [...chatMessages].reverse())if(m.player_id!==uid&&!recent.has(m.player_id))recent.set(m.player_id,{peer:m.player_id,name:m.name});for(const row of data)recent.delete(row.peer);
 list.replaceChildren();for(const row of [...data,...recent.values()]){const b=document.createElement('button');b.type='button';b.innerHTML=`<bdi>${esc(row.name)}</bdi><small>${row.blocked?'已屏蔽':row.unread?row.unread+' 条未读':row.stamp?'继续聊天':'发起私聊'} ›</small>`;b.onclick=()=>dmOpen(row.peer,row.name);list.append(b)}if(!list.children.length)list.textContent='还没有私信。可从公屏玩家的消息旁发起私聊。';note.textContent='历史会话与最近发言的玩家';dmButton.textContent=data.some(r=>r.unread)?'私信 ●':'私信';return}
 if(play)toggleMenu(false);if(op==='send'&&input.value.trim()===text)input.value='';blocked=data.blocked;block.disabled=false;block.textContent=blocked?'解除屏蔽':'屏蔽';send.disabled=input.disabled=blocked;
 if(op!=='read'||!last)note.textContent=blocked?'已屏蔽，双方无法互发私信。':'显示最近 60 条私信';
 const key=JSON.stringify(data.messages);if(key!==last){const bottom=!last||op==='send'||play||list.scrollHeight-list.scrollTop-list.clientHeight<45;last=key;list.innerHTML=data.messages.map(m=>`<article class="${m.mine?'mine':''}"><time>${new Date(m.stamp).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</time><div>${dmPlayHTML(m)}</div>${faceStrip(m,m.mine,true)}</article>`).join('')||'打个招呼吧，消息不会出现在公屏。';if(bottom)list.scrollTop=list.scrollHeight}
 }catch(err){if(live()){if(!last)list.textContent='暂时无法读取私信';note.textContent=({DM_DONE:'这条邀请已回应或失效。',DM_OP:'请先更新私信互动 SQL。',DM_FAST:'请间隔两秒再发送。',DM_BLOCK:'当前无法向对方发私信。',MUTED:'禁言期间无法发送私信。',DM_TARGET:'找不到此玩家。'})[err.message]||'操作失败，请检查连接及私信数据库更新。'}}finally{if(live())dmBusy=false}}
 const menu=dmBox.querySelector('aside'),toggle=dmBox.querySelector('[data-toggle]');
 function toggleMenu(show){menu.hidden=!show;toggle.setAttribute('aria-expanded',String(show));if(show)list.scrollTop=list.scrollHeight}
 dmBox.onclick=e=>{const b=e.target.closest('[data-play],[data-accept]');if(!peer||!b)return;if(blocked||send.disabled||dmBusy){note.textContent=blocked?'请先解除屏蔽。':'正在同步，请稍后再试。';return}void load('play:'+(b.dataset.play||'accept'),b.dataset.accept||null)};
 if(peer){toggle.onclick=()=>toggleMenu(menu.hidden);for(const b of dmBox.querySelectorAll('footer div button:not(:last-child):not([data-toggle]):not(.dm-emoji)'))b.onclick=()=>{input.value=b.textContent;input.focus()};block.onclick=()=>load(blocked?'unblock':'block');dmBox.querySelector('form').onsubmit=e=>{e.preventDefault();if(input.value.trim()&&!blocked)void load('send')};}
 dmRefresh=peer?load:null;void load();
}
dmButton.onclick=()=>dmOpen();chatList.addEventListener('click',e=>{const b=e.target.closest('[data-direct]');if(!b)return;const m=chatMessages.find(x=>x.id===b.closest('[data-event]')?.dataset.event);if(m&&m.player_id!==cloud.uid)dmOpen(m.player_id,m.name)});
setInterval(async()=>{if(dmBox.open&&(!chatActive()||dmOwner!==cloud.uid))dmClose();if(!chatActive()||!cloud.uid)return;if(dmBox.open){if(dmRefresh&&!dmBox.querySelector('input')?.value)void dmRefresh();return}if(Date.now()<dmNext)return;dmNext=Date.now()+20000;const uid=cloud.uid;try{const unread=await dmRPC('badge');if(uid===cloud.uid&&!dmBox.open)dmButton.textContent=unread?'私信 ●':'私信'}catch{dmNext=Date.now()+60000}},5000);
