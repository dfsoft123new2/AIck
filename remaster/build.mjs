import {createHash} from 'node:crypto';
import {stripLegacy} from './strip-legacy.mjs';
import { copyFile, mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';
import assert from 'node:assert/strict';
const loc = path => new URL(path,import.meta.url);
const online = process.argv.includes('--online');
const qa = process.argv.includes('--qa');
if (online && qa) throw new Error('--online cannot be combined with --qa.');
const onlineUrl = process.env.FRONTIER_SUPABASE_URL || '';
const onlineKey = process.env.FRONTIER_SUPABASE_PUBLISHABLE_KEY || '';
const appNamespace = online ? 'aick-remaster-online-v1' : process.env.FRONTIER_APP_NAMESPACE || 'frontier-online-reset-v1';
if (!/^[A-Za-z0-9][A-Za-z0-9_:-]{0,127}$/.test(appNamespace)) {
  throw new Error('FRONTIER_APP_NAMESPACE must contain only letters, numbers, _, :, or -.');
}
if (online) {
  if (!onlineUrl || !onlineKey) throw new Error('Online remaster build needs FRONTIER_SUPABASE_URL and FRONTIER_SUPABASE_PUBLISHABLE_KEY.');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(onlineUrl)) throw new Error('FRONTIER_SUPABASE_URL must be the HTTPS URL of the new Supabase project.');
  if (/service_role|sb_secret|postgres(?:ql)?:\/\//i.test(onlineKey)) throw new Error('The online remaster build accepts only the public publishable/anon key.');
  if (process.env.FRONTIER_LOCAL_SAVE_FROM_URL) throw new Error('The online remaster build cannot use FRONTIER_LOCAL_SAVE_FROM_URL.');
}
const text = path => readFile(loc(path),'utf8');
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g,'');
const rows=[];
let lab;
for(const line of (await text('catalog.txt')).split(/\r?\n/).map(x=>x.trim()).filter(Boolean)) {
  if(line.startsWith('@')) {lab=line.slice(1);continue;}
  const [n,rating,c,d]=line.split('|');
  const [,s,value]=rating.match(/^(all|mm|ef|ag|cd|rs)((?:11|10|[1-9])(?:,(?:11|10|[1-9])){3}|pending|research)$/) || [];
  assert(n&&s&&c&&d&&lab,line);
  rows.push({id:'rm-'+slug(n),lab,n,s,c,d,...(['pending','research'].includes(value)?{st:value}:{a:value.split(',').map(Number)})});
}
const data=await text('data.js');
const validate = new Function('EXPANSION',data+`\nreturn {MODELS,LABS,SERIES,TIERS,PACKS,TECH,VARIANTS,MODELS_BY_TIER,HIDDEN_MODELS,TIER_RULE,TIER_CUTS,UPGRADES,ACH}`);
const {MODELS,LABS,SERIES,TIERS,PACKS,TECH,VARIANTS,MODELS_BY_TIER,HIDDEN_MODELS,TIER_RULE,TIER_CUTS,UPGRADES,ACH}=validate(structuredClone(rows));
assert.equal(TIERS.map(t=>t.id).join(' '),'N R SR SSR UR LR XR OR SP EX MR');
assert.equal(VARIANTS[4].key,'ultra');assert.equal(TECH.length,20);assert(TECH.slice(0,15).every(t=>t.cost(0)<1000));
assert.deepEqual(TECH.slice(15).map(t=>[t.key,t.max,t.cost(0)]), [['onlineGpu',1,200],['autoNews',1,1200],['doubleDraw',9,6000],['doubleCopies',9,8000],['doubleSpeed',9,12000]]);
assert.deepEqual(PACKS.map(p=>p.id),[1,2,9,3,4,10,5,6,11,7,8,12]);
const poolsFor = id => PACKS.filter(p=>p.r.some(([t,w])=>TIERS[t].id===id && w>0)).map(p=>p.id);
assert.equal(HIDDEN_MODELS.length,0);
const regular=MODELS.filter(m=>m.a).length;
assert.equal(regular,784);
assert.equal(MODELS.length,regular+92);
assert.equal(MODELS[140].id,'wonderfull');
assert.deepEqual(['LR','XR','OR'].map(t=>poolsFor(t)[0]),[9,4,6]);
const mr=MODELS_BY_TIER.at(-1);
assert.equal(new Set(mr.map(m=>m.base)).size,mr.length);
assert(mr.every(m=>m.base>0 && m.sourcePack));
assert.equal(mr.length,92);
const mrIds=mr.map(m=>m.id).sort();
for (const [i,p] of PACKS.entries()) {
  assert(!p.hiddenModel && !p.hiddenChance);
  assert(p.pt<8 && p.r.every(([t,w])=>t<8 && w>0));
  const {entries,total,weights}=p.mr;
  assert.deepEqual(entries.map(e=>e.model.id).sort(),mrIds);
  assert.deepEqual(p.rare.filter(([t])=>t===10),[]);
  assert.equal(weights.reduce((a,b)=>a+b,0),total);
  for(const [j,e] of entries.entries()) {
    assert(e.chance===weights[j] && Number.isFinite(e.chance) && e.chance>0);
    if(j) assert(e.model.base<entries[j-1].model.base && e.chance>entries[j-1].chance);
    if(i) assert(e.chance>=PACKS[i-1].mr.weights[j]);
  }
  assert.deepEqual(p.rare, i===11 ? [[8,1e-6],[9,1e-8]] : []);
  assert(p.rare.every(([,w])=>w>0) && p.rare.reduce((sum,r)=>sum+r[1],0)<.01);
}
const best=mr.reduce((a,b)=>a.base>b.base?a:b);
assert(best.base>TIERS[9].base && best.base<=3.3e12 && PACKS.at(-1).mr.weights[0]<1e-6);
assert(PACKS.at(-1).mr.weights[0]/PACKS[0].mr.weights[0]>1e7);
// Bound the chance of any XR-output MR during the first 100k starter pulls.
assert(PACKS[0].mr.entries.filter(e=>e.model.base>=TIERS[6].base).reduce((v,e)=>v+e.chance,0)*1e5<1e-6);
assert(TIERS.slice(1,-1).every((t,i)=>t.base>TIERS[i].base));
const names=new Set(),ids=new Set();
for(const m of MODELS){
  const k=m.n.toLowerCase().replace(/[ ._-]/g,'');
  assert(!names.has(k)&&!ids.has(m.id)&&LABS[m.lab]&&TIERS[m.t],m.n);
  if(m.a) assert(m.a.length===5 && m.a.every(v=>Number.isInteger(v)&&v>=1&&v<=11) && m.score===m.a.reduce((a,b)=>a+b,0) && m.t===TIER_CUTS.findLastIndex(v=>v<=m.score),m.n);
  names.add(k);ids.add(m.id);
}
// Exactly one 11 in each column: ability, influence, peak usage, originality, experience.
for (const [axis,winner] of ['rm-gpt63astra','r1','gpt35','transformer','neon'].entries()) {
  const peaks=MODELS.filter(m=>m.a?.[axis]===11).map(m=>m.id);
  assert.deepEqual(peaks,[winner],`Expected ${winner} as the sole 11 in rating column ${axis}`);
}
assert(names.size>600);
for(const field of ['id','n']) assert.equal(new Set(SERIES.map(s=>s[field])).size,SERIES.length,field);
for(const series of SERIES) {
  assert.equal(new Set(series.ids).size,series.ids.length,series.n);
  for(const id of series.ids) assert(ids.has(id),`${series.n}: ${id}`);
}
assert(MODELS_BY_TIER.every((pool,t)=>pool.length&&PACKS.some(p=>t===TIERS.length-1?p.mr.entries.length===pool.length:p.r.some(([tier,w])=>tier===t&&w>0)||p.rare.some(r=>r[0]===t))));
console.log({total:MODELS.length,added:rows.length,tiers:MODELS_BY_TIER.map(p=>p.length)});
for(const pack of PACKS){
  assert(Math.abs(pack.r.reduce((n,[,w])=>n+w,0)-1)<1e-12,pack.name);
  assert(pack.r.some(([t])=>t===pack.pt),pack.name);
}
// Art die IDs are stable even when gameplay ranks change.
const dies=['N','R','SR','SSR','UR','LR','MR','OR','SP',null,'EX','LEAK','XR'];
const prints=[...MODELS.map(m=>[m.id,dies.indexOf(TIERS[m.t].id),LABS[m.lab].sym]),['leak',11,'Ω']];
await writeFile(loc('paint.json'),JSON.stringify(prints));
if (process.argv.includes('--manifest')) process.exit(0);
const previews=await text('previews.css');
for(const [id] of prints) assert(previews.includes('.plate-'+id+'{'),`Run compact.py for ${id}`);
for(const dir of ['art','thumb','compact']) {
 const files=new Set(await readdir(loc(dir)));
 for(const [id] of prints) assert(files.has(id+'.webp'),`Missing ${dir}/${id}.webp`);
}
const crypto=(await build({stdin:{contents:'export {gcm} from "@noble/ciphers/aes.js"',resolveDir:fileURLToPath(loc('../'))},bundle:true,format:'iife',globalName:'saveSyncCrypto',write:false,minify:true})).outputFiles[0].text;
const sources=JSON.parse(await text('sources.json'));
const ranks=online?await import('./leaderboards.mjs'):null;
const gate=online?await import('./online-auth.mjs'):null;
const titleArt=await (await import('./regalia/build.mjs')).titleBadges();
const own={data:'data','core/state':'state','ui/views':'views','ui/cards':'cards','ui/bindings':'bindings'};
export {scripts,sources,rows};
const scripts=await Promise.all(sources.map(async k=>{
 let s=await text((own[k]||'../src/'+k)+'.js');
 if(online && k==='services/save-transfer') return text('online-save-recovery.js');
 if(online && k==='ui/views') s=s.replace(/^[ \t]*\$\('#saveImportPref'\)\.hidden = !!WORLD_CONFIG;[ \t]*\r?$/m,'');
 if(k==='ui/titles') s=titleArt.integrate(s);
 if(k==='release-dates') {
   const extra=JSON.parse(await text('release-dates.json'));
   for(const [id,[date,kind,url]] of Object.entries(extra)) {
     assert(ids.has(id) && /^\d{4}-\d{2}(-\d{2})?$/.test(date) && kind && url.startsWith('https://'),id);
   }
   s+='\nObject.assign(RELEASE_DATES,'+JSON.stringify(extra)+');';
 }
 if(k==='ui/router')s=s.replace(/^.*syncHiddenDex\(false\).*$/gm,'');
 if(k==='util') {
   const branch = "if (scientific) return n === 0 ? '0' : fmtScientific(n);";
   assert(s.includes(branch), 'Shared number formatter changed');
   s=s.replace(branch, 'if (scientific) return formatRemasterNumber(n);');
 }
 if(k==='ui/tier-cine') return text('xr-cine.js');
 if(k==='ui/tier-art') s=s.replace('const UNKNOWN_TIER = 9;', 'const UNKNOWN_TIER = QUESTION_TIER;');
 if(k==='core/economy') {
   const base='1e-4 * Math.pow(2, S.tech.leak)';
   assert(s.includes(base), 'Shared leak odds changed');
   s=s.replace(base,'LEAK_BASE * Math.pow(2, S.tech.leak)').replace('sum + S.leaks * best','sum + leakOutput(best)');
 }
 if(k==='core/progression')s=s.replace('m.t >= 9 ? 1.3','m.t >= XR_TIER ? 1.3');
 if(k==='core/draw')s=s.replace('t: 7, v: 3','t: EX_TIER, v: 3').replace('if (t > stats.maxTier)','if (t !== MR_TIER && t > stats.maxTier)');
 if(k==='core/bulk-draw')s=s.replace('t:7,v:3','t:EX_TIER,v:3').replace('if (m.t > stats.maxTier)','if (m.t !== MR_TIER && m.t > stats.maxTier)');
 if(k==='runtime')s=s.replace('continueLocalSaveAfterCutover();','');
 if(k==='services/online-gpu') {
   const show='line.hidden = false;';
   const base='(tier / 10 + hidden * hiddenGpuBonus(S.tech.hiddenGpu) + mr * 0.1) * (typeof onlineGpuMul === "function" ? onlineGpuMul(S.tech.onlineGpu) : 1)';
   assert(s.includes(show) && s.includes(base), 'Shared online GPU service changed');
   s=s.replace(base,'tier / 10 + mr * 0.1')
      .replace(/  const hidden = typeof hiddenModelCount.*|  const hiddenText = .*|  hidden \?\?= counts.hidden;/g,'')
      .replace('{hidden,mr}','{mr}').replaceAll('counts.hidden, counts.mr','null, counts.mr').replace('${hiddenText}','')
      .replace('function onlineGpuBase(tps, hidden = null, mr = null) {',`function onlineGpuBase(tps, unused = null, mr = null) {\n  if (!S.tech.onlineGpu) return 0;`)
      .replace(show,`$&\n  if (!S.tech.onlineGpu) return textIfChanged(line, '在线 GPU 未解锁 · 前往研发中心，消耗 200 GPU 开启。');`);
 }
 if(k==='ui/reveal') s=s.replace(/function resultScore\(r\).*/, 'function resultScore(r) { return r.leak ? 1e9 : rarityRank(r)*100 + r.v*2 + Number(!!r.isNew); }')
   .replace('hits.slice(-8) : hits).map','hits.slice(-8) : hits).map')
   .replace('const r = sorted[0];',`const r = sorted[0];
  if (r?.leak || r?.t >= XR_TIER) return r;
  const special = sorted.find(card=>card.t===MR_TIER);
  if (special) return special;`)
   .replace('!cineOpen || isHorizonResult(cine)','!cineOpen || mayInterrupt(cine)');
 if(k==='ui/effects') s=s.replace('f.focus(), 30','f.focus({preventScroll:true}), 30').replace(/  const bang = isExclamationResult\(r\);[\s\S]*?(?=  if \(\$\('#adminCardReveal'\))/, '  const priority = mayInterrupt(r);\n')
   .replace(/  const modern = skinForVariant\(r.v\)[\s\S]*?(?=  c.classList.add\('open'\); cineOpen)/,`  clearTimeout(cineCloseTimer);
  c.toggleAttribute('data-replay',replay);
  mountReveal(c,m,r,replay,!S.set.fx,fmt);
`)
   .replace('if (scene || replay) {','{')
   .replace(/  if\(materialArchive\) \{[\s\S]*?\n  \}/,'')
   .replace(/function rareCineSound\(r\) \{[\s\S]*?\n\}/,`function rareCineSound(r) { return {reveal:r}; }
function mayInterrupt(r){
  return cineResult && compareReveals(r,cineResult)>0 && (r.leak || r.t!==cineResult.t) && (r.leak || r.t>=XR_TIER);
}`)
   .replace('if (bang) { try { playBangSound', 'if (bang?.reveal) { playRevealScore(bang.reveal); return; }\n  if (bang) { try { playBangSound');
 if(k==='ui/moderation')s=s.replaceAll('MODELS_BY_TIER[OMEGA_TIER]','MODELS_BY_TIER[EX_TIER]');
 return stripLegacy(k,ranks ? gate.authScript(k,ranks.boardScript(k,s)) : s);
}));
const wordmark=(await readFile(loc('fonts/frontier-circuit.woff2'))).toString('base64');
// Keep title textures outside the critical HTML; version by content for long-lived tabs.
// Preview sheets also contain the compact foils and cinematic fallbacks.
const atlasCSS=online ? (await text('atlas.css'))
  .replace('background-image:var(--preview)!important','background-image:var(--local-print,var(--preview))!important')
  // Dynamically loaded art/compact/thumb files are single images, not atlas sheets.
  .replace(/background-size:3000% (?:2900|3000)%/g,'background-size:var(--local-size,3000% 3000%)') : '';
if(online) for(const [id] of prints) assert(atlasCSS.includes('.plate-'+id+'{'),`Run python remaster/atlas.py for ${id}`);
const effectsCSS=previews.split('\n').filter(r=>r.startsWith('.card.edition.')||r.startsWith('.rev-world.scene-')).join('\n');
for(let i=0;i<5;i++) assert(effectsCSS.includes(`.card.edition.v${i}.compact`));
assert(effectsCSS.includes('.rev-world.scene-'));
const titleFiles = new Map();
const titleCSS = online ? titleArt.css.replace(/url\(data:image\/webp;base64,([A-Za-z0-9+/=]+)\)/g, (_,encoded)=>{
 const bytes=Buffer.from(encoded,'base64');
 const name=createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.webp';
 titleFiles.set(name,bytes);
 return `url(regalia/${name})`;
}) : titleArt?.css;
const style=(await Promise.all(['../src/style','../src/ui/tier-cine','../src/ui/admin-card','../src/ui/debug-guard','edition','cine','fonts','interface','screens'].map(k=>text(k+'.css')))).join('\n')
 .replace(/^\.cine\[data-scene=singularity\].*$/gm,'').replace('[data-scene=singularity],','')
 .replace('url(fonts/frontier-circuit.woff2)',`url(data:font/woff2;base64,${wordmark})`)+'\n'+(online ? effectsCSS+atlasCSS.replace('.card.edition .art[class*="plate-"]', '.card.edition .art[class*="plate-"],:is(.ic,.sic,.chat-avatar-model,.profile-art,.room-tile)[class*="plate-"]') : previews)+(titleCSS||'')+(ranks?.boardStyle||'')+(gate?.style||'');
const test=qa;
const sdk = online ? `/* ${await text('../node_modules/@supabase/supabase-js/LICENSE')} */\n${(await text('../node_modules/@supabase/supabase-js/dist/umd/supabase.js')).replace(/<\/script/gi, '<\\/script')}\n` : '';
const worldConfig = online ? {url: onlineUrl, key: onlineKey, authStorageKey: `${appNamespace}:auth:${new URL(onlineUrl).hostname}`} : null;
const script=`'use strict';
const FRONTIER_APP_NAMESPACE=${JSON.stringify(appNamespace)};
const DEV_BUILD=false,SELF_HOST_TEST=false,OFFLINE_ENDGAME_GPU=false,OFFLINE_RELEASE_EDITION=${JSON.stringify(online ? null : 'remaster')},LOCAL_SAVE_SOURCE_URL='',WORLD_CONFIG=${JSON.stringify(worldConfig)};
const pullTest=Object.freeze({speed:()=>1,count:()=>null,mount(){},reset(){},refresh(){}});
/* ${await text('../node_modules/@noble/ciphers/LICENSE')} */
${crypto}
const EXPANSION=${JSON.stringify(rows)};
const finaleProfile=()=>null;
${await text('edition.js')}
${scripts.join('\n')}
`;
for(const needle of ['mountReveal(c,m,r,replay,!S.set.fx,fmt)','sum + leakOutput(best)','m.t >= XR_TIER ? 1.3','t !== MR_TIER && t > stats.maxTier','m.t !== MR_TIER && m.t > stats.maxTier']) assert(script.includes(needle),needle);
assert(!script.includes('filter(r=>MODEL_BY_ID[r.id]?.t!==MR_TIER)'), 'MR broadcast exclusion must stay removed');
new Function(script);
const [{ code: compactScript }, { code: compactStyle }] = await Promise.all([
  transform(script, { minifySyntax: true, minifyWhitespace: true, legalComments: 'eof' }),
  transform(style, { loader: 'css', minify: true, legalComments: 'none' }),
]);
const admin=await text('../src/ui/admin-card-reveal.html');
const template=await text('../src/page.html');
const screenMarks={
 pull:'M4 3h16v7H4zM4 14h16v7H4zM7 6.5h2M7 17.5h2M16 6.5h1M16 17.5h1',
 models:'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
 dex:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 bench:'M3 20h18M5 16v-3h3v3m3 0V9h3v7m3 0V4h3v12',
 research:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 feats:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15l-2 7 6-3 6 3-2-7M9 9l2 2 4-4',
 prefs:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z'
};
const html=(ranks?gate.markup(ranks.boardMarkup(template)):template)
 .replace(/<h2 class="view-title" id="h-([a-z]+)">/g,(tag,key)=>screenMarks[key]?tag+`<svg class="page-mark" aria-hidden="true" viewBox="0 0 24 24"><path d="${screenMarks[key]}"/></svg>`:tag).replace(/^<link[^\r\n]*https:\/\/fonts\.[^\r\n]*/gm,'')
 .replace(/^.*id="(?:layerSwitch|vaultLayerFilter)".*$/gm,'').replaceAll('全服奇点进度','全服抽卡进度')
 .replace(/^.*id="toggleHiddenDex".*$/gm,'')
 .replace(/<div id="hiddenDex"[\s\S]*?(?=<div class="panel">)/,'')
 .replace(/<span id="dexHiddenCount"[^>]*><\/span>|<div id="dexHidden"[^>]*><\/div>/g,'')
 .replace('dexPinned dexHidden dexLabGroups','dexPinned dexLabGroups')
 .replace('<label for="dexTier">稀有度</label>', '<input id="dexSearch" class="input" type="search" placeholder="搜索模型、实验室或集群" aria-label="搜索模型、实验室或集群"><label for="dexTier">稀有度</label>')
 .replace('<div class="panel" id="tierRules"></div>', '<details class="panel dex-fold"><summary>评分与稀有度规则</summary><div id="tierRules"></div></details>')
 .replace('<div class="panel" id="dexSeries"></div>', '<details class="panel dex-fold"><summary>系列收藏 <span id="seriesProgress"></span></summary><div id="dexSeries"></div></details>')
 .replace('算力祈愿 · Frontier Pull','算力祈愿 · 重置版').replace('>FRONTIER PULL<','>FRONTIER PULL · 重置版<')
 .replace(/<details class="panel patch-notes">[\s\S]*?<\/details>/, `<details class="panel patch-notes"><summary>重置版 · 规则变更</summary>
 <ul><li>开局赠送标准版 N「ADALINE」和 1,000 Token。新档与前一版分开保存。</li>
 <li>12 个集群，${regular} 张五项评分卡，${mr.length} 张 MR 特殊卡由全部集群共享。视界计算机限定：SP 每抽百万分之一，EX 每抽亿分之一。</li>
 <li>GPU 科技树新增「在线 GPU」（200 GPU）和「自动热点」（1,200 GPU）。在线 GPU 解锁后按 Token 产出档位结算，每种已拥有的 MR 模型额外提供 0.1 GPU／分钟；在线 GPU 只在游戏运行时结算，关闭期间不计时、不补领。</li>
 <li>GPU 科技树补回「双核推理」「瞬时推理」「镜像复制」：分别提高每抽倍率、自动抽卡速度倍率和复制倍率，最高 9 级。</li>
 <li>XR、OR、SP、EX 和 MR 每级微调战力 ×1.3。挂机产出仍按基础值每级增加 30%。权重泄露基础概率为百万分之一（0.0001%），每张复制最强单卡的全部产出。</li></ul></details>`)
 .replace('<div class="packs" id="packs"></div>', '$&<div id="clusterGoal" hidden><b></b><span></span><progress max="1"></progress></div>')
 .replace('<!-- @admin-card-reveal -->',()=>admin).replace('/* @styles */',()=>compactStyle)
 .replace('<!-- @scripts -->','<!-- @scripts -->');
const output = online ? loc('../dist/online-pages/index.html') : loc(test ? 'qa.html' : 'index.html');
if (online) {
 assert(titleFiles.size>=11);
 const badges=new URL('regalia/',output);
 await mkdir(badges,{recursive:true});
 await Promise.all([...titleFiles].map(([name,bytes])=>writeFile(new URL(name,badges),bytes)));
 // Publish all relative resources next to the HTML, including reveal art and font subsets.
 for(const dir of ['art','thumb','compact','foil','stage','fonts']) {
   const dest=new URL(dir+'/',output);
   await mkdir(dest,{recursive:true});
   const names=['art','thumb','compact'].includes(dir) ? prints.map(([id])=>id+'.webp') :
     (await readdir(loc(dir))).filter(name=>name.endsWith(dir==='fonts'?'.woff2':'.webp'));
   for(let i=0;i<names.length;i+=32) await Promise.all(names.slice(i,i+32).map(name=>
     copyFile(loc(dir+'/'+name),new URL(name,dest))));
 }
}
// Remove local file transfer controls at build time, including recovery downloads.
const page = online ? html
 .replace(/<div class="pref" id="saveExportPref">[\s\S]*?(?=<div class="pref" id="saveVaultPref")/, '')
 .replace(/<button [^>]*id="saveRecoveryDownload"[^>]*>[^<]*<\/button>/, '') : html;
if (online) {
 assert(!/signInAnonymously|restoreGuestSession|guest_session_required|\.auth\.signUp\(|\/functions\/v1\/frontier-username/.test(script));
 assert(script.includes('/functions/v1/frontier-entry') && !script.includes('turnstile/v0/api.js'), 'Online username gate missing');
 assert(!/id="save(?:Export|Import|RecoveryDownload)/.test(page), 'Online save transfer controls');
 assert(!/downloadSaveFile|exportCurrentSave|importOfflineSave|saveImportPref|saveRecoveryDownload/.test(script), 'Online save transfer handlers');
}
for(const bundle of [page,script]) assert.doesNotMatch(bundle,/layerSwitch|vaultLayer|singularity(?:Enabled|Gate|Compute|Double|Deck)|layer(?:Hidden|Models|Cores|Marks)|filmPlate|advancedModels|S\.layer\b|MILESTONE_CRESTS|奇点层数/);
async function onlinePage(){
 // Stable URLs let browsers reuse the SDK and game independently across releases.
 async function asset(prefix,source){
   const digest=createHash('sha256').update(source).digest('hex').slice(0,20);
   const name=`${prefix}-${digest}.js`;
   await writeFile(new URL(name,output),source);
   return `<script defer src="${name}" fetchpriority="high"></script>`;
 }
 const game=await transform(`(()=>{${compactScript}})();`,{minify:true,legalComments:'eof'});
 const modules=await Promise.all([asset('client',sdk),asset('game',game.code)]);
 const loader=await text('startup.html');
 // Keep the boot UI ahead of all heavyweight CSS, including atlas and foils.
 const [block,raw]=page.match(/<style>([\s\S]*?)<\/style>/);
 const saveAsset=async(prefix,ext,bytes)=>{
   const name=prefix+'-'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.'+ext;
   await writeFile(new URL(name,output),bytes);
   return name;
 };
 let css=raw;
 for(const [token,data] of raw.matchAll(/url\(data:image\/webp;base64,([a-zA-Z0-9+/=]{10000,})\)/g)){
   const file=await saveAsset('plate','webp',Buffer.from(data,'base64'));
   css=css.replace(token,'url('+file+')');
 }
 // A second layer survives even when the separate atlas request fails.
 const mini=(await readFile(loc('atlas-mini.webp'))).toString('base64');
 assert(css.includes('var(--local-print,var(--preview))'));
 css=css.replace('var(--local-print,var(--preview))',`var(--local-print,var(--preview),url(data:image/webp;base64,${mini}))`);
 const sheet=await saveAsset('interface','css',css);
 const critical=`<style>html,body{margin:0;background:#e4ece6;color:#163334;font-family:system-ui,sans-serif}html.booting body>:not(#intro){display:none!important}html.booting #intro{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:20px}html.booting #introMark{display:none}html.booting #intro h1{letter-spacing:.16em}html.booting #intro .en{font:12px monospace}html.booting #intro p{font-size:14px}</style>`;
 const head=critical+`<link rel="preconnect" href="${new URL(onlineUrl).origin}" crossorigin><link rel="preload" as="style" href="${sheet}">${modules.join('')}`;
 // A body stylesheet after the meter gates deferred scripts, not the first paint.
 const link=`<link rel="stylesheet" href="${sheet}" onload="document.documentElement.classList.remove('booting')" onerror="document.querySelector('#bootMeter span').textContent='界面加载失败，请刷新';document.querySelector('#bootMeter button').hidden=false">`;
 return page.replace('<html ', '<html class="booting" ').replace('<!-- @scripts -->','').replace(block,()=>head).replace('<button class="btn go" id="introGo"',tag=>loader+tag).replace(/(id="introGo"[^>]*>[\s\S]*?<\/button>\s*<\/div>)/,m=>m+link);

}
const rendered = online ? await onlinePage() : page.replace('<!-- @scripts -->', () => `${sdk ? `<script>${sdk}</script>\n` : ''}<script>\n${test?compactScript:`(()=>{${compactScript}})();`}\n</script>`);
if(online) await (await import('./supabase/build-server.mjs')).buildServer({MODELS,TIERS,TECH,ACH,VARIANTS,UPGRADES});
if(online){
 // Only visible icons compete for bandwidth with the card faces.
 const stamp=createHash('sha256');
 for(const dir of ['art','compact','thumb'])for(let i=0;i<prints.length;i+=32){
   const chunk=await Promise.all(prints.slice(i,i+32).map(([id])=>readFile(loc(dir+'/'+id+'.webp'))));
   chunk.forEach(bytes=>stamp.update(bytes));
 }
 const visiblePrints = (await text('visible-prints.js')).replace('__PRINT_VERSION__',stamp.digest('hex').slice(0,16));
 await writeFile(output,rendered.replace('</body>',()=>`<script>${visiblePrints}</script></body>`));
} else await writeFile(output, rendered);
// A save-free contact sheet: same drawing routines, no game state or hidden-card spoilers.
if(!test && !online){
 const sample=MODELS.map(({n,id,idx,t,c,lab,a,score,base,sourcePack})=>({n,id,idx,t,c,lab,a,score,base,sourcePack}));
 const definitions=`const XR_TIER=6,OR_TIER=7,SP_TIER=8,EX_TIER=9,MR_TIER=10,ULTRA_VARIANT=4,TIER_RULE=${JSON.stringify(TIER_RULE)},MODELS=${JSON.stringify(sample)},TIERS=${JSON.stringify(TIERS)},VARIANTS=${JSON.stringify(VARIANTS)},LABS=${JSON.stringify(LABS)};
 function filmPlate(){return null}
 ${(await text('../src/util.js')).split('\n').find(l=>l.startsWith('const esc ='))}
 ${await text('xr-cine.js')}
 ${await text('cards.js')}
 ${await text('edition.js')}`;
 const preview=(await text('gallery.html')).replace('/* @styles */',()=>compactStyle).replace('/* @cards */',()=>definitions);
 await writeFile(loc('preview.html'),preview);
}

