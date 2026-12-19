// Keep the original game's optional systems out of the remaster bundles.
export function stripLegacy(k,s){
 switch(k){
 case 'services/leaderboard':return s.replace(/function drawnTitleFlags[\s\S]*?(?=async function syncMilestoneTitles)/,'').replace('p_draws:drawnTitleFlags(), p_peak_tps:S.titlePeakTps, ','');
 case 'services/save-vault':return s.replace(/async function seedExtraSave[\s\S]*?(?=async function loadSaveVault)/,'').replace(/^.*(?:const edition = typeof offlineReleaseEdition|await seedExtraSave).*$/gm,'');
 case 'core/economy':return s.replace(/^.*(?:function singularityComputeMul|if \(singularityEnabled|\.\.\.\(S.tech.singularityCompute|of layerCores).*$/gm,'')
   .replace(' * (S.tech.singularityDouble ? 2 : 1)','').replaceAll(' * singularityComputeMul()','')
   .replace(/return S\.layer \? .*? : /g,'return ').replace('S.layer || ','')
   .replace(/function layerEpsilonCards[\s\S]*?function advancedModels[\s\S]*?\n\}/,'')
   .replace(/for \(const m of advancedModels\(\)\) \{[\s\S]*?\n    \}/,'').replace('全服奇点','全服抽卡里程碑');
 case 'core/progression':return s.replace(/^.*singularityGate.*$/gm,'').replace(" || key === 'singularityCompute'",'').replaceAll(",'singularityCompute'",'').replaceAll(' * singularityComputeMul()','').replace('.concat(advancedModels().filter(m=>!m.core))','');
 case 'core/draw':return s.replace(/^.*if \(S\.layer\).*$/gm,'');
 case 'core/bulk-draw':return s.replace(/    if \(layer && !m.core\) \{[\s\S]*?\n    \}/,'')
   .replace(/^.*(?:const layer = S.layer|if \(layer\)|layerCores\[layer\]|else if \(layer && updated).*$/gm,'')
   .replace('layer ? [1] : ','').replace('layerEpsilonCards(cards,layer)','cards').replace('layer ? m.id : ','').replace('layer ? drawBinomial(count,share) : ','');
 case 'ui/reveal':return s.replace(/  if \(a.layer \|\| b.layer\) \{[\s\S]*?\n  \}/,'')
   .replace(/  if \(hiddenHit\) \{\s*const m[\s\S]*?else if \(cine\)/,'  if (cine)')
   .replace(/^.*(?:let hiddenHit;|if \(!hiddenHit|if \(hiddenHit\) \{ saveLocal).*$/gm,'').replace('hiddenHit ?? lastResults.find(r => !r.core) ?? ','').replace('!hiddenHit && ','');
 case 'ui/effects':return s.replace(/let stopFilm,[\s\S]*?(?=function showCine\()/,'')
   .replace(/  if \(c.hasAttribute\('data-singularity'\)\) \{[\s\S]*?\n  \}/,'')
   .replace(/^.*(?:data-singularity|filmPlate\(face\)).*$/gm,'').replaceAll('!filmPlate(m) && ','');
 case 'ui/moderation':return s.replaceAll('新卡与隐藏卡','EX 卡').replaceAll('m.t !== OMEGA_TIER','m.t !== EX_TIER').replace('（含 ${HIDDEN_MODELS.length} 款隐藏）','');
 default:return s;
 }
}
