/* =================== DATA =================== */
// MR uses a storage bucket, never a rank in the progression ladder.
const XR_TIER=6, OR_TIER=7, SP_TIER=8, EX_TIER=9, MR_TIER=10;
// Reserved out-of-range identifiers for shared original-edition routines.
const AGI_TIER=11, ALEPH_TIER=12, QUESTION_TIER=13, EXCLAMATION_TIER=14;
const OMEGA_TIER = EXCLAMATION_TIER + 1;
const EPSILON_TIER = OMEGA_TIER + 1;
const STAR_TIER = EPSILON_TIER + 1;
const WEAVE_TIER = STAR_TIER + 1;
const ORDINAL_ENGINE_ENABLED = false;
const axiomContent = ORDINAL_ENGINE_ENABLED && typeof AXIOM_CONTENT !== 'undefined' ? AXIOM_CONTENT : null;
const AXIOM_FIRST_TIER = WEAVE_TIER + 1;
const AXIOM_LAST_TIER = AXIOM_FIRST_TIER + 3;
const AXIOM_LAB = 'axiom';
const AXIOM_CLUSTER = '万律铸宙集群';
const axiomArtById = new Map();
function axiomModel(spec, t) {
  axiomArtById.set(spec.id,spec);
  return {id:spec.id,n:spec.name,c:'万律铸宙',d:spec.lore,base:spec.base,t,lab:AXIOM_LAB,s:'all'};
}
const AXIOM_HIDDEN_MODEL = axiomContent ? Object.freeze(axiomModel(axiomContent.hidden,AXIOM_LAST_TIER)) : null;
const AXIOM_MODELS = axiomContent?.cards.map(spec => axiomModel(spec,AXIOM_FIRST_TIER + spec.band)) ?? [];
const archiveContent = axiomContent && typeof ARCHIVE_CONTENT !== 'undefined' ? ARCHIVE_CONTENT : null;
const ARCHIVE_TIER = AXIOM_LAST_TIER + 1, ARCHIVE_LAB = 'archive';
const archiveArtById = new Map();
function archiveModel(spec) {
  archiveArtById.set(spec.id,spec);
  return {id:spec.id,n:spec.name,c:'诸纪元封存',d:spec.lore,base:spec.base,t:ARCHIVE_TIER,lab:ARCHIVE_LAB,s:'all'};
}
const ARCHIVE_MODELS = archiveContent?.cards.map(archiveModel) ?? [];
const ARCHIVE_HIDDEN_MODEL = archiveContent ? Object.freeze(archiveModel(archiveContent.hidden)) : null;
const HIDDEN_CARD = Object.freeze({id:'admin-nullpoint', n:'??!!', c:'零点奇异', t:OMEGA_TIER + 1,
  base:1e20, lab:'horizon', s:'all', d:'事件视界闭合后留下的最后一道回波。'});
const VOID_CARD = Object.freeze({id:'void-genesis', n:'Ω', c:'虚空创世', t:OMEGA_TIER + 2,
  base:1e22, lab:'horizon', s:'all', d:'星图坍缩成一点。第一颗新星亮起时，旧宇宙已没有坐标。'});
const FINALE_HIDDEN = Object.freeze({id:'finale-silence', n:'万法归寂', c:'末序零律', t:OMEGA_TIER + 2,
  base:1e24, lab:'horizon', s:'all', d:'当最后一条定律也熄灭，只有它仍在执行。'});
const ORDINAL_HIDDEN = Object.freeze({id:'ordinal-omega1ck', n:'ω₁^CK', ordinalHTML:'ω<sub>1</sub><sup>CK</sup>', c:'Church–Kleene 序数',
  t:OMEGA_TIER + 1, base:1e30, lab:'ordinal', s:'all', d:'可计算序数的边界。每一条有限程序都只能抵达它之前。'});
const POLARIS_HIDDEN = Object.freeze({id:'polaris-hidden', n:'北极星', c:'天极定标',
  t:STAR_TIER, base:1e40, lab:'dipper', s:'all', d:'群星迁转，天极不移。'});
const WEAVE_HIDDEN = Object.freeze({id:'weave-zero-meridian', n:'第零经纬', c:'天渊织界',
  t:WEAVE_TIER, base:1e45, lab:'weave', s:'all', d:'所有经纬线的起点，也是天渊唯一无法被测量的中心。'});
// Empty hooks for the shared engine; this edition has no hidden or layered cards.
const HIDDEN_MODELS = Object.freeze([]), HIDDEN_BY_ID = new Map();
const PULLED_HIDDEN_CARD_ID = 'hidden-nullpoint';
const HIDDEN_CARD_LABEL = '隐藏';
const TIERS = [
  {id:'N', name:'小众', base:1},
  {id:'R', name:'知名', base:7},
  {id:'SR', name:'热门', base:55},
  {id:'SSR', name:'明星', base:480},
  {id:'UR', name:'顶流', base:4800},
  {id:'LR', name:'传奇', base:56000},
  {id:'XR', name:'极境', base:760000},
  {id:'OR', name:'原初', base:1.6e7},
  {id:'SP', name:'星冕', base:1.6e9},
  {id:'EX', name:'超越', base:1.6e11},
  {id:'MR', name:'特殊', special:true}
];
const TIER_HEX = ['#8C9894','#4CC383','#4BA2F8','#A97CFF','#F2B533','#FF6A46','#42DCF2','#46CFA9','#B995FF','#FF995C','#FF4FD8'];
const TIER_RULE = {
  [MR_TIER]: 'MR 是独立特殊卡，不参与评分与常规排名。全部集群共享同一组 MR。同一集群中，基础产出越高的 MR 越难抽到；越靠后的集群，越容易抽到高产出 MR。'
};

const VARIANTS = [
  { key: 'std',   name: '标准', mul: 1,  p: 0.8889, dex: 0.005 },
  { key: 'think', name: '思考', mul: 3,  p: 0.10,  dex: 0.01 },
  { key: 'max',   name: '满血', mul: 10, p: 0.01,  dex: 0.02 },
  { key: 'holo',  name: '全息', mul: 50, p: 0.001, dex: 0.04 },
  { key: 'ultra', name: 'Ultra', mul: 250, p: 0.0001, dex: 0.08 }
];
const ULTRA_VARIANT = 4;
const emptyCopies = () => Array(VARIANTS.length).fill(0);
const validVariant = v => Number.isInteger(v) && v >= 0 && v < VARIANTS.length;

const SPECS = {
  rs: { name: '推理' }, cd: { name: '编码' }, ag: { name: '任务执行' }, mm: { name: '多模态' }, ef: { name: '效率' }, all: { name: '全能' }
};

// Lab emblems are original "element tiles" in the style of a periodic table, not company logos.
const LABS = {
  openai:    { name: 'OpenAI',            sym: 'Oa', no: 1,  hue: '#6EE7B7' },
  google:    { name: 'Google DeepMind',   sym: 'Gd', no: 2,  hue: '#7DB4FF' },
  anthropic: { name: 'Anthropic',         sym: 'An', no: 3,  hue: '#F7B58A' },
  meta:      { name: 'Meta 超级智能实验室', sym: 'Ms', no: 4, hue: '#9E9BFF' },
  xai:       { name: 'xAI',               sym: 'Xa', no: 5,  hue: '#E4E4E7' },
  deepseek:  { name: 'DeepSeek 深度求索',  sym: 'Ds', no: 6,  hue: '#5E8BFF' },
  qwen:      { name: '阿里 通义',          sym: 'Qw', no: 7,  hue: '#C59BFF' },
  moonshot:  { name: '月之暗面 Kimi',      sym: 'Km', no: 8,  hue: '#BFD4FF' },
  zhipu:     { name: '智谱 Z.ai',          sym: 'Zp', no: 9,  hue: '#7FD8E8' },
  mistral:   { name: 'Mistral AI',        sym: 'Mi', no: 10, hue: '#FFB86B' },
  bytedance: { name: '字节跳动 Seed',      sym: 'Sd', no: 11, hue: '#6FE0C8' },
  kuaishou:  { name: '快手 可灵',          sym: 'Kl', no: 12, hue: '#FFD36E' },
  minimax:   { name: 'MiniMax',           sym: 'Mm', no: 13, hue: '#FF8FA3' },
  tencent:   { name: '腾讯 混元',          sym: 'Hy', no: 14, hue: '#69C7FF' },
  xiaomi:    { name: '小米 MiMo',          sym: 'Xm', no: 15, hue: '#FF9D5C' },
  stability: { name: 'Stability AI',      sym: 'St', no: 16, hue: '#C3A6FF' },
  ibm:       { name: 'IBM',               sym: 'Ib', no: 17, hue: '#8FB0E8' },
  academia:  { name: '学界与社区',             sym: 'Ac', no: 18, hue: '#E3CF8E' },
  microsoft: { name: '微软',              sym: 'Mc', no: 19, hue: '#8BE3A8' },
  baidu:     { name: '百度 文心',          sym: 'Bd', no: 20, hue: '#FF9A9A' },
  stepfun:   { name: '阶跃星辰',           sym: 'Sf', no: 21, hue: '#C3F08A' },
  bfl:       { name: 'Black Forest Labs', sym: 'Bf', no: 22, hue: '#E9A6FF' },
  lightricks:{ name: 'Lightricks',        sym: 'Lt', no: 23, hue: '#FFC7A3' },
  apple:     { name: 'Apple',             sym: 'Ap', no: 24, hue: '#D6DCE4' },
  amazon:    { name: 'Amazon',            sym: 'Az', no: 25, hue: '#FFB45C' },
  nvidia:    { name: 'NVIDIA',            sym: 'Nv', no: 26, hue: '#9BE15D' },
  cohere:    { name: 'Cohere',            sym: 'Co', no: 27, hue: '#FF9E80' },
  tii:       { name: 'TII 技术创新研究院',   sym: 'Ti', no: 28, hue: '#E8D28A' },
  midjourney:{ name: 'Midjourney',        sym: 'Mj', no: 29, hue: '#B9C3FF' },
  runway:    { name: 'Runway',            sym: 'Rw', no: 30, hue: '#7EF0E0' },
  suno:      { name: 'Suno',              sym: 'Su', no: 31, hue: '#FFD580' },
  elevenlabs:{ name: 'ElevenLabs',        sym: 'El', no: 32, hue: '#C8C8D8' },
  iflytek:   { name: '科大讯飞',           sym: 'If', no: 33, hue: '#6FB4FF' },
  lingyi:    { name: '零一万物',           sym: 'Yi', no: 34, hue: '#9DF2B5' },
  cursor:    { name: 'Cursor',            sym: 'Cu', no: 35, hue: '#E0E0E0' },
  perplexity:{ name: 'Perplexity',        sym: 'Px', no: 36, hue: '#5FD3D3' },
  thinkingmachines: { name: 'Thinking Machines', sym: 'Tm', no: 41, hue: '#F0C2FF' },
  ant:       { name: '蚂蚁 百灵',          sym: 'Ln', no: 42, hue: '#6FA8FF' },
  inception: { name: 'Inception',         sym: 'Ic', no: 43, hue: '#FFD1F0' },
  meituan:   { name: '美团 LongCat',       sym: 'Lc', no: 44, hue: '#FFE066' },
  sakana:    { name: 'Sakana AI',         sym: 'Sk', no: 45, hue: '#FF8FB1' },
  reflection:{ name: 'Reflection AI',     sym: 'Rf', no: 46, hue: '#A0E7FF' },
  cosmos:    { name: '宇宙尺度',           sym: 'ℵ',  no: '∞', hue: '#CDBEFF' },
  unknown:   { name: '?',                 sym: '?',  no: '?', hue: '#F2F2F2' },
  horizon:   { name: '事件视界',           sym: '!',  no: '!', hue: '#FFB68A' },
  ...(ORDINAL_ENGINE_ENABLED ? {
    ordinal: { name: '序数引擎',           sym: 'ε',  no: '∞', hue: '#96EEE4' },
    dipper:  { name: '北辰星枢集群',        sym: '✦',  no: '✦', hue: '#A0E5FF' },
    weave:   { name: '天渊织界集群',        sym: '⧖',  no: '⧖', hue: '#DDBBFF' }
  } : {}),
  ...(axiomContent ? {[AXIOM_LAB]:{name:AXIOM_CLUSTER,sym:'铸',no:'19',hue:'#D6B18C'}} : {}),
  ...(archiveContent ? {[ARCHIVE_LAB]:{name:archiveContent.name,sym:'封',no:'20',hue:'#f2d39e'}} : {}),
  humanity:  { name: '人类文明',            sym: 'Ω',  no: 0,  hue: '#FFFFFF' }
};

// Release status for models that are not simply "out": shown as a tag in the dex and a stamp on the card.
const STATUS = {
  research: {name:'科研',stamp:'科研',ink:'#70e9d6',desc:'公开研究模型，作为专项模型收录。'},
  pending: {name:'待核实',stamp:'待核',ink:'#caa8ff',desc:'本卡为游戏设定，实际发布信息待核实。'},
  rumor:    { name: '传闻',     stamp: '传闻', ink: '#FFE066', desc: '只出现在爆料里，官方从未确认' },
  training: { name: '训练中',   stamp: '训练中', ink: '#7FE3FF', desc: '官方确认在训练，没有发布日期' },
  soon:     { name: '已官宣',   stamp: '官宣', ink: '#7FE3FF', desc: '名字已经公开，还没有上线' },
  limited:  { name: '限量开放', stamp: '限量', ink: '#FF9DE6', desc: '只向少数机构或用户开放' },
  canceled: { name: '已叫停',   stamp: '叫停', ink: '#FF8A75', desc: '原定发布，后来被取消' },
  internal: { name: '内部',     stamp: '内部', ink: '#C9B8FF', desc: '只在实验室内部使用，从未对外' },
  retired:  { name: '已退役',   stamp: '退役', ink: '#A9B4AF', desc: 'API 已停止服务' }
};

// t = tier index, s = specialty, st = release status (optional)
const EXPERIENCE = {"gemhelium":8,"transformer":7,"bert":8,"gpt2":6,"alphago":6,"llama1":8,"gpt35":10,"sd15":9,"claude1":8,"gpt4o":9,"o1":7,"sonnet35":10,"gemini15":9,"llama31":6,"r1":9,"qwen25":8,"mistral7b":9,"haiku55":8,"luna6":5,"flash38":9,"ember":6,"dsv4flash":7,"qwenfn":7,"glm53f":7,"grokimg":7,"sora2":8,"wan27":8,"dsv4pro":7,"dsv41f":8,"glm53":8,"k27code":7,"k3":8,"q38max":8,"mistrall4":7,"mimo":8,"hy4":7,"spark":7,"glimmer":7,"seedance2":9,"kling3":8,"veo31":9,"minimaxh3":9,"grok46":7,"sol56":8,"opus5":9,"sol6":5,"sol61":6,"hydrogen":10,"neon":11,"sonnet55":9,"fable51":8,"k31pro":9,"qwen4max":8,"grok47":7,"omniflash":8,"carbon":8,"argon":9,"opus55":10,"fable52":9,"astra":7,"wonder":7,"mcp43":5,"ibm1":6,"ibm2":6,"alexnet":8,"word2vec":9,"resnet":9,"alphafold2":9,"gpt3":8,"dalle":7,"whisper":9,"palm":6,"grok1":5,"gpt4":10,"o3":8,"gpt5":5,"gpt52":6,"gptoss":7,"claude2":8,"claude3opus":9,"sonnet45":9,"haiku45":8,"opus46":10,"gemini25pro":9,"gemini3pro":9,"nanobanana":9,"veo3":9,"llama2":7,"llama4":4,"mixtral":8,"devstral2":8,"dsv3":9,"qwen3":8,"kimik2":9,"k2thinking":8,"k25":9,"glm45":8,"grok3":8,"grok4":7,"minimaxm1":7,"seed20":8,"mimo1":7,"ernie45":6,"phi4":8,"flux1":9,"terra56":7,"gemini35fl":8,"nanobanana21":9,"grok3mini":7,"m31flash":7,"mistrals4":7,"qwen38_27b":8,"qwen38omni":8,"mimov2pro":8,"step5":7,"flux3":8,"ltx25":7,"seedream5":8,"terra61":6,"sonnet5":9,"k31hs":8,"qwen37max":8,"happyhorse":8,"doubao21":8,"genie4":8,"robotics25":7,"sparkopen":7,"minimaxm3":8,"grok45":7,"sol62":3,"fable5":9,"seedance25":9,"omni12":9,"astra62":5,"wonderfull":8,"gpt1":6,"instructgpt":9,"clip":9,"codex21":8,"dalle2":8,"dalle3":9,"gpt4omini":8,"gpt4oimg":9,"sora1":6,"o3mini":8,"o4mini":8,"gpt41":8,"gpt45":8,"vpt":5,"cuapreview":4,"gpt52pro":6,"lamda":7,"meena":6,"t5":8,"alphazero":6,"graphcast":8,"alphafold3":8,"alphaproof":6,"deepthink":8,"alphamissense":8,"gemini25flash":9,"gemma3":8,"audiopalm":6,"veo2":8,"genie3":8,"nanobananapro":9,"sonnet37":8,"sonnet4":9,"opus4":9,"sonnet3510":9,"llama3":8,"sam":9,"galactica":3,"esmfold":8,"dialogpt":5,"unilm":7,"mtnlg":5,"starcoder2":7,"openelm":5,"afmdevice":6,"titanlite":5,"nova":7,"nemotron":6,"commandr":8,"falcon":5,"gptj":7,"bloom":6,"alpaca":8,"vicuna":8,"olmo":7,"mjv5":9,"mjv7":8,"sdxl":9,"gen2":7,"suno":9,"eleven":9,"kling1":8,"hailuo":8,"hyvideo":7,"wan21":9,"minimaxm2":8,"chatglm6b":8,"glm46":8,"moonshot128k":9,"dsv2":8,"dsv31":8,"dsv32":7,"qwen7b":7,"qwq":8,"qwen3coder":9,"ernie35":6,"xfspark":6,"yi34b":8,"doubao15":8,"grok2":7,"grokcodefast":8,"magistral":6,"composer":8,"sonar":8,"blenderbot":5,"qwen32b":8,"bevformer":7,"pointpillars":8,"gpt55":8,"gptimage26":9,"terra61pro":7,"rosalind":7,"opus48":9,"nanobanana2":9,"gemma4":8,"diffusiongemma":7,"gemini35flash":9,"alphacode":6,"gato":5,"grok420":7,"grokvoice3":8,"inkling":7,"inkling2mini":7,"ling32":7,"ring26":7,"hy4flash":7,"seedance25flash":8,"seedream55":8,"codellama70":6,"museimage":7,"mercury3":8,"nemotron35":7,"granite42":7,"commandaplus":7,"wan30":8,"longcat25":7,"evollmjp":7,"beam":6,"gen45":9,"nova2pro":7,"perceptron":6,"lenet":8,"gan":5,"yolo":9,"ddpm":6,"minimaxm4":9,"glm54":6,"dsv4pro0813":4,"dsv41flash":6,"dsv4flash0731":9,"vgg16":8,"mobilenetv1":8,"efficientnetb0":8,"vitb16":7,"unet":9,"maskrcnn":8,"detr":7,"roberta":8,"distilbert":9,"albert":7,"electra":8,"codebert":7,"wavenet":7,"tacotron2":8,"wav2vec2":9,"hubert":8,"stylegan":8,"stylegan2":9,"stylegan3":8,"vqgan":7,"gptneox20b":7,"pythia12b":8,"cerebrasgpt13b":7,"olmo1_7b":8,"glove":8,"fasttextvec":9,"elmo":8,"sentencebert":9,"simcse":8,"simclr":7,"moco":8,"byol":7,"dinov1":8,"maevision":8,"dqn2013":6,"doubledqn":7,"a3c":7,"rainbowdqn":7,"muzero":6,"seq2seq2014":7,"bahdanaunmt":8,"gnmt":8,"convs2s":7,"nat2017":6,"sr3":7,"adm":7,"glide":7,"ditxl2":7,"consistencymodel":8,"codet5":8,"santacoder":7,"starcoder":8,"codellama34b":7,"dscoder33b":8,"visualbert":6,"lxmert":6,"albef":7,"blip":8,"blip2":9,"t0":7,"mt5":8,"byt5":7,"ul2":7,"flant5":9,"rm-gpt63astra":10,"rm-gpt35turbo":9,"rm-gpt4turbo":8,"rm-gpt4vision":9,"rm-gpt41mini":8,"rm-gpt41nano":7,"rm-openaio1preview":8,"rm-openaio1mini":7,"rm-openaio1pro":7,"rm-openaio3pro":7,"rm-o3deepresearch":8,"rm-o4minideepresearch":7,"rm-gpt5mini":7,"rm-gpt5nano":6,"rm-gpt5pro":6,"rm-gpt5codex":8,"rm-gpt51":7,"rm-gpt51codexmax":8,"rm-gpt52codex":8,"rm-gpt53codex":9,"rm-gpt53codexspark":8,"rm-gpt54":8,"rm-gpt54mini":7,"rm-gpt54nano":6,"rm-gptoss20b":8,"rm-gptimage1":8,"rm-gptimage15":8,"rm-gptimage2":9,"rm-gptrealtime":8,"rm-gpt4otranscribe":8,"rm-gpt4ominitts":8,"rm-textembeddingada002":9,"rm-textembedding3large":8,"rm-deepseekv41flash1214":8,"rm-deepseekllm67b":7,"rm-deepseekmoe16b":7,"rm-deepseekmath7b":8,"rm-deepseekvl":7,"rm-deepseekv2lite":8,"rm-deepseekcoderv2":9,"rm-deepseekv25":8,"rm-deepseekvl2":8,"rm-deepseekr1zero":5,"rm-deepseekr10528":9,"rm-deepseekv30324":9,"rm-deepseekv31terminus":8,"rm-deepseekv32":8,"rm-deepseekv32speciale":7,"rm-deepseekocr":8,"rm-deepseekocr2":8,"rm-januspro7b":7,"rm-deepseekproverv2":7,"rm-deepseekmathv2":8,"rm-claudeinstant12":8,"rm-claude21":6,"rm-claude3haiku":9,"rm-claude3sonnet":8,"rm-claude35haiku":8,"rm-claudeopus41":9,"rm-claudeopus45":9,"rm-claudesonnet46":9,"rm-claudeopus47":9,"rm-gemini10nano":7,"rm-gemini10pro":6,"rm-gemini10ultra":7,"rm-gemini15flash":8,"rm-gemini20flash":9,"rm-gemini20flashlite":8,"rm-gemini25flashlite":8,"rm-gemini3flash":9,"rm-gemini31pro":9,"rm-gemini31flashlite":8,"rm-palm2":7,"rm-medpalm":6,"rm-medpalm2":7,"rm-codey":7,"rm-gemma2":8,"rm-codegemma":7,"rm-paligemma":8,"rm-paligemma2":8,"rm-recurrentgemma":7,"rm-shieldgemma":7,"rm-gemma3n":8,"rm-medgemma":7,"rm-imagen":7,"rm-imagen2":8,"rm-imagen3":8,"rm-imagen4":8,"rm-veo":7,"rm-musiclm":7,"rm-mulan":7,"rm-lyria2":8,"rm-audiolm":7,"rm-soundstream":8,"rm-alphagozero":6,"rm-alphafold":7,"rm-alphageometry":7,"rm-alphageometry2":8,"rm-alphacode2":7,"rm-genie":6,"rm-genie2":7,"rm-rt1":7,"rm-rt2":7,"rm-palme":6,"rm-switchtransformer":6,"rm-bigbird":8,"rm-longt5":8,"rm-mobilenetv2":9,"rm-mobilenetv3":8,"rm-inceptionv3":8,"rm-googlenet":7,"rm-siglip":8,"rm-siglip2":8,"rm-qwenvl":7,"rm-qwenaudio":7,"rm-qwen15110b":7,"rm-qwen272b":8,"rm-qwen2vl":9,"rm-qwen2audio":8,"rm-qwen25math":8,"rm-qwen25coder":9,"rm-qwen25vl":9,"rm-qwen25omni":8,"rm-qwen3embedding":8,"rm-qwen3reranker":8,"rm-qwen3next":8,"rm-qwen3omni":8,"rm-qwen3vl":9,"rm-qwen3max":8,"rm-qwen3codernext":8,"rm-qwen3tts":8,"rm-qwen3asr":8,"rm-qwen35397ba17b":9,"rm-qwen36plus":8,"rm-qwenimage":9,"rm-qwenimageedit":9,"rm-qwenimagelayered":8,"rm-qwq32bpreview":6,"rm-qvq72bpreview":7,"rm-wan22":9,"rm-wan25":8,"rm-wan26":8,"rm-amazonnovalite":7,"rm-llama32vision":7,"rm-llama3370b":8,"rm-llama4scout":5,"rm-llamaguard3":7,"rm-opt175b":5,"rm-bart":8,"rm-xlmr":8,"rm-nllb200":9,"rm-seamlessm4t":8,"rm-encodec":8,"rm-audiogen":7,"rm-musicgen":8,"rm-voicebox":7,"rm-imagebind":8,"rm-videomae":8,"rm-ijepa":7,"rm-vjepa2":7,"rm-dinov2":9,"rm-dinov3":9,"rm-sam2":9,"rm-sam3":9,"rm-sam3dobjects":8,"rm-samaudio":8,"rm-vggt":9,"rm-convnext":8,"rm-regnet":7,"rm-deit":8,"rm-chatglm26b":8,"rm-chatglm36b":7,"rm-glm49b":8,"rm-glm4v":7,"rm-glm4voice":8,"rm-glmz1":7,"rm-glm45air":8,"rm-glm45v":8,"rm-glm46v":8,"rm-glm47":9,"rm-glm5":8,"rm-glmocr":9,"rm-cogview3":7,"rm-cogvideox":8,"rm-mixtral8x22b":7,"rm-mistrallarge2":8,"rm-mistrallarge3":8,"rm-mistralsmall31":8,"rm-ministral8b":7,"rm-codestral":8,"rm-codestralmamba":7,"rm-pixtral12b":8,"rm-pixtrallarge":8,"rm-mistralocr":9,"rm-devstralsmall":8,"rm-voxtralmini":8,"rm-voxtralrealtime":8,"rm-phi1":6,"rm-phi15":7,"rm-phi2":8,"rm-phi3mini":9,"rm-phi3vision":7,"rm-phi35moe":7,"rm-phi4mini":8,"rm-phi4multimodal":8,"rm-phi4reasoning":8,"rm-phi4reasoningvision":7,"rm-florence2":9,"rm-kosmos2":7,"rm-deberta":8,"rm-layoutlm":8,"rm-swintransformer":8,"rm-beit":7,"rm-wavlm":8,"rm-valle":7,"rm-graphcodebert":7,"rm-unixcoder":7,"rm-stablediffusion21":5,"rm-sdxlturbo":8,"rm-stablecascade":7,"rm-stablediffusion3medium":3,"rm-stablediffusion35large":8,"rm-stablevideodiffusion":7,"rm-stableaudioopen":7,"rm-stablezero123":7,"rm-flux1kontext":9,"rm-flux1fill":8,"rm-flux2pro":9,"rm-flux2klein":8,"rm-kimik15":8,"rm-kimivl":8,"rm-kimilinear":7,"rm-kimik2instruct0905":9,"rm-minimaxtext01":8,"rm-minimaxvl01":7,"rm-minimaxm21":8,"rm-minimaxm25":8,"rm-minimaxm27":8,"rm-lstm":8,"rm-gru":8,"rm-vae":7,"rm-dcgan":7,"rm-cyclegan":8,"rm-pix2pix":9,"rm-nerf":8,"rm-densenet":8,"rm-yolov3":9,"rm-yolov8":9,"rm-fasterrcnn":8,"rm-ssd":8,"rm-pointnet":8,"rm-llava":9,"rm-instructblip":8,"rm-controlnet":10,"rm-adaline":6,"rm-madaline":5,"rm-hopfieldnetwork":7,"rm-neocognitron":5,"rm-lenet1":7,"rm-jordannetwork":5,"rm-elmannetwork":6,"rm-kohonensom":7,"rm-boltzmannmachine":4,"rm-restrictedboltzmannmachine":6,"rm-deepbeliefnetwork":7,"rm-rcnn":5,"rm-fastrcnn":7,"rm-zfnet":7,"rm-squeezenet":8,"rm-shufflenet":8,"rm-seedance26":9,"rm-happywan":9,"rm-composer15":8,"rm-composer2":9,"rm-composer25":9,"rm-gpt56luna":7,"rm-gpt56cyber":6,"rm-gpt51codex":7,"rm-gpt51codexmini":6,"rm-gptaudio":7,"rm-gptaudiomini":7,"rm-gptosssafeguard20b":6,"rm-textembedding3small":8,"rm-nanobanana2lite":8,"rm-nanobanana3":9,"rm-gemini36flash":8,"rm-gemini37flash":9,"rm-geminiomni11flash":8,"rm-lyria3clippreview":7,"rm-lyria3propreview":8,"rm-lyria4":9,"rm-gemma426ba4b":8,"rm-gemma431b":8,"rm-musespark11":7,"rm-musespark12":8,"rm-musespark13":8,"rm-museember11":8,"rm-llama318b":8,"rm-llama3170b":8,"rm-llama323b":7,"rm-llamaguard412b":7,"rm-step1":6,"rm-step1v":6,"rm-step15v":7,"rm-step2":7,"rm-step2mini":6,"rm-step3":8,"rm-step3vl10b":8,"rm-step35flash":8,"rm-step37flash":8,"rm-step5":8,"rm-stepaudio":7,"rm-stepaudio2":8,"rm-stepaudio2mini":7,"rm-stepaudio2minithink":7,"rm-stepaudioeditx":8,"rm-stepaudior1":7,"rm-stepaudio3realtime":8,"rm-stepaudio3tts":8,"rm-stepaudio3gen":7,"rm-stepaudio3music":8,"rm-stepaudio3asr":8,"rm-stepvideot2v":6,"rm-stepvideoti2v":7,"rm-step1xedit":8,"rm-step1xedit11":7,"rm-step1xedit12":8,"rm-step1x3d":6,"rm-step2xlarge":7,"rm-stepimageedit2":8,"rm-nextstep1":7,"rm-stepfunproverpreview":6,"rm-stepfunformalizer":6,"rm-midjourneyv1":5,"rm-midjourneyv2":6,"rm-midjourneyv3":8,"rm-midjourneyv4":9,"rm-midjourneyv51":8,"rm-midjourneyv52":8,"rm-midjourneyv6":9,"rm-midjourneyv61":8,"rm-midjourneyv8alpha":7,"rm-midjourneyv81":8,"rm-niji4":7,"rm-niji5":8,"rm-niji6":8,"rm-niji7":8,"rm-midjourneyvideov1":8,"rm-qwen314b":7,"rm-qwen330ba3b":8,"rm-qwen3coder30ba3b":8,"rm-qwen3coderflash":7,"rm-qwen3vl8b":8,"rm-qwen3vl30ba3b":8,"rm-qwen35flash":7,"rm-qwen35plus":8,"rm-qwen359b":8,"rm-qwen3527b":8,"rm-qwen3535ba3b":8,"rm-qwen35122ba10b":7,"rm-qwen36flash":7,"rm-qwen3635ba3b":8,"rm-qwen3627b":8,"rm-qwen37flash":8,"rm-qwen37plus":8,"rm-qwen38flash":8,"rm-qwen435ba3b":8,"rm-glm47flash":7,"rm-glm5turbo":8,"rm-glm5vturbo":8,"rm-glm51":8,"rm-glm52":9,"rm-glm53flashxlegal":7,"rm-deepseekv4flashvisionexp":7,"rm-deepseekr1distillqwen7b":8,"rm-deepseekr1distillqwen32b":8,"rm-deepseekr1distillllama70b":7,"rm-deepseekcoder67binstruct":7,"rm-deepseekcoderv2lite":7,"rm-janusflow13b":6,"rm-kimik26":8,"rm-kimidev72b":7,"rm-mimovl7b":7,"rm-mimoaudio":7,"rm-mimov2flash":8,"rm-mimov2omni":8,"rm-mimov2tts":8,"rm-mimov26flash":8,"rm-mimov26flashmopd":7,"rm-hunyuanlarge":7,"rm-hunyuana13b":7,"rm-hunyuan3d10":7,"rm-hunyuan3d20":8,"rm-hunyuan3d21":8,"rm-hunyuanimage30":8,"rm-hunyuanvideo15":8,"rm-hymt218b":8,"rm-hymt27b":8,"rm-hymt230ba3b":8,"rm-midjourneyv82":8,"rm-niji8":9,"rm-midjourneyv9":9,"rm-seed20lite":7,"rm-seed20mini":7,"rm-seed21turbo":8,"rm-seedance10":8,"rm-seedance15pro":9,"rm-seedream30":8,"rm-seedream40":9,"rm-seedream45":8,"rm-ling30flash":7,"rm-ling31flash":8,"rm-ling32air":8,"rm-lingsante31airvl":7,"rm-ernie40":7,"rm-erniex1":6,"rm-ernie55flashpreview":7,"rm-ernielightdt10":7,"rm-grok43":8,"rm-mistralnemo":8,"rm-mistralmedium35":8,"rm-mistralsmall32":7,"rm-ministral33b":7,"rm-ministral38b":8,"rm-ministral314b":7,"rm-voxtralsmall24b":8,"rm-nemotron3nano":8,"rm-nemotron3super":8,"rm-nemotron3ultra":7,"rm-nemotron35lightning":8,"rm-inklingsmall":7,"rm-inkling2small":8,"rm-amazonergo10":8,"rm-amazonnovamicro":7,"rm-amazonnova2lite":7,"rm-sakananamazu":8,"rm-commandr":8,"rm-commandr7b":7,"rm-commanda":8,"rm-yi6b":7,"rm-yi1534b":7,"rm-yivl34b":7,"rm-yicoder9b":8,"rm-runwaygen1":6,"rm-runwaygen3alpha":8,"rm-runwaygen4":8,"rm-runwaygen4turbo":8,"rm-sunov2":6,"rm-sunov3":9,"rm-sunov35":8,"rm-sunov4":8,"rm-sunov45":9};
Object.assign(EXPERIENCE, {"rm-seed22preview":8,"rm-seed22turbo":8,"rm-seedream50flash":8,"mr-seedream5":8});
const MODELS = [
  // N 古典
  { id: 'transformer', n: 'Transformer', c: 'Attention Is All You Need', lab: 'google', a: [1, 10, 10, 11], s: 'rs', d: '2017 年提出的注意力架构，几乎所有大模型的共同祖先。' },
  { id: 'bert', n: 'BERT', c: '双向编码器', lab: 'google', a: [2, 8, 9, 10], s: 'ef', d: '2018 年横扫各大 NLP 榜单的双向编码器。' },
  { id: 'gpt2', n: 'GPT-2', c: '1.5B', lab: 'openai', a: [1, 7, 5, 7], s: 'rs', d: '曾因担心被滥用而分阶段公开权重。' },
  { id: 'alphago', n: 'AlphaGo 策略网络', c: '落子预测', lab: 'google', a: [4, 10, 1, 10], s: 'ag', d: '从棋局预测落点概率，评分不含树搜索与整套对弈系统。' },
  { id: 'llama1', n: 'LLaMA', c: '羊驼 65B', lab: 'meta', a: [1, 9, 5, 7], s: 'ef', d: '2023 年的研究模型，点燃了开源大模型社区。' },
  { id: 'gpt35', n: 'GPT-3.5', c: '初代对话模型', lab: 'openai', a: [2, 10, 11, 8], s: 'all', d: '以指令微调和人类反馈改善多轮问答，区别于后续 Turbo 版。' },
  { id: 'sd15', n: 'Stable Diffusion 1.5', c: 'Latent Diffusion', lab: 'stability', a: [2, 9, 9, 8], s: 'mm', d: '开源潜空间扩散模型，让文生图人人可用。' },
  { id: 'claude1', n: 'Claude 1', c: 'Constitutional AI', lab: 'anthropic', a: [2, 5, 3, 6], s: 'rs', d: 'Anthropic 在 2023 年推出的第一代公开模型。' },
  // R 名作
  { id: 'gpt4o', n: 'GPT-4o', c: 'omni', lab: 'openai', a: [4, 8, 10, 8], s: 'mm', d: '名字里的 o 代表 omni，原生多模态。' },
  { id: 'o1', n: 'OpenAI o1', c: 'Strawberry', lab: 'openai', a: [5, 9, 6, 9], s: 'rs', d: '开发代号“草莓”，开启了先思考再回答的推理范式。' },
  { id: 'sonnet35', n: 'Claude 3.5 Sonnet', c: '六月首发版', lab: 'anthropic', a: [4, 8, 7, 6], s: 'cd', d: '2024 年在开发者中口碑极佳的编程模型。' },
  { id: 'gemini15', n: 'Gemini 1.5 Pro', c: '百万上下文', lab: 'google', a: [3, 7, 5, 8], s: 'mm', d: '把上下文窗口推到百万级别的开拓者。' },
  { id: 'llama31', n: 'Llama 3.1 405B', c: '开放巨兽', lab: 'meta', a: [4, 7, 7, 5], s: 'ef', d: '发布时规模最大的开放权重模型之一。' },
  { id: 'r1', n: 'DeepSeek-R1', c: '啊哈时刻', lab: 'deepseek', a: [5, 11, 9, 9], s: 'rs', d: '开源推理模型，2025 年初引发全球关注。' },
  { id: 'qwen25', n: 'Qwen2.5-72B', c: '千问开源', lab: 'qwen', a: [4, 6, 8, 4], s: 'cd', d: '通义千问的开源主力，社区微调的常客。' },
  { id: 'mistral7b', n: 'Mistral 7B', c: '磁力链接', lab: 'mistral', a: [2, 7, 7, 7], s: 'ef', d: '以一条磁力链接发布的 7B 小钢炮。' },
  // SR 轻量
  { id: 'haiku55', n: 'Claude Haiku 5.5', c: 'Haiku', lab: 'anthropic', a: [7, 4, 7, 3], s: 'ef', d: 'Claude 5.5 家族中最轻快的型号。' },
  { id: 'luna6', n: 'GPT-6 Luna', c: 'Luna', lab: 'openai', a: [7, 4, 7, 5], s: 'ef', d: 'GPT-6 家族里最省钱的型号，面向高频批量任务。' },
  { id: 'flash38', n: 'Gemini 3.8 Flash', c: 'Flash', lab: 'google', a: [7, 4, 8, 4], s: 'ef', d: '主打速度与性价比的 Flash 系列。' },
  { id: 'ember', n: 'Muse Ember', c: 'Ember', lab: 'meta', a: [6, 3, 4, 4], s: 'ef', d: 'Muse 家族最轻量、成本最低的型号。' },
  { id: 'dsv4flash', n: 'DeepSeek-V4-Flash', c: '四月首发版', lab: 'deepseek', a: [5, 5, 6, 4], s: 'ef', d: '2026 年 4 月 24 日首发的轻量版 V4。七月更新另收录为 V4-Flash-0731。' },
  { id: 'qwenfn', n: 'Qwen3.8 Flash Next', c: '125B / 6B', lab: 'qwen', a: [6, 3, 5, 3], s: 'cd', d: '仅 6B 激活参数的高效 MoE。' },
  { id: 'glm53f', n: 'GLM-5.3-Flash', c: '320B / 18B', lab: 'zhipu', a: [6, 3, 5, 2], s: 'mm', d: 'MIT 许可的高性价比多模态模型。' },
  { id: 'grokimg', n: 'Grok Imagine Video', c: 'Imagine', lab: 'xai', a: [6, 5, 6, 5], s: 'mm', d: 'xAI 的视频生成模型。' },
  { id: 'sora2', n: 'Sora 2', c: 'Sora', lab: 'openai', a: [5, 8, 7, 7], s: 'mm', d: 'OpenAI 视频生成模型，API 已于 2026 年 9 月停止服务。', st: 'retired' },
  { id: 'wan27', n: 'Wan 2.7', c: '通义万相', lab: 'qwen', a: [7, 4, 5, 4], s: 'mm', d: '阿里通义万相系列视频模型。' },
  // SSR 旗舰
  { id: 'dsv4pro', n: 'DeepSeek-V4-Pro', c: '四月首发版', lab: 'deepseek', a: [6, 7, 6, 6], s: 'cd', d: '2026 年 4 月 24 日首发的 V4-Pro 预览版。八月正式版沿用同一接口名，另收录为 V4-Pro-0813。' },
  { id: 'dsv41f', n: 'DeepSeek-V4.1-Flash-1017', c: '十月更新版', lab: 'deepseek', a: [8, 6, 8, 3], s: 'ag', d: 'V4.1-Flash 的十月更新，侧重多轮指令遵循和代码生成。' },
  { id: 'glm53', n: 'GLM-5.3', c: '代码生成', lab: 'zhipu', a: [8, 5, 6, 5], s: 'cd', d: '智谱面向软件工程与代码生成的旗舰。' },
  { id: 'k27code', n: 'Kimi K2.7 Code', c: 'K2 Code', lab: 'moonshot', a: [6, 4, 5, 4], s: 'cd', d: '为编码与连续工具调用调优的 K2 分支。' },
  { id: 'k3', n: 'Kimi K3', c: '2.8T / 104B', lab: 'moonshot', a: [8, 7, 5, 6], s: 'rs', d: '2.8T 参数的开放权重巨兽，长文档理解出色。' },
  { id: 'q38max', n: 'Qwen3.8 Max', c: '2.4T', lab: 'qwen', a: [8, 6, 5, 4], s: 'rs', d: '2.4T 参数，阿里宣布将开放其权重。' },
  { id: 'mistrall4', n: 'Mistral Large 4', c: 'Le Chonk', lab: 'mistral', a: [7, 6, 4, 5], s: 'rs', d: '1T 参数的开放权重旗舰，官方昵称“Le Chonk”，全部在欧洲的数据中心训练。' },
  { id: 'mimo', n: 'MiMo-V2.6-Pro', c: 'MiMo', lab: 'xiaomi', a: [6, 4, 5, 4], s: 'ef', d: '运行成本极低的开放权重模型。' },
  { id: 'hy4', n: '混元 Hy4', c: 'Hy4', lab: 'tencent', a: [6, 4, 5, 5], s: 'rs', d: '腾讯新一代混元大模型。' },
  { id: 'spark', n: 'Muse Spark', c: 'Avocado', lab: 'meta', a: [6, 6, 6, 6], s: 'mm', d: 'Meta 超级智能实验室的首款模型，开发代号“牛油果”。' },
  { id: 'glimmer', n: 'Muse Glimmer', c: '30B', lab: 'meta', a: [5, 4, 4, 3], s: 'ef', d: '300 亿参数的开放权重模型（Apache 2.0），专为在本地电脑上推理设计。' },
  { id: 'seedance2', n: 'Seedance 2.0', c: '即梦', lab: 'bytedance', a: [7, 7, 7, 7], s: 'mm', d: 'Seedance 系列的音画联合生成模型，可用多种参考素材引导镜头。' },
  { id: 'kling3', n: 'Kling 3.0', c: '可灵', lab: 'kuaishou', a: [7, 6, 7, 5], s: 'mm', d: '擅长多镜头叙事的视频模型。' },
  { id: 'veo31', n: 'Veo 3.1', c: 'Veo', lab: 'google', a: [6, 6, 7, 4], s: 'mm', d: '音画一体、电影感十足的视频模型。' },
  { id: 'minimaxh3', n: 'MiniMax-H3', c: 'H3', lab: 'minimax', a: [8, 5, 5, 5], s: 'mm', d: '文生视频竞技场的头部选手。' },
  { id: 'grok46', n: 'Grok 4.6', c: '4.6', lab: 'xai', a: [7, 4, 5, 3], s: 'ag', d: '面向多步任务的升级版本。' },
  { id: 'sol56', n: 'GPT-5.6 Sol', c: 'Sol', lab: 'openai', a: [7, 6, 7, 5], s: 'ag', d: '曾位列 LMArena 搜索榜第一。' },
  { id: 'opus5', n: 'Claude Opus 5', c: 'Honeycomb', lab: 'anthropic', a: [8, 6, 6, 6], s: 'cd', d: '2026 年 7 月 24 日发布。发布前，它以研究检查点“Claude Honeycomb EAP”的身份在 Cursor 的模型列表里短暂露面。' },
  // UR 前沿
  { id: 'sol6', n: 'GPT-6 Sol', c: 'Sol', lab: 'openai', a: [8, 6, 8, 6], s: 'ag', d: 'GPT-6 的中坚型号，主攻编码与任务规划。' },
  { id: 'sol61', n: 'GPT-6.1 Sol', c: 'Sol', lab: 'openai', a: [9, 5, 8, 4], s: 'cd', d: 'Sol 系列的 6.1 版，侧重跨文件编程与多步问题求解。' },
  { id: 'hydrogen', n: 'Gemini 4 Hydrogen', c: '氢 H', lab: 'google', a: [8, 5, 9, 6], s: 'ef', d: 'Gemini 4 家族的快速执行型号。' },
  { id: 'neon', n: 'Gemini 4 Neon', c: '氖 Ne', lab: 'google', a: [9, 4, 5, 4], s: 'ag', d: '介于 Carbon 与 Hydrogen 之间，兼顾深度与效率。' },
  { id: 'sonnet55', n: 'Claude Sonnet 5.5', c: 'Sonnet', lab: 'anthropic', a: [8, 6, 8, 5], s: 'cd', d: 'Sonnet 5 的后续版本，擅长把网页设计要求转成可交互的界面。' },
  { id: 'fable51', n: 'Claude Fable 5.1', c: 'Fable', lab: 'anthropic', a: [9, 6, 5, 4], s: 'ag', d: 'Fable 5 的后续版本，面向需要反复核对约束、修订方案的长任务。' },
  { id: 'k31pro', n: 'Kimi K3.1 Pro', c: 'K3.1', lab: 'moonshot', a: [9, 7, 6, 5], s: 'rs', d: 'K3.1 系列的开放权重推理模型，擅长通读长文档、交叉核对线索并编写代码。' },
  { id: 'qwen4max', n: 'Qwen4 Max', c: 'Max', lab: 'qwen', a: [9, 6, 5, 6], s: 'rs', d: '通义闭源旗舰。' },
  { id: 'grok47', n: 'Grok 4.7', c: '4.7', lab: 'xai', a: [8, 5, 6, 4], s: 'cd', d: 'xAI 官方称其为迄今最强的编码与知识工作模型。' },
  { id: 'omniflash', n: 'Gemini Omni Flash', c: 'Omni', lab: 'google', a: [8, 6, 6, 6], s: 'mm', d: '结合文本、图像和声音线索生成带有音轨的视频。' },
  // LR 榜首
  { id: 'carbon', n: 'Gemini 4 Carbon', c: '碳 C', lab: 'google', a: [10, 7, 6, 6], s: 'rs', d: 'Gemini 4 的旗舰型号，侧重复杂推理和跨领域问题求解。' },
  { id: 'argon', n: 'Gemini 4 Argon', c: '氩 Ar', lab: 'google', a: [9, 6, 6, 5], s: 'rs', d: '侧重长程推理，在多轮任务中追踪复杂指令与约束条件。' },
  { id: 'opus55', n: 'Claude Opus 5.5', c: 'Opus', lab: 'anthropic', a: [9, 7, 8, 5], s: 'cd', d: 'Opus 5.5 侧重复杂软件工程，能结合项目上下文分析并修改多处代码。' },
  { id: 'fable52', n: 'Claude Fable 5.2', c: 'Fable', lab: 'anthropic', a: [10, 8, 6, 5], s: 'ag', d: 'Fable 系列的高阶型号，侧重长任务中的多轮推理和纠错。' },
  { id: 'astra', n: 'GPT-6 Astra', c: 'Astra', lab: 'openai', a: [9, 8, 7, 6], s: 'ag', d: 'OpenAI 旗舰，电脑操作能力处于第一梯队。' },
  { id: 'wonder', n: 'Muse Wonder', c: 'Wonder', lab: 'meta', a: [8, 7, 5, 6], s: 'mm', d: 'Muse 家族的多模态模型，结合文字与视觉线索进行推理。' },
  // MR 封印
  { id: 'mythos', n: 'Claude Mythos Preview', c: 'Project Glasswing', lab: 'anthropic', t: MR_TIER, s: 'cd', d: 'Mythos 级的首个模型，目前只通过 Project Glasswing 向少数机构开放。', st: 'limited' },
  { id: 'grok5', n: 'Grok 5', c: 'Colossus II', lab: 'xai', t: MR_TIER, s: 'rs', d: '官方称仍在训练中。坊间传闻有 6T 参数。', st: 'training' },
  // AGI
  // ===== 扩展包：经典、上一代、GPT-6.2 世代与传闻档案 =====
  // N 古典
  { id: 'mcp43', n: 'McCulloch–Pitts', c: '阈值神经元', lab: 'academia', a: [1, 7, 3, 10], s: 'ef', d: '把多个二值输入汇成一次阈值判断，是早期人工神经元模型。' },
  { id: 'ibm1', n: 'IBM Model 1', c: '统计对齐', lab: 'ibm', a: [1, 7, 4, 9], s: 'rs', d: '从平行句对中学习词语之间的翻译概率，不考虑词序。' },
  { id: 'ibm2', n: 'IBM Model 2', c: '位置对齐', lab: 'ibm', a: [1, 5, 3, 5], s: 'rs', d: '在词语翻译概率之外，显式考虑源词与目标词的位置关系。' },
  { id: 'alexnet', n: 'AlexNet', c: 'ImageNet 2012', lab: 'academia', a: [1, 9, 3, 10], s: 'mm', d: '2012 年以大幅领先的成绩赢下 ImageNet 竞赛，深度学习浪潮由此开启。' },
  { id: 'word2vec', n: 'Word2Vec', c: '国王 − 男人 + 女人', lab: 'google', a: [1, 7, 7, 9], s: 'ef', d: '2013 年的词向量模型，“国王 − 男人 + 女人 ≈ 女王”成了教科书例子。' },
  { id: 'resnet', n: 'ResNet', c: '残差连接', lab: 'microsoft', a: [2, 8, 8, 10], s: 'mm', d: '2015 年微软亚洲研究院提出的残差网络，让上百层的网络也能训得动。' },
  { id: 'alphafold2', n: 'AlphaFold 2', c: 'CASP14', lab: 'google', a: [6, 9, 6, 10], s: 'rs', d: '2020 年攻克蛋白质结构预测，相关工作获得 2024 年诺贝尔化学奖。' },
  { id: 'gpt3', n: 'GPT-3', c: '175B', lab: 'openai', a: [1, 8, 5, 10], s: 'rs', d: '2020 年的 1750 亿参数模型，给几个示例就能学会新任务。' },
  { id: 'dalle', n: 'DALL·E', c: '牛油果扶手椅', lab: 'openai', a: [1, 7, 2, 9], s: 'mm', d: '2021 年的文生图模型，“牛油果形状的扶手椅”是它的招牌示例。' },
  { id: 'whisper', n: 'Whisper', c: '68 万小时', lab: 'openai', a: [5, 7, 8, 8], s: 'mm', d: '2022 年开源的语音识别模型，用 68 万小时的多语言音频训练。' },
  { id: 'palm', n: 'PaLM', c: '540B', lab: 'google', a: [1, 5, 2, 6], s: 'rs', d: '2022 年发布的 5400 亿参数稠密模型。' },
  { id: 'grok1', n: 'Grok-1', c: '314B', lab: 'xai', a: [2, 4, 2, 4], s: 'ef', d: 'xAI 的第一代模型，2024 年 3 月开放了 314B 参数的 MoE 权重。' },
  // R 名作
  { id: 'gpt4', n: 'GPT-4', c: '2023.03', lab: 'openai', a: [3, 10, 9, 8], s: 'rs', d: '2023 年 3 月发布，在模拟律师资格考试中排进前 10%。' },
  { id: 'o3', n: 'OpenAI o3', c: 'ARC-AGI', lab: 'openai', a: [5, 7, 6, 6], s: 'rs', d: '在 ARC-AGI 上的准确率是 o1 的三倍。' },
  { id: 'gpt5', n: 'GPT-5', c: '通用推理', lab: 'openai', a: [5, 7, 9, 6], s: 'ag', d: '2025 年 8 月发布。这里评的是 GPT-5 推理模型，不包含应用层的自动路由。' },
  { id: 'gpt52', n: 'GPT-5.2', c: '红色警报', lab: 'openai', a: [6, 5, 7, 4], s: 'ag', d: '2025 年 12 月 11 日发布，是 OpenAI 为应对 Gemini 3 拉响“红色警报”后的产物。' },
  { id: 'gptoss', n: 'gpt-oss-120b', c: '开放权重', lab: 'openai', a: [5, 6, 7, 6], s: 'ef', d: '2025 年 8 月发布，OpenAI 自 GPT-2 之后首个开放权重的语言模型。' },
  { id: 'claude2', n: 'Claude 2', c: '100K', lab: 'anthropic', a: [2, 4, 4, 4], s: 'ef', d: '2023 年 7 月发布，支持 10 万 token 的上下文。' },
  { id: 'claude3opus', n: 'Claude 3 Opus', c: 'Opus 初代', lab: 'anthropic', a: [3, 7, 5, 6], s: 'rs', d: '2024 年 3 月发布，Haiku、Sonnet、Opus 三档命名从 Claude 3 开始。' },
  { id: 'sonnet45', n: 'Claude Sonnet 4.5', c: '4.5', lab: 'anthropic', a: [5, 6, 8, 5], s: 'cd', d: '2025 年 9 月 29 日发布的编码与推理模型。' },
  { id: 'haiku45', n: 'Claude Haiku 4.5', c: 'Haiku', lab: 'anthropic', a: [4, 3, 6, 3], s: 'ef', d: '2025 年 10 月发布的轻量型号。' },
  { id: 'opus46', n: 'Claude Opus 4.6', c: '4.6', lab: 'anthropic', a: [6, 5, 6, 5], s: 'cd', d: 'Claude 4 世代后期的旗舰。字节发布 Seed 2.1 Pro 时，拿它做价格对比。' },
  { id: 'gemini25pro', n: 'Gemini 2.5 Pro', c: '思考模型', lab: 'google', a: [5, 7, 7, 7], s: 'rs', d: '2025 年发布，曾长期位居 LMArena 文本榜第一。' },
  { id: 'gemini3pro', n: 'Gemini 3 Pro', c: 'Gemini 3', lab: 'google', a: [6, 8, 7, 6], s: 'rs', d: '2025 年 11 月发布，逼得 OpenAI 拉响“红色警报”。' },
  { id: 'nanobanana', n: 'Nano Banana', c: '2.5 Flash Image', lab: 'google', a: [5, 8, 8, 7], s: 'mm', d: '2025 年 8 月先以匿名代号在竞技场走红的图像编辑模型。' },
  { id: 'veo3', n: 'Veo 3', c: '有声视频', lab: 'google', a: [5, 8, 6, 8], s: 'mm', d: '2025 年 5 月发布，第一次让视频模型同时生成画面和声音。' },
  { id: 'llama2', n: 'Llama 2', c: '可商用', lab: 'meta', a: [2, 7, 7, 5], s: 'ef', d: '2023 年 7 月发布，允许商用的开放权重模型。' },
  { id: 'llama4', n: 'Llama 4 Maverick', c: '400B / 17B', lab: 'meta', a: [4, 4, 4, 5], s: 'mm', d: '2025 年 4 月发布的原生多模态 MoE。' },
  { id: 'mixtral', n: 'Mixtral 8x7B', c: '混合专家', lab: 'mistral', a: [2, 7, 6, 8], s: 'ef', d: '2023 年 12 月发布，把混合专家架构带进了开源社区。' },
  { id: 'devstral2', n: 'Devstral 2', c: '25.12', lab: 'mistral', a: [5, 3, 3, 3], s: 'cd', d: '2025 年 12 月发布的编码模型，后来被 Medium 3.5 取代。' },
  { id: 'dsv3', n: 'DeepSeek-V3', c: '558 万美元', lab: 'deepseek', a: [4, 9, 8, 8], s: 'ef', d: '训练约 55 天、花费约 558 万美元，震动了整个行业。' },
  { id: 'qwen3', n: 'Qwen3-235B', c: '235B / 22B', lab: 'qwen', a: [5, 6, 8, 6], s: 'cd', d: '2025 年 4 月发布，Qwen3 家族同时包含稠密与 MoE 模型。' },
  { id: 'kimik2', n: 'Kimi K2', c: '1T / 32B', lab: 'moonshot', a: [5, 7, 6, 7], s: 'ag', d: '2025 年 7 月开源的万亿参数 MoE，32B 激活。' },
  { id: 'k2thinking', n: 'Kimi K2 Thinking', c: '思考版', lab: 'moonshot', a: [5, 5, 5, 5], s: 'rs', d: '2025 年 11 月发布的推理模型。' },
  { id: 'k25', n: 'Kimi K2.5', c: '1T / 32B', lab: 'moonshot', a: [6, 4, 5, 6], s: 'ag', d: '2026 年 1 月发布。K2 系列已不再向新注册用户开放。' },
  { id: 'glm45', n: 'GLM-4.5', c: '355B / 32B', lab: 'zhipu', a: [5, 5, 5, 6], s: 'ag', d: '2025 年 7 月开源，面向多步任务的 MoE。' },
  { id: 'grok3', n: 'Grok 3', c: 'Colossus', lab: 'xai', a: [4, 5, 4, 5], s: 'rs', d: '2025 年 2 月发布，2026 年 5 月 15 日从 API 退役。', st: 'retired' },
  { id: 'grok4', n: 'Grok 4', c: '0709', lab: 'xai', a: [5, 6, 5, 6], s: 'rs', d: '2025 年 7 月发布，2026 年 5 月 15 日与 Grok 3 一同退役。', st: 'retired' },
  { id: 'minimaxm1', n: 'MiniMax-M1', c: 'M1', lab: 'minimax', a: [4, 4, 3, 7], s: 'rs', d: 'MiniMax 首个开放权重的推理模型，M 系列从此一直开源。' },
  { id: 'seed20', n: 'Seed 2.0', c: '豆包', lab: 'bytedance', a: [5, 5, 8, 5], s: 'mm', d: '2026 年 2 月发布的 Seed 系列多模态模型，结合图像和文字理解问题。' },
  { id: 'mimo1', n: 'Xiaomi MiMo', c: '7B', lab: 'xiaomi', a: [2, 4, 3, 5], s: 'rs', d: '2025 年 4 月 30 日开源的推理模型，小米大模型的起点。' },
  { id: 'ernie45', n: 'ERNIE 4.5', c: '文心', lab: 'baidu', a: [4, 4, 4, 5], s: 'ef', d: '百度 2025 年开源的文心大模型系列。' },
  { id: 'phi4', n: 'Phi-4', c: '14B', lab: 'microsoft', a: [3, 5, 5, 6], s: 'ef', d: '140 亿参数的小模型，以大量合成数据训练见长。' },
  { id: 'flux1', n: 'FLUX.1', c: '[dev]', lab: 'bfl', a: [4, 8, 8, 7], s: 'mm', d: '2024 年的开放权重文生图模型，出自 Stable Diffusion 核心作者创办的团队。' },
  // SR 轻量
  { id: 'terra56', n: 'GPT-5.6 Terra', c: 'Terra', lab: 'openai', a: [6, 3, 4, 3], s: 'ag', d: 'GPT-6.1 Terra 的前代，主打电脑操作，已列为旧版。' },
  { id: 'gemini35fl', n: 'Gemini 3.5 Flash-Lite', c: 'Flash-Lite', lab: 'google', a: [5, 3, 7, 2], s: 'ef', d: '2026 年 7 月发布，Gemini 家族里最快的一档。' },
  { id: 'nanobanana21', n: 'Nano Banana 2.1', c: '香蕉', lab: 'google', a: [7, 5, 7, 3], s: 'mm', d: '2026 年 10 月 6 日发布的图像生成与编辑模型。' },
  { id: 'grok3mini', n: 'Grok 3 mini', c: '轻量推理', lab: 'xai', a: [4, 3, 4, 3], s: 'rs', d: 'Grok 3 系列的小型推理模型，擅长数学与逻辑问题。' },
  { id: 'm31flash', n: 'MiniMax M3.1 Flash', c: '428B / 23B', lab: 'minimax', a: [6, 3, 4, 2], s: 'ef', d: '发布四天后就开放了权重，主打低价长上下文。' },
  { id: 'mistrals4', n: 'Mistral Small 4', c: '26.03', lab: 'mistral', a: [5, 3, 4, 4], s: 'ef', d: 'Mistral 当前的小模型，可以输入文本和图像。' },
  { id: 'qwen38_27b', n: 'Qwen3.8-27B', c: '27B', lab: 'qwen', a: [5, 3, 5, 3], s: 'cd', d: '2026 年 8 月发布的 27B 开源模型。' },
  { id: 'qwen38omni', n: 'Qwen3.8-Omni-Flash', c: 'Omni', lab: 'qwen', a: [6, 3, 4, 4], s: 'mm', d: '通义的全模态快速型号。' },
  { id: 'qwen4flash', n: 'Qwen4-Flash', c: 'Qwen4', lab: 'qwen', s: 'ef', d: '名字已在官方材料中出现，还没有上线。', st: 'soon' },
  { id: 'qwen4_27b', n: 'Qwen4-27B', c: 'Qwen4', lab: 'qwen', s: 'cd', d: '阿里承诺开放权重的 Qwen4 小模型之一，还没有上线。', st: 'soon' },
  { id: 'mimov2pro', n: 'MiMo-V2-Pro', c: 'Hunter Alpha', lab: 'xiaomi', a: [5, 4, 5, 5], s: 'ag', d: '正式发布前以“Hunter Alpha”的匿名代号登上 OpenRouter，连续几天霸榜。' },
  { id: 'step5', n: 'Step 5 Preview', c: 'Step', lab: 'stepfun', a: [6, 3, 2, 4], s: 'rs', d: '阶跃星辰的开放权重预览模型。' },
  { id: 'flux3', n: 'FLUX 3', c: 'FLUX', lab: 'bfl', a: [8, 4, 2, 5], s: 'mm', d: 'Black Forest Labs 的新一代生成模型。官方自测与头部视频模型打平，竞技场还没有成绩。' },
  { id: 'ltx25', n: 'LTX-2.5 Fast', c: 'LTX', lab: 'lightricks', a: [6, 4, 4, 2], s: 'mm', d: 'LTX 系列的开放权重视频生成模型，面向快速试拍和镜头迭代。' },
  { id: 'seedream5', n: 'Seedream 5.0 Pro', c: '即梦', lab: 'bytedance', a: [7, 4, 6, 5], s: 'mm', d: '字节的多模态图像生成模型，会先思考再动笔。' },
  // SSR 旗舰
  { id: 'terra61', n: 'GPT-6.1 Terra', c: 'Terra', lab: 'openai', a: [8, 4, 6, 3], s: 'ag', d: '看屏幕、跨应用操作电脑的好手，API 价格只有 GPT-6.1 Sol 的一半。' },
  { id: 'sonnet5', n: 'Claude Sonnet 5', c: 'Sonnet', lab: 'anthropic', a: [7, 5, 6, 5], s: 'cd', d: 'Claude 5 世代的 Sonnet，后来由 Sonnet 5.5 接替。' },
  { id: 'k31hs', n: 'Kimi K3.1 Pro Highspeed', c: 'Highspeed', lab: 'moonshot', a: [9, 3, 4, 1], s: 'ef', d: 'K3.1 Pro 的高速推理版。与标准版使用相同的模型，缩短生成时间。' },
  { id: 'qwen37max', n: 'Qwen3.7 Max', c: 'Max', lab: 'qwen', a: [6, 4, 4, 4], s: 'rs', d: '2026 年 5 月发布的闭源旗舰。' },
  { id: 'qwen4plus', n: 'Qwen4-Plus', c: 'Qwen4', lab: 'qwen', s: 'ag', d: 'Qwen4 家族的中坚型号，名字已经公开，还没有上线。', st: 'soon' },
  { id: 'happyhorse', n: 'HappyHorse 1.1', c: '快乐马', lab: 'qwen', a: [7, 6, 5, 4], s: 'mm', d: '阿里的视频生成模型，侧重人物表演与声音的配合。' },
  { id: 'doubao21', n: 'Seed 2.1 Pro', c: '豆包', lab: 'bytedance', a: [7, 5, 8, 4], s: 'rs', d: '字节新一代语言模型，官方称价格比 Claude Opus 4.6 低约八成。' },
  { id: 'genie4', n: 'Genie 4', c: '世界模型', lab: 'google', a: [8, 6, 3, 7], s: 'mm', d: '能生成可交互世界的世界模型，2026 年 11 月开放 API。' },
  { id: 'robotics25', n: 'Gemini Robotics 2.5', c: '机器人', lab: 'google', a: [7, 5, 2, 6], s: 'ag', d: '让机器人理解并执行物理世界任务的模型。' },
  { id: 'sparkopen', n: 'Muse Spark Open', c: '816B / 42B', lab: 'meta', a: [6, 6, 5, 4], s: 'mm', d: '美国最强的开放权重模型之一，能直接输入文本、图像、视频和音频。' },
  { id: 'minimaxm3', n: 'MiniMax M3', c: '428B / 23B', lab: 'minimax', a: [6, 4, 5, 5], s: 'rs', d: '2026 年 6 月发布，百万上下文的开放权重 MoE。' },
  { id: 'grok45', n: 'Grok 4.5', c: '4.5', lab: 'xai', a: [6, 3, 4, 3], s: 'rs', d: '2026 年 7 月发布，上下文窗口 50 万 token。' },
  // UR 前沿
  { id: 'sol62', n: 'GPT-6.2 Sol', c: 'Sol', lab: 'openai', a: [9, 6, 8, 4], s: 'cd', d: '2026 年 11 月 17 日发布的日常主力，比 6.1 Sol 更省 token，还能开 Ultrafast 模式。' },
  { id: 'fable5', n: 'Claude Fable 5', c: 'Fable', lab: 'anthropic', a: [8, 8, 5, 6], s: 'ag', d: 'Fable 系列的首发型号，侧重复杂推理和长任务规划。' },
  { id: 'grok48', n: 'Grok 4.8', c: '2.5T', lab: 'xai', s: 'cd', d: '马斯克称有 2.5T 参数，目前只向部分 Grok Bot 用户小范围推送。', st: 'limited' },
  { id: 'dsv41pro', n: 'DeepSeek-V4.1-Pro', c: 'V4.1', lab: 'deepseek', s: 'rs', d: 'DeepSeek 说它会接在 V4.1 Flash 之后推出，还没有日期。', st: 'soon' },
  { id: 'seedance25', n: 'Seedance 2.5', c: '30 秒长镜头', lab: 'bytedance', a: [9, 6, 6, 5], s: 'mm', d: '单次生成 30 秒原生 4K 的音画视频，还能多轮续写。' },
  { id: 'omni12', n: 'Gemini Omni 1.2 Flash', c: 'Omni', lab: 'google', a: [9, 4, 5, 3], s: 'mm', d: '2026 年 11 月 5 日发布，Omni Flash 的升级版。' },
  // LR 榜首
  { id: 'astra62', n: 'GPT-6.2 Astra', c: 'Astra', lab: 'openai', a: [10, 7, 6, 5], s: 'ag', d: 'OpenAI 迄今最强的模型，也是它首个判定达到“AI 自我改进”高风险阈值后仍对外部署的模型。' },
  { id: 'wonderfull', n: 'Muse Wonder Full', c: 'Wonder Full', lab: 'meta', a: [9, 6, 3, 4], s: 'mm', d: 'Wonder 的完整配置，侧重跨模态理解与复杂推理。' },
  // Ω 奇点（全部为游戏虚构卡）
  // ===== 第三弹：有影响力的模型、产品与名场面 =====
  { id: 'gpt1', n: 'GPT-1', c: '117M', lab: 'openai', a: [1, 6, 1, 9], s: 'rs', d: '2018 年 6 月发布，“生成式预训练”这条路线的起点。' },
  { id: 'instructgpt', n: 'InstructGPT', c: 'RLHF', lab: 'openai', a: [2, 8, 3, 9], s: 'ag', d: '2022 年用人类反馈强化学习调教 GPT-3，是 ChatGPT 的直系前身。' },
  { id: 'clip', n: 'CLIP', c: '图文对齐', lab: 'openai', a: [3, 8, 8, 10], s: 'mm', d: '2021 年用 4 亿对图文训练，后来成了无数文生图模型的“眼睛”。' },
  { id: 'codex21', n: 'Codex 2021', c: '代码生成', lab: 'openai', a: [2, 7, 6, 8], s: 'cd', d: '2021 年基于 GPT-3 微调的编程模型。' },
  { id: 'dalle2', n: 'DALL·E 2', c: '2022', lab: 'openai', a: [2, 8, 5, 8], s: 'mm', d: '2022 年 4 月发布，掀起了第一波文生图热潮。' },
  { id: 'dalle3', n: 'DALL·E 3', c: 'ChatGPT 绘图', lab: 'openai', a: [3, 6, 7, 6], s: 'mm', d: '2023 年接入 ChatGPT，用聊天就能画图。' },
  { id: 'gpt4omini', n: 'GPT-4o mini', c: 'mini', lab: 'openai', a: [3, 5, 10, 3], s: 'ef', d: '2024 年 7 月发布，在 ChatGPT 里接替 GPT-3.5，成为调用量极大的便宜型号。' },
  { id: 'gpt4oimg', n: 'GPT-4o 原生图像模型', c: '原生绘图', lab: 'openai', a: [5, 9, 9, 8], s: 'mm', d: '根据文本与参考图生成图像，能在多轮修改中保持主体特征。' },
  { id: 'sora1', n: 'Sora', c: '2024.02', lab: 'openai', a: [3, 9, 2, 9], s: 'mm', d: '2024 年 2 月首次亮相，一段一分钟的东京街头视频震动了整个行业。' },
  { id: 'o3mini', n: 'o3-mini', c: 'mini', lab: 'openai', a: [4, 5, 7, 4], s: 'ef', d: '2025 年 1 月 31 日发布的小型推理模型。' },
  { id: 'o4mini', n: 'o4-mini', c: 'mini', lab: 'openai', a: [5, 5, 8, 4], s: 'rs', d: '2025 年 4 月发布，又快又便宜的推理模型。' },
  { id: 'gpt41', n: 'GPT-4.1', c: '1M', lab: 'openai', a: [4, 5, 7, 4], s: 'cd', d: '2025 年 4 月发布，上下文窗口达到 100 万 token，主打编码。' },
  { id: 'gpt45', n: 'GPT-4.5', c: 'Orion', lab: 'openai', a: [4, 5, 3, 4], s: 'rs', d: '2025 年 2 月发布，代号 Orion，当时 OpenAI 规模最大的模型，后来从 API 下架。', st: 'retired' },
  { id: 'vpt', n: 'VPT', c: '视频预训练', lab: 'openai', a: [3, 5, 2, 8], s: 'mm', d: '先用逆动力学模型推断视频中的按键和鼠标动作，再学习从画面预测动作。' },
  { id: 'cuapreview', n: 'computer-use-preview', c: '屏幕动作预测', lab: 'openai', a: [4, 5, 4, 7], s: 'ag', d: '根据截图与文字任务预测下一步点击、输入或滚动动作。' },
  { id: 'gpt52pro', n: 'GPT-5.2 Pro', c: '深度推理', lab: 'openai', a: [6, 7, 6, 3], s: 'rs', d: '在多步推导与长篇技术分析中分配更多推理计算。' },
  { id: 'lamda', n: 'LaMDA', c: '对话模型', lab: 'google', a: [2, 7, 2, 6], s: 'ag', d: '2022 年，一位谷歌工程师公开声称它有了意识，随后被公司解雇。' },
  { id: 'meena', n: 'Meena', c: '开放式对话', lab: 'google', a: [1, 5, 2, 6], s: 'all', d: '从多轮聊天语料中学会根据上文生成回复。' },
  { id: 't5', n: 'T5', c: 'Text-to-Text', lab: 'google', a: [2, 7, 7, 8], s: 'ef', d: '2019 年把所有 NLP 任务统一成“文本到文本”。' },
  { id: 'alphazero', n: 'AlphaZero 策略价值网络', c: '从零自学', lab: 'google', a: [5, 8, 1, 9], s: 'rs', d: '学习局面价值与动作概率，只评价网络本身。' },
  { id: 'graphcast', n: 'GraphCast', c: '全球天气预报', lab: 'google', a: [7, 7, 4, 8], s: 'rs', d: '用图神经网络预测未来多个时刻的大气状态。' },
  { id: 'alphafold3', n: 'AlphaFold 3', c: '2024', lab: 'google', a: [8, 7, 5, 8], s: 'rs', d: '2024 年把预测范围扩展到蛋白质与 DNA、RNA、小分子之间的相互作用。' },
  { id: 'alphaproof', n: 'AlphaProof 证明模型', c: '形式化证明', lab: 'google', a: [5, 7, 1, 8], s: 'rs', d: '根据形式化命题生成候选证明步骤，评分不含外部验证器。' },
  { id: 'deepthink', n: 'Gemini 2.5 Deep Think', c: '数学推理', lab: 'google', a: [6, 7, 3, 6], s: 'rs', d: 'Gemini 2.5 的深度推理变体。只评模型推理，不计并行采样和答案筛选的收益。' },
  { id: 'alphamissense', n: 'AlphaMissense', c: '蛋白变异', lab: 'google', a: [6, 6, 4, 7], s: 'rs', d: '结合蛋白质结构与序列信息，预测氨基酸替换的影响。' },
  { id: 'gemini25flash', n: 'Gemini 2.5 Flash', c: 'Flash', lab: 'google', a: [4, 5, 9, 4], s: 'ef', d: '2025 年的高性价比主力，调用量常年名列前茅。' },
  { id: 'gemma3', n: 'Gemma 3', c: '开放权重', lab: 'google', a: [4, 5, 7, 5], s: 'ef', d: '2025 年 3 月发布的开放权重模型，单张 GPU 就能跑。' },
  { id: 'audiopalm', n: 'AudioPaLM', c: '语音翻译', lab: 'google', a: [4, 5, 3, 7], s: 'mm', d: '联合建模文字与音频词元，用同一模型处理语音和文本。' },
  { id: 'veo2', n: 'Veo 2', c: '2024.12', lab: 'google', a: [4, 5, 4, 6], s: 'mm', d: '2024 年 12 月发布，以逼真的物理效果见长。' },
  { id: 'genie3', n: 'Genie 3', c: '世界模型', lab: 'google', a: [6, 8, 2, 8], s: 'mm', d: '2025 年 8 月发布，能实时生成可以四处走动的 3D 世界。' },
  { id: 'nanobananapro', n: 'Nano Banana Pro', c: '香蕉 Pro', lab: 'google', a: [6, 7, 8, 5], s: 'mm', d: '2025 年 11 月发布，能把文字和信息图也画准的图像模型。' },
  { id: 'sonnet37', n: 'Claude 3.7 Sonnet', c: '混合推理', lab: 'anthropic', a: [4, 7, 7, 7], s: 'cd', d: '2025 年 2 月发布，第一个能在快速回答和深度思考之间切换的 Claude。' },
  { id: 'sonnet4', n: 'Claude Sonnet 4', c: '4', lab: 'anthropic', a: [5, 7, 9, 5], s: 'cd', d: '2025 年 5 月发布，代码生成的主力型号。' },
  { id: 'opus4', n: 'Claude Opus 4', c: 'Opus 4', lab: 'anthropic', a: [5, 6, 6, 6], s: 'cd', d: '2025 年 5 月发布，能连续工作好几个小时的编码模型。' },
  { id: 'sonnet3510', n: 'Claude 3.5 Sonnet 1022', c: '十月更新', lab: 'anthropic', a: [4, 8, 8, 3], s: 'cd', d: '与首发版分开收藏，强化代码修改与屏幕操作预测。' },
  { id: 'llama3', n: 'Llama 3', c: '8B / 70B', lab: 'meta', a: [3, 7, 8, 6], s: 'ef', d: '2024 年 4 月发布的开放权重模型，下载量巨大。' },
  { id: 'sam', n: 'Segment Anything', c: 'SAM', lab: 'meta', a: [4, 8, 7, 9], s: 'mm', d: '2023 年发布的“分割一切”模型，点一下就能抠出图里的任意物体。' },
  { id: 'galactica', n: 'Galactica', c: '科学大模型', lab: 'meta', a: [1, 5, 1, 6], s: 'rs', d: '2022 年面向科研的模型，因一本正经地编造论文，上线三天就被撤下。' },
  { id: 'esmfold', n: 'ESMFold', c: '蛋白折叠', lab: 'meta', a: [6, 7, 5, 8], s: 'rs', d: '从蛋白质语言模型的序列表征直接预测三维结构。' },
  { id: 'dialogpt', n: 'DialoGPT', c: '对话生成', lab: 'microsoft', a: [1, 5, 4, 6], s: 'all', d: '使用多轮对话语料训练的自回归回复模型。' },
  { id: 'unilm', n: 'UniLM', c: '统一语言建模', lab: 'microsoft', a: [2, 6, 5, 8], s: 'all', d: '改变注意力掩码，让同一网络适应理解与生成任务。' },
  { id: 'mtnlg', n: 'MT-NLG', c: '大规模预训练', lab: 'microsoft', a: [2, 5, 2, 4], s: 'all', d: '微软与 NVIDIA 联合训练的自回归语言模型。' },
  { id: 'starcoder2', n: 'StarCoder2-15B', c: '多语言补全', lab: 'academia', a: [3, 6, 5, 4], s: 'cd', d: '利用上下文预测缺失代码，支持多种编程语言。' },
  { id: 'openelm', n: 'OpenELM-3B', c: '分层宽度', lab: 'apple', a: [2, 5, 3, 6], s: 'ef', d: '在不同层分配不同数量的参数，控制小型语言模型的成本。' },
  { id: 'afmdevice', n: 'AFM-on-device', c: '端侧语言模型', lab: 'apple', a: [3, 4, 7, 6], s: 'ef', d: '针对设备内存与推理延迟优化的本地基础模型。' },
  { id: 'titanlite', n: 'Titan Text Lite', c: '轻量文本', lab: 'amazon', a: [2, 4, 4, 3], s: 'ef', d: '面向短文总结、改写和简单问答的小型文本模型。' },
  { id: 'nova', n: 'Amazon Nova Pro', c: 'Nova Pro', lab: 'amazon', a: [3, 3, 4, 4], s: 'ef', d: '首代 Nova 家族中兼顾多模态理解与推理的型号。' },
  { id: 'nemotron', n: 'Nemotron-4 340B', c: '合成数据', lab: 'nvidia', a: [3, 4, 3, 5], s: 'ef', d: '2024 年发布，专门用来生成训练其他模型用的合成数据。' },
  { id: 'commandr', n: 'Command R+', c: '企业 RAG', lab: 'cohere', a: [3, 5, 4, 6], s: 'ag', d: '2024 年面向企业检索增强生成的模型，权重开放用于研究。' },
  { id: 'falcon', n: 'Falcon 180B', c: '阿联酋', lab: 'tii', a: [2, 6, 3, 4], s: 'ef', d: '2023 年阿联酋 TII 发布，一度是规模最大的开放权重模型。' },
  { id: 'gptj', n: 'GPT-J', c: '6B', lab: 'academia', a: [1, 6, 4, 5], s: 'ef', d: 'EleutherAI 在 2021 年开源的 60 亿参数模型，社区自研大模型的先驱。' },
  { id: 'bloom', n: 'BLOOM', c: '176B', lab: 'academia', a: [1, 6, 3, 6], s: 'ef', d: '2022 年上千名研究者合作训练的多语言开源模型。' },
  { id: 'alpaca', n: 'Stanford Alpaca', c: '羊驼', lab: 'academia', a: [1, 8, 3, 7], s: 'ef', d: '2023 年斯坦福用不到 600 美元微调 LLaMA，证明小团队也能做出“类 ChatGPT”。' },
  { id: 'vicuna', n: 'Vicuna', c: '小羊驼', lab: 'academia', a: [2, 7, 4, 5], s: 'ef', d: '2023 年 LMSYS 发布，这个团队随后办起了 Chatbot Arena 竞技场。' },
  { id: 'olmo', n: 'OLMo 2', c: '完全开源', lab: 'academia', a: [3, 5, 3, 5], s: 'ef', d: 'AI2 连训练数据和代码都一起公开的开放模型。' },
  { id: 'mjv5', n: 'Midjourney V5', c: '2023', lab: 'midjourney', a: [3, 9, 8, 7], s: 'mm', d: '2023 年 3 月发布，“穿羽绒服的教皇”这类以假乱真的图片引发全球讨论。' },
  { id: 'mjv7', n: 'Midjourney V7', c: '2025', lab: 'midjourney', a: [6, 6, 7, 5], s: 'mm', d: '2025 年 4 月发布，Midjourney 时隔一年多的大版本。' },
  { id: 'sdxl', n: 'SDXL', c: '2023', lab: 'stability', a: [3, 7, 8, 5], s: 'mm', d: '2023 年 7 月发布，开源文生图社区的长期主力。' },
  { id: 'gen2', n: 'Runway Gen-2', c: '2023', lab: 'runway', a: [2, 6, 4, 8], s: 'mm', d: '2023 年最早向大众开放的文生视频模型之一。' },
  { id: 'suno', n: 'Suno v5', c: '2025', lab: 'suno', a: [7, 8, 7, 5], s: 'mm', d: '2025 年 9 月发布的 AI 作曲模型，一句话就能生成带人声的完整歌曲。' },
  { id: 'eleven', n: 'ElevenLabs v3', c: '语音', lab: 'elevenlabs', a: [8, 7, 7, 6], s: 'mm', d: '2025 年发布的语音合成模型，能演出笑声、叹气和耳语。' },
  { id: 'kling1', n: 'Kling 1.0', c: '2024.06', lab: 'kuaishou', a: [2, 7, 6, 7], s: 'mm', d: '2024 年 6 月发布，Sora 还没开放时，先让大众用上了高质量文生视频。' },
  { id: 'hailuo', n: '海螺 video-01', c: '海螺 AI', lab: 'minimax', a: [3, 5, 6, 5], s: 'mm', d: '2024 年发布的视频模型，海螺 AI 在海外走红。' },
  { id: 'hyvideo', n: 'HunyuanVideo', c: '混元视频', lab: 'tencent', a: [4, 5, 5, 6], s: 'mm', d: '2024 年 12 月开源的 130 亿参数视频模型。' },
  { id: 'wan21', n: 'Wan 2.1', c: '通义万相', lab: 'qwen', a: [4, 6, 6, 6], s: 'mm', d: '2025 年 2 月开源的视频生成模型。' },
  { id: 'minimaxm2', n: 'MiniMax M2', c: '多步任务', lab: 'minimax', a: [5, 6, 8, 5], s: 'ag', d: '2025 年 10 月开源的通用模型，上线后调用量迅速冲高。' },
  { id: 'chatglm6b', n: 'ChatGLM-6B', c: '2023', lab: 'zhipu', a: [1, 7, 7, 6], s: 'ef', d: '2023 年 3 月开源，能在消费级显卡上跑的中文对话模型，下载量巨大。' },
  { id: 'glm46', n: 'GLM-4.6', c: '2025', lab: 'zhipu', a: [5, 5, 7, 4], s: 'cd', d: '2025 年 9 月发布，编码能力大幅提升。' },
  { id: 'moonshot128k', n: 'Moonshot-v1-128k', c: '长文阅读', lab: 'moonshot', a: [3, 7, 7, 6], s: 'all', d: '在长上下文中对照文档、抽取信息并回答问题。' },
  { id: 'dsv2', n: 'DeepSeek-V2', c: '价格屠夫', lab: 'deepseek', a: [3, 8, 6, 9], s: 'ef', d: '2024 年 5 月发布，极低的 API 价格引发了国内大模型降价潮。' },
  { id: 'dsv31', n: 'DeepSeek-V3.1', c: '混合推理', lab: 'deepseek', a: [5, 5, 7, 5], s: 'ag', d: '2025 年 8 月发布，把推理模式并进主模型，R 系列从此不再单独更新。' },
  { id: 'dsv32', n: 'DeepSeek-V3.2-Exp', c: '稀疏注意力', lab: 'deepseek', a: [5, 5, 7, 7], s: 'ef', d: '2025 年 9 月发布，用稀疏注意力把长文本成本砍了一大截。' },
  { id: 'qwen7b', n: 'Qwen-7B', c: '2023', lab: 'qwen', a: [1, 5, 6, 5], s: 'ef', d: '2023 年 8 月开源，通义千问开源生态的起点。' },
  { id: 'qwq', n: 'QwQ-32B', c: '推理', lab: 'qwen', a: [4, 5, 6, 6], s: 'rs', d: '2025 年 3 月发布的 32B 推理模型。' },
  { id: 'qwen3coder', n: 'Qwen3-Coder', c: '编码', lab: 'qwen', a: [5, 5, 8, 5], s: 'cd', d: '2025 年 7 月发布的开源编码模型，调用量很高。' },
  { id: 'ernie35', n: 'ERNIE 3.5', c: '中文理解', lab: 'baidu', a: [2, 6, 6, 4], s: 'all', d: '面向中文问答、语义理解和文本生成的文心模型。' },
  { id: 'xfspark', n: 'Spark V1.5', c: '星火语言模型', lab: 'iflytek', a: [2, 4, 5, 4], s: 'ag', d: '科大讯飞的星火语言模型，侧重中文问答和文本生成。' },
  { id: 'yi34b', n: 'Yi-34B', c: '零一万物', lab: 'lingyi', a: [2, 5, 4, 5], s: 'ef', d: '2023 年 11 月开源，一度登顶 Hugging Face 开源模型榜。' },
  { id: 'doubao15', n: 'Seed 1.5 Pro', c: '豆包', lab: 'bytedance', a: [4, 6, 10, 5], s: 'ag', d: '豆包 App 背后的模型。豆包是中国用户最多的 AI 应用之一。' },
  { id: 'grok2', n: 'Grok 2', c: '2024', lab: 'xai', a: [3, 5, 5, 4], s: 'mm', d: '2024 年 8 月发布，内置的生图功能尺度宽松，引发争议。' },
  { id: 'grokcodefast', n: 'Grok Code Fast 1', c: '编码', lab: 'xai', a: [5, 5, 9, 4], s: 'cd', d: '2025 年 8 月发布，靠便宜和快冲上 OpenRouter 调用量榜首。' },
  { id: 'magistral', n: 'Magistral', c: 'Medium', lab: 'mistral', a: [4, 4, 3, 6], s: 'rs', d: '2025 年 6 月发布，Mistral 的第一个推理模型。' },
  { id: 'composer', n: 'Composer 1', c: '编码模型', lab: 'cursor', a: [5, 6, 7, 5], s: 'cd', d: '2025 年 10 月随 Cursor 2.0 推出的自研编码模型。' },
  { id: 'sonar', n: 'Sonar', c: '检索问答', lab: 'perplexity', a: [4, 5, 6, 5], s: 'rs', d: '在给定资料中定位事实，组织带来源的简短回答。' },
  { id: 'blenderbot', n: 'BlenderBot 2.7B', c: '开放域交谈', lab: 'meta', a: [1, 5, 3, 6], s: 'all', d: '结合知识、个性和共情对话训练回复生成模型。' },
  { id: 'qwen32b', n: 'Qwen3-32B', c: '稠密推理', lab: 'qwen', a: [4, 6, 7, 4], s: 'rs', d: '在同一套权重中支持直接回答和多步思考。' },
  { id: 'bevformer', n: 'BEVFormer', c: '俯视感知', lab: 'academia', a: [4, 6, 4, 8], s: 'mm', d: '融合多路相机画面与历史帧，在俯视空间中预测三维目标。' },
  { id: 'pointpillars', n: 'PointPillars', c: '点云立柱', lab: 'academia', a: [3, 6, 5, 8], s: 'mm', d: '把点云按竖直柱体编码成特征图，用二维卷积检测三维目标。' },
  // Ω 奇点：思想实验与里程碑
  // ℵ 超限（远未来设想，全部为游戏虚构卡）
  // ===== 第四弹：周期表传闻、各家未发布模型与遗漏的已发布模型 =====
  { id: 'gpt55', n: 'GPT-5.5', c: '2026.04', lab: 'openai', a: [7, 5, 8, 5], s: 'ag', d: '2026 年 4 月 24 日发布，和 DeepSeek V4 撞在了同一天。' },
  { id: 'gptimage26', n: 'GPT Image 2.6', c: '图像', lab: 'openai', a: [8, 5, 6, 4], s: 'mm', d: '2026 年 11 月 4 日上线的图像模型，接替 9 月的 GPT-Image-2.5。' },
  { id: 'terra61pro', n: 'GPT-6.1 Terra Pro', c: 'Terra Pro', lab: 'openai', a: [8, 3, 3, 2], s: 'ag', d: '和 GPT-6.1 Terra 同一天上线的加强版。' },
  { id: 'rosalind', n: 'GPT-6 Rosalind Research', c: 'Research', lab: 'openai', a: [8, 4, 2, 6], s: 'rs', d: '2026 年 10 月 30 日上线的科研向 GPT-6 变体。' },
  { id: 'opus48', n: 'Claude Opus 4.8', c: '4.8', lab: 'anthropic', a: [7, 5, 6, 3], s: 'cd', d: '2026 年 5 月 27 日发布，Claude 4 世代的最后一个 Opus。' },
  { id: 'nanobanana2', n: 'Nano Banana 2', c: '3.1 Flash Image', lab: 'google', a: [6, 7, 8, 5], s: 'mm', d: '2026 年 2 月 26 日上线，基于 Gemini 3.1 Flash 的图像模型。' },
  { id: 'gemma4', n: 'Gemma 4', c: '开放权重', lab: 'google', a: [5, 5, 6, 5], s: 'ef', d: '2026 年 4 月 2 日发布的新一代 Gemma 开放模型。' },
  { id: 'diffusiongemma', n: 'DiffusionGemma', c: '扩散', lab: 'google', a: [4, 5, 3, 7], s: 'ef', d: '2026 年 6 月发布，用扩散方式而不是逐字生成来写文字的 Gemma。' },
  { id: 'gemini35flash', n: 'Gemini 3.5 Flash', c: 'Flash', lab: 'google', a: [6, 4, 7, 4], s: 'ef', d: '2026 年 5 月 19 日发布。此后 Flash 几乎每月升一版，9 月已经到了 3.8。' },
  { id: 'alphacode', n: 'AlphaCode 生成模型', c: '竞赛代码', lab: 'google', a: [3, 6, 1, 8], s: 'cd', d: '从题面生成候选程序，不计外部测试、聚类与筛选。' },
  { id: 'gato', n: 'Gato', c: '通用序列模型', lab: 'google', a: [2, 7, 1, 8], s: 'ag', d: '2022 年用同一套权重玩游戏、聊天、操纵机械臂的“通才”模型。' },
  { id: 'grok420', n: 'Grok 4.20', c: '4.20', lab: 'xai', a: [6, 4, 4, 5], s: 'rs', d: '2026 年 3 月发布，上下文窗口 100 万 token。' },
  { id: 'grokvoice3', n: 'Grok Voice 3.0', c: '语音', lab: 'xai', a: [7, 4, 4, 5], s: 'mm', d: '2026 年 10 月 14 日发布的语音模型。' },
  { id: 'inkling', n: 'Inkling', c: 'Inkling', lab: 'thinkingmachines', a: [6, 6, 3, 6], s: 'rs', d: '2026 年 7 月发布。Thinking Machines Lab 由 OpenAI 前 CTO Mira Murati 创办。' },
  { id: 'inkling2mini', n: 'Inkling 2 Mini', c: 'Mini', lab: 'thinkingmachines', a: [6, 4, 3, 3], s: 'ef', d: '2026 年 11 月 20 日发布的小型号。' },
  { id: 'ling32', n: 'Ling 3.2 Flash', c: '百灵', lab: 'ant', a: [6, 3, 4, 3], s: 'ef', d: '蚂蚁集团百灵大模型的快速型号，2026 年 11 月 13 日发布。' },
  { id: 'ring26', n: 'Ring 2.6', c: '推理', lab: 'ant', a: [6, 3, 3, 4], s: 'rs', d: '蚂蚁集团的推理模型，2026 年 5 月发布。' },
  { id: 'hy4flash', n: 'Hy4 Flash', c: 'Flash', lab: 'tencent', a: [6, 4, 5, 2], s: 'ef', d: '2026 年 11 月 16 日发布，每百万 token 输入只要 2 美分。' },
  { id: 'seedance25flash', n: 'Seedance 2.5 Flash', c: 'Flash', lab: 'bytedance', a: [8, 4, 5, 2], s: 'mm', d: 'Seedance 2.5 的快速版，2026 年 11 月 12 日上线。' },
  { id: 'seedream55', n: 'Seedream 5.5', c: '即梦', lab: 'bytedance', a: [8, 4, 5, 4], s: 'mm', d: '2026 年 11 月 9 日上线的新版图像模型。' },
  { id: 'codellama70', n: 'Code Llama 70B', c: '代码续写', lab: 'meta', a: [3, 6, 5, 3], s: 'cd', d: '基于 Llama 2 的大规模编程模型，面向代码生成和补全。' },
  { id: 'museimage', n: 'Muse Image', c: '图像', lab: 'meta', a: [6, 4, 4, 5], s: 'mm', d: 'Meta 在 2026 年 7 月推出的图像生成模型。' },
  { id: 'mercury3', n: 'Mercury 3', c: '扩散 LLM', lab: 'inception', a: [6, 6, 4, 6], s: 'ef', d: '扩散式语言模型，一次并行生成多个 token，速度极快。' },
  { id: 'nemotron35', n: 'Nemotron 3.5 Super VL', c: 'Super VL', lab: 'nvidia', a: [6, 4, 4, 4], s: 'mm', d: 'NVIDIA 在 2026 年 10 月发布的视觉语言模型。' },
  { id: 'granite42', n: 'Granite 4.2', c: '企业', lab: 'ibm', a: [5, 3, 4, 3], s: 'ef', d: 'IBM 面向企业的开放模型系列，2026 年 8 月更新到 4.2。' },
  { id: 'commandaplus', n: 'Command A Plus', c: 'Command A+', lab: 'cohere', a: [6, 3, 3, 4], s: 'ag', d: 'Cohere 在 2026 年 5 月发布的企业模型。' },
  { id: 'wan30', n: 'Wan 3.0', c: '万相 3.0', lab: 'qwen', a: [8, 5, 5, 6], s: 'mm', d: '2026 年 8 月 24 日发布的通义万相新一代视频模型。' },
  { id: 'longcat25', n: 'LongCat 2.5', c: 'LongCat', lab: 'meituan', a: [7, 4, 4, 4], s: 'ag', d: '美团的大模型，2026 年 9 月更新到 2.5。' },
  { id: 'evollmjp', n: 'EvoLLM-JP-v1-7B', c: '进化合并', lab: 'sakana', a: [2, 4, 2, 6], s: 'rs', d: 'Sakana AI 通过进化搜索合并模型权重，结合日语理解与数学推理能力。' },
  { id: 'beam', n: 'Reflection Beam', c: 'Beam', lab: 'reflection', a: [6, 4, 2, 6], s: 'cd', d: 'Reflection AI 在 2026 年 10 月发布的模型。' },
  { id: 'gen45', n: 'Runway Gen-4.5', c: 'Gen-4.5', lab: 'runway', a: [5, 5, 5, 5], s: 'mm', d: 'Runway 在 2025 年 12 月发布的视频模型。' },
  { id: 'nova2pro', n: 'Amazon Nova 2 Pro', c: 'Nova 2', lab: 'amazon', a: [5, 3, 4, 5], s: 'ag', d: '亚马逊在 2025 年 12 月发布的 Nova 第二代旗舰。' },
  { id: 'perceptron', n: '感知机', c: '1958', lab: 'academia', a: [1, 9, 1, 10], s: 'ef', d: '1958 年 Frank Rosenblatt 提出的感知机，神经网络的老祖宗。' },
  { id: 'lenet', n: 'LeNet-5', c: '手写数字', lab: 'academia', a: [1, 8, 5, 9], s: 'mm', d: 'Yann LeCun 在贝尔实验室做的手写数字识别网络，曾被银行用来读取支票。' },
  { id: 'gan', n: 'GAN', c: '生成对抗', lab: 'academia', a: [1, 9, 6, 10], s: 'mm', d: '2014 年 Ian Goodfellow 提出：让一个网络造假、另一个网络打假，开启了以假乱真的 AI 图像时代。' },
  { id: 'yolo', n: 'YOLO', c: '只看一眼', lab: 'academia', a: [1, 8, 9, 9], s: 'mm', d: '2015 年的实时目标检测模型，至今还跑在无数摄像头和机器人里。' },
  { id: 'ddpm', n: 'DDPM', c: '去噪扩散', lab: 'academia', a: [2, 8, 7, 10], s: 'mm', d: '2020 年的去噪扩散概率模型，后来的文生图模型几乎都沿着它的思路走。' },
  // 未公开发布：全部归入 MR 封印
  { id: 'gemkrypton', n: 'Gemini 4 Krypton', c: '氪 Kr', lab: 'google', s: 'rs', d: '传闻中的 Gemini 4 检查点。有测试者称它比 Carbon 强、同一道题要想两倍久，但“已在竞技场测试”的说法被爆料者本人收回。', st: 'rumor' },
  { id: 'gemoxygen', n: 'Gemini 4 Oxygen', c: '氧 O', lab: 'google', s: 'ef', d: '社区猜测的下一款 Flash 级型号，依据是竞技场里挂着 Hydrogen 名字的输出，谷歌从未提过这个名字。', st: 'rumor' },
  { id: 'gemhelium', n: 'Gemini Helium', c: '氦 He', lab: 'google', a: [6, 4, 5, 3], s: 'ef', d: 'Google 已上线的 Gemini 系列模型。' },
  { id: 'gemhelix', n: 'Gemini 4 Helix', c: 'Helix', lab: 'google', s: 'ef', d: '一位谷歌工程师的公开代码把 Flash-Lite 档指向 gemini-4-helix，仓库第二天就被删除了。', st: 'rumor' },
  { id: 'gemcobalt', n: 'Gemini 4 Cobalt', c: '钴 Co', lab: 'google', s: 'ag', d: 'AI Studio 前端代码里和 Neon 并排出现的 models/cobalt，用途未知。', st: 'rumor' },
  { id: 'gemsodium', n: 'Gemini 4 Sodium', c: '钠 Na', lab: 'google', s: 'rs', d: '一条推文声称它“明天发布”，事后查证没有任何官方痕迹；谷歌只发了一句“Gemini 4 will return”。', st: 'rumor' },
  { id: 'gempotassium', n: 'Gemini Potassium', c: '钾 K', lab: 'google', s: 'mm', d: '有视频称 Nano Banana 将改名为 Potassium，目前没有官方确认。', st: 'rumor' },
  { id: 'gemlithium', n: 'Gemini 4 Lithium', c: '锂 Li', lab: 'google', s: 'ef', d: '在 X 上流传过的又一个元素代号，从未上线。', st: 'rumor' },
  { id: 'gembarium', n: 'Gemini 4 Barium', c: '钡 Ba', lab: 'google', s: 'rs', d: '据 Business Insider 报道，谷歌员工曾内测代号 Barium 和 Carbon 的新检查点。Carbon 已经发布，Barium 还没有下文。', st: 'rumor' },
  { id: 'gemxenon', n: 'Gemini 4 Xenon', c: '氙 Xe', lab: 'google', s: 'rs', d: '有爆料者称它出现在 Design Arena，但平台上的 xenon 只是一个不标厂商的匿名标签。', st: 'rumor' },
  { id: 'nb3pro', n: 'Nano Banana 3 Pro', c: 'Gempix 3 Pro', lab: 'google', s: 'mm', d: '2026 年 10 月有媒体在谷歌图像管线里发现“Gempix 3 Pro”字样，被看作下一代 Nano Banana Pro。', st: 'rumor' },
  { id: 'omnipro', n: 'Gemini Omni Pro', c: 'Omni Pro', lab: 'google', s: 'mm', d: '曾被曝将和 Gemini 3.5 Pro 一起发布。后者被报道取消，Omni 系列至今只有 Flash。', st: 'rumor' },
  { id: 'gem35pro', n: 'Gemini 3.5 Pro', c: 'gemdelta', lab: 'google', s: 'rs', d: '8 月泄露的内部代号 gemdelta。9 月有报道称谷歌放弃了 3.5 Pro、转攻 Flash，随后直接发布了 Gemini 4。', st: 'canceled' },
  { id: 'neonfairwind', n: 'Gemini 4 Neon 网络安全版', c: 'Fairwind', lab: 'google', s: 'cd', d: 'Neon 的网络安全变体，目前只向受信任的防御方开放。', st: 'limited' },
  { id: 'gpt65', n: 'GPT-6.5', c: '6.5', lab: 'openai', s: 'ag', d: '有分析者预测 OpenAI 下一代旗舰会叫 GPT-6.5。一个倒计时网站曾把它和 11 月 1 日挂钩，到点什么也没发生。', st: 'rumor' },
  { id: 'zinc', n: 'GPT-5.6 Zinc', c: '锌 Zn', lab: 'openai', s: 'cd', d: 'DesignArena 里出现过的被禁用代号，传闻是升级版的 Sol。OpenAI 也在用元素起名。', st: 'rumor' },
  { id: 'magnesium', n: 'GPT-5.6 Magnesium', c: '镁 Mg', lab: 'openai', s: 'ag', d: '和 Zinc 一起出现的代号，传闻是 Terra 的接班人。', st: 'rumor' },
  { id: 'gpt6cyber', n: 'GPT-6 Cyber', c: 'Daybreak', lab: 'openai', s: 'cd', d: '2026 年 11 月 5 日上线的网络安全版 GPT-6，只向通过审核的 Daybreak 客户开放。', st: 'limited' },
  { id: 'mythos5', n: 'Claude Mythos 5', c: 'Mythos', lab: 'anthropic', s: 'cd', d: '2026 年 6 月 9 日与 Fable 5 同日推出，只向 Project Glasswing 参与方开放。', st: 'limited' },
  { id: 'mythos51', n: 'Claude Mythos 5.1', c: 'Mythos', lab: 'anthropic', s: 'cd', d: '2026 年 9 月 1 日发布，仍只向通过审核的机构开放。', st: 'limited' },
  { id: 'fable55', n: 'Claude Fable 5.5', c: '5.5', lab: 'anthropic', s: 'ag', d: '公开代码提交里出现过“Co-authored-by: Fable 5.5”的署名，LiteLLM 也短暂收录过 claude-fable-5-5。后来 Anthropic 发布的是 Fable 5.2。', st: 'rumor' },
  { id: 'mythos55', n: 'Claude Mythos 5.5', c: '5.5', lab: 'anthropic', s: 'cd', d: '11 月 1 日 Anthropic 的 Mythos 页面标题短暂写成“Claude Mythos 5.5”，两小时后又改了回去。', st: 'rumor' },
  { id: 'model4', n: 'Anthropic Model 4', c: '内部模型', lab: 'anthropic', s: 'rs', d: 'METR 独立报告里的 Anthropic 内部模型，9 到 10 月完成训练，在测到的每项基准上都超过 50%。它会变成哪款产品，外界不知道。', st: 'internal' },
  { id: 'capybara', n: 'Claude Capybara', c: '水豚', lab: 'anthropic', s: 'ag', d: '2026 年 2 月和 Fable 一起被曝光的未发布 Claude 代号。Fable 后来成了正式档位，Capybara 至今没有下文。', st: 'rumor' },
  { id: 'onigiri', n: 'Claude Onigiri', c: '饭团', lab: 'anthropic', s: 'cd', d: 'Artificial Analysis 网站代码里出现过的 claude-onigiri-eap-2，几小时后就被删掉了。', st: 'rumor' },
  { id: 'grok49', n: 'Grok 4.9', c: '4.9', lab: 'xai', s: 'rs', d: '马斯克说 Grok 4.9“大概是 Astra、Fable 级别”，排在 Grok 5 之前，还没有日期。', st: 'soon' },
  { id: 'dsv5', n: 'DeepSeek V5', c: 'V5', lab: 'deepseek', s: 'ef', d: '有供应链消息称 DeepSeek 计划用华为昇腾芯片训练 V5，官方没有确认。', st: 'rumor' },
  { id: 'kimik4', n: 'Kimi K4', c: 'x4', lab: 'moonshot', s: 'rs', d: '有爆料称月之暗面下一代旗舰内部代号 x4，已完成预训练、还在后训练。消息只有单一来源。', st: 'rumor' },
  { id: 'glm6', n: 'GLM-6', c: '6', lab: 'zhipu', s: 'cd', d: '智谱的下一代旗舰，已出现在多家模型追踪网站的观察名单上，还没有发布日期。', st: 'rumor' },
  { id: 'minimaxm4', n: 'MiniMax M4', c: '原生多模态 MoE', lab: 'minimax', a: [9, 7, 6, 6], s: 'mm', d: 'MiniMax 正式发布的原生多模态旗舰。总参数 2.74 万亿，每个 Token 激活 660 亿参数，支持 100 万 Token 上下文。' }, // Keep its existing catalogue number.
  { id: 'composer3', n: 'Composer 3', c: '从零训练', lab: 'cursor', s: 'cd', d: '据报道是 Cursor 从零训练的模型，用的是 SpaceX 的 Colossus 集群。', st: 'rumor' },
  // MR 封印
  { id: 'mythos52', n: 'Claude Mythos 5.2', c: 'Mythos', lab: 'anthropic', t: MR_TIER, s: 'cd', d: '和 Fable 5.2 是同一个模型，只向通过验证的机构开放。', st: 'limited' },
  { id: 'astra61', n: 'GPT-6.1 Astra', c: '未发布', lab: 'openai', t: MR_TIER, s: 'rs', d: '原定 2026 年 10 月发布，内部测试没有达到安全与对齐标准，被 OpenAI 叫停。', st: 'canceled' },
  { id: 'doug', n: 'Doug', c: '预训练代号', lab: 'openai', t: MR_TIER, s: 'rs', d: '传闻中 OpenAI 自 GPT-4o 以来规模最大的一次预训练。也有说法称它就是 GPT-6 Astra 的底座。', st: 'rumor' },
  { id: 'bel', n: 'Bel', c: '10T 参数', lab: 'openai', t: MR_TIER, s: 'all', d: '爆料称 OpenAI 已完成这次 10 万亿参数级的预训练，接替 Doug，作为后 GPT-6 时代的底座。官方从未确认。', st: 'rumor' },
  // ===== 2026.11.23 新增 =====
  { id: 'glm54', n: 'GLM-5.4', c: 'Loop Transformer', lab: 'zhipu', a: [9, 6, 6, 5], s: 'cd', d: '2026 年 11 月 23 日上线智谱 Coding Plan，新增视觉能力、支持百万上下文。据报道是国内首款采用 Loop Transformer 架构的旗舰模型，官方跑分暂未公布。' },
  // Append only: preserve existing card numbers and save keys.
  { id: 'dsv4pro0813', n: 'DeepSeek-V4-Pro-0813', c: '八月正式版', lab: 'deepseek', a: [7, 6, 7, 3], s: 'ag', d: 'V4-Pro 的八月正式版，强化了任务规划能力。在线接口沿用 V4-Pro 名称，图鉴按快照分别收藏。' },
  { id: 'dsv41flash', n: 'DeepSeek-V4.1-Flash', c: 'V4.1 首发版', lab: 'deepseek', a: [7, 6, 7, 5], s: 'mm', d: 'V4.1 首发的原生多模态模型。与 V4-Flash 和后续 1017 快照分别收藏。' },
  { id: 'dsv4flash0731', n: 'DeepSeek-V4-Flash-0731', c: '七月更新版', lab: 'deepseek', a: [6, 5, 6, 2], s: 'ag', d: 'V4-Flash 的七月快照，提升了多步任务表现。它仍属于 V4，不是九月首发的 V4.1-Flash。' },
  // 2026.11.25: Classic models. Append after all existing catalogue numbers.
  { id: 'vgg16', n: 'VGG-16', c: '16 层', lab: 'academia', a: [1, 8, 8, 8], s: 'mm', d: '牛津大学视觉几何组的 16 层网络，用连续的小型 3×3 卷积构建深层图像分类器。' },
  { id: 'mobilenetv1', n: 'MobileNetV1', c: '深度可分离卷积', lab: 'google', a: [2, 7, 8, 8], s: 'ef', d: 'Google 的第一代 MobileNet，把空间卷积与通道混合拆开，减少手机等设备上的视觉计算量。' },
  { id: 'efficientnetb0', n: 'EfficientNet-B0', c: '复合缩放基线', lab: 'google', a: [3, 7, 6, 8], s: 'ef', d: 'Google 用架构搜索得到的基线网络。更大的 EfficientNet 型号从 B0 出发，同时放大深度、宽度和输入分辨率。' },
  { id: 'vitb16', n: 'ViT-B/16', c: '16×16 图像块', lab: 'google', a: [3, 9, 8, 9], s: 'mm', d: 'Google Vision Transformer 的 Base 规格。把图像切成 16×16 像素块，再用 Transformer 编码。' },
  { id: 'unet', n: 'U-Net', c: '生物医学图像分割', lab: 'academia', a: [4, 9, 9, 10], s: 'mm', d: '弗赖堡大学提出的像素级分割网络，通过跳跃连接在上采样时补回空间细节；后来也被用于生成模型。' },
  { id: 'maskrcnn', n: 'Mask R-CNN', c: '实例分割', lab: 'meta', a: [3, 8, 6, 8], s: 'mm', d: 'Facebook AI Research 在 Faster R-CNN 上加了遮罩分支，不只框出物体，还给每个实例预测像素掩码。' },
  { id: 'detr', n: 'DETR', c: '端到端检测', lab: 'meta', a: [3, 7, 5, 9], s: 'mm', d: 'Facebook AI Research 将目标检测写成集合预测，用 Transformer 和二分匹配直接预测一组目标。' },
  { id: 'roberta', n: 'RoBERTa', c: '优化 BERT 预训练', lab: 'meta', a: [2, 7, 7, 5], s: 'ef', d: 'Facebook AI Research 与华盛顿大学重新检验 BERT 的训练配方，包括更长训练、更多数据和动态掩码。' },
  { id: 'distilbert', n: 'DistilBERT', c: '知识蒸馏', lab: 'academia', a: [2, 7, 6, 6], s: 'ef', d: 'Hugging Face 的轻量编码器，通过知识蒸馏保留 BERT 的大部分语言理解能力，降低推理成本。' },
  { id: 'albert', n: 'ALBERT', c: '跨层参数共享', lab: 'google', a: [2, 6, 4, 7], s: 'ef', d: '用嵌入矩阵分解和跨层参数共享缩减 BERT 参数，并引入句子顺序预测。' },
  { id: 'electra', n: 'ELECTRA', c: '替换词检测', lab: 'google', a: [2, 7, 4, 8], s: 'ef', d: '不让编码器只猜被遮住的词，而是判断输入中的每个词是否被小生成器替换，提高预训练样本利用率。' },
  { id: 'codebert', n: 'CodeBERT', c: '代码与自然语言', lab: 'microsoft', a: [1, 6, 4, 6], s: 'cd', d: '面向代码与自然语言的预训练编码器，可用于自然语言代码搜索和代码文档生成等任务。' },
  { id: 'wavenet', n: 'WaveNet', c: '直接生成波形', lab: 'google', a: [2, 9, 8, 9], s: 'mm', d: 'DeepMind 的音频生成架构，通过膨胀因果卷积逐采样点预测原始波形。' },
  { id: 'tacotron2', n: 'Tacotron 2', c: '文本转语音', lab: 'google', a: [2, 7, 5, 7], s: 'mm', d: 'Google 先把文字预测成梅尔频谱，再用受该频谱控制的 WaveNet 生成可播放的语音。' },
  { id: 'wav2vec2', n: 'wav2vec 2.0', c: '自监督语音表征', lab: 'meta', a: [3, 8, 7, 9], s: 'mm', d: 'Facebook AI Research 先从未标注语音学习表征，再用少量转录数据微调语音识别。' },
  { id: 'hubert', n: 'HuBERT', c: '预测隐藏单元', lab: 'meta', a: [3, 7, 5, 8], s: 'mm', d: '把聚类产生的离散标签当作训练目标，预测被遮住的语音片段所对应的隐藏单元。' },
  { id: 'stylegan', n: 'StyleGAN', c: '分层风格控制', lab: 'nvidia', a: [1, 8, 5, 9], s: 'mm', d: 'NVIDIA 在生成器的不同层注入风格信息，可在不同尺度上分别影响图像布局与细节。' },
  { id: 'stylegan2', n: 'StyleGAN2', c: '权重调制与解调', lab: 'nvidia', a: [2, 8, 7, 7], s: 'mm', d: 'NVIDIA 重做归一化与训练方法，借助权重调制和解调抑制首代模型中常见的图像伪影。' },
  { id: 'stylegan3', n: 'StyleGAN3', c: '无混叠生成', lab: 'nvidia', a: [2, 6, 4, 7], s: 'mm', d: 'NVIDIA 的第三代风格生成器，通过抑制混叠，让物体平移或旋转时纹理更自然地随物体移动。' },
  { id: 'vqgan', n: 'VQGAN', c: '离散图像词表', lab: 'academia', a: [2, 7, 5, 8], s: 'mm', d: 'CompVis 研究团队用向量量化和对抗训练把图像压成离散编码，让 Transformer 能在更短的序列上生成高分辨率图像。' },
  { id: 'gptneox20b', n: 'GPT-NeoX-20B', c: '20B', lab: 'academia', a: [1, 6, 4, 5], s: 'ef', d: 'EleutherAI 公布的 200 亿参数自回归语言模型，使用 The Pile 训练并开放权重。' },
  { id: 'pythia12b', n: 'Pythia-12B', c: '12B · 训练快照', lab: 'academia', a: [1, 6, 3, 7], s: 'ef', d: 'EleutherAI 开放研究套件的 120 亿参数型号；同一模型的多阶段检查点可用来追踪训练变化。' },
  { id: 'cerebrasgpt13b', n: 'Cerebras-GPT-13B', c: '13B', lab: 'academia', a: [1, 4, 2, 6], s: 'ef', d: 'Cerebras 在晶圆级计算集群上训练的开放语言模型，所属系列用多个参数规模检验算力最优训练。' },
  { id: 'olmo1_7b', n: 'OLMo 7B', c: '初代 · 7B', lab: 'academia', a: [2, 6, 4, 7], s: 'ef', d: 'Allen Institute for AI 的初代 OLMo 7B，不是 OLMo 2。团队同时公开了权重、训练数据和训练代码。' },
  { id: 'glove', n: 'GloVe', c: '全局共现', lab: 'academia', a: [1, 8, 7, 8], s: 'ef', d: '斯坦福团队利用全语料的词共现统计训练词向量，补充仅在局部上下文内学习的思路。' },
  { id: 'fasttextvec', n: 'fastText 词向量', c: '字符子词', lab: 'meta', a: [1, 7, 7, 8], s: 'ef', d: 'Facebook AI Research 把词向量拆成字符片段的向量之和，让未见过的词也能由片段得到表示。' },
  { id: 'elmo', n: 'ELMo', c: '双向语言模型', lab: 'academia', a: [1, 7, 6, 9], s: 'ef', d: 'AI2 团队用双向语言模型生成词表示；同一个词放在不同句子里，可以得到不同向量。' },
  { id: 'sentencebert', n: 'Sentence-BERT', c: '孪生编码器', lab: 'academia', a: [3, 8, 8, 8], s: 'ef', d: '把两个句子分别编码为向量，再比较相似度，不再需要对每一对候选句运行一次联合编码。' },
  { id: 'simcse', n: 'SimCSE', c: '句向量对比学习', lab: 'academia', a: [3, 5, 5, 7], s: 'ef', d: '普林斯顿团队提出的句向量方法。无监督版本对同一句子使用不同 dropout 掩码，形成正样本对。' },
  { id: 'simclr', n: 'SimCLR', c: '对比视觉表征', lab: 'google', a: [2, 7, 5, 8], s: 'mm', d: 'Google 的视觉表征模型，将同一张图做不同增强，再拉近这些视图的表示。' },
  { id: 'moco', n: 'MoCo', c: '动量编码器与队列', lab: 'meta', a: [2, 7, 5, 8], s: 'mm', d: 'Facebook AI Research 用缓慢更新的编码器和特征队列，为对比学习提供大量负样本。' },
  { id: 'byol', n: 'BYOL', c: '在线网络与目标网络', lab: 'google', a: [2, 6, 4, 9], s: 'mm', d: 'DeepMind 让在线网络预测同张图另一视图的目标表示，不需要显式负样本。' },
  { id: 'dinov1', n: 'DINO', c: '无标签自蒸馏', lab: 'meta', a: [3, 7, 6, 8], s: 'mm', d: 'Facebook AI Research 的初代 DINO，用教师和学生网络对齐图像不同裁剪区域的表示，不是 DINOv2。' },
  { id: 'maevision', n: 'MAE', c: '掩码自编码器', lab: 'meta', a: [3, 7, 6, 8], s: 'mm', d: '遮住图像的大部分块，让编码器只读可见部分，再用解码器重建缺失像素。' },
  { id: 'dqn2013', n: 'DQN', c: '初版 · Atari', lab: 'google', a: [2, 9, 5, 10], s: 'ag', d: 'DeepMind 早期模型，把 Atari 的画面输入卷积网络，用 Q 学习估计各个动作的价值。' },
  { id: 'doubledqn', n: 'Double DQN', c: '动作选择与估值分离', lab: 'google', a: [2, 6, 3, 7], s: 'ag', d: '用一个网络选动作、另一个网络估值，缓解普通 DQN 对动作价值的高估。' },
  { id: 'a3c', n: 'A3C 策略价值网络', c: '异步训练', lab: 'google', a: [2, 6, 3, 8], s: 'ag', d: '共享特征层，分别输出动作概率和状态价值。' },
  { id: 'rainbowdqn', n: 'Rainbow DQN', c: '六项 DQN 改进', lab: 'google', a: [3, 6, 3, 6], s: 'ag', d: '结合分布式价值预测与双流结构，估计不同动作的回报分布。' },
  { id: 'muzero', n: 'MuZero 动力学模型', c: '隐状态预测', lab: 'google', a: [4, 8, 3, 9], s: 'ag', d: '根据当前隐状态和动作预测下一隐状态与奖励，不计树搜索带来的收益。' },
  { id: 'seq2seq2014', n: 'Seq2Seq', c: 'LSTM 编码与解码', lab: 'google', a: [1, 8, 6, 9], s: 'ef', d: 'Google 用一个 LSTM 读取源语言句子，另一个 LSTM 从编码向量逐词生成译文。' },
  { id: 'bahdanaunmt', n: 'Bahdanau NMT', c: '软对齐注意力', lab: 'academia', a: [1, 8, 5, 10], s: 'rs', d: '蒙特利尔大学团队让解码器生成每个译词时都能软对齐不同的源词，避免只依赖单一固定向量。' },
  { id: 'gnmt', n: 'GNMT', c: 'Google 神经机器翻译', lab: 'google', a: [2, 8, 9, 7], s: 'ef', d: 'Google 的生产级神经机器翻译系统，用多层 LSTM、注意力和子词词表处理翻译。' },
  { id: 'convs2s', n: 'ConvS2S', c: '卷积序列到序列', lab: 'meta', a: [1, 5, 3, 8], s: 'ef', d: 'Facebook AI Research 用卷积而不是循环网络处理序列；训练时可并行计算同一层的不同位置。' },
  { id: 'nat2017', n: 'NAT', c: '初版 · 非自回归翻译', lab: 'academia', a: [1, 5, 3, 8], s: 'ef', d: '不等前一个译词生成才预测下一个；用词的扩展次数等中间信息支持并行翻译。' },
  { id: 'sr3', n: 'SR3', c: '扩散超分辨率', lab: 'google', a: [2, 6, 4, 7], s: 'mm', d: '以低分辨率图片为条件，从噪声开始反复去噪，得到高分辨率结果。' },
  { id: 'adm', n: 'ADM', c: '分类器引导扩散', lab: 'openai', a: [2, 7, 5, 7], s: 'mm', d: 'OpenAI 的图像扩散模型，论文探索借助分类器引导在生成多样性和保真度之间取舍。' },
  { id: 'glide', n: 'GLIDE', c: '文本引导扩散', lab: 'openai', a: [2, 6, 4, 8], s: 'mm', d: 'OpenAI 的早期文本条件扩散研究，比较不同引导方式，并展示文生图和局部编辑。' },
  { id: 'ditxl2', n: 'DiT-XL/2', c: '扩散 Transformer', lab: 'academia', a: [3, 8, 7, 9], s: 'mm', d: 'DiT 论文中的 XL 型号，使用 2×2 潜变量图块，用 Transformer 替代扩散模型中常见的 U-Net 骨干。' },
  { id: 'consistencymodel', n: 'Consistency Model', c: '单步或少步采样', lab: 'openai', a: [2, 6, 4, 8], s: 'mm', d: 'OpenAI 的一致性生成研究，让同一去噪轨迹上的不同噪声状态对应同一个干净结果。' },
  { id: 'codet5', n: 'CodeT5', c: '标识符感知', lab: 'academia', a: [2, 6, 4, 6], s: 'cd', d: 'Salesforce Research 的代码编码器与解码器，对标识符加入专门的预训练目标，兼顾代码理解和生成。' },
  { id: 'santacoder', n: 'SantaCoder', c: '1.1B · 补全光标两侧', lab: 'academia', a: [1, 5, 4, 5], s: 'cd', d: 'BigCode 的 11 亿参数模型，支持 Python、Java 和 JavaScript，能利用缺口前后的代码补全中段。' },
  { id: 'starcoder', n: 'StarCoder', c: '初代 · 15.5B', lab: 'academia', a: [2, 7, 6, 6], s: 'cd', d: 'BigCode 的初代 StarCoder，以代码为主训练，支持中间填充；不是后续的 StarCoder2。' },
  { id: 'codellama34b', n: 'Code Llama 34B', c: '34B · Base', lab: 'meta', a: [2, 7, 6, 5], s: 'cd', d: 'Meta 从 Llama 2 延续训练的 340 亿参数代码基础模型，与 Python 版和指令版分别命名。' },
  { id: 'dscoder33b', n: 'DeepSeek-Coder 33B Base', c: '初代 · 33B', lab: 'deepseek', a: [2, 7, 6, 5], s: 'cd', d: 'DeepSeek-Coder 初代的开放权重代码基础模型，支持用文件上下文补全代码，不是 V2 或指令版。' },
  { id: 'visualbert', n: 'VisualBERT', c: '单流图文编码', lab: 'academia', a: [1, 5, 3, 7], s: 'mm', d: '将文本和检测器提取的视觉区域向量送进同一 Transformer，让图像和文字共同参与注意力计算。' },
  { id: 'lxmert', n: 'LXMERT', c: '跨模态编码器', lab: 'academia', a: [1, 5, 3, 7], s: 'mm', d: '分别编码视觉区域与文本，再交给跨模态编码器交互，可用于视觉问答。' },
  { id: 'albef', n: 'ALBEF', c: '先对齐再融合', lab: 'academia', a: [2, 5, 3, 7], s: 'mm', d: 'Salesforce Research 先用对比学习对齐图文表示，再做跨模态融合，并用动量教师减轻噪声影响。' },
  { id: 'blip', n: 'BLIP', c: '描述生成与筛选', lab: 'academia', a: [2, 7, 5, 7], s: 'mm', d: 'Salesforce Research 用生成器补写图像描述、用过滤器筛去低质量图文对，将理解和生成一起训练。' },
  { id: 'blip2', n: 'BLIP-2', c: 'Q-Former', lab: 'academia', a: [3, 7, 6, 8], s: 'mm', d: '让可训练的 Q-Former 在冻结的图像编码器和语言模型之间传递信息，不必重新训练两端。' },
  { id: 't0', n: 'T0', c: '多任务提示', lab: 'academia', a: [1, 6, 4, 8], s: 'rs', d: 'BigScience 研究用统一的自然语言提示训练多种任务，观察模型能否零样本迁移到没见过的任务。' },
  { id: 'mt5', n: 'mT5', c: '多语种文本到文本', lab: 'google', a: [2, 7, 6, 6], s: 'ef', d: 'Google 将 T5 的文本到文本框架扩展到多语种，用覆盖 101 种语言的 mC4 语料训练。' },
  { id: 'byt5', n: 'ByT5', c: '字节到字节', lab: 'google', a: [2, 5, 4, 7], s: 'ef', d: '不依赖专用子词词表，直接把 UTF-8 字节作为序列，研究词表无关输入对噪声与拼写的影响。' },
  { id: 'ul2', n: 'UL2', c: '混合去噪目标', lab: 'google', a: [2, 6, 4, 7], s: 'rs', d: 'Google 将不同的掩码和补全任务混合到一个训练框架，让同一个模型兼顾多类语言任务。' },
  { id: 'flant5', n: 'Flan-T5', c: '指令微调', lab: 'google', a: [2, 8, 7, 7], s: 'rs', d: 'Google 在 T5 架构上进行多任务指令微调，让同一模型能按自然语言指令处理更多任务。' },
  { id: 'claudesaga6', n: 'ClaudeSaga6', c: '网传 2294 分', lab: 'anthropic', s: 'rs', st: 'rumor', d: '2026 年 11 月 21 日流传的榜单截图把 Claude Saga 6 列为第一，标注 2294 分。Contra Labs 公开榜单未收录该名称，Anthropic 也未确认。截图分数不是官方跑分。' },
  ...EXPANSION
];
// Fictional sealed archive entries for the game's next progression window.
MODELS.push(
  {id:'mr-opus56',n:'Claude Opus 5.6',c:'游戏设定 · 内部档案',lab:'anthropic',t:MR_TIER,s:'cd',st:'internal',d:'游戏设定中的下一代 Opus 档案，非官方发布信息。'},
  {id:'mr-sonnet56',n:'Claude Sonnet 5.6',c:'游戏设定 · 内部档案',lab:'anthropic',t:MR_TIER,s:'cd',st:'internal',d:'游戏设定中的下一代 Sonnet 档案，非官方发布信息。'},
  {id:'mr-gpt66',n:'GPT-6.6 Astra',c:'游戏设定 · 内部档案',lab:'openai',t:MR_TIER,s:'ag',st:'internal',d:'游戏设定中的后续 Astra 档案，非官方发布信息。'},
  {id:'mr-gpt66sol',n:'GPT-6.6 Sol',c:'游戏设定 · 内部档案',lab:'openai',t:MR_TIER,s:'cd',st:'internal',d:'游戏设定中的后续 Sol 档案，非官方发布信息。'},
  {id:'mr-gemini5',n:'Gemini 5 Apex',c:'游戏设定 · 内部档案',lab:'google',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的 Gemini 下一代旗舰档案，非官方发布信息。'},
  {id:'mr-gemini5multimodal',n:'Gemini 5 Multimodal',c:'游戏设定 · 内部档案',lab:'google',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的多模态研究档案，非官方发布信息。'},
  {id:'mr-dsv5pro',n:'DeepSeek V5 Pro',c:'游戏设定 · 内部档案',lab:'deepseek',t:MR_TIER,s:'rs',st:'internal',d:'游戏设定中的下一代推理旗舰档案，非官方发布信息。'},
  {id:'mr-dsv5reasoner',n:'DeepSeek V4.2 Flash',c:'游戏设定 · 内部档案',lab:'deepseek',t:MR_TIER,s:'rs',st:'internal',d:'游戏设定中的高速推理档案；沿用旧卡 ID，避免影响已有玩家存档。'},
  {id:'mr-grok6',n:'Grok 6',c:'游戏设定 · 内部档案',lab:'xai',t:MR_TIER,s:'rs',st:'internal',d:'游戏设定中的新一代 Grok 档案，非官方发布信息。'},
  {id:'mr-grok6code',n:'Grok 6 Turbo',c:'游戏设定 · 内部档案',lab:'xai',t:MR_TIER,s:'ag',st:'internal',d:'游戏设定中的高速通用 Grok 档案；沿用旧卡 ID，避免影响已有玩家存档。'},
  {id:'mr-llama5',n:'Llama 5 Behemoth',c:'游戏设定 · 内部档案',lab:'meta',t:MR_TIER,s:'rs',st:'internal',d:'游戏设定中的开放权重旗舰档案，非官方发布信息。'},
  {id:'mr-qwen5max',n:'Qwen 5 Max',c:'游戏设定 · 内部档案',lab:'qwen',t:MR_TIER,s:'rs',st:'internal',d:'游戏设定中的通义下一代旗舰档案，非官方发布信息。'},
  {id:'mr-kimik5',n:'Kimi K5',c:'游戏设定 · 内部档案',lab:'moonshot',t:MR_TIER,s:'rs',st:'internal',d:'游戏设定中的 K 系列下一代旗舰档案，非官方发布信息。'},
  {id:'mr-glm6max',n:'GLM 6 Flash',c:'游戏设定 · 内部档案',lab:'zhipu',t:MR_TIER,s:'cd',st:'internal',d:'游戏设定中的 GLM 6 高速档案；沿用旧卡 ID，避免影响已有玩家存档。'},
  {id:'mr-minimaxm5',n:'MiniMax M5',c:'游戏设定 · 内部档案',lab:'minimax',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的多模态旗舰档案，非官方发布信息。'},
  {id:'mr-minimaxh4',n:'MiniMax H4',c:'游戏设定 · 内部档案',lab:'minimax',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的视频生成档案，非官方发布信息。'},
  {id:'mr-seedance4',n:'Seedance 4.0',c:'游戏设定 · 内部档案',lab:'bytedance',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的新一代音视频生成档案，非官方发布信息。'},
  {id:'mr-seedream5',n:'Seedream 5.0 Flash',c:'即梦',lab:'bytedance',a:[7,4,7,4],s:'mm',d:'Seedream 5.0 的高速图像生成版本；沿用旧卡 ID，避免影响已有玩家存档。'},
  {id:'mr-mjv10',n:'Midjourney V10',c:'游戏设定 · 内部档案',lab:'midjourney',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的下一代图像生成档案，非官方发布信息。'},
  {id:'mr-runwaygen5',n:'Runway Gen-5',c:'游戏设定 · 内部档案',lab:'runway',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的新一代视频生成档案，非官方发布信息。'},
  {id:'mr-suno5',n:'Suno 5',c:'游戏设定 · 内部档案',lab:'suno',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的新一代音乐生成档案，非官方发布信息。'},
  {id:'mr-hunyuan5',n:'混元 Hy5 Preview',c:'预览版 · 未发布',lab:'tencent',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的混元下一代预览版档案；Hy5 尚未公开发布，非官方型号信息。'},
  {id:'mr-hy5',n:'混元 Hy5',c:'正式版 · 未发布',lab:'tencent',t:MR_TIER,s:'mm',st:'internal',d:'游戏设定中的混元下一代正式版档案；Hy5 尚未公开发布，非官方型号信息。'},
  {id:'mr-gemtitanium',n:'Gemini Titanium',c:'网络安全专用',lab:'google',t:MR_TIER,s:'cd',st:'limited',d:'Google 的网络安全专用 Gemini 模型，受限提供。'},
  {id:'mr-deepseek-unknown',n:'DeepSeek Unknown',c:'未发布 · 灰度测试',lab:'deepseek',t:MR_TIER,s:'rs',st:'limited',d:'据用户提供的信息，该未命名 DeepSeek 模型曾于 7 月及 8 月底至 9 月初进行灰度测试，至今未发布。'},
  {id:'mr-kimik32pro',n:'Kimi K3.2 Pro',c:'灰度测试',lab:'moonshot',t:MR_TIER,s:'rs',st:'limited',d:'尚未正式公开发布，作为灰度阶段 MR 收录。'},
  {id:'mr-kimik32flash',n:'Kimi K3.2 Flash',c:'灰度测试',lab:'moonshot',t:MR_TIER,s:'rs',st:'limited',d:'尚未正式公开发布，作为灰度阶段 MR 收录。'},
  {id:'mr-gpt63luna',n:'GPT-6.3 Luna',c:'灰度测试',lab:'openai',t:MR_TIER,s:'rs',st:'limited',d:'尚未正式公开发布，按用户提供的灰测信息作为 MR 收录。'}
);
// Rarity = 能力 + 影响力 + 调用量 + 开创性 + 体感 (1–10, exceptional 11). TIER_CUTS[t] is the lowest total for tier t.
// 体感记录的是模型刚推出后一段时间的实际使用体验：主动性、返工量、稳定性与等待感。
for (const m of MODELS) if (m.a && m.a.length === 4) {
  const feel = EXPERIENCE[m.id];
  if (!Number.isInteger(feel)) throw new Error(`Missing experience rating: ${m.id}`);
  m.a = [...m.a, feel];
}
const TIER_CUTS = [0, 22, 26, 29, 32, 35, 38, 40, 43, 45];
function tierByScore(x) { let k = 0; for (let i = 0; i < TIER_CUTS.length; i++) if (x >= TIER_CUTS[i]) k = i; return k; }
// Anything not publicly released goes to MR, whatever its score would be.
const SEALED_ST = new Set(['research', 'pending', 'rumor', 'training', 'soon', 'canceled', 'limited', 'internal']);
for (const m of MODELS) {
  if (m.st && SEALED_ST.has(m.st)) { delete m.a; m.t = MR_TIER; continue; }
  if (m.a) { m.score = m.a.reduce((sum, v) => sum + v, 0); m.t = tierByScore(m.score); }
}
const MODEL_BY_ID = Object.fromEntries(MODELS.map((m, i) => [m.id, Object.assign(m, { idx: i + 1 })]));
const MODELS_BY_TIER = TIERS.map((_, t) => MODELS.filter(m => m.t === t));
const DEX_TOTAL = MODELS.length * VARIANTS.length;
const EPSILON_MODEL_CACHE = new Map();
const EPSILON_COUNT_CACHE = new WeakMap();
const EPSILON_LIST_CACHE = new Map();
function epsilonModel(index) {
  if (!ORDINAL_ENGINE_ENABLED || !Number.isSafeInteger(index) || index < 0) return null;
  if (!EPSILON_MODEL_CACHE.has(index)) {
    const exponent = Math.min(290, 20 + index);
    EPSILON_MODEL_CACHE.set(index, Object.freeze({
      id:`epsilon-${index}`, n:`ε${index}`, ordinal:['ε',String(index)], ordinalSubscript:true,
      c:`ε${index} · ${index === 0 ? '初始序数' : `第 ${index} 阶`}`, lab:'ordinal', t:EPSILON_TIER,
      s:'all', base:10 ** exponent, epsilonIndex:index, idx:MODELS.length + index + 1,
      d:`序数引擎中的第 ${index} 阶 ε 卡。基础产出按 10^${index} 垓计算。`
    }));
  }
  return EPSILON_MODEL_CACHE.get(index);
}
function epsilonIndexFromId(id) {
  if (!ORDINAL_ENGINE_ENABLED) return null;
  const match = typeof id === 'string' && /^epsilon-(0|[1-9]\d*)$/.exec(id);
  if (!match) return null;
  const index = Number(match[1]);
  return Number.isSafeInteger(index) ? index : null;
}
function epsilonDistinctCount(cards = S?.cards) {
  if (!cards || typeof cards !== 'object') return 0;
  const cached = EPSILON_COUNT_CACHE.get(cards);
  if (cached !== undefined) return cached;
  let count = 0;
  for (const id of Object.keys(cards)) {
    if (epsilonIndexFromId(id) !== null && Array.isArray(cards[id]) && cards[id].some(n => Number(n) > 0)) count++;
  }
  EPSILON_COUNT_CACHE.set(cards,count);
  return count;
}
function noteEpsilonSpeciesAdded(cards) { EPSILON_COUNT_CACHE.set(cards,epsilonDistinctCount(cards) + 1); }
function epsilonUnlockedMax(cards = S?.cards) { return epsilonDistinctCount(cards) + 2; }
function epsilonModels(cards = S?.cards) {
  if (!ORDINAL_ENGINE_ENABLED) return [];
  const max = epsilonUnlockedMax(cards);
  if (!EPSILON_LIST_CACHE.has(max)) EPSILON_LIST_CACHE.set(max,Array.from({length:max + 1},(_,index) => epsilonModel(index)));
  return EPSILON_LIST_CACHE.get(max);
}
const LAB_MODELS = {};
for (const m of MODELS) (LAB_MODELS[m.lab] = LAB_MODELS[m.lab] || []).push(m);
const UP_LABS = Object.keys(LABS).filter(lab => LABS[lab].no > 0 && LAB_MODELS[lab]?.length);

// Series: cross-lab collections. Each completed series adds b to the global multiplier.
const SERIES = [
  { id: 'gpt6', n: 'GPT-6 全家福', d: 'GPT-6 世代的每一个型号', b: 0.125, ids: ['luna6', 'sol6', 'sol61', 'terra61', 'astra', 'sol62', 'astra62'] },
  { id: 'gem4', n: 'Gemini 4 元素周期表', d: '氢、氖、碳、氩', b: 0.1, ids: ['hydrogen', 'neon', 'carbon', 'argon'] },
  { id: 'claude5', n: 'Claude 5 诗集', d: 'Haiku、Sonnet、Opus、Fable 的 5 世代型号', b: 0.15, ids: ['haiku55', 'sonnet5', 'sonnet55', 'opus5', 'opus55', 'fable5', 'fable51', 'fable52'] },
  { id: 'muse', n: 'Muse 群星', d: 'Meta 超级智能实验室的 Muse 家族', b: 0.1, ids: ['ember', 'glimmer', 'spark', 'sparkopen', 'wonder', 'wonderfull'] },
  { id: 'trillion', n: '万亿开源俱乐部', d: '总参数过万亿、权重公开的模型', b: 0.125, ids: ['kimik2', 'dsv4pro', 'k3', 'k31pro', 'q38max', 'mistrall4'] },
  { id: 'video', n: '视频竞技场', d: '历代顶尖的视频生成模型', b: 0.15, ids: ['veo3', 'sora2', 'veo31', 'seedance2', 'seedance25', 'kling3', 'minimaxh3', 'omniflash', 'omni12', 'happyhorse', 'wan27', 'grokimg'] },
  { id: 'history', n: 'AI 编年史', d: '从阈值神经元到注意力机制', b: 0.075, ids: ['mcp43', 'ibm1', 'ibm2', 'alexnet', 'word2vec', 'resnet', 'alphago', 'transformer'] },
  { id: 'reason', n: '先想再答', d: '推理范式的开拓者', b: 0.075, ids: ['o1', 'o3', 'r1', 'k2thinking', 'gemini25pro', 'minimaxm1'] },
  { id: 'small', n: '小钢炮', d: '体量不大、口碑很好的开放权重模型', b: 0.075, ids: ['mistral7b', 'llama2', 'mixtral', 'phi4', 'gptoss', 'glimmer', 'qwen38_27b'] },
  { id: 'china', n: '百模大战', d: '中国实验室的当家模型', b: 0.1, ids: ['dsv41f', 'k31pro', 'glm53', 'q38max', 'mimo', 'minimaxm3', 'doubao21', 'hy4', 'ernie45', 'step5'] },
  { id: 'periodic', n: '传闻周期表', d: '只在泄露里出现过的元素代号，按原子序数排', b: 0.3, ids: ['gemhelium', 'gemlithium', 'gemoxygen', 'gemsodium', 'magnesium', 'gempotassium', 'gemcobalt', 'zinc', 'gemkrypton', 'gemxenon', 'gembarium'] },
  { id: 'mythosline', n: 'Mythos 全系', d: 'Mythos 级的每一个版本，含传闻', b: 0.25, ids: ['mythos', 'mythos5', 'mythos51', 'mythos52', 'mythos55'] },
  { id: 'claudeleak', n: 'Claude 代号档案', d: '泄露过、却没以这个名字发布的 Claude', b: 0.2, ids: ['capybara', 'onigiri', 'fable55', 'model4'] },
  { id: 'nextgen', n: '下一代前瞻', d: '各家曾被提前点名的下一代模型，含已上线型号', b: 0.2, ids: ['gpt65', 'grok49', 'dsv5', 'kimik4', 'glm6', 'minimaxm4', 'composer3'] },
  { id: 'roots', n: '深度学习之根', d: '今天所有模型都站在它们肩上', b: 0.1, ids: ['perceptron', 'lenet', 'gan', 'alexnet', 'resnet', 'yolo', 'ddpm', 'transformer'] },
  { id: 'flash', n: 'Flash 编年史', d: 'Gemini 快速档的每一代', b: 0.075, ids: ['gemini25flash', 'gemini35flash', 'gemini35fl', 'flash38', 'hydrogen'] },
  { id: 'traffic', n: '调用量之王', d: '巅峰调用量最高的一批模型', b: 0.125, ids: ['gpt35', 'gpt4o', 'gpt4omini', 'doubao15', 'gemini25flash', 'hydrogen', 'dsv41f', 'grokcodefast'] },
  { id: 'games', n: '策略与科学', d: '从动作预测到科学计算的模型', b: 0.125, ids: ['alphago', 'alphazero', 'alphamissense', 'graphcast', 'vpt', 'esmfold', 'alphafold2', 'alphafold3', 'alphaproof', 'deepthink'] },
  { id: 'painter', n: '画师工坊', d: '改变了图像创作的模型', b: 0.125, ids: ['dalle', 'dalle2', 'dalle3', 'sd15', 'sdxl', 'mjv5', 'mjv7', 'flux1', 'nanobanana', 'nanobananapro', 'gpt4oimg', 'seedream5'] },
  { id: 'coder', n: '编程搭子', d: '从代码补全到跨文件修改的编程模型', b: 0.1, ids: ['codex21', 'starcoder2', 'sonnet3510', 'composer', 'grokcodefast', 'qwen3coder', 'devstral2', 'k27code'] },
  { id: 'pioneer', n: '开源先驱', d: '开放权重运动的早期功臣', b: 0.075, ids: ['gptj', 'bloom', 'llama1', 'alpaca', 'vicuna', 'falcon', 'chatglm6b', 'yi34b'] },
  { id: 'oops', n: '早期语言探索', d: '对话生成、知识建模与科学文本', b: 0.075, ids: ['dialogpt', 'galactica', 'meena', 'mtnlg'] },
  { id: 'voice', n: '小型语言模型', d: '在有限算力下处理自然语言', b: 0.06, ids: ['openelm', 'titanlite', 'afmdevice', 'rm-phi3mini'] },
  { id: 'sealed', n: '特殊档案', d: '受限、叫停、训练中和只存在于传闻里的模型', b: 0.25, ids: ['mythos', 'mythos52', 'grok5', 'astra61', 'doug', 'bel'] },
  { id: 'visionbackbones', n: '视觉骨干档案', d: '从堆叠卷积、残差和移动端网络，到图像块 Transformer', b: 0.06, ids: ['vgg16', 'resnet', 'mobilenetv1', 'efficientnetb0', 'vitb16'] },
  { id: 'detectionseg', n: '从边框到像素', d: '目标检测、实例分割与像素级分割的代表作', b: 0.06, ids: ['unet', 'yolo', 'maskrcnn', 'detr', 'sam'] },
  { id: 'encoderera', n: '编码器时代', d: 'BERT 之后的精简、预训练改进和代码理解', b: 0.05, ids: ['bert', 'roberta', 'distilbert', 'albert', 'codebert', 'electra'] },
  { id: 'neuralspeech', n: '神经声学馆', d: '从语音合成到自监督表征与语音识别', b: 0.06, ids: ['wavenet', 'tacotron2', 'wav2vec2', 'hubert', 'whisper'] },
  { id: 'ganworkshop', n: '对抗生成工坊', d: 'GAN、三代 StyleGAN 和离散图像编码', b: 0.05, ids: ['gan', 'stylegan', 'stylegan2', 'vqgan', 'stylegan3'] },
  { id: 'openweightarchive', n: '开放权重档案', d: '从 GPT-J 到初代 OLMo 的早期开放语言模型', b: 0.05, ids: ['gptj', 'gptneox20b', 'pythia12b', 'cerebrasgpt13b', 'olmo1_7b'] },
  { id: 'semanticvectors', n: '语义向量馆', d: '从词共现、子词和上下文，到句子级嵌入', b: 0.04, ids: ['word2vec', 'glove', 'fasttextvec', 'elmo', 'sentencebert', 'simcse'] },
  { id: 'selfsupervisedvision', n: '无标签视觉', d: '对比学习、目标网络、自蒸馏与遮挡重建', b: 0.04, ids: ['moco', 'simclr', 'byol', 'dinov1', 'maevision'] },
  { id: 'atarilab', n: '街机训练场', d: '从学动作价值到学环境表征并规划', b: 0.04, ids: ['dqn2013', 'doubledqn', 'a3c', 'rainbowdqn', 'muzero'] },
  { id: 'translationarchive', n: '神经翻译史', d: '早期循环架构、卷积架构和并行翻译', b: 0.04, ids: ['bahdanaunmt', 'seq2seq2014', 'gnmt', 'convs2s', 'nat2017'] },
  { id: 'diffusionarchive', n: '去噪实验室', d: '扩散生成、超分辨率、Transformer 骨干与少步采样', b: 0.04, ids: ['ddpm', 'sr3', 'adm', 'glide', 'ditxl2', 'consistencymodel'] },
  { id: 'opencodearchive', n: '代码开源史', d: '从标识符预训练到开放权重的代码基础模型', b: 0.04, ids: ['codet5', 'santacoder', 'starcoder', 'codellama34b', 'dscoder33b'] },
  { id: 'imagelanguage', n: '图文对齐档案', d: '从区域特征与文本交互到 Q-Former', b: 0.04, ids: ['visualbert', 'lxmert', 'albef', 'blip', 'blip2'] },
  { id: 'texttotext', n: '文本到文本', d: '多语种、字节输入、混合去噪与指令微调', b: 0.04, ids: ['t5', 'mt5', 'byt5', 't0', 'ul2', 'flant5'] },
  { id: 'threshold', n: '电流初醒', d: '从开关逻辑到能修正误差的自适应神经元', b: 0.03, ids: ['mcp43', 'perceptron', 'rm-adaline', 'rm-madaline'] },
  { id: 'memory', n: '记忆回路', d: '让过去的输入影响下一刻的判断', b: 0.04, ids: ['rm-jordannetwork', 'rm-elmannetwork', 'rm-hopfieldnetwork', 'rm-lstm', 'rm-gru'] },
  { id: 'boltz', n: '能量低谷', d: '沿着能量地形，寻找藏在数据里的结构', b: 0.03, ids: ['rm-hopfieldnetwork', 'rm-boltzmannmachine', 'rm-restrictedboltzmannmachine', 'rm-deepbeliefnetwork'] },
  { id: 'pocket', n: '口袋里的视觉', d: '用更少的参数和运算读懂画面', b: 0.04, ids: ['rm-squeezenet', 'rm-shufflenet', 'mobilenetv1', 'rm-mobilenetv2', 'rm-mobilenetv3'] },
  { id: 'box', n: '锁定目标', d: '从候选区域到一次前向检测', b: 0.04, ids: ['rm-rcnn', 'rm-fastrcnn', 'rm-fasterrcnn', 'rm-ssd', 'rm-yolov3', 'rm-yolov8'] },
  { id: 'spatial', n: '立体测绘局', d: '点云、鸟瞰视角与多视图重建', b: 0.04, ids: ['rm-pointnet', 'pointpillars', 'bevformer', 'rm-nerf', 'rm-vggt'] },
  { id: 'silent', n: '无字画廊', d: '在没有文字标注的图像与视频里学习', b: 0.04, ids: ['rm-beit', 'rm-videomae', 'rm-ijepa', 'rm-dinov2', 'rm-dinov3', 'rm-vjepa2'] },
  { id: 'palette', n: '光影暗房', d: '从风格迁移到可精确控制的构图', b: 0.04, ids: ['rm-pix2pix', 'rm-cyclegan', 'rm-controlnet', 'rm-sdxlturbo', 'rm-flux1kontext', 'rm-qwenimageedit'] },
  { id: 'wave', n: '声波刻录室', d: '压缩声波、合成音效，再为它写一段旋律', b: 0.04, ids: ['rm-soundstream', 'rm-encodec', 'rm-audiolm', 'rm-audiogen', 'rm-musiclm', 'rm-musicgen'] },
  { id: 'tongue', n: '巴别译站', d: '从双语对齐到跨语言语音交流', b: 0.04, ids: ['ibm1', 'ibm2', 'rm-xlmr', 'rm-nllb200', 'rm-seamlessm4t'] },
  { id: 'orbit', n: '星球气象台', d: '沿着风场追踪天气，俯瞰地表变迁', b: 0.07, ids: ['graphcast', 'rm-gencast', 'rm-alphaearthfoundations', 'rm-weathernext2', 'rm-aurora'] },
  { id: 'protein', n: '生命的折纸', d: '从氨基酸序列找出蛋白质的立体形态', b: 0.06, ids: ['rm-alphafold', 'alphafold2', 'alphafold3', 'esmfold', 'rm-esm2'] },
  { id: 'science', n: '无人实验室', d: '乘法、几何、晶体与基因组的四道谜题', b: 0.07, ids: ['rm-alphatensor', 'rm-alphageometry', 'rm-gnome', 'rm-alphagenome'] },
  { id: 'phi', n: '小模型大考', d: '从教科书训练到小型多模态推理', b: 0.04, ids: ['rm-phi1', 'rm-phi15', 'rm-phi2', 'rm-phi3mini', 'rm-phi4mini', 'rm-phi4reasoning'] },
  { id: 'gemma', n: '宝石切面', d: '代码、视觉、安全与医学专项模型', b: 0.04, ids: ['rm-codegemma', 'rm-paligemma', 'rm-paligemma2', 'rm-shieldgemma', 'rm-medgemma'] },
  { id: 'signal', n: '通义声画馆', d: '通义家族的视觉、听觉与全模态分支', b: 0.04, ids: ['rm-qwenvl', 'rm-qwenaudio', 'rm-qwen2vl', 'rm-qwen2audio', 'rm-qwen25omni', 'rm-qwen3omni'] },
  { id: 'seekmath', n: '深潜证明室', d: '从数学预训练走到形式证明与自我验证', b: 0.05, ids: ['rm-deepseekmath7b', 'rm-deepseekr1zero', 'rm-deepseekr10528', 'rm-deepseekproverv2', 'rm-deepseekmathv2'] },
  { id: 'read', n: '机器阅卷人', d: '从文档版面到密集文字识别', b: 0.04, ids: ['rm-layoutlm', 'rm-mistralocr', 'rm-deepseekocr', 'rm-deepseekocr2', 'rm-glmocr'] },
  { id: 'mistralcode', n: '风中代码', d: '从代码补全到跨文件修改', b: 0.04, ids: ['rm-codestral', 'rm-codestralmamba', 'rm-devstralsmall', 'devstral2'] },
  { id: 'codexline', n: '代码脉冲', d: '从初代 Codex 到低延迟的 Spark', b: 0.05, ids: ['codex21', 'rm-gpt5codex', 'rm-gpt51codexmax', 'rm-gpt52codex', 'rm-gpt53codex', 'rm-gpt53codexspark'] },
  { id: 'moon', n: '月相观测', d: '从长上下文、视觉到快速推理', b: 0.06, ids: ['moonshot128k', 'rm-kimik15', 'rm-kimivl', 'rm-kimilinear', 'kimik2', 'rm-kimik31flash'] },
  { id: 'glmline', n: '智谱星轨', d: '沿着对话、语音与视觉分支抵达旗舰', b: 0.06, ids: ['chatglm6b', 'rm-chatglm26b', 'rm-chatglm36b', 'rm-glm4voice', 'rm-glm46v', 'rm-glm5', 'rm-glm55'] },
  { id: 'celluloid', n: '长镜头计划', d: '用不同世代的视频模型接力拍摄', b: 0.06, ids: ['rm-veo', 'veo2', 'veo3', 'rm-seedance26', 'rm-happywan', 'rm-seedance30'] },
  { id: 'serial', n: '封存的编号', d: '四份连续编号的 Anthropic 内部档案', b: 0.08, ids: ['model4', 'rm-anthropicmodel5', 'rm-anthropicmodel6', 'rm-anthropicmodel7'] },
  { id: 'sun', n: '恒星与行星', d: '收集以天体命名的 GPT 系列卡片', b: 0.08, ids: ['luna6', 'sol6', 'terra61', 'sol62', 'rm-gpt63sol', 'rm-gpt63astra'] }
];

// Packs: r = [tierIdx, prob], pt = pity tier, pn = pity count
const LEAK_BASE = 1 / 1_000_000;
function leakOutput(best) { return S.leaks * best; }

// Packs are listed in price order; id is the save key, so new packs get new ids.
// Standard Token/s is permanent; the cluster changes the odds, not the card.
const MR_OUTPUT = {
  'doug':140, 'bel':260, 'rm-esm2':340, 'rm-gencast':420,
  'model4':720, 'gemlithium':1800, 'rm-gnome':2200,
  'rm-aurora':2700, 'onigiri':3900, 'qwen4_27b':5200, 'gemoxygen':7600,
  'rm-alphatensor':9400, 'rm-anthropicmodel5':11600, 'qwen4flash':14800, 'magnesium':21000,
  'gemsodium':34000, 'rm-alphagenome':41000, 'rm-alphaearthfoundations':48000, 'zinc':63000,
  'gempotassium':88000, 'gemcobalt':145000, 'rm-seedream60':196000, 'qwen4plus':240000,
  'rm-aurora15':330000, 'gem35pro':460000, 'gemkrypton':520000, 'neonfairwind':690000,
  'rm-qwen4coder':810000, 'grok48':960000, 'rm-weathernext2':1180000, 'capybara':1400000,
  'gemxenon':1800000, 'gembarium':2300000, 'composer3':3200000, 'rm-kimik31flash':3750000,
  'rm-anthropicmodel6':4100000, 'gpt6cyber':4800000, 'gemhelix':5600000, 'grok49':7200000,
  'rm-veo4':8600000, 'nb3pro':9800000, 'rm-minimaxh31':11900000, 'mythos':13000000,
  'omnipro':19000000, 'glm6':26000000, 'kimik4':34000000, 'rm-glm55':39000000,
  'rm-minimaxm41':44000000, 'mythos5':51000000, 'astra61':65000000, 'dsv41pro':92000000,
  'rm-deepseekv5flash':116000000, 'mythos51':140000000, 'rm-seedance30':185000000, 'grok5':210000000,
  'rm-gpt62cyber':320000000, 'mythos52':460000000, 'fable55':680000000, 'rm-gpt63sol':760000000,
  'rm-anthropicmodel7':850000000, 'dsv5':960000000, 'claudesaga6':1200000000, 'rm-sora3':2300000000,
  'mythos55':3600000000, 'gpt65':12000000000,
  'mr-gemtitanium':1000000,
  'mr-kimik32flash':1740000,
  'mr-kimik32pro':3040000,
  'mr-gpt63luna':5300000,
  'mr-deepseek-unknown':9240000,
  'mr-opus56':16100000,
  'mr-sonnet56':28100000,
  'mr-gpt66':49000000,
  'mr-gpt66sol':85400000,
  'mr-gemini5':149000000,
  'mr-gemini5multimodal':260000000,
  'mr-dsv5pro':453000000,
  'mr-dsv5reasoner':789000000,
  'mr-grok6':1380000000,
  'mr-grok6code':2400000000,
  'mr-llama5':4180000000,
  'mr-qwen5max':7290000000,
  'mr-kimik5':12700000000,
  'mr-glm6max':22200000000,
  'mr-minimaxm5':38600000000,
  'mr-minimaxh4':67400000000,
  'mr-seedance4':117000000000,
  'mr-mjv10':357000000000,
  'mr-runwaygen5':623000000000,
  'mr-hunyuan5':1090000000000,
  'mr-suno5':1890000000000,
  'mr-hy5':3300000000000,
};
const sharedMR = Object.entries(MR_OUTPUT).map(([id,base]) =>
  Object.assign(MODEL_BY_ID[id], {base,sourcePack:'全集群共享'})
).sort((a,b)=>b.base-a.base);
// In price order, not save-id order. Higher-output MR entries receive a
// progressively stronger penalty, while later clusters move the knee upward.
const MR_KNEES = [380,1800,7600,34000,145000,690000,2.3e6,7.2e6,2.6e7,9.2e7,4.6e8,2.8e9];
function mrPool(i) {
  let total=0;
  const entries=sharedMR.map(model=>{
    const b=model.base;
    const chance=.00055*(140/b)**.27/(1+(b/MR_KNEES[i])**3);
    return {model,t:MR_TIER,chance,upper:total+=chance};
  });
  return {entries,total,weights:entries.map(e=>e.chance)};
}
// Sample from zero, rarest first, rather than subtracting tiny weights from 1.
function rollMR(pool) {
  let selected=null, best=Infinity;
  for(const entry of pool.entries) {
    const u=Math.max(Number.MIN_VALUE,Math.random());
    const key=Math.log(-Math.log(u))-Math.log(entry.chance);
    if(key<best) { best=key; selected=entry; }
  }
  return selected;
}
const PACKS = [
  {id:1, name:'晶核工作站', hw:'单芯启动', cost:100, r:[[0,.65],[1,.285],[2,.058],[3,.007]],pt:3,pn:100},
  {id:2, name:'光栅机架', hw:'八路互连', cost:1.35e5, r:[[0,.41],[1,.42],[2,.147],[3,.021],[4,.002]],pt:4,pn:190},
  {id:9, name:'张量方阵', hw:'矩阵并行', cost:1.1e7, r:[[0,.15],[1,.4],[2,.35],[3,.094],[4,.0059],[5,.0001]],pt:4,pn:135},
  {id:3, name:'液氦训练舱', hw:'低温超导', cost:9e8, r:[[1,.27],[2,.49],[3,.2],[4,.039],[5,.001]],pt:5,pn:1800},
  {id:4, name:'硅光超节点', hw:'片上光网', cost:1e11, r:[[2,.48],[3,.44],[4,.074],[5,.00598],[6,.00002]],pt:5,pn:380},
  {id:10, name:'潮汐智算港', hw:'深海散热', cost:2.4e13, r:[[2,.19],[3,.49],[4,.30],[5,.0198],[6,.0002]],pt:6,pn:7800},
  {id:5, name:'极光超算阵列', hw:'极地电网', cost:2.6e15, r:[[3,.43],[4,.48],[5,.088],[6,.002]],pt:6,pn:950},
  {id:6, name:'地月光链', hw:'跨轨同步', cost:4.5e16, r:[[4,.62],[5,.37],[6,.00999],[7,.00001]],pt:6,pn:200},
  {id:11, name:'拉格朗日星群', hw:'引力锚点', cost:4.8e17, r:[[4,.36],[5,.56],[6,.0798],[7,.0002]],pt:7,pn:8500},
  {id:7, name:'日冕计算环', hw:'恒星采能', cost:2.4e18, r:[[5,.72],[6,.276],[7,.004]],pt:7,pn:520},
  {id:8, name:'脉冲星矩阵', hw:'毫秒同步', cost:1.8e19, r:[[5,.38],[6,.58],[7,.04]],pt:7,pn:65},
  {id:12, name:'视界计算机', hw:'时空折叠', cost:2e20, r:[[5,.08],[6,.62],[7,.30]],pt:7,pn:12}
].map((p,i) => {
  const mr=mrPool(i), rare=[];
  if (p.id === 12) rare.push([SP_TIER,1e-6],[EX_TIER,1e-8]);
  return {...p,rare,mr};
});

const UPGRADES = [
  { key: 'multi', name: '并行推理', desc: '每级增加基础抽数，费用同比增加。', base: 1e8, g: 20, max: 99, eff: lv => `每批 ${(lv + 1) * techDouble('doubleDraw') * omniResearchMul() * drawBoost()} 抽` },
  { key: 'speed', name: '推理加速', desc: '自动抽卡间隔 ×0.95。', base: 1e6, g: 12, max: 60, eff: lv => `间隔 ${basePullInterval(lv).toFixed(3)}s` },
  { key: 'clone', name: '数据增强', desc: '每级增加 1 张基础卡片份数。', base: 1e12, g: 100, max: null, eff: lv => `每张 ×${(lv + 1) * techDouble('doubleCopies') * drawBoost()}` },
  { key: 'price', name: 'API 商业化', desc: '全局产出 ×1.2。', base: 1e9, g: 20, max: null, eff: lv => `产出 ×${fmtMul(Math.pow(1.2, lv))}` },
];

const HOTSPOT_FREQUENCY_COSTS = [40_000,100_000,250_000];
const HOTSPOT_FREQUENCY_MULTIPLIERS = [1,1.5,2,2.5];
const hotspotFrequencyMul = level => HOTSPOT_FREQUENCY_MULTIPLIERS[level] ?? 1;
const TECH = [
  { key: 'luck', name: '量子采样', desc: '非标准变体概率提高 25%。', max: 12, cost: lv => lv === 10 ? 1000 : lv === 11 ? 4000 : 3 + 2 * lv, eff: lv => `变体概率 ×${(1 + 0.25 * lv).toFixed(2)}` },
  { key: 'offline', name: '离线推理', desc: '离线收益比例 +10%。', max: 8, cost: lv => 2 + lv, eff: lv => `离线收益 ${20 + 10 * lv}%` },
  { key: 'pity', name: '保底协议', desc: '所有卡池的保底所需抽数 −10%。', max: 5, cost: lv => 4 + 3 * lv, eff: lv => `保底 ×${(1 - 0.1 * lv).toFixed(1)}` },
  { key: 'discount', name: '算力团购', desc: '所有卡池费用 −3%。', max: 10, cost: lv => 3 + 2 * lv, eff: lv => `卡池费用 −${3 * lv}%` },
  { key: 'news', name: '热点雷达', desc: '热点出现更频繁，效果持续更久。', max: 5, cost: lv => 3 + 2 * lv, eff: lv => `频率 ×${(1 / (1 - 0.12 * lv)).toFixed(2)}` },
  { key: 'eventDuration', name: '事件延时', desc: '延长热点领取时间与限时效果，每级 +20%。', max: 5, cost: lv => 4 + 3 * lv, eff: lv => `事件时长 +${20 * lv}%` },
  { key: 'leak', name: '泄露追踪', desc: '抽到“权重泄露”卡的概率翻倍。', max: 7, cost: lv => lv === 5 ? 3000 : lv === 6 ? 9000 : 5 + 3 * lv, eff: lv => `泄露率 ×${Math.pow(2, lv)}` },
  { key: 'autoBench', name: '自动评测', desc: '解锁自动评测开关，每 8 秒自动挑战一次。', max: 1, cost: () => 8, eff: lv => lv ? '已解锁' : '未解锁' },
  { key: 'autoReb', name: '自动迭代', desc: '解锁自动版本迭代开关，Token 足够时自动迭代。', max: 1, cost: () => 12, eff: lv => lv ? '已解锁' : '未解锁' },
  { key: 'curate', name: '策展研究', desc: '系列收藏的加成提高 20%。', max: 5, cost: lv => 4 + 3 * lv, eff: lv => `系列加成 ×${(1 + 0.2 * lv).toFixed(1)}` },
  { key: 'bond', name: '生态合作', desc: '实验室羁绊里每款模型的加成 +1%。', max: 5, cost: lv => 3 + 2 * lv, eff: lv => `每款 +${3 + lv}%` },
  { key: 'upfocus', name: '定向邀约', desc: 'UP 实验室的优先概率 +8%。', max: 5, cost: lv => 3 + 2 * lv, eff: lv => `UP 优先 ${50 + 8 * lv}%` },
  { key: 'distill', name: '知识蒸馏', desc: '微调费用 −8%。', max: 5, cost: lv => 2 + 2 * lv, eff: lv => `微调费用 −${8 * lv}%` },
  { key: 'redteam', name: '红队演练', desc: '评测战力 ×1.25。', max: 8, cost: lv => 3 + 2 * lv, eff: lv => `战力 ×${fmtMul(Math.pow(1.25, lv))}` },
  { key: 'compound', name: '算力复利', desc: '全局产出 ×1.5，可以无限升级。', max: null, cost: lv => Math.ceil(10 * Math.pow(1.7, lv)), eff: lv => `产出 ×${fmtMul(Math.pow(1.5, lv))}` },
  { key: 'onlineGpu', name: '在线 GPU', desc: '在线时每分钟结算一次 GPU。', max: 1, cost: () => 200, eff: lv => lv ? '在线收益已开启' : '未解锁' },
  { key: 'autoNews', name: '自动热点', desc: '热点出现时自动领取奖励，无需点击。关闭游戏期间不补领。', max: 1, cost: () => 1200, eff: lv => lv ? '自动领取已开启' : '未解锁' },
  { key: 'doubleDraw', name: '双核推理', desc: '提高每批独立抽数，Token 费用同比增加。', max: 9, cost: lv => 6000 * (lv >= 3 ? (lv - 2) * 2.5 : 1), eff: lv => `每批抽数 ×${1 + lv}` },
  { key: 'doubleCopies', name: '镜像复制', desc: '增加每次命中的卡片份数，不增加抽数或保底进度。', max: 9, cost: lv => 8000 * (lv >= 3 ? (lv - 2) * 2.5 : 1), eff: lv => `卡片份数 ×${1 + lv}` },
  { key: 'doubleSpeed', name: '瞬时推理', desc: '提高自动抽卡速度。', max: 9, cost: lv => 12000 * (lv >= 3 ? (lv - 2) * 2.5 : 1), eff: lv => `自动抽卡速度 ×${1 + lv}` },
];

const BENCHES = [
  { n: 'MMLU', s: 'rs' }, { n: 'HumanEval', s: 'cd' }, { n: '推理速度赛', s: 'ef' }, { n: 'MMMU', s: 'mm' },
  { n: 'GSM8K', s: 'rs' }, { n: 'τ-bench', s: 'ag' }, { n: 'SWE-bench Verified', s: 'cd' }, { n: 'GPQA Diamond', s: 'rs' },
  { n: 'Video Arena', s: 'mm' }, { n: 'Terminal-Bench', s: 'ag' }, { n: 'AIME', s: 'rs' }, { n: '每美元智能', s: 'ef' },
  { n: 'OSWorld', s: 'ag' }, { n: 'ARC-AGI', s: 'rs' }, { n: 'LMArena WebDev', s: 'cd' }, { n: 'SWE-bench Pro', s: 'cd' },
  { n: 'MCPMark', s: 'ag' }, { n: '文生视频竞技场', s: 'mm' }, { n: 'Humanity’s Last Exam', s: 'rs' }, { n: 'FrontierMath', s: 'rs' },
  { n: 'GDPval v2', s: 'ag' }, { n: 'Code Arena', s: 'cd' }, { n: 'Vision Arena', s: 'mm' }, { n: 'MMLU-Pro', s: 'rs' },
  { n: '首 token 延迟', s: 'ef' }, { n: '多轮指令遵循', s: 'ag' }, { n: 'LiveCodeBench', s: 'cd' }, { n: '图生视频竞技场', s: 'mm' },
  { n: '多步推理', s: 'rs' }, { n: '每任务成本', s: 'ef' }, { n: 'Work360', s: 'ag' }, { n: 'Aider Polyglot', s: 'cd' }
];

const NEWS = [
  { type: 'frenzy', w: 26, title: '发布会之夜', desc: '全部产出 ×{strength}', dur: 30, mul: 7 },
  { type: 'lab', w: 22, title: '{lab} 深夜上新', desc: '{lab} 的模型产出 ×{strength}', dur: 45, mul: 15 },
  { type: 'sale', w: 14, title: 'GPU 降价潮', desc: '卡池费用 −{strength}%', dur: 40, mul: 0.5 },
  { type: 'rush', w: 14, title: '算力现货到港', desc: '自动抽卡速度 ×{strength}', dur: 30, mul: 3 },
  { type: 'luck', w: 12, title: '榜单大洗牌', desc: '变体概率 ×{strength}', dur: 30, mul: 5 },
  { type: 'cash', w: 10, title: '融资到账', desc: '立即获得 {strength} 分钟产出' },
  { type: 'gpu', w: 2, title: '显卡黄牛落网', desc: '获得 {strength} 枚 GPU 芯片' },
  { type: 'uplab', w: 12, title: 'UP 加急', desc: '当前 UP：{lab} 的模型产出 ×{strength}', dur: 45, mul: 20 },
  { type: 'bench', w: 8, title: '评测集疑似泄题', desc: '评测战力 ×{strength}', dur: 60, mul: 3 },
  { type: 'train', w: 8, title: '开源社区共建', desc: '微调费用 −{strength}%', dur: 40, mul: 0.4 },
  { type: 'leak', w: 5, title: '爆料大 V 发帖', desc: '权重泄露概率 ×{strength}', dur: 30, mul: 5 },
  { type: 'pity', w: 6, title: '保底补偿', desc: '当前卡池的保底进度推进 {strength}%' }
];

const CODES = {
  NEW: { desc: '5,000 Token', apply: () => { addTokens(5000); } },
  HELLOAI: { desc: '3 枚 GPU 芯片', apply: () => { S.gpu += 3; } },
  ARENA2026: { desc: '2 枚 GPU 芯片 + 发布会之夜', apply: () => { S.gpu += 2; addBuff({ type: 'frenzy', mul: 7, dur: 60, label: '发布会之夜' }); } },
  GPT62: { desc: '2 枚 GPU 芯片 + 发布会之夜', apply: () => { S.gpu += 2; addBuff({ type: 'frenzy', mul: 7, dur: 60, label: '发布会之夜' }); } },
  BEL: { desc: '1 枚 GPU 芯片 + 爆料大 V 发帖', apply: () => { S.gpu += 1; addBuff({ type: 'leak', mul: 5, dur: 60, label: '爆料大 V 发帖' }); } },
  LECHONK: { desc: '10 分钟产出的 Token', apply: () => { addTokens(Math.max(20000, lastYield * 600)); } },
  NEON: { desc: '榜单大洗牌，持续 60 秒', apply: () => { addBuff({ type: 'luck', mul: 5, dur: 60, label: '榜单大洗牌' }); } },
  QWEN4: { desc: '3 枚 GPU 芯片', apply: () => { S.gpu += 3; } }
};

const ACH = [
  { id: 'p1', n: '第一次推理', d: '完成第一次抽卡', r: 1, ok: () => S.stats.pulls >= 1 },
  { id: 'p100', n: '百次迭代', d: '累计抽到 100 张卡', r: 1, ok: () => S.stats.pulls >= 100 },
  { id: 'p1k', n: '千卡集群', d: '累计抽到 1,000 张卡', r: 2, ok: () => S.stats.pulls >= 1e3 },
  { id: 'p10k', n: '万卡集群', d: '累计抽到 10,000 张卡', r: 3, ok: () => S.stats.pulls >= 1e4 },
  { id: 'p100k', n: '十万卡集群', d: '累计抽到 100,000 张卡', r: 5, ok: () => S.stats.pulls >= 1e5 },
  { id: 'p1m', n: '百万卡集群', d: '累计抽到 1,000,000 张卡', r: 8, ok: () => S.stats.pulls >= 1e6 },
  { id: 'tSSR', n: '旗舰入库', d: '获得任意 SSR 模型', r: 1, ok: () => S.stats.maxTier >= 3 },
  { id: 'tUR', n: '触摸前沿', d: '获得任意 UR 模型', r: 2, ok: () => S.stats.maxTier >= 4 },
  { id: 'tLR', n: '传奇入库', d: '获得任意 LR 模型', r: 3, ok: () => S.stats.maxTier >= 5 },
  { id:'tXR', n:'跨入极境', d:'抽到 XR 模型', r:5, ok:()=>S.stats.byTier[XR_TIER]>0 },
  { id:'tOR', n:'回到原初', d:'抽到 OR 模型', r:10, ok:()=>S.stats.byTier[OR_TIER]>0 },
  { id:'orAll', n:'原初星图', d:'集齐全部 OR 模型', r:15, ok:()=>MODELS_BY_TIER[OR_TIER].every(owned) },
  { id:'tSP', n:'星冕加身', d:'抽到 SP 模型', r:50, ok:()=>S.stats.byTier[SP_TIER]>0 },
  { id:'tEX', n:'超越视界', d:'抽到 EX 模型', r:500, ok:()=>S.stats.byTier[EX_TIER]>0 },
  { id:'tMR', n:'意外来客', d:'首次获得 MR 特殊卡', r:5, ok:()=>S.stats.byTier[MR_TIER]>0 },
  { id: 'mr20', n: '特别收藏', d: '集齐 20 张 MR 特殊卡', r: 10, ok: () => MODELS_BY_TIER[MR_TIER].filter(owned).length >= 20 },
  { id: 'mrAll', n: '特别典藏', d: '集齐全部 MR 特殊卡', r: 25, ok: () => MODELS_BY_TIER[MR_TIER].every(owned) },
  { id: 'periodicA', n: '元素猎人', d: '完成“传闻周期表”系列', r: 6, ok: () => seriesInfo().rows.some(r => r.se.id === 'periodic' && r.full) },
  { id: 'oldgold', n: '老而弥坚', d: '同时拥有 GPT-3.5 与 DeepSeek-R1', r: 3, ok: () => ownedId('gpt35') && ownedId('r1') },
  { id: 'v1', n: '学会思考', d: '获得任意思考版模型', r: 1, ok: () => S.stats.maxVar >= 1 },
  { id: 'v2', n: '满血上线', d: '获得任意满血版模型', r: 2, ok: () => S.stats.maxVar >= 2 },
  { id: 'v3', n: '全息投影', d: '获得任意全息版模型', r: 4, ok: () => S.stats.maxVar >= 3 },
  { id: 'leak', n: '权重泄露', d: '抽到一张“权重泄露”卡', r: 5, ok: () => S.leaks >= 1 },
  { id: 'lab1', n: '全家桶', d: '集齐任意一个至少有 3 款模型的实验室', r: 2, ok: () => labsComplete() >= 1 },
  { id: 'lab5', n: '百家争鸣', d: '集齐 5 个至少有 3 款模型的实验室', r: 5, ok: () => labsComplete() >= 5 },
  { id: 'lab10', n: '生态大会', d: '集齐 10 个至少有 3 款模型的实验室', r: 8, ok: () => labsComplete() >= 10 },
  { id: 'set1', n: '第一套藏品', d: '完成任意一个系列收藏', r: 2, ok: () => seriesDone() >= 1 },
  { id: 'set5', n: '策展人', d: '完成 5 个系列收藏', r: 5, ok: () => seriesDone() >= 5 },
  { id: 'setAll', n: '常设展', d: '完成全部系列收藏', r: 15, ok: () => seriesDone() >= SERIES.length },
  { id: 'museum', n: '查漏补缺', d: '集齐全部 N 级模型', r: 3, ok: () => MODELS_BY_TIER[0].every(owned) },
  { id: 'latestPair', n: '双星并现', d: '同时拥有 GPT-6.3 Astra 和 DeepSeek-V4.1-Flash-1214', r: 3, ok: () => ownedId('rm-gpt63astra') && ownedId('rm-deepseekv41flash1214') },
  { id: 'rumor', n: '情报贩子', d: '抽到任意一张传闻卡', r: 3, ok: () => MODELS.some(m => m.st === 'rumor' && owned(m)) },
  { id: 'bel', n: '十万亿参数', d: '抽到 Bel', r: 5, ok: () => ownedId('bel') },
  { id: 'canceled', n: '叫停之作', d: '抽到 GPT-6.1 Astra', r: 3, ok: () => ownedId('astra61') },
  { id: 'dex50', n: '图鉴学徒', d: '图鉴点亮 50 格', r: 2, ok: () => dexCount() >= 50 },
  { id: 'dex120', n: '图鉴学者', d: '图鉴点亮 120 格', r: 5, ok: () => dexCount() >= 120 },
  { id: 'dex250', n: '图鉴大师', d: '图鉴点亮 250 格', r: 8, ok: () => dexCount() >= 250 },
  { id: 'dex400', n: '活体百科', d: '图鉴点亮 400 格', r: 12, ok: () => dexCount() >= 400 },
  { id: 'dex800', n: '万物有灵', d: '图鉴点亮 800 格', r: 20, ok: () => dexCount() >= 800 },
  { id: 'dex1200', n: '全知图鉴', d: '图鉴点亮 1200 格', r: 25, ok: () => dexCount() >= 1200 },
  { id: 'dexAll', n: '模型百科', d: '普通图鉴全部点亮', r: 20, ok: () => dexCount() >= DEX_TOTAL },
  { id: 'tps1k', n: '小有产能', d: '每秒产出达到 1,000 Token', r: 1, ok: () => lastYield >= 1e3 },
  { id: 'tps1m', n: '百万吞吐', d: '每秒产出达到 100 万 Token', r: 3, ok: () => lastYield >= 1e6 },
  { id: 'tps1b', n: '十亿吞吐', d: '每秒产出达到 10 亿 Token', r: 5, ok: () => lastYield >= 1e9 },
  { id: 'tps1t', n: '万亿吞吐', d: '每秒产出达到 1 万亿 Token', r: 8, ok: () => lastYield >= 1e12 },
  { id: 'tps1q', n: '千万亿吞吐', d: '每秒产出达到 1 千万亿 Token', r: 10, ok: () => lastYield >= 1e15 },
  { id: 'pack12', n: '事件视界', d: '在视界计算机卡池里抽一次卡', r: 5, ok: () => S.stats.topPack >= PACKS.findIndex(p => p.id === 12) },
  { id: 'reb1', n: '版本号 +1', d: '完成第一次版本迭代', r: 2, ok: () => S.rebirths >= 1 },
  { id: 'reb10', n: '十个大版本', d: '完成 10 次版本迭代', r: 6, ok: () => S.rebirths >= 10 },
  { id: 'reb25', n: '二十五个大版本', d: '完成 25 次版本迭代', r: 10, ok: () => S.rebirths >= 25 },
  { id: 'b5', n: '刷榜新秀', d: '通过 5 项评测', r: 2, ok: () => S.stage >= 5 },
  { id: 'b15', n: '榜单常客', d: '通过 15 项评测', r: 5, ok: () => S.stage >= 15 },
  { id: 'b20', n: '榜单霸主', d: '通过 20 项评测', r: 8, ok: () => S.stage >= 20 },
  { id: 'b32', n: '全科满分', d: '通过全部 32 项评测', r: 10, ok: () => S.stage >= BENCHES.length },
  { id: 'b50', n: '无尽刷榜', d: '通过 50 项评测', r: 12, ok: () => S.stage >= 50 },
  { id: 'news10', n: '热点捕手', d: '抢到 10 条热点', r: 2, ok: () => S.stats.news >= 10 },
  { id: 'news50', n: '热搜常驻', d: '抢到 50 条热点', r: 4, ok: () => S.stats.news >= 50 },
  { id: 'train10', n: '微调大师', d: '把任意模型微调到 Lv.10', r: 3, ok: () => Object.values(S.train).some(v => v >= 10) },
  { id: 'train25', n: '炼丹宗师', d: '把任意模型微调到 Lv.25', r: 6, ok: () => Object.values(S.train).some(v => v >= 25) },
  { id: 'daily7', n: '七日打卡', d: '连续 7 天领取补给', r: 3, ok: () => S.daily.streak >= 7 },
  { id: 'sig', n: '镇馆之宝', d: '设置一个镇馆模型', r: 1, ok: () => !!S.sig }
];

