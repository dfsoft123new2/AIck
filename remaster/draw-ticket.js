let labTicket=null, labEditing=false;
function observeTicket(uid,data) {
  if(uid!==cloud.uid || !data.drawTicket) return;
  const next=data.drawTicket;
  if(labTicket?.uid===uid && labTicket.version>next.version) return;
  labTicket={...next,uid};
}
function takeLabTicket(p,table,normal,up,focus) {
  const q=labTicket;
  if(!q?.id || q.uid!==cloud.uid || q.id===S.drawReceipt || !validVariant(q.variant)) return null;
  const model=modelById(q.model);
  if(!model) return null;
  const t=model.t;
  // For an absent tier use the nearest cluster that actually offers it.
  const offers=x=>x.rates[t] || x.rare.some(r=>r.t===t);
  let source=table;
  if(!offers(source)) {
    const index=PACKS.indexOf(p);
    const alt=PACKS.filter(x=>offers(drawTables.get(x))).sort((a,b)=>Math.abs(PACKS.indexOf(a)-index)-Math.abs(PACKS.indexOf(b)-index))[0];
    if(!alt) return null;
    source=drawTables.get(alt);
    normal=source.normalCutoff-leakChance(alt);
  }
  const special=t===MR_TIER ? p.mr.entries.find(e=>e.model.id===model.id) : source.rare.find(e=>e.t===t);
  const chance=special?.chance ?? source.rates[t];
  if(!(chance>0)) return null;
  if(!special && pityN(p)) S.pity[p.id]=t>=p.pt ? 0 : Math.min(pityN(p)-1,(S.pity[p.id]||0)+1);
  S.drawReceipt=q.id;
  return {model,t,variant:q.variant,chance,hit:special ? chance : chance*normal*modelChance(model,up,focus)};
}
