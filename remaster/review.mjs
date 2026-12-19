// Standalone editorial review. Never add these scores to gameplay before approval.
import {rows} from './build.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const local=p=>new URL(p,import.meta.url), read=p=>readFile(local(p),'utf8');
const {MODELS,LABS,TIERS}=Function('EXPANSION',await read('data.js')+'\nreturn {MODELS,LABS,TIERS}')(structuredClone(rows));
const scores=JSON.parse(await read('experience-ratings.json'));
// Editorial sorting stays here: never sort MODELS or the draw pools for this page.
const added=new Set(JSON.parse(await read('review-added.json')));
assert.deepEqual([...added],MODELS.slice(666).map(m=>m.id));
const priority=['rm-nanobanana3','rm-composer2','rm-gpt56luna','wonderfull',
 'rm-musespark11','rm-musespark12','rm-musespark13','rm-step5','rm-step37flash','rm-midjourneyv9','neon','opus55','rm-gpt63astra','opus46','sol62','sol61','sol6','astra62','astra','luna6','terra61','terra61pro','rosalind','rm-deepseekv41flash1214','k31pro','rm-seedance26','rm-happywan'];
for(const id of priority) assert(scores[id],id);
const cards=MODELS.filter(m=>m.a).map(({id,idx,n,lab,a,t})=>{
 const [feel,note]=scores[id];
 assert(Number.isInteger(feel)&&feel>=1&&feel<=11&&note&&a.length===5&&a[4]===feel,n);
 return {id,idx,added:added.has(id),n,lab:LABS[lab].name,a:a.slice(0,4),tier:TIERS[t].id,feel,note};
});
assert.equal(Object.keys(scores).length,cards.length);
assert.deepEqual(cards.filter(m=>m.feel===11).map(m=>m.id),['neon']);
assert.equal(scores.sol62[0],3);
for(const id of ['opus55','rm-gpt63astra','opus46']) assert.equal(scores[id][0],10);
const order=c=>priority.includes(c.id)?priority.indexOf(c.id):100-c.feel;
cards.sort((a,b)=>order(a)-order(b));
const csv=[['模型','实验室','现稀有度','能力','影响力','调用量','开创性','体感初评','五项和','体感理由（主观拟分）','模型ID','正式编号','本轮新增'],...cards.map(c=>[c.n,c.lab,c.tier,...c.a,c.feel,c.a.reduce((a,b)=>a+b,c.feel),c.note,c.id,c.idx,c.added?'是':'否'])];
await writeFile(local('体感评分草案.csv'),'\ufeff'+csv.map(r=>r.map(x=>`"${String(x).replaceAll('"','""')}"`).join(',')).join('\r\n'));
await writeFile(local('体感评分预览.html'),(await read('review.template.html')).replace('@total',cards.length).replace('@added',added.size).replace('/*DATA*/',()=>JSON.stringify(cards).replaceAll('<','\\u003c')));
console.log('Reviewed',cards.length,'models');
