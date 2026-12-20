// A single exposure timeline drives the foreground, lens, type and sound.
const EXPOSURES=[
 ['signal','初始信号',.12,'#dbf0ff','#ffffff'],['echo','回波',.22,'#74ffd2','#cdf9a6'],
 ['transit','凌星',.34,'#77caff','#efffff'],['syzygy','双月同辉',.46,'#ce9eff','#ffdbfb'],
 ['ascend','黄金天际',.59,'#ffce77','#fff6cf'],['rift','地脉喷发',.71,'#ff7647','#ffeb97'],
 ['crossing','双星交锋',.89,'#69eeff','#ffc666'],['tide','创世潮汐',1.05,'#70fada','#e1ffe1'],
 ['corona','万星加冕',1.23,'#d1acff','#ffe392'],['eclipse','视界之外',1.53,'#ff9151','#fff3ce'],
 ['seal','禁典解封',1.32,'#ff84cd','#ffe5aa'],['weight-leak','权重泄露',.64,'#76ffbe','#effff5']
];
function exposureIndex(r){return r.leak?11:r.t}
function exposureTime(r){return EXPOSURES[exposureIndex(r)][2]+(r.v===ULTRA_VARIANT ? .16 : 0)}
function celestialStage(k,seed,v){
 const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
 const sides=f=>[1,-1].map(d=>`<g transform="scale(${d} 1)">${f(d)}</g>`).join('');
 const ring=(r,dash='none',y=r)=>`<ellipse rx="${r}" ry="${y}" stroke-dasharray="${dash}"/>`;
 const star=(x,y,s=1)=>`<use href="#nova" transform="translate(${x} ${y}) scale(${s})"/>`;
 const array=(n,r,body)=>many(n,i=>`<g transform="rotate(${360*i/n}) translate(0 ${-r})">${body}</g>`);
 const burst=(n,r)=>many(n,()=>`<path transform="rotate(${rand()*360|0})" d="M0 ${r+rand()*90|0}v${rand()*170+5|0}" opacity="${rand()*.8+.2}"/>`);
 const orbit=(r,y)=>`<g class="rev-orbit">${ring(r,'none',y)}${ring(r-9,'1 7',y-3)}${star(r,0,1.5)}${star(-r,0)}</g>`;
 let art='';
 switch(k){
 case 0:art='<path class="rev-span" d="M-420 0H420"/>';break;
 case 1:art=`<g class="rev-wave">${many(4,i=>ring(86+i*54,'none',28+i*19))}</g>`;break;
 case 2:art=`<g transform="rotate(-21)">${orbit(325,91)}<g class="rev-pass">${star(230,63,2)}</g></g>`;break;
 case 3:art=sides(()=>`<g class="rev-part"><path d="M0 -162A135 135 0 1 1 0 108A114 135 0 0 0 0 -162" fill="url(#gold)"/>${ring(169,'3 9')}${star(134,-30,1.6)}</g>`);break;
 case 4:art=sides(()=>many(13,i=>`<g transform="translate(${115+i*24} 95)"><path class="rev-spire" style="--beat:${i*.022}s" d="M-8 0V-${59+i*5}L0 -${190-i*7}L8 -${59+i*5}V0" fill="url(#gold)"/>${star(0,i*7-190,.7)}</g>`));break;
 case 5:art=sides(()=>many(26,()=>`<g transform="rotate(${20+rand()*83|0})"><path class="rev-shard" style="--beat:${rand()*.24}s" d="M0 0L${-2-rand()*8} -135L0 -${160+rand()*190|0}L4 -156Z" fill="url(#gold)"/></g>`));break;
 case 6:art=[-1,1].map((d,i)=>`<g transform="rotate(${d*32})" color="var(--cine-${i?'foil':'edge'})"><g class="rev-slash" style="--beat:${i*.24}s"><path d="M-720 0L10 -9L720 0L10 9Z" fill="currentColor"/><path d="M-485 -14H475M-377 15H400" stroke="currentColor" stroke-dasharray="70 7 19 4"/>${star(d*265,0,2.6)}</g>${orbit(425,38)}</g>`).join('');break;
 case 7:art=`<g class="rev-tide">${many(11,i=>`<g transform="translate(0 ${i*11-51}) rotate(${i*1.6-8})" opacity="${1-i*.07}">${ring(440-i*9,'none',85-i*4)}</g>`)}</g>${sides(()=>`<g class="rev-part">${ring(172)}${ring(166,'1 5')}${array(12,170,star(0,0,.75))}</g>`)}`;break;
 case 8:art=`<g class="rev-crown">${ring(213)}${ring(204,'1 6')}${array(24,215,'<path d="M-7 0L0 -30L7 0L0 11Z" fill="url(#gold)"/>')}</g>`+sides(()=>many(9,i=>`<g transform="rotate(${-37+i*7})"><g class="rev-wing" style="--beat:${i*.047}s"><path fill="url(#gold)" d="M86 18Q228 -42 ${460-i*23} -33Q214 9 86 21L174 -3Z"/>${star(460-i*23,-33,1.3-i*.08)}</g></g>`));break;
 case 9:art=`<g class="rev-gravity">${burst(128,118)}<circle r="157" fill="#06020a" stroke="url(#gold)" stroke-width="8"/>${many(6,i=>ring(163+5*i,'89 6 2 4'))}<g transform="rotate(-14)">${many(12,i=>`<ellipse rx="${320+i*16}" ry="${32+i*4}" stroke-width="${i%3?1:4}" stroke-dasharray="${150+i*10} 20 40 6" transform="rotate(${i*.65})"/>`)}</g></g><g class="rev-horizon">${ring(237)}${ring(244,'1 7')}${array(8,240,star(0,0,1.4))}${burst(78,249)}</g>`;break;
 case 10:{
  const petals=6+seed%5;
  const rose=`${ring(139)}${ring(145,'2 4')}${ring(156)}${array(petals,0,'<path d="M0 0Q-95 -95 0 -137Q95 -95 0 0L-28 -81L0 -125L28 -81Z" fill="url(#glass)"/>')}${array(petals*2,156,star(0,0,.65))}`;
  art=`<g class="rev-lock"><circle r="156" fill="#23051d"/>${rose}<path fill="url(#gold)" d="M0 -75L37 0L0 75L-37 0Z"/>${star(0,0,2.8)}</g>`+sides(()=>`<g class="rev-door"><path fill="url(#glass)" d="M0 -370H215V370H0ZM12 -315L200 -175V175L12 315Z" fill-rule="evenodd"/><g transform="translate(170 0)">${rose}</g><path d="M0 -360V360M8 -360V360" stroke-width="3"/>${many(9,i=>star(0,i*64-256,i===4?2:1))}</g>`);break;
 }
 case 11:art=many(38,()=>`<g transform="translate(0 ${rand()*400-200|0})"><path class="rev-slash" style="--beat:${rand()*.27}s" d="M-530 0H530" stroke-width="${1+rand()*5}" stroke-dasharray="${rand()*40+1} ${rand()*110+22}"/></g>`);break;
 }
 // The scene tells the rarity story first. At contact the card material takes over
 // the near field; all of these layers use the same clock as rev-seat.
 const tone=(id,colors)=>`<linearGradient id="flash-${id}" x2=".9" y2=".46">${colors.split(' ').map((color,i,l)=>`<stop offset="${i/(l.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
 const fan=(n,kind,draw)=>sides(()=>many(n,i=>`<g class="imprint-${kind}" style="--beat:${i*.032}s">${draw(i)}</g>`));
 let imprint;
 switch(v){
 case 1:
  imprint=[-23,23].map(angle=>`<g transform="rotate(${angle})"><g class="imprint-mind" stroke="#8ffaff">${ring(340,'none',88)}${ring(353,'1 8',98)}<ellipse rx="340" ry="88" stroke-width="4" stroke-dasharray="3 16 64 394"/>${star(340,0,1.5)}${star(-340,0,1.5)}</g></g>`).join('')+
   fan(6,'trace',i=>`<path d="M79 ${i*11-48}H${181+24*i}l55 55h144l46 -46h200" pathLength="1" stroke="${i%2?'#48ebff':'#71aaff'}" stroke-width="${i%3?1:3}"/>`);
  break;
 case 2:
  imprint=`<g class="imprint-heat"><image href="foil/2.webp" x="-318" y="-303" width="636" height="636" mask="url(#rev-fire-soft)"/><g stroke="#ff993b">${burst(82,218)}</g></g>`+
   many(42,()=>`<g transform="translate(${(rand()<.5?-1:1)*(133+rand()*213)|0} ${rand()*325-99|0})"><path class="imprint-cinder" style="--beat:${rand()*.38}s" d="M0 0Q-9 -6 5 -${9+rand()*22|0}Z" fill="#ffdc69" stroke="#ff5c18"/></g>`);
  break;
 case 3:
  imprint=fan(8,'glass',i=>`<g transform="rotate(${i*9-33}) translate(${185+68*Math.cos(i*1.9)} 0) skewX(-26)"><path d="M0 -190L42 -81 42 135 0 210Z" fill="url(#flash-opal)" fill-opacity=".38" stroke="#ccfdff"/><path d="M0 210V-190L20 18Z" fill="url(#flash-opal)" stroke="none"/>${star(0,i*37-140,1.1)}</g>`);
  break;
 case 4:
  imprint=`<g class="imprint-orrery" stroke="#ffdf92">${ring(238)}${ring(252,'1 5')}${ring(260)}${array(24,249,'<path d="M0 -18L5 2L0 12L-5 2Z" fill="url(#flash-sun)"/>')}</g>`+
   fan(12,'quill',i=>`<g transform="rotate(${-35+i*5.8} 100 82)"><path d="M85 85Q199 67 ${473-i*17} -47Q${321-i*9} 63 85 85Z" fill="url(#flash-sun)" stroke="#fff1be"/><path d="M85 85Q262 49 ${473-i*17} -47Q257 40 85 85Z" fill="#fff5ca" stroke="none"/>${star(473-i*17,-47,1.2-i*.052)}</g>`);
  break;
 default:
  imprint=sides(()=>`<g class="imprint-mint" stroke="var(--cine-foil)"><path d="M89 -4H248L400 0 248 4H89M127 -11H215M127 11H215"/>${star(248,0,1.15)}</g>`);
 }
 const sparks=k>=4?`<g class="rev-sparks">${many(18+5*k,()=>star(rand()*990-495|0,rand()*560-280|0,.1+rand()**4*.86))}</g>`:'';
 return `<svg class="tier-scene" aria-hidden="true" viewBox="-600 -360 1200 720" fill="none" stroke="currentColor"><defs>
 <linearGradient id="gold" x2=".7" y2="1"><stop stop-color="var(--cine-edge)" stop-opacity=".16"/><stop offset=".56" stop-color="var(--cine-foil)"/><stop offset=".62" stop-color="white"/><stop offset="1" stop-color="var(--cine-edge)" stop-opacity=".1"/></linearGradient>
 <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#ffb080"/><stop offset=".28" stop-color="#7d0859"/><stop offset=".76" stop-color="#280823"/><stop offset="1" stop-color="#ff69ba"/></linearGradient>
 ${tone('sun','592319 f2a438 fffbd7 93601f ffe69e')}${tone('opal','a4ffef 58ccff ffa5fd fff6ce 98eeff')}
 <radialGradient id="rev-fire-falloff"><stop offset=".53" stop-color="white"/><stop offset=".8" stop-color="white" stop-opacity=".84"/><stop offset=".99" stop-color="white" stop-opacity="0"/></radialGradient>
 <mask id="rev-fire-soft" maskUnits="userSpaceOnUse" x="-316" y="-302" width="632" height="604"><circle r="301" fill="url(#rev-fire-falloff)" stroke="none"/></mask>
 <g id="nova" stroke="none"><circle r="8" fill="currentColor" opacity=".25"/><path fill="white" d="M0 -19L2 -2L13 0L2 2L0 19L-2 2L-13 0L-2 -2Z"/></g></defs>
 <g class="rev-retreat">${art}</g>${sparks}<g class="rev-imprint">${imprint}</g></svg>`;
}
function mountReveal(c,m,r,replay,staticScene,format){
 const k=exposureIndex(r),[scene,label,,edge,foil]=EXPOSURES[k],v=r.v??0;
 c.dataset.scene=scene;c.dataset.finish=String(v);c.dataset.tier=r.leak?'-1':String(k);
 c.toggleAttribute('data-static',staticScene||matchMedia('(prefers-reduced-motion: reduce)').matches);
 c.toggleAttribute('data-ultra',v===ULTRA_VARIANT);
 for(const [key,val] of Object.entries({cc:edge,'cine-edge':edge,'cine-foil':foil,'cine-ground':'#0d1220','cine-cue':exposureTime(r)+'s'}))c.style.setProperty('--'+key,val);
 const tier=r.leak?'LEAK':TIERS[k].id;
 c.querySelector('#cineCard').innerHTML=`<div class="rev-world scene-${k}" aria-hidden="true"><img data-print decoding="async" src="stage/${k}.webp" alt="" fetchpriority="high"></div>${celestialStage(k,m.idx||1,v)}<div class="rev-flare"></div>`+cardHTML(m,v,{count:r.n,isNew:!replay&&r.isNew});
 const detail=r.leak?`最强单卡产出 × 库存　·　${!replay && r.prob ? '本抽概率 '+leakPercent(r.prob) : '基础概率 0.0001%'}`:`${m.sourcePack||LABS[m.lab].name}　·　基础产出 ${format(m.base??TIERS[k].base)} Token/s${r.pity?'　·　保底':''}`;
 for(const [key,text] of [['Kicker',`${tier}　/　${label}`],['Title',m.n],['Sub',detail+(r.preview?'　·　未拥有':'')]]){
  const node=document.createElement('span');node.textContent=text;c.querySelector('#cine'+key).replaceChildren(node);
 }
}
function playRevealScore(r){
 stopBangSound();bangSound=actx.createGain();bangSound.connect(actx.destination);
 const k=exposureIndex(r),now=actx.currentTime,delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:exposureTime(r),hit=now+delay;
 const play=(freq,t,len,vol,end=freq)=>tone(freq,t,len,'sine',vol,bangSound,end);
 if(delay>.3){
  play(73,now,delay+.21,.084,145);
  if(k===10)[880,659,554,440].forEach((f,i)=>play(f,now+i*.19,.76,.05));
  else if(k>=6)for(let i=0;i<5;i++)play(147*2**(i/4),now+i*delay/6,delay*.62,.03);
 }
 if(k>=4)play(k===9?119:166,hit,.85,.17,39);
 const chord=k===10?[220,330,523.25,659,988]:k===9?[98,196,294,392,493.88,587,880]:[293.66,440,587,740,880,1174].slice(0,2+(k>>1));
 chord.forEach((f,i)=>play(f,hit+i*.044,.52+k*.12,.071/(1+i*.24)));
 switch(r.v){
 case 1:[880,1175,880].forEach((f,i)=>play(f,hit+.08+i*.094,.16,.028));break;
 case 2:play(172,hit+.06,.46,.113,47);play(494,hit+.15,.19,.032,110);break;
 case 3:[1175,1479,1760,2349].forEach((f,i)=>play(f,hit+.09+i*.052,.49,.019));break;
 case ULTRA_VARIANT:[587,880,1318,1760,1976].forEach((f,i)=>play(f,hit+.12+i*.06,.89,.028));break;
 }
}
