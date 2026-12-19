// Compare the first affordable pull in the 12th cluster with the same play policy.
// Run after building; this uses the exact core code compiled into the remaster.
import {scripts,sources,rows} from './build.mjs';
import {readFileSync} from 'node:fs';
const keys=['data','util','core/state','core/world-events','core/economy','core/draw','core/bulk-draw','core/progression'];
function engine(modern){
 const core=keys.map(k=>modern?scripts[sources.indexOf(k)]:readFileSync(new URL(`../src/${k}.js`,import.meta.url),'utf8')).join('\n');
 const pre=`const OFFLINE_RELEASE_EDITION='remaster', DEV_BUILD=false,WORLD_CONFIG=null, ZERO_PLATES=[],pullTest={count:()=>null};
 function markDirty(){} function toast(){} function playTick(){} function playRare(){} function cloudBump(){}
 function isBroadcastHit(p){return p>0&&p<=1e-5}`;
 return Function('Math','Date','EXPANSION','seed',pre+'\n'+core+`\nreturn (${policy.toString()})(seed);`);
}
function policy(seed){
 Math.random=rngFrom(seed); S=defaultState();invalidate();
 const top=PACKS[11], pools=PACKS.slice(0,11).reverse();
 const weights={compound:6,luck:2,bond:1.7,curate:1,redteam:2,distill:1,discount:1,pity:.6,leak:1};
 const tech=TECH.slice(0,15).filter(t=>weights[t.key]);
 const affordable=()=>S.tokens>=pullCost(top);
 const invest=()=>{
  checkAch();
  for(const u of UPGRADES.slice(0,4))while((u.max===null||S.up[u.key]<u.max)&&upCost(u)<S.tokens*.08)buyUpgrade(u.key);
  for(;;){const next=tech.filter(t=>t.max===null||S.tech[t.key]<t.max).sort((a,b)=>a.cost(S.tech[a.key])/weights[a.key]-b.cost(S.tech[b.key])/weights[b.key])[0];
   if(!next||S.gpu<next.cost(S.tech[next.key]))break;buyTech(next.key)}
  for(const {m} of bestTeam(benchInfo(S.stage).s,1))while(trainCost(m)<S.tokens*.03&&trainLv(m.id)<42&&trainModel(m.id)){}
  if(S.tokens>=rebirthCost() && rebirthCost()<pullCost(top)*.15)doRebirth(true);
 };
 for(let t=0;t<=864000;t+=10){
  Date.elapsed=t;
  if(affordable())return t;
  if(t%30===0)invest();
  const income=computeYield();
  if(!Number.isFinite(income))throw Error('yield');
  addTokens(income*10);
  if(affordable())return t+10;
  const budget=Math.min(S.tokens,Math.max(1000,income*5));
  const p=pools.find(p=>pullCost(p)<=budget);
  if(p){S.pack=p.id;const batches=Math.min(Math.floor(10/interval()),Math.floor(budget/pullCost(p)));settlePull(p,true,null,batches)}
  if(t%20===0)runBench(true);
 }
 throw Error('Timeout at '+S.stats.topPack+' '+S.tokens+' '+computeYield());
}
const sims=[engine(false),engine(true)];const times=[[],[]];
const N=Number(process.argv[2]||20);
for(let i=0;i<N;i++){
 const seed=17+i*37;
 const pair=sims.map((simulate,j)=>{
  class Clock extends Date{static elapsed=0;static now(){return 1796000000000+1000*this.elapsed}}
  const seconds=simulate(Object.assign(Object.create(Math),{random:()=>.5}),Clock,structuredClone(rows),seed);times[j].push(seconds);return seconds;
 });console.log(seed,...pair);
}
for(const p of [.5,.9]){const [a,b]=times.map(x=>x.sort((a,b)=>a-b)[Math.ceil(N*p)-1]);console.log('p'+100*p+' seconds',a,b,Math.round((b/a-1)*100)+'%')}
