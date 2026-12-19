import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {authScript} from './online-auth.mjs';
import {stripLegacy} from './strip-legacy.mjs';
const src=k=>stripLegacy(k,authScript(k,readFileSync(new URL('../src/'+k+'.js',import.meta.url),'utf8')));
const run=new Function('assert','bulk','compact',`
const cloud={uid:'player'}, MODELS=[{id:'a',t:0,idx:1},{id:'x',t:9,idx:2},{id:'mr',t:10,idx:3}], HIDDEN_MODELS=[], HIDDEN_CARD={}, VARIANTS=[0,1,2,3,4];
const modelById=id=>MODELS.find(m=>m.id===id), validVariant=v=>VARIANTS.includes(v), MR_TIER=10;
const p={id:1},PACKS=[p],drawTables=new Map([[p,{tiers:[0],limits:[1],rates:[1],normalCutoff:1-1e-8,rare:[{t:9,chance:1e-8,cutoff:1-1e-8}]}]]);
const S={tech:{},tokens:0,stats:{byTier:Array(11).fill(0),maxTier:0,maxVar:0,spent:0,pulls:0},cards:{},pity:{}};
const drawPools=[[MODELS[0]]],multi=()=>3,pullCost=()=>100,cloneN=e=>e?.copies??12,techDouble=()=>1,drawBoost=()=>1,leakChance=()=>0,variantProbs=()=>[.99,0,0,0,.01],pityN=()=>0,upChance=()=>0,modelChance=()=>1,emptyCopies=()=>[0,0,0,0,0],total=c=>c.reduce((a,b)=>a+b),invalidate=()=>{},updateDuplicate=()=>{},rollTier=()=>0,pickModel=()=>MODELS[0],rollVariant=()=>0,rollMR=pool=>pool.entries[0],isHiddenCard=()=>false,isBroadcastHit=p=>p<=1e-6;
const Math=Object.create(globalThis.Math);Math.random=()=>.5;
${src('core/draw')}
${src('core/bulk-draw')}
const draw=()=>bulk?settleCountedPull(p,{copies:60},2):settlePull(p,compact,{copies:60},1);
const msg={drawTicket:{id:'1',model:'x',variant:4,version:1}};
observeTicket('player',msg);assert.equal(draw(),null);
S.tokens=1000;
const result=draw(),r=result.res[0];
assert.equal(r.n,60);assert.equal(r.hitProb,1e-10);assert.equal(S.cards.x[4],60);
assert.equal(S.stats.pulls,bulk?6:3);assert.equal(S.cards.a[0],(S.stats.pulls-1)*60);
assert.deepEqual(Object.keys(r).sort(),Object.keys(result.res[1]).sort());
if(bulk||compact)assert.equal(result.hits[0].id,'x');
observeTicket('player',msg);draw();assert.equal(S.cards.x[4],60);
p.mr={total:1,entries:[{model:MODELS[2],chance:1}]};
S.tokens=1000;
const cardsBeforeBonus=S.cards.a[0];\nconst bonus=draw();
assert(bonus.res.some(r=>r.id==='a'&&r.t===0),'standard draw remains present with guaranteed MR bonus');
assert(bonus.res.some(r=>r.id==='mr'&&r.t===MR_TIER),'MR is an additional card, not a replacement');
assert.equal(S.cards.a[0]-cardsBeforeBonus,bulk?360:180);
assert.equal(S.cards.mr[0],bulk?360:180);
`);
for(const args of [[false,false],[false,true],[true,true]])run(assert,...args);
console.log('OK: single, compact and counted batches, copies, broadcast, retry');
