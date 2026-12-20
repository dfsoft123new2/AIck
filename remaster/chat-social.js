const roomStats={tps:'Token 秒产',power:'战力',pulls:'总抽卡数',online_seconds:'在线时长',lifetime:'累计 Token',rating:'评分',dex:'图鉴',stage:'评测关卡',achievements:'成就数'};
Object.assign(chatErrors,{PLAY_RATE:'每 15 秒可发起一次小游戏或祝福。',MUTED:'禁言期间不能发言。',CHAT_RATE_LIMIT:'发得太快，请稍后再试。',POKE_RATE:'每 6 秒可以戳一次。',POKE_TARGET:'这条消息已失效。',SOCIAL_NOT_READY:'请管理员先更新聊天室数据库。',INVALID_SHARE:'请选择有效的展示内容。',NO_STATS:'还没有云端数据，请同步后再试。',NO_CARD:'云端尚未记录这张卡，请同步后再试。'});
const roomDialog=document.createElement('dialog');
roomDialog.id='roomDialog';roomDialog.setAttribute('aria-labelledby','roomHeading');document.body.append(roomDialog);
function roomOpen(title,body){
  roomDialog.innerHTML=`<header><h2 id="roomHeading">${esc(title)}</h2><button class="x-btn" aria-label="关闭">×</button></header>${body}`;
  roomDialog.querySelector('.x-btn').onclick=()=>roomDialog.close();
  roomDialog.showModal();
}
function roomValue(k,n){
  if(k==='online_seconds')return `${Math.floor(n/3600)}时 ${Math.floor(n%3600/60)}分 ${n%60}秒`;
  return fmt(n);
}
function roomPokeRow(m,when,admin){
  const a=m.social, hit=a.target===cloud.uid;
  const person=(id,name)=>`<button type="button" class="lab-link" data-player="${esc(id)}" aria-haspopup="dialog" title="${esc(name)}"><bdi>${id===cloud.uid?'你':esc(name)}</bdi></button>`;
  return `<li class="poke-line" data-event="${esc(m.id)}"><div class="room-poke${hit?' targeted':''}">${person(m.player_id,m.name)}<span class="poke-tap"><svg viewBox="0 0 28 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l5-6q3-1 2 2l-2 3h9a2 2 0 0 1 0 4h-5l-1 4q-.5 2-3 2l-6-2H3Z"/><path d="M20 7l1-4m2 6 3-2m-5 11 3 3"/></svg>戳了戳</span>${person(a.target,a.name)}</div><time datetime="${esc(m.sent_at)}">${esc(when)}</time>${admin?'<button type="button" data-act="delete" aria-label="移除消息">×</button>':''}</li>`;
}
function chatSocialHTML(m){
  const a=m.social;

  if(['duel','fortune','cheer'].includes(a.kind))return roomPlayCard(m);
  if(a.kind==='stats')return `<section class="room-report"><strong>个人数据</strong><dl>${Object.entries(a.values).map(([k,n])=>`<div><dt>${roomStats[k]}</dt><dd>${esc(roomValue(k,n))}</dd></div>`).join('')}</dl></section>`;
  const model=modelOrLeak(a.model);
  if(!model || !VARIANTS[a.variant])return `<p>${esc(m.body)}</p>`;
  return `<button type="button" class="room-print" data-room-card style="--foil:${TIER_HEX[model.t]||'var(--copper)'}"><i class="room-tile plate-${model.id}" aria-hidden="true"></i><span><small>${model.id==='leak'?'LEAK':TIERS[model.t].id} · ${esc(VARIANTS[a.variant].name)}</small><b>${esc(model.n)}</b><small>持有 × ${fmt(a.count)}　查看卡面 ›</small></span></button>`;
}
async function roomSend(action,args){
  if(chatWrite)return false;
  chatWrite=true;
  try{
    const ok=await updateChat(action,{p_id:newEventId(),...args});
    if(ok)chatList.scrollTop=chatList.scrollHeight;
    return ok;
  }finally{chatWrite=false;}
}
let roomTap=null;
chatList.addEventListener('click',e=>{
  const m=chatMessages.find(x=>x.id===e.target.closest('[data-event]')?.dataset.event);
  if(!m)return;
  if(e.target.closest('[data-room-card]')){
    const a=m.social;
    roomOpen(m.name+' 的卡牌',`<div class="room-preview">${cardHTML(modelOrLeak(a.model),a.variant,{count:a.count})}</div>`);
    return;
  }
  const avatar=e.target.closest('.chat-avatar');
  if(!avatar||m.player_id===cloud.uid){roomTap=null;return;}
  const now=performance.now();
  if(roomTap?.id===m.id && now-roomTap.time<380){
    roomTap=null;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)avatar.animate([{rotate:'0deg'},{rotate:'-14deg'},{rotate:'12deg'},{rotate:'0deg'}],320);
    void roomSend('poke',{p_reply_to:m.id});
  }else roomTap={id:m.id,time:now};
});
function roomShowCollection(){
  const owned=[];
  for(const model of MODELS)S.cards[model.id]?.forEach((count,v)=>{
    if(count>0)owned.push({model,v,count,label:`${TIERS[model.t].id} · ${model.n} · ${VARIANTS[v].name}`});
  });
  owned.sort((a,b)=>b.model.t-a.model.t||b.v-a.v);
  if(S.leaks>0)owned.unshift({model:LEAK_MODEL,v:3,count:S.leaks,label:'权重泄露'});
  roomOpen('展示到全服聊天室',`<div class="room-tabs"><button class="btn ghost" aria-pressed="true">我的卡牌</button><button class="btn ghost" aria-pressed="false">个人数据</button></div>
    <div id="roomCards"><input class="input" type="search" aria-label="搜索卡牌" placeholder="搜索模型、稀有度或变体"><select class="input" aria-label="已拥有的卡牌"></select><div class="room-preview"></div></div>
    <div id="roomFields" hidden>${Object.entries(roomStats).map(([k,label])=>`<label><input type="checkbox" value="${k}">${label}</label>`).join('')}</div>
    <p class="note" id="roomHint" role="status"></p><button class="btn" id="roomSend">发送到聊天室</button>`);
  const [cards,stats]=roomDialog.querySelectorAll('.room-tabs button'),search=$('#roomCards input'),select=$('#roomCards select'),send=$('#roomSend');
  const checks=Array.from(roomDialog.querySelectorAll('input[type=checkbox]'));
  let isStats=false;
  const selected=()=>checks.filter(c=>c.checked).map(c=>c.value);
  function update(){
    const n=selected().length;
    checks.forEach(c=>c.disabled=!c.checked&&n>=6);
    send.disabled=isStats?!n:!select.value;
    $('#roomHint').textContent=(isStats?`已选 ${n}/6 项`:'展示卡面、变体及持有数量')+' · 以最近云端同步为准';
  }
  function tab(statsMode){
    isStats=statsMode;cards.setAttribute('aria-pressed',!isStats);stats.setAttribute('aria-pressed',isStats);
    $('#roomCards').hidden=isStats;$('#roomFields').hidden=!isStats;update();
  }
  cards.onclick=()=>tab(false);stats.onclick=()=>tab(true);$('#roomFields').onchange=update;
  select.onchange=()=>{
    const item=owned[select.value];
    $('#roomCards .room-preview').innerHTML=item?cardHTML(item.model,item.v,{count:item.count}):'没有匹配的已拥有卡牌';update();
  };
  search.oninput=()=>{
    const query=search.value.trim().toLowerCase();
    select.innerHTML=owned.map((item,i)=>item.label.toLowerCase().includes(query)?`<option value="${i}">${esc(item.label)} × ${fmt(item.count)}</option>`:'').join('');select.onchange();
  };
  search.oninput();
  send.onclick=async()=>{
    if(chatWrite)return;
    send.disabled=true;
    const item=owned[select.value];
    const ok=await (isStats?roomSend('share_stats',{p_mentions:selected()}):roomSend('share_card',{p_body:item.model.id,p_mentions:[item.v]}));
    if(!send.isConnected)return;
    if(ok)roomDialog.close();else{update();$('#roomHint').textContent=chatStatus.textContent||'发送失败，请稍后重试。';}
  };
};
const roomSigns=['选一张最喜欢的卡，和大家交换收藏故事。','慢一点，下一次惊喜不需要赶路。','给上一位发言的玩家送个祝福吧。','今天适合晒出最得意的变体。','找一位对手，来一局骰子对决。','和你拥有同一张本命卡的人，也许就在这里。'];
function roomPlayCard(m){
  const a=m.social,hit=a.target===cloud.uid,who=hit?'你':esc(a.name);
  let icon='✦',title,detail,button='';
  if(a.kind==='fortune'){
    title='星签 · '+esc(a.title);detail=esc(roomSigns[a.sign-1]||'');
    button='<button type="button" data-play="fortune">我也抽签</button>';
  }else{
    if(a.kind==='duel'){
      icon=`<span aria-hidden="true">${'⚀⚁⚂⚃⚄⚅'[a.left-1]}${'⚀⚁⚂⚃⚄⚅'[a.right-1]}</span>`;
      title=`与 <bdi>${who}</bdi> 对决`;
      detail=`${Number(a.left)} : ${Number(a.right)}　${a.left===a.right?'平局':a.left>a.right?'发起方胜':'对手胜'}`;
    }else{icon='✧';title=`送给 <bdi>${who}</bdi>`;detail=esc(a.wish);}
    if(hit)button=`<button type="button" data-play="${a.kind}">${a.kind==='duel'?'再战一局':'回赠祝福'}</button>`;
  }
  return `<section class="orbit-play ${a.kind}"><i>${icon}</i><div><strong>${title}</strong><div>${detail}</div></div>${button}</section>`;
}
function roomPlayMenu(action='',target=''){
  const players=new Map();
  for(const m of [...chatMessages].reverse())if(m.player_id!==cloud.uid&&!players.has(m.player_id))players.set(m.player_id,m);
  if(!action){
    roomOpen('聊天室互动',`<div class="orbit-menu">${[['duel','⚄','骰子对决','双方各掷一枚，点数大者胜'],['fortune','✦','抽一支星签','看看星空捎来的寄语'],['cheer','✧','送祝福','把好运送给一位玩家'],['show','◈','展示收藏与数据','晒出你的卡牌或实验室记录']].map(([key,icon,title,sub])=>`<button type="button" data-game="${key}"><i>${icon}</i><span><strong>${title}</strong><small>${sub}</small></span>›</button>`).join('')}</div>`);
    for(const b of roomDialog.querySelectorAll('[data-game]'))b.onclick=()=>b.dataset.game==='show'?roomShowCollection():roomPlayMenu(b.dataset.game);
    return;
  }
  const pick=action!=='fortune';
  roomOpen({duel:'骰子对决',fortune:'抽一支星签',cheer:'送祝福'}[action],`<div class="orbit-form">${pick?`<label>最近发言的玩家<select class="input" id="orbitWho">${[...players.values()].map(m=>`<option value="${esc(m.id)}" ${target===m.player_id?'selected':''}>${esc(m.name)}</option>`).join('')||'<option value="">等待其他玩家发言</option>'}</select></label>`:''}${action==='cheer'?'<label>祝福语<select class="input" id="orbitWish"><option>祝你一抽入魂</option><option>接一束星光</option><option>祝你十连出奇迹</option></select></label>':''}<small>${action==='duel'?'服务器为双方各掷一次骰子，无需对方操作。':''}结果公开发送，仅供娱乐，不改变资源或抽卡概率。</small><div role="status"></div><footer><button class="btn ghost" type="button">返回</button><button class="btn" type="button">${{duel:'掷骰子',fortune:'抽签并分享',cheer:'送出祝福'}[action]}</button></footer></div>`);
  const [back,send]=roomDialog.querySelectorAll('.orbit-form button'),status=roomDialog.querySelector('[role=status]');
  back.onclick=()=>roomPlayMenu();send.disabled=pick&&!players.size;
  send.onclick=async()=>{
    if(chatWrite)return;
    send.disabled=back.disabled=true;status.textContent='发送中…';
    const ok=await roomSend(action,{p_reply_to:$('#orbitWho')?.value||null,p_body:$('#orbitWish')?.value||null});
    if(!send.isConnected)return;
    if(ok)roomDialog.close();else{send.disabled=back.disabled=false;status.textContent=chatStatus.textContent||'发送失败，请稍后重试。';}
  };
}
$('#roomShow').onclick=()=>roomPlayMenu();
chatList.addEventListener('click',e=>{
  const b=e.target.closest('[data-play]');if(!b)return;
  const m=chatMessages.find(x=>x.id===b.closest('[data-event]')?.dataset.event);
  if(m)roomPlayMenu(b.dataset.play,m.player_id);
});
