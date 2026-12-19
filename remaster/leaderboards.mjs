// One definition for the remaster's tabs, query keys, table headers and profile badges.
import assert from 'node:assert/strict';
const metrics = [
  ['tps','产出','Token/s',' Token/s'],
  ['pulls','抽卡','抽卡数',' 抽'],
  ['online_seconds','总在线','总在线时长',''],
  ['power','战力','评测战力',''],
  ['lifetime','累计 Token','累计 Token',''],
  ['rating','评分','评分',' 分'],
];
const keys = metrics.map(([key])=>key);
const labels = Object.fromEntries(metrics.map(([key,,label])=>[key,label]));
function change(source, match, value) {
  assert(typeof match === 'string' ? source.includes(match) : match.test(source), 'Ranking source changed: '+match);
  return source.replace(match,()=>value);
}
export function boardMarkup(html) {
  const tabs = metrics.map(([key,text],i)=>'<button type="button" data-lb="'+key+'" aria-pressed="'+(i===0)+'">'+text+'</button>').join('\n');
  html = change(html, /<div class="seg" id="lbSeg">[\s\S]*?<\/div>/, '<div class="seg" id="lbSeg" role="group" aria-label="排行榜类别">'+tabs+'</div>');
  return change(html,'七项排行各取前 10 名，另列我的排名。','六项排行各取前 10 名，另列我的排名。产出和战力不计热点与活动加成。');
}
export const boardStyle =
  '.panel:has(#lbSeg){container-type:inline-size}#lbSeg{display:grid;grid-template-columns:repeat(4,1fr) 1.55fr 1fr;max-width:100%;flex:1 1 410px}'+
  '#lbSeg button{white-space:nowrap;min-height:36px;padding:6px 4px}'+
  '@container (max-width:420px){#lbSeg{grid-template-columns:repeat(3,minmax(0,1fr))}#lbSeg button{font-size:12px;padding-inline:1px}}';

// Re-evaluate the strongest card without lab hotspots before copying leaked weights.
function rankingYield() {
  const labs = labStats();
  let sum = 0, best = 0;
  for (const m of MODELS) {
    const counts = S.cards[m.id];
    if (!total(counts)) continue;
    const unit = modelBase(m) * trainMul(m.id) * labs[m.lab].mul;
    sum += rawUnits(counts) * unit;
    best = Math.max(best, unit * VARIANTS[bestVar(counts)].mul);
  }
  return (sum + leakOutput(best)) * globalMul(true);
}
function boardValue(key, value) {
  if (key === 'online_seconds') return clock(value*1000);
  if (key === 'rating') return value.toFixed(2);
  return fmt(value);
}
export function boardScript(k,s) {
  const edit = (from,to)=>{s=change(s,from,to)};
  if (k==='core/economy') {
    edit('function globalMul() {','function globalMul(ranked = false) {');
    edit("worldMul() * buffMul('frenzy') * eventMultiplier('income')", "worldMul() * (ranked ? 1 : buffMul('frenzy') * eventMultiplier('income'))");
    s+='\n'+rankingYield.toString();
  }
  if (k==='core/progression') {
    edit('function cardPower(m, v, count, spec)', 'function cardPower(m, v, count, spec, ranked = false)');
    edit("* buffMul('bench') *", "* (ranked ? 1 : buffMul('bench')) *");
    edit('function bestTeam(spec, powerFactor = 1)', 'function bestTeam(spec, powerFactor = 1, ranked = false)');
    edit('cardPower(m, v, c[v], spec)', 'cardPower(m, v, c[v], spec, ranked)');
  }
  if (k==='services/cloud') {
    edit('bestTeam(benchInfo(S.stage).s)', 'bestTeam(benchInfo(S.stage).s, 1, true)');
    edit('tps: computeYield()', 'tps: rankingYield()');
    edit('team: publicTeam(d.team,id)', 'online_seconds: Number.isSafeInteger(d.online_seconds) && d.online_seconds >= 0 ? d.online_seconds : null,\n    rating: Number.isFinite(d.rating) ? d.rating : null,\n    team: publicTeam(d.team,id)');
  }
  if (k==='services/leaderboard') {
    edit(/const EXTRA_SCORES = .*;\s*const BOARD_KEYS = .*;/,
      'const BOARD_KEYS = '+JSON.stringify(keys)+';\nconst EXTRA_SCORES = BOARD_KEYS.filter(key=>key!=="tps" && key!=="pulls");');
    edit("let res = await read(seven + ',top_cards');", "let res = await read(seven + ',online_seconds,rating,top_cards');\n  if (missingScoreColumn(res.error)) res = await read(seven + ',top_cards');");
    edit(/\} catch \{\s*const prior = b.issues\[key\]/, "} catch (err) {\n    if (missingScoreColumn(err) && (key==='rank:online_seconds'||key==='rank:rating')) {\n      b.boards[key.slice(5)]={at:Date.now(),migrating:true}; delete b.issues[key]; return false;\n    }\n    const prior = b.issues[key]");
  }
  if (k==='ui/world') {
    edit(/const label = \{ tps:.*\}\[key\];/,'const label = '+JSON.stringify(labels)+'[key];');
    edit('<span class="ic">${sharedArt(sm)}</span>','<span class="ic plate-${sm.id}"></span>');
    edit(/<span class="ic">\$\{sharedArt\(m(?:,r\.v)?\)\}<\/span>/,'<span class="ic plate-${m.id}"></span>');
    edit('fmt(p[key])' ,'boardValue(key,p[key])');
    edit('此榜等待数据库更新；原有四榜仍可使用。','此榜等待服务器更新。');
    s+='\n'+boardValue.toString();
  }
  if (k==='ui/profile') {
    edit(/const PROFILE_STATS = [\s\S]*?;/,'const PROFILE_STATS = '+JSON.stringify(metrics.map(([key,name,,unit])=>[key,name,unit]))+';');
    edit('<span class="profile-art">${sharedArt(m)}</span>', '<span class="profile-art plate-${m.id}">${sharedArt(m,c.v,true,true)}</span>');
    edit('const [p, titles] = await Promise.all([readLabProfile(id),readWornTitles([id]).catch(() => ({}))]);', `const pendingTitle = readWornTitles([id]).catch(() => ({}));
    const p = await readLabProfile(id);`);
    edit("$('#profileTitle').innerHTML = styledLabName(p.name,role) + labTitleBadge(titles[id],true);", `$('#profileTitle').innerHTML = styledLabName(p.name,role);
    pendingTitle.then(titles => {
      if (seq === profileRequest && dlg.open && titles[id]) $('#profileTitle').insertAdjacentHTML('beforeend',labTitleBadge(titles[id],true));
    });`);
    edit('fmt(p[key])+unit'  ,'boardValue(key,p[key])+unit');
  }
  if (k==='ui/bindings') edit('lbMode = b.dataset.lb; renderWorld();', 'if (!BOARD_KEYS.includes(b.dataset.lb)) return; lbMode = b.dataset.lb; renderWorld(); if (cloud.board) void boardTick();');
  return s;
}
