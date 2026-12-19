// The parent always has a small, embedded print. Keep it visible until the
// actual image loads, even if a request stalls, fails or is cancelled.
function editionArt(m,v,small,lazy){
  const dir = small === 'compact' ? 'compact' : small ? 'thumb' : 'art';
  const size = dir==='compact' ? 240 : small ? 96 : 768;
  const priority = small === 'compact' ? 'auto' : small ? 'low' : 'high';
  if (!OFFLINE_RELEASE_EDITION) return `<img data-print data-face="${esc(m.id)}" decoding="async" width="${size}" height="${size}" alt="${esc(LABS[m.lab].sym)}">`;
  const loading = lazy || small === 'compact' ? 'loading="lazy"' : 'loading="eager"';
  return `<img data-print decoding="async" fetchpriority="${priority}" ${loading} src="${dir}/${encodeURIComponent(m.id)}.webp" width="${size}" height="${size}" alt="${esc(LABS[m.lab].sym)}">`;
}
// Capture non-bubbling image events once, including for dynamically mounted cards.
document.addEventListener('load', e=>{
  const img=e.target;
  if(img instanceof HTMLImageElement && img.hasAttribute('data-print')) img.classList.add('painted');
},true);
document.addEventListener('error', e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement) || !img.hasAttribute('data-print')) return;
  img.classList.remove('painted');
  if(img.hasAttribute('srcset')) {img.removeAttribute('srcset');return;}
  const src=img.getAttribute('src'), url=src.split('?')[0];
  if(img.closest('.profile-art') && !img.dataset.retries){
    img.dataset.retries='1';
    img.src=url.replace(/^thumb\//,'compact/');
    return;
  }
  const attempts=Number(img.dataset.retries || 0);
  if(attempts>=2) return;
  img.dataset.retries=attempts+1;
  setTimeout(()=>{
    if(!img.isConnected || img.getAttribute('src')!==src) return;
    // After a second failure the next smaller plate is better than a broken icon.
    const next=attempts ? url.replace(/^(art|compact)\//,(_,d)=>d==='art'?'compact/':'thumb/') : url;
    img.src=next+'?retry='+(attempts+1);
  }, attempts ? 1250 : 350);
},true);

// Only full-size cards need the 768px foil. The embedded foil is also the
// fallback when the high-res plate cannot be fetched.
const foilLoads = new Map();
function requestFoil(v){
  if(foilLoads.has(v)) return;
  const img=new Image();
  foilLoads.set(v,img);
  img.onload=()=>{
    const style=document.createElement('style');
    style.textContent=`.card.edition.v${v}[data-skin] .art .die{background-image:url("${img.getAttribute('src')}")}`;
    document.head.append(style);
  };
  img.onerror=()=>{
    if(!img.src.includes('?')) setTimeout(()=>{img.src=`foil/${v}.webp?retry=1`},500);
    else setTimeout(()=>foilLoads.delete(v),10000);
  };
  img.src=`foil/${v}.webp`;
}
// Texture is pre-rendered once per finish; only the light reflected by it moves.
function installDies(){
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const polar=(n,r,f)=>repeat(n,i=>`<g transform="rotate(${i*360/n} 150 143) translate(150 ${143-r})">${f(i)}</g>`);
  const star=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><circle r="18" fill="url(#die-flash)"/><path d="M0-17L1.6-1.6 12 0 1.6 1.6 0 17-1.6 1.6-12 0-1.6-1.6Z" fill="#fffef5"/></g>`;
  const dots=(n,color)=>polar(n,0,i=>`<circle cy="${-87-i*19%57}" r="${.28+i*5%11*.09}" fill="${color}"/>`);
  const charge=(angle)=>`<ellipse cx="150" cy="143" rx="142.62" ry="87" transform="rotate(${angle} 150 143)"/>`;
  const cinders=seed=>repeat(38,i=>{
    const a=(i+seed)*2.4,r=103+i*37%70,x=150+r*Math.cos(a),y=143+r*Math.sin(a);
    return `<path transform="translate(${x} ${y}) rotate(${i*73%54-27})" d="M0 1Q-3 0 2 -${3+i%8}Z" fill="${['#ffa01b','#fffac4','#ff6936'][i%3]}"/>`;
  });
  const dies=document.createElementNS('http://www.w3.org/2000/svg','svg');
  dies.setAttribute('aria-hidden','true');dies.style='position:absolute;width:0;height:0;pointer-events:none;overflow:hidden';
  dies.innerHTML=`<defs>
    <radialGradient id="die-flash"><stop stop-color="white"/><stop offset=".3" stop-color="#fffadd" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
    <g id="die-0-fx">${star(22,54,.62)}${star(289,150,.57)}${star(150,290,.62)}${star(216,67,.42)}</g>
    <g id="die-0-light">${star(150,10,.72)}${star(11,150,.52)}${star(278,246,.6)}</g>
    <g id="die-1-fx" stroke="white" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 5 26 160">${charge(-35.52)}${charge(35.52)}<circle cx="150" cy="143" r="113"/></g>
    <g id="die-1-light">${[.26,1.17,2.28,3.61,4.44,5.4].map((a,i)=>star(150+113*Math.cos(a),143+113*Math.sin(a),.74+i%3*.2)).join('')}</g>
    <g id="die-2-fx">${cinders(0)}</g><g id="die-2-light">${cinders(11)}</g>
    <g id="die-3-fx">${star(24,89,1.2)}${star(253,222,.92)}${star(91,265,.81)}${star(226,31,.78)}${star(281,165,.57)}</g>
    <g id="die-3-light">${dots(43,'#b7ffff')}${polar(7,109,i=>star(0,0,i%2?.45:.83))}</g>
    <g id="die-4-fx">${star(150,29,1.35)}${star(26,152,1.22)}${star(236,259,.82)}${star(207,43,.7)}${star(274,152,.7)}</g>
    <g id="die-4-light">${dots(67,'#ffe59d')}${polar(5,100,i=>`<path d="M0-1A100 100 0 0 0 -58 18Q-22 0 0 1Z" fill="#ffdf888f"/>${star(0,0,i%2?.52:.84)}`)}</g>
  </defs>`;
  document.body.append(dies);installDies.ready=true;
}
function editionFinish(m,v){
  requestFoil(v);
  if(!installDies.ready) installDies();
  const serial=m.idx && v!==4 ? `<g transform="translate(150 274)"><path d="M-35 0L-23-10H23L35 0 23 10H-23Z" fill="#060914dc" stroke="currentColor" stroke-width=".75"/><text y="5" fill="#fff9e9" font-family="Space Grotesk,monospace" font-size="14" letter-spacing="2" text-anchor="middle">${String(m.idx).padStart(3,'0')}</text></g>` : '';
  return `<svg class="die" aria-hidden="true" viewBox="0 0 300 300" fill="none"><use class="foil-light" href="#die-${v}-light"/><use class="glints" href="#die-${v}-fx"/>${serial}</svg><i class="polish" aria-hidden="true"></i>`;
}

// Inspect a full-resolution print without granting the previewed variants.
function inspectEdition(m, initial, choices){
  const dialog=document.createElement('dialog');
  dialog.className='edition-loupe';
  dialog.setAttribute('aria-label',`${m.n} · 卡面鉴赏`);
  dialog.innerHTML=`<button type="button" class="loupe-close" aria-label="关闭大图">×</button>
    <div class="loupe-print"></div><div class="loupe-controls" role="group" aria-label="预览变体">${VARIANTS.map((v,i)=>`<button type="button" data-finish="${i}">${v.name}</button>`).join('')}</div>`;
  const controls=[...dialog.querySelectorAll('[data-finish]')];
  let selected=initial;
  const paint=v=>{
    selected=v;
    dialog.querySelector('.loupe-print').innerHTML=cardHTML(m,v);
    controls.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===v)));
  };
  controls.forEach((button,i)=>button.onclick=()=>paint(i));
  dialog.onclick=e=>{if(e.target===dialog || e.target.matches('.loupe-close')) dialog.close()};
  dialog.onkeydown=e=>{
    const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    if(dir){e.preventDefault();paint((selected+dir+controls.length)%controls.length);controls[selected].focus()}
  };
  dialog.onclose=()=>{
    dialog.remove();
    if(initial!==selected && choices[selected]?.isConnected) choices[selected].click();
  };
  document.body.append(dialog);paint(initial);dialog.showModal();
}
