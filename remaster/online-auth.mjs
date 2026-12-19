// The offline build still uses the shared runtime unchanged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL(name,import.meta.url),'utf8');
const entry = read('online-entry.js');
export const style = read('online-entry.css')+'\n'+read('chat-social.css')+'\n'+read('world.css')+'\n'+read('super-feed.css')+'\n'+read('ornaments.css')+'\n'+read('radio.css');
function replace(s,match,value) {
  assert(typeof match==='string' ? s.includes(match) : match.test(s),'Account source changed: '+match);
  return s.replace(match,()=>value);
}
export function markup(html) {
  const icon = path => `<svg class="world-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
  html=replace(html, /<h2 class="view-title" id="h-world">全服<\/h2>\s*<p class="view-sub">.*?<\/p>/,
    `<h2 class="view-title" id="h-world">${icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20')}全服</h2>`);
  for(const [label,path] of Object.entries({
    我的实验室:'M9 3h6m-5 0v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8',
    全服奇点进度:'M3 19V5m0 14h18M6 14l5-5 4 3 6-8m-5 0h5v5',
    排行榜:'M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 2v6m-4 1h8',
    全服播报:'M3 9h5l11-5v16L8 15H3ZM8 9v6m-3 0 2 6h3l-2-6'
  })) html=replace(html,`<h3>${label}</h3>`,`<h3>${icon(path)}${label}</h3>`);
  html=replace(html,'<div class="panel world-prog">',`<div class="panel world-prog">
    <svg class="world-orbit" aria-hidden="true" viewBox="0 0 240 160" fill="none" stroke="currentColor">
      <g transform="translate(136 88) rotate(-26)"><circle r="65"/><circle r="78" stroke-dasharray="2 6"/>
      <ellipse rx="65" ry="21"/><ellipse rx="65" ry="46"/><ellipse rx="25" ry="65"/><ellipse rx="49" ry="65"/>
      <ellipse rx="115" ry="31"/><circle cx="93" cy="-18" r="4" fill="currentColor"/></g></svg>`);
  html=replace(html,'含变体的单抽概率 ≤ 1/100,000','最近 30 条');
  html=replace(html,'<h1 class="view-title" id="chatTitle">全服聊天室</h1>',`${read('radio-night.svg')}<div class="room-heading"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="3" fill="currentColor"/><path d="M14 13a9 9 0 0 0 0 14m12-14a9 9 0 0 1 0 14M10 8a15 15 0 0 0 0 24M30 8a15 15 0 0 1 0 24"/></svg><div><h1 class="view-title" id="chatTitle">全服聊天室</h1><small>双击头像，戳一戳对方</small></div></div><button type="button" class="btn" id="roomShow" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10v10h14V10M12 15V3m-5 5 5-5 5 5"/></svg>互动</button>`);
  html=replace(html,/<button [^>]*id="debugGuardRelease"[^>]*>.*?<\/button>/,'');
  html=html.replace('你是要开挂吗？','账号已锁定').replace('检测到调试暂停，抽卡已锁定。此提示不是封号。','检测到调试工具，游戏已暂停。这不是封号。');
  html=replace(html,'class="intro" id="intro"','class="intro" id="intro" inert');
  html=replace(html,'<div class="shell">','<div class="shell" inert>');
  html=replace(html,/<button [^>]*id="accountRegister"[^>]*>.*?<\/button>/,'');
  html=replace(html,'hidden>返回游客档','hidden>退出登录');
  html=replace(html,/<button [^>]*id="accountGuest"[^>]*>.*?<\/button>/,'');
  html=replace(html,/<header><h2 id="accountDialogTitle".*?<\/header>/,
    '<header><div><div class="entry-brand"><svg viewBox="0 0 120 120" aria-hidden="true"></svg>算力祈愿 · 在线版</div><h2 id="accountDialogTitle"></h2></div></header>');
  html=replace(html,/<div id="accountRecent".*?<\/div><\/div>/,'');
  return replace(html,'<button type="submit" class="btn" id="accountSubmit"></button>',
    '<button type="submit" class="btn" id="accountSubmit"></button><button type="button" class="btn ghost" id="entryMode"></button><button type="button" class="btn ghost" id="entryRetry" hidden>重试连接</button>');
}
export function authScript(k,s) {
  const edit=(a,b)=>{s=replace(s,a,b)};
  if(k==='core/state') edit("const SAVE_KEY = 'frontier-pull-remaster-save-v2';","const SAVE_KEY = FRONTIER_APP_NAMESPACE + ':save';");
  if(k==='ui/community') {
    edit('const charge = packetCharge(f.kind.value,balance,cost);',`if (packetAccess.free) { debit.textContent = '管理员发放 · 总额 ' + formatPacketAmount(base) + ' ' + kind + ' · 不扣本金和手续费'; return; }
  const charge = packetCharge(f.kind.value,balance,cost);`);
    edit('if (balanceOverLimit(cloud.uid))', 'if (!packetAccess.free && balanceOverLimit(cloud.uid))');
    edit('const quote = packetQuote(f);',`if (!packetAccess.free) {
      const uid = cloud.uid;
      communitySending = true; renderPacketDebit();
      try { if (!await beforeAccountAck() || uid!==cloud.uid || !communityComposer.open) { status.textContent='云档未同步，请稍后再试。'; return; } }
      finally { communitySending=false; renderPacketDebit(); }
    }
    const quote = packetQuote(f);`);
    edit('balance<quote.cost','(!packetAccess.free && balance<quote.cost)');
    edit('const charge = packetCharge(f.kind.value,balance,quote.cost);','const charge = packetAccess.free ? 0 : packetCharge(f.kind.value,balance,quote.cost);');
    edit('if (charge===null)', 'if (!packetAccess.free && charge!==quote.cost)');
    edit('const result = unwrap(await b.client.rpc(\'frontier_send_packet\',debit.payload));',`if (debit.cost && !await syncAccount(true)) throw Error('等待扣款同步');
    if (cloud.uid!==debit.uid) return null;
    const result = unwrap(await b.client.rpc('frontier_send_packet',debit.payload));`);
  }
  if(k==='ui/router') edit(/pureMode\s*=\s*enabled;/, 'pureMode = enabled; resetNovaMode(enabled);');
  if(k==='ui/chat') {
    edit('moderation.adminId,cloud.uid,messages]', 'moderation.adminId,cloud.uid,messages,cloud.board?.roomNovas]');
    edit('chatList.innerHTML = messages.map(m => {', 'chatList.innerHTML = novaTimeline(messages,cloud.board?.roomNovas).map(m => { if(m.novaHit)return novaRoomRow(m.novaHit);');
    edit('</button>\' : packet.mine ?', '</button>\' : \'\'}${packet.mine ?');
    edit('return `<li data-event=',"if(m.social?.kind==='poke')return roomPokeRow(m,when,isAdmin); return `<li data-event=");
    edit('<li data-event=',`<li class="${'${m.player_id===cloud.uid?"room-mine":""}'}" data-event=`);
    edit('${quote}${m.has_image', '${quote}${m.social ? chatSocialHTML(m) : m.has_image');
    edit('const messages = unwrap(reply);',`const messages = unwrap(reply);
    if (['poke','share_card','share_stats','duel','fortune','cheer'].includes(action) && !messages.some(m=>m.id===args.p_id && m.social)) throw Error('SOCIAL_NOT_READY');`);
    edit('function leaveChatView() {','function leaveChatView() { facePicker.close(); dmClose(); roomDialog.close(); roomTap=null;');
    edit('chat-avatar chat-avatar-model','chat-avatar chat-avatar-model plate-${model.id}');
    edit('${sharedArt(model)}','');
    edit('${gift}</div></li>', '${gift}${faceStrip(m,m.player_id===cloud.uid)}</div></li>');
    edit('${chatAvatar(m)}','${ornFrame(m.outfit?.frame,chatAvatar(m))}');
    edit('<p>${esc(m.body)}</p>','${ornBubble(m.outfit?.bubble,faceText(m.body))}');
    edit('data-act="mention"','data-direct>私聊</button><button type="button" class="btn ghost small" data-act="mention"');
    return s+'\n'+read('direct.js')+'\n'+read('chat-social.js')+'\n'+read('ornaments.js')+'\n'+read('reactions.js');
  }
  if(k==='ui/moderation'){
    edit('<details class="admin-progress"><summary>云档等级', '<details class="admin-progress"><summary>下一抽与个人属性</summary><div id="drawLab"></div></details><details class="admin-progress"><summary>云档等级');
    edit("mountAdminProgress($('#adminProgress'),id,current);", "mountAdminProgress($('#adminProgress'),id,current); mountDrawLab($('#drawLab'),id,current);");
    s+='\n'+read('draw-lab.js');
    edit('${adminTitlePanelHTML()}', '<button type="button" class="btn orn-admin-entry" data-orn-admin="all">定制发放 · 头像框与聊天气泡</button>${adminTitlePanelHTML()}');
    edit('<div id="adminPlayerControls"','<button type="button" class="btn orn-admin-entry" data-orn-admin="player">为该玩家定制头像框与气泡</button><div id="adminPlayerControls"');
    return s+`
 document.addEventListener('click',e=>{const entry=e.target.closest('[data-orn-admin]');if(!entry||!canOpenAdminPanel())return;const single=entry.dataset.ornAdmin==='player';if(single&&!adminTarget)return;openOrnStudio(true,single?adminTarget:'',single?adminTargetName:'')});
`;
  }
  if(k==='services/debug-guard') return s.match(/function tampermonkeyPageSignal\(\)[\s\S]*?(?=function scanPageTools)/)[0]+read('online-guard.js');
  if(k==='services/cloud') edit('num(d.dex, 4000)','num(d.dex, MODELS.length*VARIANTS.length)');
  if(k==='services/save') edit('...state,cards,lastSave:stamp','...state,cards,lastSave:stamp,baseTps:rankingYield(),basePower:playerDoc().power');
  if(k==='services/moderation') {
    edit('applyModerationStatus(data);', 'applyModerationStatus(data); observeTicket(uid,data);');
    edit("const reply = await b.client.rpc('frontier_session');", "const reply = await b.client.rpc('frontier_session'); if(reply.error?.message==='FRONTIER_DEBUG_LOCK') void refreshAccountGuard();");
    edit('// A status poll started',"if(action==='reset'){account.revision=data.revision;account.retry=null;}\n  // A status poll started");
  }
  if(k==='services/accounts') {
    edit('if (account.flight) {', 'if (labEditing) return false; if (account.flight) {');
    edit(/=> unwrap\(await client\.rpc\('frontier_account'.*?;/,"=> {const result=unwrap(await client.rpc('frontier_account',{p_action,...args})); if(result?.blocked) throw Error(result.blocked); return result;};");
    edit('async function syncAccount(force = false) {','async function syncAccount(force = false) { if(debugGuardBlocksPlay()) return false;');
    edit('function accountFault(error) {',"function accountFault(error) { if(error?.message==='FRONTIER_DEBUG_LOCK') return void refreshAccountGuard();");
    edit(/  const cached = user\.id === lsGet\(ACCOUNT_KEY\)[\s\S]*?(?=  if \(readRegistration\(\))/, '');
    edit(/async function restoreLocalAccountSave[\s\S]*?(?=async function accountIdentity)/,'');
    edit(/const GUEST_SESSION_KEY = .*;/,'');
    edit('pending:!!WORLD_CONFIG && !!lsGet(ACCOUNT_KEY)','pending:true');
    edit('const accountPaused = () => account.pending','const accountPaused = () => debugGuardBlocksPlay() || !account.uid || account.pending');
    edit(/function startAccount\(b\)[\s\S]*?(?=async function usernameAuth)/,'');
    edit(/async function usernameAuth[\s\S]*?(?=function readRegistration)/,'');
    edit('async function signInUsername(client,username,password,expectedId) {',
      "async function signInUsername(client,username,password,register) {");
    edit("const session = await usernameAuth('login',username,password);",
      "const session = await entryRequest({action:register?'register':'login',username,password});");
    edit('if (!session.uid || (expectedId && session.uid !== expectedId))',
      'if (!session.uid || !session.access_token || !session.refresh_token)');
    edit(/function readRegistration\(\)[\s\S]*?(?=function recentAccountNames)/,'');
    edit(/function readGuestSession\(\)[\s\S]*?(?=async function accountSnapshotDigest)/,'');
    edit(/  if \(readRegistration\(\).*?;\r?\n/,'');
    edit(/async function accountIdentity\(session\)[\s\S]*?(?=async function syncAccount)/,'');
    edit(/function reconnectAccountBoard[\s\S]*?(?=async function flushOutgoingAccount)/,'');
    edit(/function accountStagingClient[\s\S]*?(?=async function signInUsername)/,'');
    edit(/async function loginAccount[\s\S]*/,'');
  }
  if(k==='ui/accounts') return entry;
  if(k==='services/save') edit('function saveLocal(requireStorage = false, drawCheckpoint = false) {',
    "function saveLocal(requireStorage = false, drawCheckpoint = false) {\n  if (debugGuardBlocksPlay() || !account.uid || account.pending || account.blocked) return '';");
  if(k==='core/draw-limit') edit('const LOCAL_MANUAL_DRAW_LIMIT = 100;', 'const LOCAL_MANUAL_DRAW_LIMIT = 1;');
  if(k==='core/state') edit('itemReceipts: []',"drawReceipt:'', itemReceipts: []");
  if(k==='core/draw') {
    s+='\n'+read('draw-ticket.js');
    edit('const ticket = Math.random();',`const selected = i===0 && takeLabTicket(p,table,normalChance,up,focus);
    const ticket = selected ? leak : Math.random();`);
    edit('const specialHit = fixedHit ??','const specialHit = selected || fixedHit ||');
    edit('pickModel(t, up, focus), v = rollVariant(variants)','pickModel(t, up, focus), v = selected ? selected.variant : rollVariant(variants)');
    edit('const hitProb = sequenceHit ?', 'const hitProb = selected ? selected.hit*variants[v] : sequenceHit ?');
  }
  if(k==='core/bulk-draw') {
    edit('viaPity = false) {','viaPity = false, variant = null) {');
    edit('distributeDraws(n,variants,(v,k) => {','const addVariant = (v,k) => {');
    edit('isNew = false;\n    });',`isNew = false;
    };
    if(variant===null) distributeDraws(n,variants,addVariant); else addVariant(variant,n);`);
    edit('distributeDraws(eligible,weights,',`const selected=takeLabTicket(p,table,normalChance,S.upLab,upChance());
  if(selected) model(1,selected.model,selected.chance,selected.hit,clone,false,false,selected.variant);
  distributeDraws(eligible-(selected?1:0),weights,`);
    edit('while (hits.length < 8 && rareCount)',`if(selected && rare[0]?.r===res[0]) { hits.push(res[0]); rare[0].n--; rareCount--; }
  while (hits.length < 8 && rareCount)`);
  }
  if(k==='ui/reveal') {
    edit('let nextManualLimitNotice = 0;', '');
    edit(/  if \(!auto && localDrawWait\(at\) > 0\) \{[\s\S]*?\n  \}/, '  if (!auto && localDrawWait(at) > 0) return false;');
  }
  if(k==='ui/reveal') edit('p <= 1e-5','p <= 1e-6');
  if(k==='ui/world') s=s.replace('cloud.board ? cloud.board.feed :','cloud.board ? (novaOnly ? cloud.board.novaFeed : cloud.board.feed) :').replace('sharedArt(m)}</span><span>${labLink(r.owner','sharedArt(m,r.v)}</span><span>${labLink(r.owner').replace("'还没有单抽概率低至十万分之一的记录。'", "(novaOnly?'暂时还没有超级全服播报。':'暂时还没有全服播报。')").replaceAll('十万分之一','百万分之一').replace('class="feed-row"',`class="feed-row \${r.chance<=1e-8?'super-row':''}"`);
  if(k==='services/leaderboard') {
    s+='\n'+read('super-feed.js').replaceAll('\r','');
    edit("viewing && can('feed') && now - b.feedAt > BOARD_REFRESH_MS", "can('feed') && (viewing ? !b.feed || now - (b.worldFeedAt || 0) > BOARD_REFRESH_MS : now - b.feedAt > BOARD_REFRESH_MS)");
    edit(/const hits = unwrap\(await b\.client\.from\('leaderboard_hits'\)[\s\S]*?b\.feedAt = Date\.now\(\);/, `const fetchHits=async (threshold,limit)=>{
        const rows=unwrap(await b.client.from('leaderboard_hits').select('player_id,event_id,name,pack,model,variant,chance,drawn_at')
          .gt('chance',0).lte('chance',threshold).order('drawn_at',{ascending:false}).order('event_id',{ascending:false}).limit(limit));
        return rows.map(r=>({owner:r.player_id,event:r.event_id,name:r.name,pack:r.pack,id:r.model,v:r.variant,chance:r.chance,ts:r.drawn_at})).filter(validWorldHit);
      };
      if(viewing){
        const [all,rare]=await Promise.all([fetchHits(1e-6,30),fetchHits(1e-8,30)]);
        b.feed=all;b.novaFeed=rare;b.worldFeedAt=Date.now();receiveSuperHits(rare);
      }else{
        receiveSuperHits(await fetchHits(1e-8,30));
      }
      b.feedAt=Date.now();`);
    edit('`frontier:outbox:${config.url}`','`${FRONTIER_APP_NAMESPACE}:outbox:${config.url}`');
    edit("b.client.from('leaderboard_players').upsert(row, {onConflict:'player_id'})", "b.client.rpc('frontier_score',{p_row:row})");
    edit("b.client.from('leaderboard_hits').upsert(batch.map", "b.client.rpc('frontier_hits',{p_rows:batch.map");
    edit("})), {onConflict: 'player_id,event_id', ignoreDuplicates: true}));", "}))}));");
    edit('void syncInventorySnapshot(b,uid);','');
    edit(/async function syncInventorySnapshot[\s\S]*?(?=function drawnTitleFlags)/,'');
    edit('if (gateway) window.addEventListener', 'return true;\n}\nfunction startAuthenticatedBoard() {\n  const {gateway} = cloud.board;\n  if (gateway) window.addEventListener');
    edit('cloud.board.client.auth.onAuthStateChange((_event, session) => bindAdminCardIdentity(session?.user?.id));',
      "cloud.board.client.auth.onAuthStateChange((_event, session) => {\n    if (account.working || account.blocked) return;\n    if (!sameAccount(session)) return accountLock('登录状态已变更，请重新登录。');\n    bindAdminCardIdentity(session.user.id);\n  });");
    edit('startAccount(cloud.board);','');
    edit('b.checkAccount();','');
    edit(/  let session = unwrap\(await b.client.auth.getSession\(\)\).session;[\s\S]*?if \(!await accountIdentity\(session\)\) return null;/,
      "  const {session} = unwrap(await b.client.auth.getSession());\n  if (!sameAccount(session)) { accountLock('登录已过期，请重新登录。'); return null; }");
    edit(/const b = cloud\.board, now = Date\.now\(\);\s+persistHits\(b\);/,
      'if (!simulationReady || !account.uid || account.pending) return;\n  const b = cloud.board, now = Date.now();\n  persistHits(b);');
  }
  if(k==='ui/router') edit('function showView(v) {','function showView(v) {\n  if (accountPaused()) return;');
  if(k==='core/auto-pull') {
    edit('const BACKGROUND_DRAW_WINDOW = 60;', 'const BACKGROUND_DRAW_WINDOW = 3600;');
  }
  if(k==='runtime') {
    edit('setInterval(tick, 100);', 'startSimulationPulse();');
    edit('const liveGPU = !frozen && dt <= (background ? 90 : 60);', 'const liveGPU = background || (frozen ? true : dt <= 60);');
    edit('if (dt > (background && !frozen ? 90 : 60)) {', 'if (!liveGPU) {');
    edit('simulationFrozen = true; resetAutoPull();', 'simulationFrozen = true;');
    edit('advanceSimulation(now, dt, elapsed, background, frozen);', `if ((background || frozen) && dt > 1) {
    // Bound the cost of resuming a long-suspended renderer. Never replay network ticks.
    const steps = Math.min(240,Math.ceil(dt));
    for (let i=1;i<=steps;i++) {
      if (moderation.level===2 || account.working || account.blocked || debugGuardBlocksPlay()) break;
      const lag=(steps-i)*dt*1000/steps;
      advanceSimulation(now-lag,dt/steps,elapsed-lag,true,false);
    }
  } else advanceSimulation(now,dt,elapsed,background,frozen);`);
    s=read('background-pulse.js')+'\n'+s;
    edit('if (moderation.level === 2 || account.working', 'if (debugGuardBlocksPlay() || moderation.level === 2 || account.working');
    edit(/function init\(offlineSave = null\) \{[\s\S]*?(?=  applyTheme\(\);)/,
      'function init() {\n  if (accountPaused() || simulationReady) return;\n  initAdminCard();\n  $(".shell").inert = moderation.booting;\n');
    edit('  initCloud();','  startAuthenticatedBoard();');
    edit(/if \(saveVaultManagesLocal\(\)\) \{\s*\/\/ Never start[\s\S]*$/,'void bootAccount();');
  }
  return s;
}

