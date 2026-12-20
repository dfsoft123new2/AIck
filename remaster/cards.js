/* =================== ART =================== */
function elementMark(size, sym, no, hue) {
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true">
    <rect x="6" y="6" width="108" height="108" rx="14" fill="#0E1A18" stroke="${hue}" stroke-width="3"/>
    <text x="16" y="30" font-family="Space Grotesk, sans-serif" font-size="16" font-weight="600" fill="${hue}" opacity=".8">${no}</text>
    <text x="60" y="80" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="46" font-weight="700" fill="${hue}">${sym}</text>
  </svg>`;
}
function logoSVG() {
  // original mark: a chip die with a spark trace
  let pins = '';
  for (let i = 0; i < 5; i++) {
    const p = 30 + i * 15;
    pins += `<rect x="${p - 3}" y="8" width="6" height="12" rx="1.5" fill="var(--copper)"/><rect x="${p - 3}" y="100" width="6" height="12" rx="1.5" fill="var(--copper)"/>`;
    pins += `<rect x="8" y="${p - 3}" width="12" height="6" rx="1.5" fill="var(--copper)"/><rect x="100" y="${p - 3}" width="12" height="6" rx="1.5" fill="var(--copper)"/>`;
  }
  return `${pins}<rect x="20" y="20" width="80" height="80" rx="10" fill="#0E1A18" stroke="var(--copper)" stroke-width="3"/>
  <path d="M38 76 L52 50 L62 64 L82 38" fill="none" stroke="#F2C94C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="82" cy="38" r="6" fill="#F2C94C"/><circle cx="38" cy="76" r="4" fill="var(--copper)"/>`;
}
function skinForVariant(v) { return normalizeCardSkin(v === ULTRA_VARIANT ? S.set.ultraSkin : S.set.cardSkin); }
function modelNameHTML(m) {
  if (!m.ordinal || m.ordinal.length === 1) return esc(m.n);
  if (m.ordinalSubscript) {
    const [base, sub] = m.ordinal.map(esc);
    return `<span class="ordinal-name" aria-label="${base}（${sub} 下标）">${base}<sub>${sub}</sub></span>`;
  }
  const exponent = m.ordinal.reduceRight((power, symbol) => esc(symbol) + (power ? `<sup>${power}</sup>` : ''), '');
  return `<span class="ordinal-name" aria-label="${esc(m.n)}">${exponent}</span>`;
}
const LEAK_MODEL = { id: 'leak', n: '权重泄露', c: '最强单卡 × 库存', lab: 'humanity', t: EX_TIER, s: 'all', idx: 0, d: '一份来路不明的权重文件。每张都复制你当前最强单卡的全部产出。最强卡改变时，复制来源自动更新。' };
function modelOrLeak(id) { return id === 'leak' ? LEAK_MODEL : modelById(id); }
// Draw results use a leak flag; the vault and catalogue use the model ID.
function displayRank(card) {
  if (card.leak || card.id === 'leak') return 4;
  return 0;
}
function sharedArt(m,v=0,small=false,lazy=false) {
  return editionArt(m,v,small,lazy);
}
function applyCardSkin() {
  document.documentElement.dataset.cardSkin = document.documentElement.dataset.ultraSkin = 'modern';
}
function cardFaceArt(m,v=0,compact=false) {
  return compact ? editionArt(m,v,'compact') : sharedArt(m,v) + editionFinish(m,v);
}
function cardHTML(m, v, o = {}) {
  const tag = o.button ? 'button' : 'div';
  const leak = m.id === 'leak';
  const t = TIERS[m.t];
  const frame = `edition t-${leak?'LEAK':t.css||t.id}`;
  const compact = o.mini || o.compact;
  const serial = compact && m.idx && v !== 4 ? ` data-serial="${String(m.idx).padStart(3,'0')}"` : '';
  const cls = `card ${frame}${compact?' compact':''} v${v}${o.mini?' mini':''}${o.fly?' fly':''}${o.locked?' locked':''}`;
  const attrs = (o.button ? ` type="button" data-model="${m.id}" data-model-variant="${v}" aria-label="${esc(m.n)}"` : '');
  const stamp = leak ? 'LEAK' : t.id;
  return `<${tag} class="${cls}" data-skin="modern" style="animation-delay:${o.delay||0}ms"${attrs}>
    <div class="art plate-${m.id}"${serial}>${o.deferArt?'':cardFaceArt(m,v,compact)}</div>
    <span class="tier">${stamp}</span>${v?`<span class="var">${VARIANTS[v].name}</span>`:''}
    <div class="body">${o.count?`<span class="cnt">×${fmt(o.count)}</span>`:''}${o.isNew?'<span class="newb">NEW</span>':''}
    <div class="nm">${esc(m.n)}</div><div class="cd">${esc(m.c)}</div></div></${tag}>`;
}
const RATING_KEYS = ['能力', '影响力', '调用量', '开创性', '体感'];
function ratingHTML(m) {
  if (m.t===MR_TIER && m.sourcePack) return `<p class="rt-sum">MR 特殊卡 · ${esc(m.sourcePack)}　/　基础产出 ${typeof fmt==='function'?fmt(m.base):m.base.toLocaleString('en-US')} Token/s</p>`;
  if (!m.a) return `<p class="rt-sum">${esc(TIER_RULE[m.t] || '')}</p>`;
  const bars = m.a.map((v,i) => {
    const peak = v === 11;
    const track = peak ? '<span class="peak-rail" aria-hidden="true"><i></i></span>'
      : `<span class="pips" aria-hidden="true">${Array.from({length:10},(_,k)=>`<i class="${k<v?'on':''}"></i>`).join('')}</span>`;
    return `<div class="rt${peak?' rt-peak':''}" role="img" aria-label="${RATING_KEYS[i]} ${v} 分${peak?'，单项极限':''}"><span>${RATING_KEYS[i]}</span>${track}<b class="num">${v}</b></div>`;
  });
  return `<div class="rating">${bars.join('')}
    <div class="rt-sum">综合 <b class="num">${m.score}</b> 分，定为 ${TIERS[m.t].id}（${TIERS[m.t].name}）</div></div>`;
}
function tierColor(t) { return `var(--rank-${TIERS[t].id},${TIER_HEX[t]})`; }
// MR is not the top rank. Place special prints between the adjacent base yields.
function rarityRank(r) {
  if(r.t!==MR_TIER) return r.t;
  const value=MODEL_BY_ID[r.id]?.base || 1;
  return TIERS.findLastIndex(t=>t.base<=value)+.5;
}
function statusTag(st) { return STATUS[st] ? `<span class="tag st-${st}">${STATUS[st].name}</span>` : ''; }
function specTag(s) { return `<span class="spec ${s}">${SPECS[s].name}</span>`; }
function tierMark(t) { const tier = TIERS[t]; return tier.glyph ?? tier.id; }
function tierTag(t) { return `<span class="tag tier-text${t === QUESTION_TIER ? ' tier-q' : t === WEAVE_TIER ? ' tier-weave' : ''}"${TIERS[t].glyph ? ` title="${TIERS[t].name}"` : ''} style="color:${tierColor(t)}">${tierMark(t)}</span>`; }
