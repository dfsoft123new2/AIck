/* =================== STATE =================== */
const offlineReleaseEdition = typeof OFFLINE_RELEASE_EDITION === 'undefined' ? null : OFFLINE_RELEASE_EDITION;
const localBulkAuto = !!offlineReleaseEdition || (typeof DEV_BUILD !== 'undefined' && DEV_BUILD);
const SAVE_KEY = 'frontier-pull-remaster-save-v2';
// Decide the starter from the evaluated rarity, not the historical grouping in the list.
const STARTER = MODELS_BY_TIER[0].find(m => m.id === 'rm-adaline') || MODELS_BY_TIER[0][0];
function randomLabName() { return '实验室-' + Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, '0'); }
const CINE_TIERS = [...TIERS.map(t => t.id), 'LEAK'];
const INFO_GROUPS = { newCard: '新模型入库', rareCard: '稀有卡与变体', achievement: '成就达成', news: '热点领取通知', autoBench: '自动评测通过', log: '抽卡页高光记录' };
const LEGACY_PULL_MUTES = ['newCard', 'rareCard', 'autoBench'];
const DEFAULT_UP_LAB = 'anthropic';
const UP_SWITCH_COOLDOWN = 10 * 60_000;
const DOUBLE_TECH_KEYS = ['doubleDraw', 'doubleCopies', 'doubleOdds', 'doubleSpeed', 'doubleNews'];
const EXTRA_GPU_TECH_CAPS = Object.fromEntries([...DOUBLE_TECH_KEYS, 'onlineGpu', 'tokenSurge', 'omniResearch', 'doublePower', 'autoNews', 'officialRush', 'hotspotFrequency']
  .map(key => [key, TECH.find(t => t.key === key)?.max ?? (DOUBLE_TECH_KEYS.includes(key) ? 4 : 1)])
  );
function normalizeCardSkin() { return 'modern'; }
function validPacketDebitCost(kind, cost) {
  return ['gpu','tokens'].includes(kind) && Number.isFinite(cost) && cost>=0;
}
function mutedInfo() { return S.set.mutedInfo ?? (S.set.toast ? [] : LEGACY_PULL_MUTES); }
function isInfoMuted(key) { return !!key && mutedInfo().includes(key); }
function defaultCinePrefs() { return { custom: false, tiers: [...TIERS.slice(XR_TIER).map(t => t.id), 'LEAK'] }; }
function defaultState() {
  return {
    v: 1, remasterSchema: 2, created: Date.now(), lastSave: Date.now(),
    tokens: 1000, lifetime: 0, gpu: 0, localGpuMs: 0, localGpuCredit: 0,
    cards: { [STARTER.id]: [1, ...emptyCopies().slice(1)] }, train: {}, leaks: 0,
    up: { multi: 0, speed: 0, clone: 0, price: 0, tokenBatch: 0, tokenSpeed: 0, tokenCopies: 0, tokenPower: 0 },
    tech: { luck: 0, offline: 0, pity: 0, discount: 0, news: 0, eventDuration: 0, leak: 0, autoBench: 0, autoReb: 0, curate: 0, bond: 0, upfocus: 0, distill: 0, redteam: 0, compound: 0,
      ...Object.fromEntries(Object.keys(EXTRA_GPU_TECH_CAPS).map(key => [key, 0])) },
    pack: 1, upLab: DEFAULT_UP_LAB, upSwitchAt: 0, auto: false, autoReb: false, autoBench: false,
    pity: {}, rebirths: 0, stage: 0, titlePeakTps: 0,
    stats: { pulls: 0, maxTier: 0, maxVar: 0, news: 0, spent: 0, topPack: 0, byTier: TIERS.map(() => 0) },
    ach: {}, daily: { last: '', streak: 0 }, redeemed: [],
    name: randomLabName(), sig: null, adminCardProgress: null, hiddenCard: null, log: [], rare: [], saveEpoch: '', itemReceipts: [], packetDebit: null,
    set: { sfx: true, rareSfx: true, fx: true, toast: true, autoCine: true, hideCompleteDex: false, theme: 'auto', cardSkin: 'modern', ultraSkin: 'modern', numberFormat: 'chinese', cine: undefined, mutedInfo: undefined }
  };
}
function mergeState(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  for (const k of Object.keys(saved)) {
    if (!Object.hasOwn(base, k)) continue;
    const sv = saved[k], bv = base[k];
    if (bv && typeof bv === 'object' && !Array.isArray(bv) && sv && typeof sv === 'object' && !Array.isArray(sv) && k !== 'cards' && k !== 'train' && k !== 'pity' && k !== 'ach') base[k] = mergeState(bv, sv);
    else if (sv !== undefined && sv !== null) base[k] = sv;
  }
  return base;
}
// Product slots were replaced one-for-one. Keep inventory, training and profile references.
const REPLACED_CARDS = Object.freeze({
  'grokbuild': 'grok3mini',
  'fugu': 'evollmjp',
  'chatgpt': 'gpt35',
  'eliza': 'mcp43',
  'deepblue': 'ibm1',
  'watson': 'ibm2',
  'openaifive': 'vpt',
  'operator': 'cuapreview',
  'deepresearch': 'gpt52pro',
  'bard': 'meena',
  'alphastar': 'graphcast',
  'alphaevolve': 'alphamissense',
  'notebooklm': 'audiopalm',
  'claudecode': 'sonnet3510',
  'cicero': 'esmfold',
  'tay': 'dialogpt',
  'xiaoice': 'unilm',
  'sydney': 'mtnlg',
  'copilot': 'starcoder2',
  'siri': 'openelm',
  'appleintel': 'afmdevice',
  'alexa': 'titanlite',
  'kimichat': 'moonshot128k',
  'erniebot': 'ernie35',
  'perplexity': 'sonar',
  'characterai': 'blenderbot',
  'manus': 'qwen32b',
  'fsd': 'bevformer',
  'waymo': 'pointpillars',
  'musecode': 'codellama70',
  'rm-musicfx': 'rm-mulan',
  'rm-sima': 'rm-palme',
  'rm-amazonergo': 'rm-amazonnovalite',
});
function migrateReplacedCards(st) {
  for (const [oldId, id] of Object.entries(REPLACED_CARDS)) {
    const copies = st.cards[oldId];
    if (Array.isArray(copies)) {
      const target = st.cards[id];
      st.cards[id] = VARIANTS.map((_, i) => Math.max(0, Number(copies[i]) || 0) + Math.max(0, Number(target?.[i]) || 0));
      delete st.cards[oldId];
    }
    if (st.train && Object.hasOwn(st.train,oldId)) {
      st.train[id] = Math.max(0, Number(st.train[oldId]) || 0, Number(st.train[id]) || 0);
      delete st.train[oldId];
    }
    if (st.sig === oldId) st.sig = id;
  }
  for (const history of [st.log, st.rare]) {
    if (!Array.isArray(history)) continue;
    for (const hit of history) {
      if (hit && Object.hasOwn(REPLACED_CARDS,hit.id)) hit.id = REPLACED_CARDS[hit.id];
    }
  }
}
function sanitizeState(st) {
  migrateReplacedCards(st);
  delete st.variantSchema; // Transport metadata is regenerated on upload.
  delete st.gpuResearchSchema;
  delete st.horizonSchema;
  delete st.finaleSchema;
  delete st.epsilonSchema;
  st.titlePeakTps = Number.isFinite(st.titlePeakTps) && st.titlePeakTps > 0 ? Math.min(st.titlePeakTps, 1e300) : 0;
  if (!st.tech || typeof st.tech !== 'object' || Array.isArray(st.tech)) st.tech = defaultState().tech;
  st.tech.eventDuration = Math.max(0, Math.min(5, Math.floor(Number(st.tech.eventDuration) || 0)));
  const cleanTech = defaultState().tech;
  for (const {key,max} of TECH) {
    const n = st.tech[key];
    cleanTech[key] = Number.isSafeInteger(n) && n >= 0 ? Math.min(n,max ?? n) : 0;
  }
  st.tech = cleanTech;
  for(const key of ['tokenBatch','tokenSpeed','tokenCopies','tokenPower']) st.up[key]=0;
  delete st.layer;
  if (!PACKS.some(p => p.id === st.pack)) st.pack = PACKS[0].id;
  if (!st.set || typeof st.set !== 'object' || Array.isArray(st.set)) st.set = defaultState().set;
  st.set.hideCompleteDex = st.set.hideCompleteDex === true;
  st.set.cardSkin = normalizeCardSkin(st.set.cardSkin);
  st.set.ultraSkin = normalizeCardSkin(st.set.ultraSkin);
  st.set.numberFormat = normalizeNumberFormat(st.set.numberFormat);
  const cine = st.set.cine;
  st.set.cine = Array.isArray(cine?.tiers) ? {custom: cine.custom === true, tiers: CINE_TIERS.filter(id => cine.tiers.includes(id))} : undefined;
  st.set.mutedInfo = Array.isArray(st.set.mutedInfo) ? Object.keys(INFO_GROUPS).filter(k => st.set.mutedInfo.includes(k)) : undefined;
  const clean = {};
  // Retired cards must not survive through inventory, training or showcase references.
  for (const [id, arr] of Object.entries(st.cards || {})) {
    if (!Object.hasOwn(MODEL_BY_ID,id) || !Array.isArray(arr)) continue;
    clean[id] = VARIANTS.map((_,i) => Math.max(0, Number(arr[i]) || 0));
  }
  st.train = Object.fromEntries(Object.entries(st.train || {}).filter(([id])=>Object.hasOwn(MODEL_BY_ID,id)));
  st.cards = clean;
  for (const k of ['tokens', 'lifetime', 'gpu', 'leaks', 'rebirths', 'stage']) st[k] = Math.max(0, Number(st[k]) || 0);
  if (!st.tech.onlineGpu || !Number.isFinite(st.localGpuMs) || st.localGpuMs < 0 || st.localGpuMs >= 60000 ||
      !Number.isFinite(st.localGpuCredit) || st.localGpuCredit < 0 || st.localGpuCredit >= 3000) {
    st.localGpuMs = st.localGpuCredit = 0;
  }
  if (!PACKS.some(p => p.id === st.pack)) st.pack = 1;
  if (!UP_LABS.includes(st.upLab)) st.upLab = DEFAULT_UP_LAB;
  st.upSwitchAt = Number.isFinite(st.upSwitchAt) ? Math.max(0, Math.min(st.upSwitchAt, Date.now() + UP_SWITCH_COOLDOWN)) : 0;
  if (!Array.isArray(st.log)) st.log = [];
  if (!Array.isArray(st.rare)) st.rare = [];
  if (typeof st.saveEpoch !== 'string') st.saveEpoch = '';
  st.itemReceipts = Array.isArray(st.itemReceipts) ? st.itemReceipts.filter(id => typeof id === 'string').slice(-200) : [];
  const debit = st.packetDebit;
  if (!debit || typeof debit.uid !== 'string' || typeof debit.payload?.p_id !== 'string' ||
    !validPacketDebitCost(debit.payload.p_kind,debit.cost)) st.packetDebit = null;
  if (!Array.isArray(st.redeemed)) st.redeemed = [];
  if (!Array.isArray(st.stats.byTier)) st.stats.byTier = [];
  // Old tier buckets cannot be split after regrading. Rebuild discoveries from inventory.
  if (st.remasterSchema !== 2) {
    st.remasterSchema=2; st.pity={}; st.stats.maxTier=0;
    st.stats.byTier=TIERS.map(()=>0);
    for(const m of MODELS) if(total(clean[m.id] || [])) {
      st.stats.byTier[m.t]++;
      if(m.t!==MR_TIER) st.stats.maxTier=Math.max(st.stats.maxTier,m.t);
    }
    if(!st.set.cine?.custom) st.set.cine=defaultCinePrefs();
  }
  const known=r=>r && (r.id==='leak'||Object.hasOwn(MODEL_BY_ID,r.id));
  st.log=st.log.filter(known);
  st.rare=st.rare.filter(r=>known(r)&&MODEL_BY_ID[r.id]?.t!==MR_TIER);
  while (st.stats.byTier.length < TIERS.length) st.stats.byTier.push(0);
  st.stats.byTier.length = TIERS.length;
  st.stats.maxTier = Math.min(EX_TIER,st.stats.maxTier);
  st.hiddenCard = st.adminCardProgress = null;
  if (st.sig && !Object.hasOwn(MODEL_BY_ID,st.sig)) st.sig = null;
  if (typeof st.name !== 'string' || !st.name.trim()) st.name = randomLabName();
  st.name = st.name.slice(0, 16);
  return st;
}
function parseSave(text) {
  const obj = JSON.parse(text);
  if (!obj || typeof obj.cards !== 'object' || !obj.cards || Array.isArray(obj.cards)) throw new Error('Invalid inventory');
  const base = defaultState();
  base.remasterSchema = 0;
  base.created = 0; // Legacy saves of unknown age are not new saves.
  return sanitizeState(mergeState(base, obj));
}
let S = defaultState();
let lastYield = 0;
let buffs = [];
const caches = { lab: null, dex: null, series: null, production: null, onlineGpu: null };
function invalidateProduction() { caches.production = null; }
function invalidate() {
  caches.advanced = null;
  caches.lab = caches.dex = caches.series = caches.onlineGpu = null;
  invalidateProduction();
}

