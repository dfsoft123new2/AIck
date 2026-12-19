/* =================== RENDER: HUD =================== */
const dirty = new Set(['pull', 'models', 'dex', 'bench', 'research', 'world', 'feats', 'prefs', 'hud']);
function markDirty(...v) { for (const x of v) dirty.add(x); }
let currentView = 'pull';
let hud;
let lastHudRender = -Infinity;
const SCIENTIFIC_MIN = 1e6;
const wholeNumberFormat = new Intl.NumberFormat('en-US');
const smallNumberFormat = new Intl.NumberFormat('en-US', {maximumSignificantDigits: 3});
function formatRemasterNumber(n) {
  if (Math.abs(n) >= SCIENTIFIC_MIN) return fmtScientific(n);
  if (Math.abs(n) < 10) return n === 0 ? '0' : smallNumberFormat.format(n);
  return wholeNumberFormat.format(Math.trunc(n));
}
// A single chip can unlock research. Keep each whole-chip change visible.
function formatGpuBalance(gpu) {
  if (!Number.isSafeInteger(gpu)) return fmt(gpu);
  if (S.set.numberFormat === 'scientific' && Math.abs(gpu) >= SCIENTIFIC_MIN) return gpu.toExponential().replace('e+', 'e');
  return wholeNumberFormat.format(gpu);
}
function renderHUD(force = false) {
  if (pureMode) return;
  const now = Date.now();
  if (!force && now - lastHudRender < 250) return;
  lastHudRender = now;
  hud ??= Object.fromEntries(['hudTokens','hudRate','hudGpu','hudMul','hudBuffs','dotFeats','dotResearch'].map(id => [id, document.getElementById(id)]));
  const balance = fmt(S.tokens);
  textIfChanged(hud.hudTokens, balance);
  hud.hudTokens.classList.toggle('long-number', balance.length > 11);
  textIfChanged(hud.hudRate, '+' + fmt(lastYield*eventMultiplier('tokens')) + '/s');
  textIfChanged(hud.hudGpu, formatGpuBalance(S.gpu));
  textIfChanged(hud.hudMul, '×' + fmtMul(globalMul()));
  renderBuffBadges(hud.hudBuffs, now);
  renderWorldEvent();
  hud.dotFeats.classList.toggle('hidden', !dailyAvail());
  const canTech = TECH.some(t => (t.max === null || S.tech[t.key] < t.max) && S.gpu >= t.cost(S.tech[t.key]));
  hud.dotResearch.classList.toggle('hidden', !canTech && S.tokens < rebirthCost());
}
function renderNews() {
  $('#newsSlot').classList.toggle('hidden', !news);
  if (!news) { setNewsTip(false); return; }
  textIfChanged($('#newsText'), newsText(news.def.title, news.lab) + ' · ' + Math.max(0, Math.ceil((news.expires - Date.now()) / 1000)) + 's');
  textIfChanged($('#newsEffect'), newsEffect(news));
  textIfChanged($('#newsTiming'), newsTiming(news.def));
}
function setNewsTip(open) {
  if (open && !news) return;
  if ($('#newsTip').hidden === !open) return;
  $('#newsTip').hidden = !open;
  $('#newsInfo').setAttribute('aria-expanded', String(open));
}
function showMulBreakdown() {
  const rows = mulParts().map(([k, v]) => `<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span>${esc(k)}</span><b class="num">×${fmtMul(v)}</b></div>`).join('');
  openModal(`<div class="modal-h"><h3>全局倍率</h3><button class="x-btn" aria-label="关闭">×</button></div>${rows}
    <div style="display:flex;justify-content:space-between;padding:10px 0 0;font-weight:700"><span>合计</span><span class="num" style="color:var(--copper)">×${fmtMul(globalMul())}</span></div>
    <p class="note" style="margin-top:12px">实验室羁绊、微调等级和热点里的实验室加成只作用于对应模型，在图鉴和模型详情里查看。</p>`);
}

/* =================== RENDER: PULL =================== */
function renderUpCooldown(now = Date.now()) {
  const remaining = upSwitchRemaining(now), select = $('#upLab');
  if (select.disabled !== (remaining > 0)) select.disabled = remaining > 0;
  textIfChanged($('#upCooldown'), remaining ? '切换冷却 · ' + clock(Math.ceil(remaining / 1000) * 1000).slice(2) : '可切换');
}
function renderUpBanner() {
  $('#upBanner').hidden = !!curPack().archive;
  if (curPack().archive) return;
  const select = $('#upLab'), mark = $('#upMark');
  if (!select.options.length) select.innerHTML = UP_LABS.map(id => `<option value="${id}">${esc(LABS[id].name)}</option>`).join('');
  if (select.value !== S.upLab) select.value = S.upLab;
  if (mark.dataset.lab !== S.upLab) {
    const { sym, no, hue } = LABS[S.upLab];
    mark.innerHTML = elementMark(40, sym, no, hue);
    mark.dataset.lab = S.upLab;
  }
  textIfChanged($('#upChance'), `${Math.round(upChance() * 100)}%`);
  renderUpCooldown();
}
function groupedRareRates(rows = []) {
  const groups = new Map();
  for (const row of rows) if(row[0]!==MR_TIER) groups.set(row[0], [...(groups.get(row[0]) ?? []), row]);
  return [...groups.values()].map(group => group.length > 1
    ? [group[0][0], Math.max(...group.map(row => row[1])), undefined, '？']
    : group[0]);
}
function clusterGoal(){
  const box=$('#clusterGoal');box.hidden=pureMode;
  if(pureMode) return;
  const i=PACKS.indexOf(curPack()), next=PACKS[i+1], [name,status,bar]=box.children;
  textIfChanged(name,`${String(i+1).padStart(2,'0')} / 12　${next?'下一站 · '+next.name:'视界计算机'}`);
  bar.hidden=!next;
  if(!next){ textIfChanged(status,'SP　1 / 100 万　 ·　 EX　1 / 1 亿'); return; }
  const goal=pullCost(next), gap=Math.max(0,goal-S.tokens), income=lastYield*eventMultiplier('tokens');
  bar.value=1-gap/goal;
  const seconds=Math.ceil(gap/income), eta=seconds<60?seconds+' 秒':seconds<3600?Math.ceil(seconds/60)+' 分钟':fmt(Math.ceil(seconds/3600))+' 小时';
  textIfChanged(status,gap?`还差 ${fmt(gap)} Token${income>0?' · 停抽约 '+eta:''}`:'已够抽一批');
}
function leakPercent(chance) { return trim0((chance * 100).toFixed(8)) + '%'; }
// Compare generated markup, never serialize the live DOM. Only use on fixed-order
// lists with one root per item; live progress widgets are updated separately.
const panelMarkup = new WeakMap();
function updateStaticPanel(root, html) {
  if (WORLD_CONFIG && panelMarkup.get(root) === html) return;
  root.innerHTML = html;
  if (WORLD_CONFIG) panelMarkup.set(root, html);
}
const panelRows = new WeakMap();
function updatePanelRows(root, rows) {
  if (!WORLD_CONFIG) { root.innerHTML = rows.join(''); return; }
  const previous = panelRows.get(root);
  if (!previous || previous.length !== rows.length || root.children.length !== rows.length) {
    root.innerHTML = rows.join('');
  } else {
    for (let i=0;i<rows.length;i++) {
      if (previous[i] !== rows[i]) root.children[i].outerHTML = rows[i];
    }
  }
  panelRows.set(root, rows);
}
function renderPull() {
  clusterGoal();
  const packs = $('#packs');
  const focusedPack = pureMode && packs.contains(document.activeElement) ? document.activeElement.dataset.pack : null;
  updatePanelRows(packs, PACKS.map((p, pi) => {
    const rates = groupedRareRates(p.rare);
    const top = rates[rates.length-1] ?? (p.special ? [p.special.t, p.special.chance] : p.r[p.r.length-1]);
    const cost = pullCost(p);
    return `<button class="pack${S.tokens < cost ? ' locked' : ''}" aria-pressed="${S.pack === p.id}" data-pack="${p.id}" data-cost="${cost}">
      <span class="leds">${Array.from({ length: PACKS.length }, (_, i) => `<i class="${i <= pi ? 'on' : ''}"></i>`).join('')}</span>
      <span class="pname">${esc(p.name)}</span>
      <span class="pcost">${fmt(cost)}</span>
    <span class="ptop"><span class="top-label">最高 </span>${top[2] ? modelNameHTML(MODEL_BY_ID[top[2]]) : tierMark(top[0])} ${p.ordinal || p.unknownRates ? '？？？' : top[3] ?? fmtProb(top[1])}</span>
    </button>`;
  }));
  if (focusedPack) packs.querySelector(`[data-pack="${focusedPack}"]`)?.focus({preventScroll:true});
  renderPullBox();
  if (pureMode) return;
  renderUpBanner();
  const p = curPack();
  textIfChanged($('#packTitle'), p.name);
  textIfChanged($('#packSide'), p.hw + '，单张 ' + fmt(packCost(p)));
  const leakRate = leakChance(p);
  const specialRates = (leakRate ? `<div class="leak-odds"><b>权重泄露</b><span>基础 ${leakPercent(LEAK_BASE)}（百万分之一）</span><strong>当前 <span data-leak-rate>${leakPercent(leakRate)}</span></strong></div>` : '');
  if (p.axiom) {
    const rates = [[AXIOM_FIRST_TIER,drawTables.get(p).normalCutoff-leakRate],...p.rare];
    $('#rates').innerHTML = specialRates + rates.reverse().map(([t,pr]) => `<div class="rate-row">${tierTag(t)}<div class="bar"><i style="width:${Math.max(1.5,pr*100)}%;background:${tierColor(t)}"></i></div><span class="p">${pr >= .001 ? trim0((pr*100).toFixed(3))+'%' : fmtProb(pr)}</span></div>`).join('');
    $('#pity').innerHTML = `<div class="note" style="margin-top:10px">每档 5 款，同档等概率。变体概率：${variantProbs().slice(1).map((pr,i)=>`${VARIANTS[i+1].name} ${fmtProb(pr)}`).join('，')}。此卡池无保底。</div>`;
    renderResults(); renderLog(); return;
  }
  const maxP = Math.max(...p.r.map(x => x[1]));
  const rates = p.r.slice().reverse();
  if (p.special) rates.unshift([p.special.t, p.special.chance]);
  if (p.rare) rates.unshift(...groupedRareRates(p.rare).reverse());
  updateStaticPanel($('#rates'), specialRates + rates.map(([t, pr, id, displayRate]) => `<div class="rate-row${id ? ' rate-ordinal' : ''}">${id ? `<span class="tag tier-text" style="color:${tierColor(t)}">${modelNameHTML(MODEL_BY_ID[id])}</span>` : tierTag(t)}<div class="bar"><i style="width:${Math.max(1.5, pr / maxP * 100)}%;background:${tierColor(t)}"></i></div><span class="p">${p.ordinal || p.unknownRates ? '？？？' : displayRate ?? (!p.pn && !id || p.rare && t <= p.pt ? `${trim0((pr * 100).toFixed(6))}%` : fmtProb(pr))}</span></div>`).join(''));
  if (p.archive) {
    $('#pity').innerHTML = `<div class="note" style="margin-top:10px">变体概率：${variantProbs().slice(1).map((pr,i)=>`${VARIANTS[i+1].name} ${fmtProb(pr)}`).join('，')}。每款独立定率，无保底、UP 或权重泄露。单卡概率见图鉴详情。</div>`;
    renderResults(); renderLog(); return;
  }
  const vp = variantProbs();
  const pn = pityN(p), pc = pityProgress(p, pn);
  $('#pity').innerHTML = `${pn ? `<div class="pity-top"><span>距保底 <b>${TIERS[p.pt].id}</b> 还有 <b class="num">${fmt(pn - pc)}</b> 抽</span><span class="num">${fmt(pc)}/${fmt(pn)}</span></div>
    <div class="bar gold"><i style="width:${pc / pn * 100}%"></i></div>` : ''}
    <div class="note" style="margin-top:10px">变体概率：${VARIANTS.slice(1).map((v,i) => `${v.name} ${fmtProb(vp[i+1])}`).join('，')}。常规档按普通抽取内的占比显示。MR 全集群共享，越靠后的集群越容易抽到高产出 MR。MR 和权重泄露不计入保底。${p.id===12?'SP、EX 为全变体合计的固定概率，不计入保底。':''}</div>`;
  renderResults();
  renderLog();
}
function renderAutoInfo() {
  if (pureMode) return;
  let text = '';
  if (autoPullRunning()) {
    const status = pullShort ? 'Token 不足' : '';
    const fmtRate = n => n > 0 && n < .05 ? '<0.1' : n.toFixed(1);
    const sample = pullSample && (pullSample.cards || !status)
      ? '实测 ' + (officialRapidPull ? fmtRate(pullSample.batches) + ' 批/秒' : fmtRate(pullSample.speed) + '×') + ' · ' + fmtRate(pullSample.cards) + ' 张/秒'
      : '';
    const target = officialRapidPull ? fmtRate(1 / combinedAutoPullInterval()) + ' 批/秒' : trim0(autoPullSpeed().toFixed(2)) + '×';
    text = '目标 ' + target + ' · ' + ([sample, status].filter(Boolean).join(' · ') || '测速中');
  }
  textIfChanged($('#autoInfo'), text);
}
function renderPullBox() {
  const p = curPack(), cost = pullCost(p);
  const btn = $('#pullBtn');
  btn.dataset.cost = cost;
  btn.disabled = S.tokens < cost;
  textIfChanged($('#pullCost'), `${multi()} 张 · ${fmt(cost)} Token`);
  if (pureMode) return;
  $('#autoSw').setAttribute('aria-checked', S.auto);
  const unlocked = officialDrawUnlocked();
  const official = $('#autoModeOfficial');
  official.setAttribute('aria-checked', officialRapidPull && unlocked);
  official.disabled = !unlocked;
  textIfChanged($('#autoModeGate'), unlocked ? `上限 ${OFFICIAL_DRAW_RATE} 批/秒` : '累计 1 亿抽解锁');
  renderAutoInfo();
  textIfChanged($('#metaMulti'), multi() + ' 张');
  textIfChanged($('#metaClone'), '×' + fmt(cloneN()));
  const ms = combinedAutoPullInterval() * 1000;
  textIfChanged($('#metaSpeed'), ms < 100 ? ms.toFixed(1) + 'ms' : (ms / 1000).toFixed(3) + 's');
  textIfChanged($('#metaPulls'), fmt(S.stats.pulls));
}
let resultNodes = new Map();
const pullPanels = new Map();
let pullObserver;
function deferBulkPanel(el, render) {
  if (!lastResultMeta?.auto || typeof IntersectionObserver !== 'function') return false;
  if (!pullPanels.has(el)) {
    pullPanels.set(el, {visible:true, pending:false, render});
    pullObserver ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        const s = pullPanels.get(entry.target);
        s.visible = entry.isIntersecting;
        entry.target.classList.toggle('bulk-offscreen', !s.visible);
        if (s.visible && s.pending && currentView === 'pull') { s.pending = false; s.render(); }
      }
    }, {rootMargin:'240px'});
    pullObserver.observe(el);
  }
  const state = pullPanels.get(el);
  state.pending = !state.visible;
  return state.pending;
}
let stablePrintTimer;
function renderResults() {
  if (pureMode) return;
  const box = $('#results');
  if (!lastResults.length) return;
  if (deferBulkPanel(box, renderResults)) return;
  box.classList.toggle('static-fx', !S.set.fx);
  const show = lastResults.slice(0, 24);
  const fly = lastResultMeta && lastResultMeta.fly && S.set.fx;
  clearTimeout(stablePrintTimer);
  const onlineBatch = !OFFLINE_RELEASE_EDITION;
  const delayed = !onlineBatch && lastResultMeta?.auto && show.length > 6;
  const immediate = lastResultMeta?.auto ? 2 : 4;
  if (onlineBatch && show.length > immediate) {
    let cursor = immediate;
    const upgrade = () => {
      if (!box.isConnected || pureMode || currentView !== 'pull') return;
      const end = Math.min(cursor+4,show.length);
      for (;cursor<end;cursor++) {
        const r=show[cursor], id=r.leak?'leak':r.id;
        const art=box.children[cursor]?.firstElementChild;
        if (art && !art.firstChild && art.classList.contains('plate-'+id)) art.innerHTML=cardFaceArt(modelOrLeak(id),r.v,true);
      }
      if (cursor<show.length) stablePrintTimer=setTimeout(upgrade,24);
    };
    stablePrintTimer=setTimeout(upgrade,lastResultMeta?.auto ? 320 : 85);
  }
  const html = (r,i) => cardHTML(modelOrLeak(r.leak ? 'leak' : r.id), r.v, {mini:true, deferArt:(onlineBatch && i>=immediate) || (delayed && i>=6), count:r.n, isNew:r.isNew, fly:fly && i<4, delay:fly ? Math.min(i,3)*16 : 0, button:true});
  const keys = show.map(r => (r.leak ? 'leak' : r.id) + ':' + r.v);
  if (!resultNodes.size || !box.firstElementChild?.classList.contains('card')) {
    box.innerHTML = show.map(html).join('');
    resultNodes = new Map(keys.map((key,i) => [key, box.children[i]]));
  } else {
    const nextNodes = new Map(), template = document.createElement('template');
    template.innerHTML = show.map((r,i) => resultNodes.has(keys[i]) ? '' : html(r,i)).join('');
    for (let i=0; i<show.length; i++) {
      const key=keys[i], r=show[i]; let el=resultNodes.get(key);
      if (!el) { el=template.content.firstElementChild; el.remove(); }
      else {
        textIfChanged(el.querySelector('.cnt'), '×'+fmt(r.n));
        if (!r.isNew) el.querySelector('.newb')?.remove();
        else if (!el.querySelector('.newb')) el.querySelector('.body').insertAdjacentHTML('afterbegin','<span class="newb">NEW</span>');
        if (el.classList.contains('fly')) { el.classList.remove('fly'); el.style.removeProperty('animation-delay'); }
      }
      nextNodes.set(key,el);
    }
    for (const [key,el] of resultNodes) if (!nextNodes.has(key)) el.remove();
    let cursor=box.firstElementChild;
    for (const el of nextNodes.values()) { if (el!==cursor) box.insertBefore(el,cursor); cursor=el.nextElementSibling; }
    resultNodes=nextNodes;
  }
  for (let i=0; i<show.length && (!onlineBatch || i<immediate); i++) {
    const art=resultNodes.get(keys[i])?.firstElementChild;
    if (!art || art.firstChild || art.pendingPrint) continue;
    const r=show[i];
    const paint=()=>{
      art.pendingPrint=false;
      if (art.isConnected && !art.firstChild) art.innerHTML=cardFaceArt(modelOrLeak(r.leak?'leak':r.id),r.v,true);
    };
    if (delayed && i>=6) { art.pendingPrint=true; setTimeout(paint,260); }
    else paint();
  }
  const more = lastResults.length - show.length;
  $('#resultSide').textContent = `${lastResultMeta.auto ? '自动' : '手动'} · ${lastResultMeta.count} 张${more > 0 ? `，另有 ${more} 种未显示` : ''}`;
  if (lastResultMeta) lastResultMeta.fly = false;
}
let previousLogHead, previousLogMinute;
function renderLog() {
  if (pureMode) return;
  const el = $('#pullLog');
  const panel = el.closest('.panel');
  panel.hidden = isInfoMuted('log');
  if (panel.hidden) return;
  if (deferBulkPanel(el, renderLog)) return;
  const minute = Math.floor(Date.now() / 60000);
  if (previousLogHead === S.log[0] && previousLogMinute === minute) return;
  previousLogHead = S.log[0]; previousLogMinute = minute;
  if (!S.log.length) { el.innerHTML = '<div class="muted" style="padding:6px 2px">还没有高光时刻。SSR 以上的模型会记录在这里。</div>'; return; }
  if (el.firstElementChild?.classList.contains('muted')) el.replaceChildren();
  let i = 0;
  for (const l of S.log.slice(0, 30)) {
    const m = modelOrLeak(l.id); if (!m) continue;
    let row = el.children[i++];
    if (!row) {
      row=document.createElement('div'); row.className='log-row';
      row.innerHTML='<span></span><span></span><span class="when"></span>'; el.append(row);
    }
    const leak=l.id==='leak', key=leak?'leak':String(m.t);
    if (row.dataset.tier!==key) {
      row.dataset.tier=key; const tag=row.children[0];
      tag.className=leak?'tag':'tag tier-text'+(m.t===QUESTION_TIER?' tier-q':'');
      tag.style.color=leak?'':tierColor(m.t); tag.innerHTML=leak?'LEAK':tierMark(m.t);
    }
    const label = (l.v && !leak ? VARIANTS[l.v].name+'版 ' : '') + modelNameHTML(m) + (l.n > 1 ? ` ×${fmt(l.n)}` : '');
    if (row.children[1].innerHTML !== label) row.children[1].innerHTML = label;
    textIfChanged(row.children[2], ago(l.ts));
  }
  while (el.childElementCount>i) el.lastElementChild.remove();
}

/* =================== RENDER: MODELS =================== */
let vaultSort = 'out', vaultLab = 'all';
let filterKey = '', vaultObserver;
const vaultRows = new Map();
// Online only. Keep grid geometry, focus targets and delegated clicks stable.
function windowCollections() { return !!WORLD_CONFIG && typeof IntersectionObserver === 'function'; }
let vaultFaceTemplate;
function mountVaultFace(item, near) {
  const row = vaultRows.get(item.dataset.id);
  if (row?.el !== item || (!near && currentView !== 'models')) return;
  const button = item.firstElementChild;
  item.classList.toggle('offscreen', !near);
  if (!near) {
    if (!row.badge) return;
    button.replaceChildren();
    item.lastElementChild.replaceChildren();
    row.label = row.rate = null;
    row.badge = null;
  } else if (!row.badge) {
    const template = vaultFaceTemplate ??= document.createElement('template');
    template.innerHTML = cardHTML(row.model, row.v, {count:row.count, button:true, compact:true});
    const face = template.content.firstElementChild;
    if (button.className !== face.className) button.className = face.className;
    button.replaceChildren(...face.childNodes);
    template.content.replaceChildren();
    row.badge = button.querySelector('.cnt');
    row.label = document.createElement('span');
    row.rate = document.createElement('b');
    row.label.textContent = row.lastLabel;
    row.rate.textContent = '+' + fmt(row.output) + '/s';
    item.lastElementChild.append(row.label, row.rate);
  }
}
// Offline retains the original decoded artwork buffer.
const recentVaultArt = new Set();
const pendingVaultArt = new Set();
let vaultTimer;
function scheduleVaultArt() {
  if (!pendingVaultArt.size) return;
  clearTimeout(vaultTimer);
  vaultTimer=setTimeout(()=>{
    for (const item of pendingVaultArt) {
      const art=item.firstElementChild.firstElementChild;
      if(item.isConnected && !art.firstChild)
        art.innerHTML=cardFaceArt(modelOrLeak(item.dataset.id),Number(item.dataset.variant),true);
    }
    pendingVaultArt.clear();
  },100);
}
window.addEventListener('scroll',scheduleVaultArt,{passive:true});
function vaultVisibility(item, near) {
  recentVaultArt.delete(item);
  pendingVaultArt.delete(item);
  const art=item.firstElementChild.firstElementChild;
  if (near && !art.firstChild) {
    pendingVaultArt.add(item);
  } else if (!near && art.firstChild) {
    recentVaultArt.add(item);
    if (recentVaultArt.size>48) {
      const old=recentVaultArt.values().next().value;
      recentVaultArt.delete(old);
      old.querySelector('.art').replaceChildren();
    }
  }
}
function releaseVaultRow(el) {
  vaultObserver?.unobserve(el);
  recentVaultArt.delete(el);
  pendingVaultArt.delete(el);
}
function makeVaultRow(m, v, count) {
  const el = document.createElement('div'); el.className = 'vault-item'; el.dataset.id = m.id; el.dataset.variant = v;
  if (windowCollections()) {
    el.classList.add('offscreen', 'windowed-vault');
    el.innerHTML = `<button type="button" class="card compact" data-skin="modern" data-model="${m.id}" data-model-variant="${v}" aria-label="${esc(m.n)}"></button><div class="vault-stat" style="min-height:1lh"></div>`;
    vaultObserver ??= new IntersectionObserver(entries => {
      for (const e of entries) mountVaultFace(e.target, e.isIntersecting);
    }, {rootMargin:'420px 0px'});
    vaultObserver.observe(el);
    return {el, model:m, v, count, badge:null, label:null, rate:null};
  }
  el.innerHTML = cardHTML(m, v, {count, button:true, compact:true, deferArt:true}) + '<div class="vault-stat"><span></span><b></b></div>';
  if (typeof IntersectionObserver === 'function') {
    vaultObserver ??= new IntersectionObserver(entries => {
      for (const e of entries) if (e.target.isConnected) vaultVisibility(e.target, e.isIntersecting);
      scheduleVaultArt();
    }, {rootMargin:'260px'});
    vaultObserver.observe(el);
  } else { vaultVisibility(el, true); scheduleVaultArt(); }
  return {el, v, count, badge:el.querySelector('.cnt'), label:el.querySelector('.vault-stat span'), rate:el.querySelector('.vault-stat b')};
}
function renderModels() {
  const grid = $('#vault'), stats = labStats();
  const labs = Object.keys(LABS).filter(k => stats[k]?.own);
  const select = $('#vaultVariant');
  if (select.options.length === 1) select.append(...VARIANTS.map((v,i) => new Option(v.name, i)));
  const variant = select.value === '' ? null : Number(select.value);
  if (!labs.includes(vaultLab)) vaultLab = 'all';
  const key = labs.join('|') + ':' + vaultLab;
  if (filterKey !== key) {
    filterKey = key;
    $('#labFilter').innerHTML = `<button data-lab="all" aria-pressed="${vaultLab === 'all'}">全部</button>` + labs.map(k => `<button data-lab="${k}" aria-pressed="${vaultLab === k}"><span class="sw" style="background:${LABS[k].hue}"></span>${esc(LABS[k].name)}</button>`).join('');
  }
  let list = MODELS.filter(owned).filter(m => vaultLab === 'all' || m.lab === vaultLab);
  if (variant !== null) list = list.filter(m => modelInventory(m)[variant] > 0);
  const prod = production(), mul = globalMul(), eventScale = eventMultiplier('tokens');
  const output = m => (m === LEAK_MODEL ? leakOutput(prod.best) : 
    prod.amounts[m.idx-1]) * mul * eventScale;
  const countFor = c => variant === null ? total(c) : c[variant];
  if (variant === null && S.leaks > 0 && vaultLab === 'all') list.push(LEAK_MODEL);
  const withinGroup = vaultSort === 'out' ? (a, b) => output(b) - output(a)
    : vaultSort === 'tier' ? (a, b) => rarityRank(b) - rarityRank(a) || bestVar(modelInventory(b)) - bestVar(modelInventory(a))
    : (a, b) => countFor(modelInventory(b)) - countFor(modelInventory(a));
  list.sort((a, b) => displayRank(b) - displayRank(a) || withinGroup(a, b));
  const wanted = new Set(list.map(m => m.id));
  for (const [id,row] of vaultRows) if (!wanted.has(id)) {
    releaseVaultRow(row.el); row.el.remove(); vaultRows.delete(id);
  }
  if (!list.length) {
    if (!grid.firstChild) grid.innerHTML = '<div class="empty" style="grid-column:1/-1"></div>';
    textIfChanged(grid.firstElementChild, variant === null ? '这里还空着。去“抽卡”页抽几张吧。' : '没有符合筛选条件的模型。');
    return;
  }
  if (grid.firstElementChild?.classList.contains('empty')) grid.replaceChildren();
  const featured = featuredModel();
  let next = grid.firstElementChild;
  for (const m of list) {
    const c = modelInventory(m), leak = m === LEAK_MODEL, v = leak ? 3 : variant ?? bestVar(c), count = leak ? S.leaks : countFor(c);
    let row = vaultRows.get(m.id);
    if (row && row.v !== v && windowCollections()) {
      const mounted = !!row.badge;
      if (mounted) mountVaultFace(row.el, false);
      row.v = v;
      row.count = count;
      row.el.dataset.variant = v;
      row.el.firstElementChild.dataset.modelVariant = v;
      if (mounted) mountVaultFace(row.el, true);
    }
    if (!row || row.v !== v) {
      const old = row; row = makeVaultRow(m, v, count); vaultRows.set(m.id, row);
      if (old) { releaseVaultRow(old.el); old.el.replaceWith(row.el); if (old.el === next) next = row.el; }
    }
    const formatChanged = row.numberFormat !== S.set.numberFormat;
    row.numberFormat = S.set.numberFormat;
    if (formatChanged || row.count !== count) { row.count = count; if (row.badge) textIfChanged(row.badge, '×' + fmt(count)); }
    const rate = output(m);
    if (formatChanged || row.output !== rate) { row.output = rate; if (row.rate) textIfChanged(row.rate, '+' + fmt(rate) + '/s'); }
    const target = leak ? leakCopyTarget() : null;
    const label = leak ? (target ? `复制 ${target.m.n} · ${VARIANTS[target.v].name}` : '复制 · 暂无来源') : `Lv.${trainLv(m.id)}${featured === m ? ' · 镇馆' : ''}`;
    if (row.lastLabel !== label) { row.lastLabel = label; if (row.label) row.label.textContent = label; }
    if (row.el !== next) grid.insertBefore(row.el, next);
    next = row.el.nextElementSibling;
  }
}
function refreshTrainButtons(detail) {
  if (!detail.querySelector('[data-act=train]')) return;
  const m = modelById(detail.dataset.trainId), has = owned(m);
  const single = $('[data-act=train]', detail), ten = $('[data-act=train-10]', detail), bulk = $('[data-act=train-max]', detail);
  const next = trainCost(m), quote = trainQuote(m), tenQuote = trainQuote(m,10);
  single.disabled = bulk.disabled = ten.disabled = !quote.levels;
  textIfChanged($('.cost', single), `${fmt(next)} Token`);
  for (const [btn, offer, action] of [[ten, tenQuote, '微调'], [bulk, quote, '一键']]) {
    const target = trainLv(m.id) + offer.levels;
    textIfChanged(btn.firstElementChild, offer.levels ? `${action}至 Lv.${target}` : btn === ten ? '微调 +10' : '一键微调');
    textIfChanged($('.cost', btn), offer.levels ? `${fmt(offer.cost)} Token` : has ? 'Token 不足' : '未拥有');
  }
  ten.trainOffer = tenQuote;
  bulk.trainOffer = quote;
}
const replayCardButton = `<button class="btn ghost" type="button" data-act="replay" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 1 9 9 9.75 9.75 0 0 1-6.74-2.74L3 15"/><path d="M3 21v-6h6"/></svg><span>重看过场</span></button>`;
function bindCardReplay(el, m, variant) {
  const replay = $('[data-act=replay]',el);
  if (replay) replay.onclick = () => { initAudio(); replayCardCine(m,replay,variant?.()); };
}
function openDetail(id, initialVariant) {
  if (id === LEAK_MODEL.id) {
    const target = leakCopyTarget();
    const mul = globalMul(), eventScale = eventMultiplier('tokens');
    const perCopy = target ? target.amount * mul * eventScale : 0;
    const rate = target ? leakOutput(target.amount) * mul * eventScale : 0;
    openModal(`<div class="modal-h"><h3>${esc(LEAK_MODEL.n)}</h3><button class="x-btn" aria-label="关闭">×</button></div>
      <div class="detail">${cardHTML(LEAK_MODEL,3,{count:S.leaks})}<div><p class="desc">${esc(LEAK_MODEL.d)}</p>
        <dl class="kv"><dt>库存</dt><dd>${fmt(S.leaks)}</dd><dt>复制来源</dt><dd>${target ? `${modelNameHTML(target.m)} · ${VARIANTS[target.v].name}` : '暂无已拥有的卡'}</dd><dt>基础概率</dt><dd>${leakPercent(LEAK_BASE)}（百万分之一）</dd><dt>当前概率</dt><dd data-leak-rate>${leakPercent(leakChance())}</dd><dt>每张产出</dt><dd>${fmt(perCopy)}/s</dd><dt>当前总产出</dt><dd style="color:var(--ok)">+${fmt(rate)}/s</dd></dl>
        ${replayCardButton}</div></div>`,el=>bindCardReplay(el,LEAK_MODEL));
    return;
  }
  const m = modelById(id); if (!m) return;
  const copies = modelInventory(m);
  let variant = validVariant(initialVariant) && copies?.[initialVariant] > 0 ? initialVariant : bestVar(copies);
  const variantRate = () => modelInventory(m)?.[variant] > 0
    ? `${fmt(cardProductionUnit(m) * VARIANTS[variant].mul * globalMul() * eventMultiplier('tokens'))}/s`
    : '未拥有';
  const html = () => {
    const c = modelInventory(m) || [0, 0, 0, 0], has = owned(m), ls = labStats()[m.lab];
    return `<div class="modal-h"><h3>${modelNameHTML(m)}</h3><button class="x-btn" aria-label="关闭">×</button></div>
    <div class="detail" data-train-id="${esc(m.id)}">
      <div class="detail-body">
      ${has ? `<div class="variant-preview">
        <button type="button" class="variant-face" data-variant-face aria-label="放大查看卡面" title="放大查看卡面">${cardHTML(m, variant, {count:c[variant]})}</button>
<div class="variant-options" role="group" aria-label="卡片变体">${VARIANTS.map((v,i) =>
          `<button class="variant-choice" type="button" data-variant-choice="${i}" aria-pressed="${i === variant}"><span>${v.name}</span><small>${c[i] > 0 ? '×' + fmt(c[i]) : '未拥有'}</small></button>`).join('')}</div>
        ${replayCardButton}
      </div>` : `<div class="locked-preview">${cardHTML(m,0,{locked:true})}<span>尚未收录</span></div>`}
      <div class="model-info">
        <div class="model-tags">${tierTag(m.t)}${specTag(m.s)}${m.st ? statusTag(m.st) : ''}<span>${esc(LABS[m.lab].name)}</span></div>
        <p class="desc">${esc(m.d)}</p>
        ${m.t===MR_TIER ? `<div class="model-source"><span>获取范围</span><strong>${esc(m.sourcePack)}</strong></div>` : ratingHTML(m)}
        <dl class="kv">
          <dt>代号</dt><dd>${esc(m.c)}</dd>
          ${m.st==='research'||m.st==='pending'?'':releaseDateRow(m)}
          ${m.st ? `<dt>状态</dt><dd class="plain">${esc(STATUS[m.st].desc)}</dd>` : ''}
          ${SERIES_OF[m.id] ? `<dt>所属系列</dt><dd class="plain">${SERIES_OF[m.id].map(se => esc(se.n)).join('、')}</dd>` : ''}
          <dt>单卡基础产出</dt><dd>${fmt(modelBase(m))}/s</dd>
          ${ls && m.epsilonIndex === undefined ? `<dt>实验室羁绊</dt><dd>×${fmtMul(ls.mul)}（${ls.own}/${ls.total}${ls.full ? '，已集齐' : ''}）</dd>` : ''}
          ${has ? `<dt>微调等级</dt><dd>Lv.${trainLv(m.id)} · 产出 ×${fmtMul(trainMul(m.id))} · 战力 ×${fmtMul(benchTrainMul(m))}</dd>
          <dt data-variant-rate-label>${VARIANTS[variant].name}单张产出</dt><dd data-variant-rate>${variantRate()}</dd>
          <dt>当前总产出</dt><dd style="color:var(--ok)">+${fmt(modelOut(m))}/s</dd>` : ''}
        </dl>
        ${has ? `<button class="btn ghost" type="button" data-act="sig">${featuredModel() === m ? '已是镇馆模型' : '设为镇馆模型'}</button>
        <p class="note" style="margin-top:8px">${m.t >= XR_TIER ? '每级微调：评测战力乘以 1.3；挂机产出仍按基础值每级增加 30%。' : '每级微调让该模型全部变体的产出与评测战力增加基础值的 30%。'}</p>` : ''}
      </div>
      </div>
      ${has ? `<div class="detail-train-actions" role="group" aria-label="模型微调">
        <button class="btn" type="button" data-act="train"><span>微调至 Lv.${trainLv(m.id) + 1}</span><span class="cost"></span></button>
        <button class="btn ghost" type="button" data-act="train-10"><span>微调 +10</span><span class="cost"></span></button>
        <button class="btn ghost" type="button" data-act="train-max"><span>一键微调</span><span class="cost"></span></button>
      </div>` : ''}
    </div>`;
  };
  const bind = el => {
    const choices = $$('[data-variant-choice]', el);

    if (choices.length) {
      const face = $('[data-variant-face]',el), label = $('[data-act=replay] span',el);
      face.onclick = () => inspectEdition(m, variant, choices);
      const updateLabel = () => textIfChanged(label, modelInventory(m)?.[variant] > 0 ? '重看过场' : '预览过场');
      for (const choice of choices) choice.onclick = () => {
        const next = +choice.dataset.variantChoice;
        if (variant === next) return;
        variant = next;
        for (const option of choices) option.setAttribute('aria-pressed', String(option === choice));
        face.innerHTML = cardHTML(m, variant, {count:modelInventory(m)?.[variant]});
        textIfChanged($('[data-variant-rate-label]',el), `${VARIANTS[variant].name}单张产出`);
        textIfChanged($('[data-variant-rate]',el), variantRate());
        updateLabel();
      };
      updateLabel();
      bindCardReplay(el,m,() => variant);
    }
    el.querySelector('.x-btn').onclick = closeModal;
    if (!choices.length) return;
    refreshTrainButtons($('.detail', el));
    el.querySelector('[data-act=train]').onclick = () => { if (trainModel(m.id)) { el.innerHTML = html(); bind(el); } };
    const ten = $('[data-act=train-10]', el);
    ten.onclick = () => {
      const {levels, cost} = ten.trainOffer;
      const result = trainModel(m.id, levels, cost);
      if (result) toast('微调完成', `${m.n} 升至 Lv.${trainLv(m.id)}，消耗 ${fmt(result.cost)} Token`);
      else toast('微调报价已更新', '本次未扣除 Token');
      el.innerHTML = html(); bind(el);
    };
    const bulk = $('[data-act=train-max]', el);
    bulk.onclick = () => {
      const {levels, cost} = bulk.trainOffer;
      const result = trainModel(m.id, levels, cost);
      if (result) toast('一键微调完成', `${m.n} 升至 Lv.${trainLv(m.id)}，消耗 ${fmt(result.cost)} Token`);
      else toast('微调报价已更新', '本次未扣除 Token');
      el.innerHTML = html(); bind(el);
    };
    el.querySelector('[data-act=sig]').onclick = () => {
      if (!owned(m)) return;
      S.sig = m.id;
      markDirty('world', 'models'); cloudBump(true); el.innerHTML = html(); bind(el); toast('镇馆模型已设置', m.n);
    };
  };
  openModal(html(), bind, true);
}

/* =================== RENDER: DEX =================== */
// Keep the grid mounted (focus/scroll survive a draw). Decorative artwork
// is only attached near the viewport; labels and buttons always exist.
let dexGrid;
const DEX_COMPLETE = (1 << VARIANTS.length) - 1;
function dexVariantMask(copies) {
  let mask = 0;
  if (copies) for (let v = 0; v < VARIANTS.length; v++) if (copies[v] > 0) mask |= 1 << v;
  return mask;
}
const dexPins = [LEAK_MODEL];
const dexKey = value => value.normalize('NFKC').toLowerCase().replace(/[\s_.-]+/g,'');
function dexSearchKey(m) {
  return dexKey([m.n,m.c,LABS[m.lab]?.name,m.lab,m.sourcePack].join(' '));
}
function syncSpecialDex() {
  const tier = $('#dexTier').value, query = dexKey($('#dexSearch').value), hideComplete = S.set.hideCompleteDex;
  // Weight leak is a catalogue entry even before the first leak is drawn. It is
  // incomplete until the player owns one, so the hide-complete switch can still
  // hide it after it has been obtained.
  const pins = dexPins.filter(m => m === LEAK_MODEL || owned(m));
  const visiblePins = pins.filter(m => {
    const complete = m === LEAK_MODEL ? S.leaks > 0 : true;
    return (!hideComplete || !complete) && dexSearchKey(m).includes(query) && (!tier || tier === m.id);
  });
  const pinned = $('#dexPinned'), pinKey = visiblePins.map(m => `${m.id}:${m === LEAK_MODEL && S.leaks > 0 ? 1 : 0}`).join('|');
  const pinsChanged = dexGrid.pinKey !== pinKey;
  if (pinsChanged) {
    dexGrid.pinKey = pinKey;
    pinned.hidden = !visiblePins.length;
    pinned.innerHTML = visiblePins.length ? `<div class="dex-grid">${visiblePins.map(m => {
      const has = m !== LEAK_MODEL || S.leaks > 0;
      return `<button type="button" class="dex-row" data-model="${m.id}" aria-label="${esc(m.n)}${has ? '' : '（未获得）'}"><span class="ic plate-${m.id}${has ? '' : ' off'}" aria-hidden="true">${OFFLINE_RELEASE_EDITION ? sharedArt(m,0,true) : ''}</span><span><span class="t1"><span class="tag">LEAK</span><span>${modelNameHTML(m)}</span></span><span class="cells"><i class="c0${has ? ' on' : ''}" title="${has ? '已收录' : '未获得'}"></i></span></span></button>`;
    }).join('')}</div>` : '';
  }
  dexGrid.specialMatches = visiblePins.length;
  // Unowned weight leak is shown as a catalogue explanation, but is not added
  // to the model denominator until it exists in the player's inventory.
  dexGrid.specialTotal = pins.filter(m => m !== LEAK_MODEL || S.leaks > 0).length;
  return pinsChanged;
}
function ordinalDexRows() {
  return $$('#dexOrdinal .dex-row').map(el => ({el, id:el.dataset.model, tier:TIERS[EPSILON_TIER].id,
    cells:$$('.cells i',el), mask:dexVariantMask(S.cards[el.dataset.model])}));
}
function syncEpsilonDex(force = false) {
  const slot = $('#dexOrdinal');
  if (!ORDINAL_ENGINE_ENABLED) { slot.hidden = true; dexGrid.ordinalRows = []; return false; }
  const models = epsilonModels(), signature = `${models.length}:${epsilonDexCount()}`;
  let changed = false;
  if (force || dexGrid.epsilonSignature !== signature) {
    changed = true;
    dexGrid.epsilonSignature = signature;
    slot.innerHTML = `<div class="lab-head"><span class="ordinal-dex-mark" aria-hidden="true">ε</span><span class="name">${esc(LABS.ordinal.name)}</span><span class="prog">无上限 · 已解锁 ${models.length} 款</span></div><div class="dex-grid">${models.map(m => {
      const c = S.cards[m.id] || [], mask = dexVariantMask(c);
      return `<button class="dex-row" data-model="${m.id}" type="button"><span class="ic ordinal-art" aria-hidden="true">${sharedArt(m)}</span><span style="min-width:0"><span class="t1">${tierTag(EPSILON_TIER)}<span>${modelNameHTML(m)}</span></span><span class="cells">${VARIANTS.map((variant,v) => `<i class="c${v}${c[v] > 0 ? ' on' : ''}" title="${variant.name}"></i>`).join('')}</span></span></button>`;
    }).join('')}</div><p class="note ordinal-dex-note">ε 序数可持续解锁，没有数量上限。</p>`;
    dexGrid.ordinalRows = ordinalDexRows();
  } else {
    for (const row of dexGrid.ordinalRows) {
      const mask = dexVariantMask(S.cards[row.id]);
      if (row.mask === mask) continue;
      row.mask = mask;
      row.cells.forEach((el,i) => el.classList.toggle('on', !!(mask & (1 << i))));
    }
  }
  slot.hidden = !ORDINAL_ENGINE_ENABLED || (!!$('#dexTier').value && $('#dexTier').value !== TIERS[EPSILON_TIER]?.id);
  return changed;
}
function dexRowContent(m) {
  const c = S.cards[m.id] || [], has = total(c) > 0;
  return `<span data-thumb="${m.id}" class="ic plate-${m.id}${has ? '' : ' off'}"></span><span style="min-width:0"><span class="t1">${tierTag(m.t)}<span>${modelNameHTML(m)}</span></span><span class="cells">${VARIANTS.map((variant,v) => `<i class="c${v}${c[v] > 0 ? ' on' : ''}" title="${variant.name}"></i>`).join('')}${m.st ? `<b class="st-mini st-${m.st}">${STATUS[m.st].stamp}</b>` : ''}</span></span>`;
}
function mountDex() {
  const root = $('#view-dex');
  const labs = $$('.lab-block', $('#dexLabGroups')).map(el => ({ el, rows: $$('.dex-row', el).map(row => ({
    el: row, id: row.dataset.model, search: dexSearchKey(MODEL_BY_ID[row.dataset.model]), tier: TIERS[MODEL_BY_ID[row.dataset.model].t].id, icon: $('.ic', row), cells: $$('.cells i', row), mask: dexVariantMask(S.cards[row.dataset.model])
  })) }));
  const rows = labs.flatMap(lab => lab.rows);
  const heads = $$('.lab-head', root).map(el => ({ key: el.dataset.labKey, prog: $('.prog', el), bonus: $('.bonus', el) }));
  const sets = $$('.series', root).map(el => ({ el, bonus: $('.series-top .b', el), count: $('.series-foot .num', el),
    bar: $('.bar > i', el), icons: $$('.sic', el) }));
  // The inline print already covers 48 CSS pixels. Upgrade high-DPI screens
  // once per icon; a quick scroll must not queue hundreds of HTTP requests.
  const paint = el => { el.innerHTML = sharedArt(MODEL_BY_ID[el.dataset.thumb],0,true); };
  const observer = OFFLINE_RELEASE_EDITION && devicePixelRatio > 1 && typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      clearTimeout(target.paintTimer);
      if (isIntersecting) target.paintTimer=setTimeout(()=>{
        if (currentView!=='dex') return;
        observer.unobserve(target);
        paint(target);
      },100);
    }
  }, { rootMargin:'140px' }) : null;
  if (observer) for (const el of $$('[data-thumb]', root)) observer.observe(el);
  if (windowCollections()) {
    const byElement = new Map(rows.map(row => [row.el, row]));
    const viewport = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        const row = byElement.get(target);
        if (isIntersecting && !row.icon) {
          target.innerHTML = dexRowContent(MODEL_BY_ID[row.id]);
          row.icon = $('.ic', target);
          row.cells = $$('.cells i', target);
          observer?.observe(row.icon);
        } else if (!isIntersecting && row.icon && currentView === 'dex') {
          clearTimeout(row.icon.paintTimer);
          observer?.unobserve(row.icon);
          target.replaceChildren();
          row.icon = null;
          row.cells = [];
        }
      }
    }, {rootMargin:'420px 0px'});
    for (const row of rows) viewport.observe(row.el);
  }
  const minis = $('.lab-minis', root);
  return { rows, ordinalRows:[], epsilonSignature:'', labs, heads, sets, observer, minis, smallLabs: labs.filter(lab => lab.el.parentElement === minis) };
}
function filterDexTier() {
  if (!dexGrid) return;
  syncSpecialDex();
  const tier = $('#dexTier').value, query = dexKey($('#dexSearch').value);
  const hideComplete = S.set.hideCompleteDex;
  dexGrid.hideComplete = hideComplete;
  let matches = 0;
  for (const {el, rows} of dexGrid.labs) {
    let any = false;
    for (const row of rows) {
      const show = (!query || row.search.includes(query)) && (!tier || row.tier === tier) && (!hideComplete || row.mask !== DEX_COMPLETE);
      if (row.el.hidden === show) row.el.hidden = !show;
      if (show) { matches++; any = true; }
    }
    if (el.hidden === any) el.hidden = !any;
  }
  dexGrid.minis.hidden = dexGrid.smallLabs.every(lab => lab.el.hidden);
  let ordinalMatches = 0;
  for (const row of dexGrid.ordinalRows) {
    const show = (!tier || row.tier === tier) && (!hideComplete || row.mask !== DEX_COMPLETE);
    row.el.hidden = !show;
    if (show) ordinalMatches++;
  }
  $('#dexOrdinal').hidden = !ORDINAL_ENGINE_ENABLED || (!!tier && tier !== TIERS[EPSILON_TIER]?.id);
  const visible = matches + ordinalMatches + dexGrid.specialMatches;
  $('#dexEmpty').hidden = visible > 0;
  textIfChanged($('#dexEmpty'), hideComplete ? '没有符合条件的未集齐模型。' : '没有匹配的模型，请更换关键词或稀有度。');
  const epsilonOnly = ORDINAL_ENGINE_ENABLED && tier === TIERS[EPSILON_TIER]?.id;
  const totalRows = epsilonOnly ? dexGrid.ordinalRows.length : dexGrid.rows.length + dexGrid.ordinalRows.length + dexGrid.specialTotal;
  textIfChanged($('#dexMatchCount'), `显示 ${visible} / ${totalRows} 款${epsilonOnly ? ' · 无上限' : ''}`);
}
function syncDex() {
  const specialChanged = syncSpecialDex();
  const epsilonChanged = syncEpsilonDex();
  if (epsilonChanged || specialChanged) filterDexTier();
  const di = dexInfo(), si = seriesInfo(), ls = labStats();
  if (dexGrid.snapshot === di && dexGrid.numberFormat === S.set.numberFormat) {
    if (dexGrid.hideComplete !== S.set.hideCompleteDex) filterDexTier();
    return;
  }
  dexGrid.snapshot = di;
  dexGrid.numberFormat = S.set.numberFormat;
  textIfChanged($('#dexCount'), `${di.n}/${DEX_TOTAL}`);
  textIfChanged($('#dexBonus'), '×' + fmtMul(di.mul));
  textIfChanged($('#dexSetBonus'), '×' + fmtMul(si.mul));
  textIfChanged($('#seriesProgress'), `${si.done} / ${SERIES.length}`);
  textIfChanged($('#dexSeries .side'), `已完成 ${si.done}/${SERIES.length}，凑齐一组即生效`);
  for (const r of dexGrid.rows) {
    const mask = dexVariantMask(S.cards[r.id]);
    if (r.mask === mask) continue;
    r.mask = mask; if (!r.icon) continue;
    r.icon.classList.toggle('off', !mask);
    r.cells.forEach((el, i) => el.classList.toggle('on', !!(mask & (1 << i))));
  }
  for (const {key, prog, bonus} of dexGrid.heads) {
    const s = ls[key]; textIfChanged(prog, `${s.own}/${s.total}`);
    textIfChanged(bonus, `羁绊 ×${fmtMul(s.mul)}${s.full ? '，已集齐' : ''}`); bonus.classList.toggle('full', s.full);
  }
  si.rows.forEach(({se, own, full}, i) => {
    const r = dexGrid.sets[i]; r.el.classList.toggle('full', full);
    textIfChanged(r.bonus, `${full ? '已生效 ' : ''}+${Math.round(se.b * seriesBoost() * 100)}%`);
    textIfChanged(r.count, `${own}/${se.ids.length}`); r.bar.style.width = (own / se.ids.length * 100) + '%';
    for (const el of r.icons) {
      const m = MODEL_BY_ID[el.dataset.model], has = owned(m);
      if (el.classList.contains('off') === has) { el.classList.toggle('off', !has); el.setAttribute('aria-label', m.n + (has ? '' : '（未拥有）')); }
    }
  });
  if (S.set.hideCompleteDex || dexGrid.hideComplete !== S.set.hideCompleteDex) filterDexTier();
}
function renderDex() {
  if (dexGrid) { syncDex(); return; }
  const di = dexInfo();
  $('#dexCount').textContent = `${di.n}/${DEX_TOTAL}`;
  $('#dexBonus').textContent = '×' + fmtMul(di.mul);
  renderTierRules();
  renderSeries();
  const ls = labStats();
  const order = Object.keys(LABS).filter(k => LAB_MODELS[k]?.length)
    .sort((a, b) => (b === 'humanity' ? -1 : a === 'humanity' ? 1 : LAB_MODELS[b].length - LAB_MODELS[a].length));
  const block = k => {
    const L = LABS[k], st = ls[k];
    const rows = LAB_MODELS[k].slice().sort((a, b) => a.t - b.t).map(m => {
      return `<button class="dex-row" data-model="${m.id}" aria-label="${esc(m.n)}" type="button">${windowCollections() ? '' : dexRowContent(m)}</button>`;
    }).join('');
    return `<div class="lab-block"><div class="lab-head" data-lab-key="${k}">${elementMark(34, L.sym, L.no, L.hue)}<span class="name">${esc(L.name)}</span><span class="prog">${st.own}/${st.total}</span><span class="bonus${st.full ? ' full' : ''}">羁绊 ×${fmtMul(st.mul)}${st.full ? '，已集齐' : ''}</span></div><div class="dex-grid">${rows}</div></div>`;
  };
  const big = order.filter(k => LAB_MODELS[k].length >= 3), small = order.filter(k => LAB_MODELS[k].length < 3);
  $('#dexLabGroups').innerHTML = big.map(block).join('') + `<div class="lab-minis">${small.map(block).join('')}</div>`;
  $('#dexTier').append(...dexPins.map(m => new Option(m.n,m.id)),
    ...TIERS.map(t => new Option(t.glyph ? t.name : `${t.id} · ${t.name}`, t.id)));
  dexGrid = mountDex();
  syncEpsilonDex(true);
  syncDex();
}

function tierRange(t) {
  if (t === 0) return `≤ ${TIER_CUTS[1] - 1} 分`;
  if (t === TIER_CUTS.length - 1) return `≥ ${TIER_CUTS[t]} 分`;
  if(TIER_CUTS[t]+1===TIER_CUTS[t+1]) return `${TIER_CUTS[t]} 分`;
  return `${TIER_CUTS[t]}–${TIER_CUTS[t + 1] - 1} 分`;
}
function renderTierRules() {
  const el = $('#tierRules'); if (el.dataset.done) return;
  el.dataset.done = '1';
  el.innerHTML = `<div class="panel-h"><h3>定级规则</h3><span class="side">游戏内的主观评分，常规 1–10 分，单项极限 11 分</span></div>
    <p class="note" style="margin:0 0 10px;max-width:72ch">稀有度由五项得分相加决定。<b>能力</b>看今天的水平，<b>影响力</b>看对行业与大众的影响，<b>调用量</b>看巅峰使用规模，<b>开创性</b>看架构、训练方式或任务范式的首创与突破，<b>体感</b>看模型刚推出后一段时间的主动性、稳定性与返工量。每项仅一张卡获 11 分，点亮星钻。</p>
    <p class="note" style="margin:0 0 10px;max-width:72ch"><b>能力只评模型本身</b>，不计应用、外部工具或多模型协作的加成。通用模型看推理、编程、指令遵循和长任务表现，专用模型与现役同类比较。同名模型按卡面标明的版本分别评分，首发版不计后续更新；仅推理速度不同的版本，能力同分。历史突破计入影响力，能力分不按单一榜单换算。</p>
    <p class="note" style="margin:0 0 10px"><b>XR</b> 从硅光超节点开始出现，<b>OR</b> 从地月光链开始出现。视界计算机限定：SP 每抽百万分之一，EX 每抽亿分之一。${TIER_RULE[MR_TIER]}</p>
    <p class="note">XR、OR、SP、EX 和 MR 微调每级战力 ×1.3，其他档位每级增加基础战力的 30%。挂机产出仍按基础值每级增加 30%。</p>
    <div class="tier-rules">${TIERS.map((T,t)=>`<div class="tr">${tierTag(t)}<span>${T.name}</span><span class="rg num">${T.special?'逐卡定产':`${tierRange(t)} · ${fmt(T.base)}/s`}</span><span class="ct num">${MODELS_BY_TIER[t].length} 款</span></div>`).join('')}
    <div class="tr"><span class="tag">权重泄露</span><span class="rg">最强单卡产出 × 库存</span></div></div>`;
}
function renderSeries() {
  const si = seriesInfo(), boost = seriesBoost();
  $('#seriesProgress').textContent = `${si.done} / ${SERIES.length}`;
  $('#dexSetBonus').textContent = '×' + fmtMul(si.mul);
  $('#dexSeries').innerHTML = `<div class="panel-h"><h3>系列收藏</h3><span class="side">已完成 ${si.done}/${SERIES.length}，凑齐一组即生效</span></div>
    <div class="series-grid">${si.rows.map(({ se, own, full }) => `<div class="series${full ? ' full' : ''}">
      <div class="series-top"><span class="n">${esc(se.n)}</span><span class="b">${full ? '已生效 ' : ''}+${Math.round(se.b * boost * 100)}%</span></div>
      <div class="d">${esc(se.d)}</div>
      <div class="series-icons">${se.ids.map(id => { const m = MODEL_BY_ID[id]; const has = owned(m); return `<button type="button" class="sic plate-${id}${has ? '' : ' off'}" data-thumb="${id}" data-model="${id}" title="${esc(m.n)}" aria-label="${esc(m.n)}${has ? '' : '（未拥有）'}"></button>`; }).join('')}</div>
      <div class="series-foot"><div class="bar${full ? ' gold' : ''}"><i style="width:${own / se.ids.length * 100}%"></i></div><span class="num">${own}/${se.ids.length}</span></div>
    </div>`).join('')}</div>`;
}

/* =================== RENDER: BENCH =================== */
function renderBench() {
  const info = benchInfo(S.stage);
  const team = bestTeam(info.s,eventMultiplier('power'));
  const power = team.reduce((a, x) => a + x.pw, 0);
  const chance = power <= 0 ? 0 : Math.max(0, Math.min(1, (1.15 - info.req / power) / 0.3));
  const scaleMax = info.req * 1.6;
  const cd = Math.max(0, benchCooldown - Date.now());
  const lb = lastBench && lastBench.stage >= S.stage - 1 ? lastBench : null;
  const hero=$('#benchHero');
  const layout=[S.stage,S.set.numberFormat,S.tech.autoBench,...team.map(x=>x.m.id+':'+x.v)].join('|');
  if(hero.dataset.layout!==layout){
    hero.dataset.layout=layout;
    hero.innerHTML = `<div class="bench-hero">
      <div>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">${specTag(info.s)}<span class="muted" style="font-size:13px">奖励 ${info.gpu} 枚 GPU 芯片，产出永久 ×1.15</span></div>
        <div class="bench-name">${esc(info.name)}</div>
        <div class="bench-req"></div>
      </div>
      <div class="bench-stage">${S.stage + 1}<small>当前关卡</small></div>
    </div>
    <div class="gauge"><div class="bar"><i></i><span class="mark" style="left:${100 / 1.6}%"></span></div>
      <div class="gauge-legend"><span>0</span><span>通过线 ${fmt(info.req)}</span><span>${fmt(scaleMax)}</span></div></div>
    <div class="team">${team.map(x => `<div class="team-slot">${cardHTML(x.m, x.v, { mini: true, button: true })}<div class="pw${x.match ? ' match' : ''}"></div></div>`).join('') || '<div class="muted">还没有模型可以出战。</div>'}</div>
    <div class="bench-run">
      <button class="btn" id="benchBtn"></button>
      ${S.tech.autoBench ? `<span class="toggle-row"><button class="switch" role="switch" aria-checked="${S.autoBench}" id="autoBenchSw" aria-label="自动评测"></button>自动评测</span>` : '<span class="note">在研发中心解锁“自动评测”后可以挂机冲榜。</span>'}
      <span class="bench-out" hidden></span>
    </div>`;
  }
  textIfChanged($('.bench-req',hero),`通过线 ${fmt(info.req)} 分，你的战力 ${fmt(power)}，胜率约 ${Math.round(chance * 100)}%`);
  const bar=$('.gauge .bar i',hero);
  bar.style.width=Math.min(100,power/scaleMax*100)+'%';
  bar.style.background=chance>=1?'var(--ok)':'var(--copper)';
  $$('.pw',hero).forEach((el,i)=>textIfChanged(el,fmt(team[i].pw)+(team[i].match?' ×2':'')));
  const btn=$('#benchBtn');
  btn.disabled=cd>0 || !team.length;
  textIfChanged(btn,cd>0?'冷却中':'开始评测');
  $('#autoBenchSw')?.setAttribute('aria-checked',String(S.autoBench));
  const out=$('.bench-out',hero);
  out.hidden=!lb;
  if(lb){
    out.className='bench-out '+(lb.win?'win':'lose');
    textIfChanged(out,`${lb.name}：${fmt(lb.score)} 分，${lb.win?'通过':'未通过'}`);
  }
  textIfChanged($('#benchSide'), `评测加成 ×${fmtMul(benchMul())}`);
  const history=$('#benchList');
  if(history.dataset.stage===String(S.stage)) return;
  history.dataset.stage=S.stage;
  const done = [];
  for (let i = Math.max(0, S.stage - 40); i < S.stage; i++) { const b = benchInfo(i); done.push(`<div class="bench-done"><span class="n">${i + 1}</span>${specTag(b.s)}<span>${esc(b.name)}</span></div>`); }
  done.reverse();
  done.unshift(`<div class="bench-done next"><span class="n">${S.stage + 1}</span>${specTag(info.s)}<span>${esc(info.name)}</span></div>`);
  history.innerHTML = done.join('');
}

/* =================== RENDER: RESEARCH =================== */
function renderResearch() {
  for (const [id,gpu] of [['#bulkUpgradeBtn',false],['#bulkTechBtn',true]]) {
    const group = researchBulk(gpu), cost = nextResearchUpgrade(group,S[group.key])?.cost ?? Infinity;
    const button = $(id);
    button.dataset[gpu ? 'gpu' : 'cost'] = cost;
    button.disabled = S[group.currency] < cost;
  }
  updatePanelRows($('#upgList'), UPGRADES.map(u => {
    const lv = S.up[u.key], maxed = u.max !== null && lv >= u.max, c = upCost(u);
    return `<div class="upg${maxed ? ' maxed' : ''}"><div class="upg-top"><span class="n">${esc(u.name)}</span><span class="lv">Lv.${lv}${u.max !== null ? '/' + u.max : ''}</span></div>
      <div class="d">${esc(u.desc)}</div><div class="e">${esc(u.eff(lv))}${maxed ? '' : ' → ' + esc(u.eff(lv + 1))}</div>
      <button class="btn small" data-up="${u.key}" ${maxed ? 'disabled' : `data-cost="${c}"`} ${!maxed && S.tokens < c ? 'disabled' : ''}>${maxed ? '已满级' : `升级<span class="cost">${fmt(c)}</span>`}</button></div>`;
  }));
  const rc = rebirthCost();
  $('#rebirthPanel').innerHTML = `<div class="panel-h"><h3>版本迭代</h3><span class="side">当前 v${S.rebirths + 1}.0</span></div>
    <div class="rebirth"><div>
      <p class="desc" style="margin:0 0 8px">清空当前 Token，发布下一个大版本。卡片、升级、科技全部保留，产出倍率永久 +1。</p>
      <div style="display:flex;gap:18px;flex-wrap:wrap;align-items:baseline"><span class="mul">×${rebirthMul()} → ×${rebirthMul() + 1}</span><span class="muted">另得 ${rebirthGpu()} 枚 GPU 芯片</span></div>
      ${S.tech.autoReb ? `<div class="toggle-row" style="margin-top:10px"><button class="switch" role="switch" aria-checked="${S.autoReb}" id="autoRebSw" aria-label="自动迭代"></button>Token 足够时自动迭代</div>` : ''}
    </div>
    <button class="btn" id="rebirthBtn" data-cost="${rc}" ${S.tokens < rc ? 'disabled' : ''}>发布 v${S.rebirths + 2}.0<span class="cost">${fmt(rc)}</span></button></div>`;
  updatePanelRows($('#techGrid'), TECH.map(t => {
    const lv = S.tech[t.key], maxed = t.max !== null && lv >= t.max, c = t.cost(lv);
    const pins = t.max === null ? '' : `<span class="pins">${Array.from({ length: t.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;
    return `<div class="tech">${pins}<div class="n">${esc(t.name)}${t.max === null ? ` <span class="muted num" style="font-weight:500">Lv.${lv}</span>` : ''}</div><div class="d">${esc(t.desc)}</div>${t.key === 'onlineGpu' && maxed
        ? '<div class="e" id="gpuIncome"></div><progress id="gpuMinute" aria-label="在线 GPU 结算进度" max="60"></progress>'
        : `<div class="e">${esc(t.eff(lv))}${maxed ? '' : ' → ' + esc(t.eff(lv + 1))}</div>`}
      <button class="btn small ghost" data-tech="${t.key}" ${maxed || S.gpu < c ? 'disabled' : ''} data-gpu="${maxed ? '' : c}">${maxed ? '已完成' : `研发<span class="cost">${c} GPU</span>`}</button></div>`;
  }));
  refreshGpuIncome();
}
function refreshGpuIncome() {
  const line = $('#gpuIncome');
  if (!line) return;
  const seconds = Math.floor(S.localGpuMs / 1000);
  const rate = onlineGpuBase(lastYield, 0);
  textIfChanged(line, `${ONLINE_GPU_FORMAT.format(rate)} GPU／分钟 · ${60 - seconds} 秒后结算`);
  const bar = $('#gpuMinute');
  if (bar.value !== seconds) bar.value = seconds;
}

/* =================== RENDER: FEATS / PREFS =================== */
function renderFeats() {
  const avail = dailyAvail();
  const y = new Date(); y.setDate(y.getDate() - 1);
  const nextStreak = S.daily.last === dayKey(y) ? S.daily.streak + 1 : 1;
  const rw = dailyReward(avail ? nextStreak : S.daily.streak);
  updateStaticPanel($('#dailyPanel'), `<div><h3 style="margin:0 0 4px;font-size:16px">每日补给</h3>
    <div class="muted" style="font-size:13px">${avail ? `今天可以领取：约 ${fmt(rw.tokens)} Token（相当于 15 分钟产出）+ ${rw.gpu} 枚 GPU 芯片。` : `今天已领取，明天再来。当前连续 ${S.daily.streak} 天。`}连续 3 天、7 天领取会额外多给芯片。</div></div>
    <button class="btn" id="dailyBtn" ${avail ? '' : 'disabled'}>${avail ? '领取补给' : '已领取'}</button>`);
  const done = ACH.filter(a => S.ach[a.id]).length;
  textIfChanged($('#achSide'), `${done}/${ACH.length}`);
  updatePanelRows($('#achGrid'), ACH.map(a => {
    const unlocked = !!S.ach[a.id], secret = a.secret && !unlocked;
    const progress = !secret && !unlocked && a.progress ? ` · ${a.progress()}` : '';
    return `<div class="ach${unlocked ? ' done' : ''}"><span class="medal">${unlocked ? '✓' : '?'}</span><span><div class="n">${esc(secret ? '隐藏成就' : a.n)}</div><div class="d">${esc(secret ? '达成后揭晓' : a.d+progress)}</div></span><span class="rw">${secret ? '' : `+${a.r} GPU`}</span></div>`;
  }));
}
const PREFS = [
  ['sfx', '抽卡音效', '每次手动抽卡和升级时播放'],
  ['rareSfx', '稀有音效', '稀有卡、成就和热点时播放'],
  ['fx', '视觉特效', '稀有卡过场、粒子与卡片动效'],
  ['autoCine', '自动抽卡过场', '自动抽卡也按选定的过场规则播放'],
  ['hideCompleteDex', '图鉴隐藏已集齐模型', '只隐藏列表中五种变体都拥有的模型，不影响系列收藏']
];
function renderPrefs() {
  $('#saveImportPref').hidden = !!WORLD_CONFIG;
  renderSaveVaultPrefs();
  const cine = S.set.cine ?? defaultCinePrefs();
  const tiers = CINE_TIERS.map(id => {
    const tier = TIERS.find(t => t.id === id);
    return `<label><input type="checkbox" data-cine-tier="${id}" ${cine.tiers.includes(id) ? 'checked' : ''}>${tier?.glyph ? tier.name : id === 'LEAK' ? '权重泄露' : id}</label>`;
  }).join('');
  const mutes = Object.entries(INFO_GROUPS).map(([key, name]) => `<label><input type="checkbox" data-mute="${key}" ${isInfoMuted(key) ? 'checked' : ''}>${name}</label>`).join('');
  $('#prefList').innerHTML = PREFS.map(([k, n, d]) => `<div class="pref"><div><div class="n">${n}</div><div class="d">${d}</div></div><button class="switch" role="switch" aria-checked="${!!S.set[k]}" data-pref="${k}" aria-label="${n}"></button></div>`).join('') +
    `<div class="pref cine-pref"><div class="mode"><div class="n" id="cineModeLabel">抽卡过场稀有度</div><div class="seg" role="group" aria-labelledby="cineModeLabel">${[['default','原规则'],['custom','自选档位']].map(([mode,label]) => `<button data-cine-mode="${mode}" aria-pressed="${(mode === 'custom') === cine.custom}">${label}</button>`).join('')}</div></div><div id="cineTiers" class="pref-checks" role="group" aria-label="播放过场的档位" ${cine.custom ? '' : 'hidden'}>${tiers}</div></div>
    <div class="pref cine-pref"><div class="n" id="muteLabel">屏蔽次要信息</div><div class="pref-checks" role="group" aria-labelledby="muteLabel">${mutes}</div></div>` +
    `<div class="pref number-format-pref"><div class="n" id="numberFormatLabel">数字显示</div><div class="seg" role="group" aria-labelledby="numberFormatLabel">${[['chinese', '中文计数法'], ['scientific', '科学计数法']].map(([key,label]) => `<button type="button" data-number-format="${key}" aria-pressed="${S.set.numberFormat === key}">${label}</button>`).join('')}</div></div>` +
    `<div class="pref"><div><div class="n">主题</div><div class="d">默认跟随系统</div></div><div class="seg" id="themeSeg">${[['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(([k, n]) => `<button data-theme-opt="${k}" aria-pressed="${S.set.theme === k}">${n}</button>`).join('')}</div></div>`;
  $('#saveSide').textContent = account.uid
    ? '本机每 5 秒保存；账号云档每 30 秒同步一次'
    : saveVaultManagesLocal() ? '每 5 秒自动加密保存到本机' : '每 5 秒自动保存到本机';
  renderAccountPanel();
}
function applyTheme() {
  document.documentElement.toggleAttribute('data-static-cards', !S.set.fx);
  const t = S.set.theme;
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  else document.documentElement.removeAttribute('data-theme');
}

/* =================== AFFORDABILITY REFRESH =================== */
function refreshAfford() {
  if(currentView==='pull') clusterGoal();
  const poolRate = currentView==='pull' && $('#rates [data-leak-rate]');
  const detailRate = $('#modal [data-leak-rate]');
  if (poolRate || detailRate) {
    const rate = leakPercent(leakChance());
    if (poolRate) textIfChanged(poolRate,rate);
    if (detailRate) textIfChanged(detailRate,rate);
  }
  if(currentView==='research') refreshGpuIncome();
  const active = document.getElementById('view-' + currentView);
  if (currentView === 'pull' || currentView === 'research') for (const b of $$('[data-cost]', active)) {
    const c = Number(b.dataset.cost);
    if (b.classList.contains('pack')) b.classList.toggle('locked', S.tokens < c);
    else if (!b.closest('.maxed') && b.disabled !== (S.tokens < c)) b.disabled = S.tokens < c;
  }
  if (currentView === 'research') for (const b of $$('[data-gpu]', active)) {
    if (b.dataset.gpu === '') continue;
    const disabled = S.gpu < Number(b.dataset.gpu); if (b.disabled !== disabled) b.disabled = disabled;
  }
  const detail = $('#modal [data-train-id]');
  if (detail) refreshTrainButtons(detail);
}
