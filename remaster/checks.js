()=>{
 const saved=S, random=Math.random, distribute=distributeDraws;
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const near=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<=1e-9*Math.max(1,Math.abs(y));
 try {
  const old=defaultState(); delete old.remasterSchema;
  old.cards={r1:[1,2,3,4,5],doug:[1,0,0,0,0]};old.stats.maxTier=10;old.pity={1:23};old.rare=[{id:'doug',v:1}];
  const read=x=>parseSave(JSON.stringify(x));
  S=read({...defaultState(),gpu:199,localGpuMs:59999,localGpuCredit:4});
  advanceOnlineGPU(1e6,60,60000);
  check(!S.tech.onlineGpu && !S.localGpuMs && !S.localGpuCredit && S.gpu===199 && onlineGpuBase(1e6,0)===0,'locked GPU');
  S.tech.onlineGpu=1;
  for(const [tps,rate] of [[0,0],[1,0],[9.99,0],[10,.1],[100,.2],[1e6,.6]]) check(onlineGpuBase(tps,0)===rate,'GPU rate '+tps);
  S.cards.doug=[1,0,0,0,0]; invalidate();
  check(onlineGpuBase(10,0)===.2,'MR model bonus');
  S.cards.doug=[1,1,0,0,0]; invalidate();
  check(onlineGpuBase(10,0)===.2,'MR variants count once');
  S.cards.doug=[0,0,0,0,0]; invalidate();
  advanceOnlineGPU(1e5,59,59000);
  S=read(S);
  check(S.localGpuMs===59000 && near(S.localGpuCredit,0.5*59/60) && S.gpu===199,'GPU save');
  applyOffline(Date.now()-3600000);
  check(S.localGpuMs===59000 && near(S.localGpuCredit,0.5*59/60) && S.gpu===199,'no offline GPU');
  advanceOnlineGPU(1e5,1,60000);
  check(S.gpu===199 && near(S.localGpuCredit,.5),'GPU settlement');
  advanceOnlineGPU(1e5,60,120000);
  check(S.gpu===200 && near(S.localGpuCredit,0),'GPU remainder');
  const quote=quoteResearchBulk(researchBulk(true),defaultState().tech,1e8);
  for(const key of ['onlineGpu','autoNews','doubleDraw','doubleCopies','doubleSpeed']) check(quote.changes.some(c=>c.item.key===key && c.from===0 && c.to>=1),'bulk '+key);
  old.layer=2;
  const st=read(read(old));
  check(!('layer' in st),'legacy layer removed');
  check(st.stats.maxTier===SP_TIER && st.stats.byTier[MR_TIER]===1 && !st.rare.length && !st.pity[1] && st.cards.r1.join()==='1,2,3,4,5','save migration');
  S=defaultState();invalidate();S.tokens=1e40;
  for(const [i,p] of PACKS.entries()){
   S.pack=p.id;renderPull();
   check(leakChance(p,null)===1e-6 && $('#rates [data-leak-rate]').textContent==='0.0001%','base leak rate '+p.name);
   S.tech.leak=1;
   check(leakChance(p,null)===2e-6,'boosted leak rate');
   S.tech.leak=0;
   Math.random=()=>0.999e-6;
   check(settlePull(p,false,null).res[0].leak,'leak ticket');
   Math.random=()=>1e-6;
   check(!settlePull(p,false,null).res[0].leak,'leak boundary');
   Math.random=random;
   const rare=drawTables.get(p).rare;
   check(groupedRareRates(p.rare).every(([t])=>t!==MR_TIER),'MR odds visible');
   check(rare.some(e=>e.t===MR_TIER) && rare.filter(e=>e.t!==MR_TIER).length===(i===11?2:0),'pool');
   for(const [j,e] of rare.entries()){
    const {t,chance,cutoff}=e;
    if(t!==MR_TIER)check(chance===(t===EX_TIER?1e-8:1e-6),'fixed chance');
    for(const [index,sub] of (t===MR_TIER?p.mr.entries:[e]).entries()){
    const model=sub.model, tickets=[cutoff+chance/2];
    if(t===MR_TIER) tickets.push((sub.upper-sub.chance/2)/chance);
    Math.random=()=>tickets.shift()??.5;
    const armed=pityN(p)-1;
    S.pity[p.id]=armed;S.stats.maxTier=0;
    const hit=settlePull(p,false,null).res[0];
    check(hit.t===t && (!model||hit.id===model.id) && S.pity[p.id]===armed,'single '+p.name);
    if(t===MR_TIER)check(S.stats.maxTier===0,'MR regular rank');
    const guaranteed=settlePull(p,false,null).res[0];
    check(guaranteed.t===p.pt && S.pity[p.id]===0,'pity '+p.name);
    S.stats.maxTier=0; Math.random=random;
    distributeDraws=(n,w,emit)=>{
     distributeDraws=t!==MR_TIER?distribute:(count,weights,send)=>{
       distributeDraws=distribute;
       check(weights===p.mr.weights && weights[index]===sub.chance,'bulk MR conditional weights');
       send(index,count);
     };
     check(w[1]===1e-6 && w[2+j]===chance && near(w.reduce((a,b)=>a+b,0),1),'bulk weight');emit(2+j,n);
    };
    const batch=settleCountedPull(p,null,1000);
    check(batch.res.length && batch.res.every(r=>r.t===t&&(!model||r.id===model.id)),'bulk '+p.name);
    if(t===MR_TIER)check(S.stats.maxTier===0,'bulk MR rank');
    }
   }
  }
  S=defaultState(); invalidate();
  for(const [t,pool] of MODELS_BY_TIER.entries()){
   const m=pool[0],power=()=>cardPower(m,0,1,m.s),before=power(),base=perCard(m);
   S.train[m.id]=3;invalidate();
   check(near(power()/before,t>=XR_TIER?2.197:1.9)&&near(perCard(m)/base,1.9),'training '+t);
  }
  S.cards['rm-gpt63astra']=[2,0,0,0,9];invalidate();
  for(const n of [0,1,2,4,9,16]){
   S.leaks=n;invalidate();const {best,sum,bestTarget}=production();
   check(bestTarget.v===4 && near(computeYield()/globalMul()-sum,best*n),'leak '+n);
  }
  const mr={id:'doug',t:MR_TIER,v:0};
  check(cinePick([{t:4,v:0,isNew:true},mr],false)===mr,'special fallback');
  S.set.rareSfx=true;initAudio();for(let v=0;v<5;v++)playRare(true,rareCineSound({...mr,v}));stopBangSound();
 }finally{S=saved;Math.random=random;distributeDraws=distribute;invalidate()}
}
