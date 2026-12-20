// Persist existing style keys so previously granted titles upgrade in place.
const grantPlates = {
 circuit:[8,'天轨密钥'],foil:[9,'幻晶折光'],seal:[10,'日冕王印'],eclipse:[4,'赤曜天蚀'],
 signal:[3,'雷霆断界'],anomaly:[6,'紫微星旋'],reactor:[0,'苍蓝星火'],vector:[2,'潮汐回廊'],
 trial:[7,'命运沙漏'],archive:[5,'翡翠之瞳'],treasury:[1,'琉金浮城'],force:[4,'焚天战刃','blade'],
 codex:[8,'寰宇秘卷','folio'],obsidian:[3,'黑曜圣盾','bastion'],relay:[5,'永恒回路','loop'],nova:[10,'群星加冕','seal'],
 seraph:[10,'炽天之翼','seal','ffda82','963b11',0],frost:[1,'霜羽巡天','star','a1faff','1750ad',0],raven:[8,'鸦夜挽歌','blade','dcafff','5b1bb5',0],phoenix:[4,'焚羽涅槃','engine','ff9871','ad1026',0],
 compass:[2,'北辰星仪','foil','81fff1','066579',1],helios:[6,'白昼主宰','star','fff59c','b16107',1],polaris:[9,'极光天枢','star','adbfff','4736bd',1],quasar:[0,'脉冲星冠','signal','ff94da','940766',1],
 rail:[3,'轨道突击','cell','bdff64','357017',2],ion:[8,'离子风暴','circuit','55eaff','1249b6',2],zero:[7,'零号协议','gate','effaff','45607a',2],inferno:[4,'熔核过载','forge','ffad40','a02508',2],
 selene:[7,'月蚀之庭','eclipse','ecdbff','65469d',3],oracle:[5,'幽海神谕','loop','64fdd1','006955',3],ember:[4,'赤月之誓','rupture','ff8096','8b0828',3],nocturne:[1,'永夜序曲','trace','99abff','28308f',3],
 lotus:[5,'琉璃莲华','folio','ffbcdf','993070',4],jade:[2,'青鸾玉阙','tower','9bffcd','007454',4],mandala:[9,'万象法轮','engine','ffc46e','962619',4],amethyst:[6,'紫晶圣殿','bastion','efa2ff','7822ba',4],
 wyrm:[4,'逆鳞龙印','blade','ffdf9d','a53409',5],abyss:[3,'深渊守望','vault','799cff','233580',5],venom:[5,'蛇影密令','node','d4ff95','15785b',5],onslaught:[10,'弑星征服','seal','ff7070','a61432',5]
};
function grantPlate(t){
 if(Object.hasOwn(grantPlates,t.style)) return grantPlates[t.style];
 let hash=0;
 for(const ch of t.name) hash=(Math.imul(hash,31)+ch.codePointAt(0))>>>0;
 return Object.values(grantPlates)[hash%16];
}
function grantBadge(t){
 const [id,,preset,hue]=grantPlate(t), plate=regalia[id];
 const ink=/^#[0-9a-f]{6}$/i.test(t.color)?t.color:'#'+(hue||plate.hue);
 const mark=Object.hasOwn(TITLE_MARKS,t.mark)?t.mark:null;
 const tail=validTitleSuffix(t.suffix)?t.suffix:null;
 const name=esc(t.name), hint=esc(t.name+(tail?' '+tail:''));
 const gem=mark?`<svg viewBox="0 0 16 16">${TITLE_MARKS[mark]}</svg>`:'';
 const end=tail!==null?`<bdi>${esc(tail)}</bdi>`:preset?`<svg viewBox="0 0 16 16">${TITLE_MARKS[preset]}</svg>`:`<svg viewBox="0 0 20 20"><path d="${regaliaMarks[id]}"/></svg>`;
 const wide=tail && [...tail].length>2;
 const extend=wide || [...t.name].length>4;
 const skin=hue?'rg-crest rg-x-'+t.style:plate.style;
 return `<bdi class="rg-pin rg-grant ${skin}${extend?' rg-extend':''}" style="--ink-gem:${ink}" title="${hint}"><i aria-hidden="true" class="${gem?'rg-custom':t.mark==='none'?'rg-blank':''}">${gem}</i><strong>${name}</strong><span class="rg-end${wide?' rg-wide':''}">${end}</span></bdi>`;
}
function grantPicker(){
 return `<div class="rg-choices title-editor-wide"><details class="rg-picker" open><summary>里程碑称号 · ${regalia.length} 款</summary><div>${regalia.map(t=>`<button type="button" data-milestone="${t.id}">${regaliaBadge(t)}<small>${t.group} · ${t.goal}</small></button>`).join('')}</div></details><details class="rg-picker"><summary>自定义徽章 · ${Object.keys(grantPlates).length} 款</summary><div>${Object.entries(grantPlates).map(([style,[id,name,,hue]],i)=>`${i%4===0 && i>=16?`<b class="rg-family">${["天翼","星仪","机甲","月蚀","莲华","龙鳞"][i/4-4]}</b>`:i===11?'<b class="rg-family">典藏变奏</b>':i===0?'<b class="rg-family">里程碑同款</b>':''}<button type="button" data-plate="${style}" aria-label="${name}">${grantBadge({name,style,color:'#'+(hue||regalia[id].hue)})}</button>`).join('')}</div></details><small class="rg-hint" hidden>里程碑使用专属徽章。要自定义外观，请换用其他名称。</small></div>`;
}
