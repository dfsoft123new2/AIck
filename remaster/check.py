from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json
from PIL import Image
root=Path(__file__).resolve().parent

def show(page, name, cards, columns, size):
 page.evaluate('''([cards,columns,size])=>{
 const el=document.createElement('section');el.id='proof';
 el.style=`position:fixed;top:0;left:0;z-index:999999;display:grid;grid-template-columns:repeat(${columns},${size}px);gap:18px;padding:28px;background:#0b1019;width:max-content;align-items:stretch`;
 el.innerHTML=cards.map(([id,v],i)=>cardHTML(modelOrLeak(id),v,size<150?{mini:true,isNew:i<5,count:i<5?1:512,button:true}:{})).join('');document.body.append(el);
 }''',[cards,columns,size])
 page.evaluate('''async () => {await Promise.all([...document.querySelectorAll('#proof img')].map(i=>i.decode()));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}''')
 page.locator('#proof').screenshot(path=root/(name+'.png'),animations='disabled')
 page.locator('#proof').evaluate('el=>el.remove()')

def check_layout(page):
 assert page.evaluate("""()=>{
  const st=defaultState(),gone='horizon-relic-01';st.sig=gone;st.cards[gone]=[1,2,3,4,5];st.train[gone]=10;
  st.cards.gemkrypton=[0,0,1,0,0];st.train.gemkrypton=4;st.tokens=75123;st.gpu=97;st.pity[2]=18;
  st.log=st.rare=[{id:gone,v:1},{id:'r1',v:0}]; const x=parseSave(JSON.stringify(st));
  return !HIDDEN_MODELS.length&&!document.querySelector('#hiddenDex')&&!x.sig&&!x.cards[gone]&&!x.train[gone]&&
    x.cards.gemkrypton[2]===1&&x.train.gemkrypton===4&&x.tokens===75123&&x.gpu===97&&x.pity[2]===18&&
    [x.log,x.rare].every(rows=>rows.length===1&&rows[0].id==='r1');
 }""")
 page.click('[data-view=dex]')
 for query,target in [('NanoBanana3','rm-nanobanana3'),('Composer2','rm-composer2'),('MuseWonderFull','wonderfull'),('GPT5.6Luna','rm-gpt56luna'),('MuseSpark1.3','rm-musespark13'),('Step3.7Flash','rm-step37flash'),('MidjourneyV9','rm-midjourneyv9')]:
  page.fill('#dexSearch',query);assert page.locator(f'#dexLabs .dex-row[data-model="{target}"]').is_visible(),query
 page.fill('#dexSearch','');page.select_option('#dexTier','MR')
 rows=page.locator('#dexLabs .dex-row:visible');assert rows.count()==66,rows.count()
 for query,target in [('model 5','rm-anthropicmodel5'),('MiniMax H3.1','rm-minimaxh31'),('seedance30','rm-seedance30'),('glm55','rm-glm55'),('gpt63sol','rm-gpt63sol'),('KimiK3.1Flash','rm-kimik31flash')]:
  page.fill('#dexSearch',query);assert rows.count()==1 and rows.first.get_attribute('data-model')==target,query
 page.select_option('#dexTier','R');assert page.locator('#dexEmpty').is_visible() and not rows.count()
 page.select_option('#dexTier','MR');page.fill('#dexSearch','')
 assert page.evaluate("""()=>{
  const cards=S.cards;S.cards={};invalidate();syncDex();const before=$('#seriesProgress').textContent;
  SERIES[0].ids.forEach(id=>S.cards[id]=[1,0,0,0,0]);invalidate();syncDex();
  const after=$('#seriesProgress').textContent, prev=S.set.hideCompleteDex;
  const id='rm-glm55', unseen='rm-anthropicmodel7';
  S.cards[id]=[1,1,1,1,1];invalidate();syncDex();
  const row=$(`#dexLabs [data-model="${id}"]`);
  S.set.hideCompleteDex=true;filterDexTier();
  const icons=$$('#dexSeries .sic');
  const ok=row.hidden && icons.length===SERIES.reduce((n,s)=>n+s.ids.length,0) &&
    icons.every(el=>!el.hidden) && icons.some(el=>el.dataset.model===id&&!el.classList.contains('off')) &&
    icons.some(el=>el.dataset.model===unseen&&el.classList.contains('off'));
  S.set.hideCompleteDex=false;filterDexTier();const restored=!row.hidden;
  S.set.hideCompleteDex=prev;S.cards=cards;invalidate();syncDex();return before!==after&&ok&&restored;
 }""")
 print('Hidden inventory migration, search, filters and series progress passed')
 page.evaluate("S.tokens=1e42;S.set.fx=false;invalidate()")
 longest=page.evaluate('MODELS.reduce((a,b)=>a.n.length>b.n.length?a:b).id')
 for w,h in [(800,797),(640,638),(760,800),(320,568),(390,844),(844,390),(1024,768),(1440,900)]:
  page.set_viewport_size({'width':w,'height':h})
  page.emulate_media(color_scheme='dark' if w in (800,320,844,1024) else 'light')
  if w<=760:
   assert page.evaluate("""()=>{
    const rail=$('#rail');return rail.scrollWidth<=rail.clientWidth+1&&$$('.nav-btn',rail).filter(b=>b.offsetWidth).every(b=>{
     const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1&&b.scrollWidth<=b.clientWidth+1;
    });
   }"""),('navigation',w)
   page.click('[data-view=models]');page.wait_for_selector('#view-models:visible')
   assert page.locator('#vaultLayerFilter,#layerSwitch').count()==0
   page.click('[data-view=pull]');page.wait_for_selector('#pullBtn:visible')
   assert page.evaluate("""()=>{
    const packs=$$('#packs .pack');return packs.length===12&&packs.every(p=>p.scrollWidth<=p.clientWidth+1)&&
      $('#pullBtn').getBoundingClientRect().top<$('#rates').getBoundingClientRect().top &&
      document.documentElement.scrollWidth<=innerWidth;
   }"""),('packs',w)
   page.click('[data-view=dex]');page.wait_for_selector('#dexSearch:visible')
  if w in [390,1440]:page.screenshot(path=root/f'dex-{w}.png',animations='disabled')
  for mid,own in [('gemkrypton',False),('gemkrypton',True),('rm-anthropicmodel7',True),('rm-gpt63astra',True),(longest,False)]:
   result=page.evaluate(r"""async ([id,own])=>{
    if(own)S.cards[id]=[0,0,0,1,0];else delete S.cards[id];invalidate();openDetail(id,3);
    await $('.detail .card img').decode();await document.fonts.ready;
    const body=$('.detail-body'),modal=$('#modal'),rect=el=>el.getBoundingClientRect();
    const [a,b,c]=[body.firstElementChild,$('.model-info'),$('.detail .card')].map(rect);
    if(a.right>b.left+1&&a.bottom>b.top+1&&b.right>a.left+1&&b.bottom>a.top+1) return ['overlap',a,b];
    if(c.bottom>a.bottom+1||c.right>a.right+1)return ['overflow',a,c];
    for(const e of [body,modal,document.documentElement])if(e.scrollWidth>e.clientWidth+1)return ['scroll',e.className,e.scrollWidth,e.clientWidth];
    if(MODEL_BY_ID[id].t===MR_TIER&&/抽取概率|出率|几率|1\s*\/\s*[\d,]{4,}|万分之/.test(modal.innerText))return modal.innerText;
    const btns=$$('.detail-train-actions button');if(btns.length!==(own?3:0))return 'actions';
    for(const btn of [...btns,$('.modal-h .x-btn')]){const r=rect(btn);if(r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||btn.disabled)return ['button',btn.innerText,r]}
    if(!['Space Grotesk','Noto Sans SC Variable'].every(name=>[...document.fonts].some(f=>f.family.includes(name)&&f.status==='loaded')))return 'font';
    return 'ok';
   }""",[mid,own]);assert result=='ok',(w,h,mid,own,result)
   if (w,mid,own) in [(800,'gemkrypton',False),(640,'gemkrypton',False),(390,'rm-anthropicmodel7',True),(844,'gemkrypton',True),(1440,'rm-gpt63astra',True)]:
    page.screenshot(path=root/f'detail-{w}.png',animations='disabled')
   if w==390 and own and mid=='rm-anthropicmodel7':
    for v in range(5):
     page.click(f'[data-variant-choice="{v}"]');assert page.locator(f'.variant-face .v{v}').count()==1
    page.click('[data-act=train]');assert page.evaluate('trainLv("rm-anthropicmodel7")===1')
   page.evaluate('closeModal()')
  print('Layout passed',w,h)

def check_gpu(b):
 page=b.new_page(viewport={'width':360,'height':780});page.set_default_timeout(5000)
 page.context.set_offline(True)
 page.goto((root/'qa.html').as_uri());page.click('#introGo');page.click('[data-view=research]')
 online=page.locator('[data-tech=onlineGpu]');auto=page.locator('[data-tech=autoNews]')
 assert online.is_disabled() and auto.is_disabled() and page.locator('#techGrid .tech').count()==20
 page.evaluate('''()=>{
  S.gpu=200;renderResearch();renderOnlineGPU();
  news={def:NEWS.find(n=>n.type==='gpu'),expires:Date.now()+20000,lab:'openai'};
  advanceNews(Date.now(),false);
 }''')
 assert page.evaluate("!!news && S.gpu===200 && $('#onlineGpuInfo').textContent.includes('未解锁')")
 online.click()
 assert page.evaluate('S.gpu===0 && S.tech.onlineGpu===1 && S.localGpuMs<2000') and online.is_disabled()
 page.evaluate('''()=>{
  S.cards[STARTER.id][0]=20;invalidate();
  const rate=onlineGpuBase(computeYield(),0);
  if (rate!==.1) throw Error('Expected positive GPU income');
  S.localGpuMs=58500;S.localGpuCredit=1-rate*.025;
 }''')
 page.wait_for_function('S.gpu===1 && S.localGpuMs<3000')
 assert page.locator('#gpuIncome').is_visible() and page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.evaluate('S.gpu=1199;renderResearch()');assert auto.is_disabled()
 page.evaluate('S.gpu=1200;renderResearch()');auto.click()
 page.wait_for_function('!news && S.stats.news===1 && S.gpu===1')
 assert auto.is_disabled()
 page.evaluate('''()=>{
  news={def:NEWS.find(n=>n.type==='gpu'),expires:Date.now()-1,lab:'openai'};
  advanceNews(Date.now(),false);saveLocal();
 }''')
 assert page.evaluate('!news && S.stats.news===1 && S.gpu===1')
 page.wait_for_timeout(500);page.reload();page.click('#introGo');page.click('[data-view=research]')
 assert page.evaluate('S.tech.onlineGpu===1 && S.tech.autoNews===1 && S.gpu===1')
 assert online.is_disabled() and auto.is_disabled()
 page.close();print('GPU research, local timer, automatic hotspots and reload passed')

def run(b,release=False):
 page=b.new_page(viewport={'width':1540,'height':1230});page.set_default_timeout(5500)
 errs=[]
 def err(e):
  print('ERROR',e.stack[:480]);errs.append(e)
 page.on('pageerror',err)
 page.on('requestfailed',lambda req:print('failed',req.url[:100]) if not req.url.endswith('.mp4') else None)
 page.goto((root/('index.html' if release else 'qa.html')).as_uri());page.click('#introGo');page.click('#pullBtn');page.wait_for_timeout(450)
 page.locator('.results .card img').first.evaluate('i=>i.decode()')
 print('Release' if release else 'QA',page.locator('.results .nm').all_inner_texts())
 if not release:
  show(page,'cards',page.evaluate('''MODELS_BY_TIER.map(x=>[x[0].id,0])'''),4,246)
  show(page,'variants',[[m,v] for m in ['rm-gpt63astra','claude3opus','rm-deepseekv41flash1214'] for v in range(5)],5,267)
  show(page,'small',[[m,v] for m in ['rm-gpt62cyber','rm-gpt63astra','rm-anthropicmodel7'] for v in range(5)],5,104)
  if '--proof' in sys.argv:return
 for v in ['research','models','dex','bench','feats','prefs']:
  page.click('[data-view='+v+']');page.wait_for_timeout(100);print(v,page.locator('#view-'+v).inner_text()[:35]);
  if v=='models':
   page.locator('.vault .card img').first.evaluate('i=>i.decode()');page.locator('.vault button.card[data-model="rm-adaline"]').click()
   page.locator('.detail .card .art img').first.evaluate('i=>i.decode()')
   page.click('[data-variant-face]')
   for i in range(5):
    page.click(f'.edition-loupe [data-finish="{i}"]')
    page.locator(f'.edition-loupe .v{i} img').evaluate('i=>i.decode()')
    assert page.locator('.edition-loupe .glints').evaluate("el=>getComputedStyle(el).animationName!=='none'")
   page.emulate_media(reduced_motion='reduce')
   assert page.locator('.edition-loupe .glints').evaluate("el=>getComputedStyle(el).animationName==='none'")
   page.emulate_media(reduced_motion='no-preference');page.keyboard.press('Escape');page.click('.modal-h .x-btn')
 page.click('[data-number-format=scientific]');page.wait_for_timeout(400)
 page.reload();page.click('#introGo');page.click('[data-view=models]');page.locator('.vault .card img').first.evaluate('i=>i.decode()')
 if not release:
  assert page.evaluate("S.stats.pulls>0 && S.set.numberFormat==='scientific'")
  assert page.evaluate('''()=>{
   const map=Object.entries(REPLACED_CARDS), score=id=>MODEL_BY_ID[id].a[0];
   return MODELS.length===846 && MODELS_BY_TIER[MR_TIER].length===66 && MODELS.filter(m=>m.a).length===780 && MODELS.filter(m=>m.a).every(m=>m.a.length===5) && MODEL_BY_ID.wonderfull.idx===141
    && MODELS.slice(666).every((m,i)=>m.idx===667+i && m.a && MODELS_BY_TIER[m.t].includes(m)) && STARTER.id==='rm-adaline' && STARTER.t===0
    && map.length===33 && new Set(Object.values(REPLACED_CARDS)).size===map.length
    && map.every(([old,id])=>!MODEL_BY_ID[old] && MODEL_BY_ID[id]?.a)
    && !MODELS.some(m=>/Claude *Code|Manus|GitHub *Copilot|Sakana Fugu|Grok Build|^ChatGPT$/i.test(m.n))
    && score('sol61')===9 && score('k31pro')===9 && score('k31hs')===score('k31pro')
    && ['fable5','fable51','fable52'].map(score).join()==='8,9,10'
    && ['dsv4pro','dsv4pro0813'].map(score).join()==='6,7'
    && ['dsv4flash','dsv4flash0731','dsv41flash','dsv41f','rm-deepseekv41flash1214'].map(score).join()==='5,6,7,8,9'
    && [['rm-seedance26',642,10,'bytedance'],['rm-happywan',643,9,'qwen']].every(([id,idx,a,lab])=>{
      const m=MODEL_BY_ID[id];return m.idx===idx && score(id)===a && m.lab===lab && m.s==='mm' && MODELS_BY_TIER[m.t].includes(m);
    })
    && score('rm-gpt35turbo')<score('rm-gpt4turbo') && score('rm-gpt4turbo')<score('gpt4o')
    && score('gpt4o')<score('gpt5') && score('rm-gemini10ultra')<score('gemini25pro') && score('rm-claude21')<score('sonnet35');
  }''')
  assert page.evaluate('''()=>{
   const old=defaultState(), map=Object.entries(REPLACED_CARDS);
   old.cards={};old.train={};old.sig='claudecode';old.rare=[{id:'claudecode',v:4}];old.upLab='manus';old.log=[{id:'eliza',v:3,n:2}];
   for(const [id] of map){old.cards[id]=[1,2,3,4,5];old.train[id]=7}
   const load=s=>parseSave(JSON.stringify(s)), migrated=load(load(old));
   old.cards.sonnet3510=[2,3,4,5,6];old.train.sonnet3510=9;
   const mixed=load(load(old));
   return Object.keys(migrated.cards).length===map.length && migrated.sig==='sonnet3510' && migrated.upLab===DEFAULT_UP_LAB
    && migrated.log[0].id==='mcp43' && migrated.log[0].v===3 && migrated.log[0].n===2
    && migrated.rare[0].id==='sonnet3510' && migrated.rare[0].v===4
    && map.every(([prev,id])=>!(prev in migrated.cards) && !(prev in migrated.train)
     && migrated.cards[id].join()==='1,2,3,4,5' && migrated.train[id]===7)
    && mixed.cards.sonnet3510.join()==='3,5,7,9,11' && mixed.train.sonnet3510===9;
  }''')
  print('Model-only roster, ratings and 33 save migrations passed')
  assert page.evaluate('''()=>{
   const values=[0,0.0000001,1.25,1000,25000,100000,999999,999999.99,1e6,-999999,-1e6,1e9];
   const expected=['0','0.0000001','1.25','1,000','25,000','100,000','999,999','999,999','1e6','-999,999','-1e6','1e9'];
   return values.every((n,i)=>fmt(n)===expected[i] && formatGpuBalance(n)===expected[i])
    && fmtMul(999999)==='999,999' && fmtProb(1/25000)==='1/25,000' && formatGpuBalance(1000001)==='1.000001e6';
  }''')
  print('Scientific notation threshold passed')
  print('packs',page.evaluate('''()=>{S.tokens=1e35;const rng=Math.random;try{Math.random=()=>1-Number.EPSILON;return PACKS.map(p=>{let hit=settlePull(p).res[0]; if(p.hiddenModel || p.hiddenChance || !MODEL_BY_ID[hit.id]) throw Error(hit.id);return hit.id})}finally{Math.random=rng}}'''))
  page.evaluate('''()=>{S.set.fx=true;S.set.rareSfx=false;S.set.sfx=false}''')
  page.evaluate((root/'checks.js').read_text('utf8'))
  print('Fixed tickets, single and counted pulls, pity, migration, combat and production passed')
  page.evaluate("S.cards['rm-gpt63astra']=[1,1,1,1,1];invalidate();openDetail('rm-gpt63astra',0)")
  assert page.locator('.detail .rt-peak b').inner_text()=='11' and page.locator('.detail .pips i').count()==40
  page.locator('.detail .card img').first.evaluate('i=>i.decode()');page.wait_for_timeout(350)
  page.locator('.detail').screenshot(path=root/'xr-detail.png',animations='disabled');page.click('.modal-h .x-btn')
  mids=page.evaluate('MODELS_BY_TIER.map(x=>x[0].id)');mids[6:]=['rm-deepseekv41flash1214','gpt35','r1','rm-gpt63astra','rm-gpt62cyber']
  for mid,v in list(zip(mids,[0]*11))+[('rm-gpt63astra',4),('leak',3)]:
   expected=page.evaluate('''id=>id==='leak'?'weight-leak':['signal','echo','transit','syzygy','ascend','rift','crossing','tide','corona','eclipse','seal'][MODEL_BY_ID[id].t]''',mid)
   page.evaluate('''([id,v])=>{const m=modelOrLeak(id);showCine({id,leak:id==='leak',t:m.t,v,n:1},document.querySelector('#introGo'))}''',[mid,v])
   assert page.locator('#cine').get_attribute('data-scene')==expected,mid
   page.locator('#cine.open .card .art img').first.evaluate('i=>i.decode()')
   assert page.locator('#cine').evaluate("e=>e.hasAttribute('data-ultra')")==bool(v==4)
   page.locator('.rev-world img').evaluate('i=>i.decode()')
   if expected=='seal':assert '概率' not in page.locator('#cineSub').inner_text()
   page.evaluate('closeCine()');page.wait_for_timeout(340)
  print('Rating and 13 cine scenes passed')
  check_layout(page)
 page.set_viewport_size({'width':390,'height':844});page.click('[data-view=models]');page.locator('.vault button.card[data-model="rm-adaline"]').click();page.click('[data-variant-face]');page.click('.edition-loupe [data-finish="4"]')
 assert page.locator('.edition-loupe').evaluate('e=>e.scrollWidth<=e.clientWidth && e.scrollHeight<=e.clientHeight')
 page.keyboard.press('Escape');page.click('.modal-h .x-btn');page.click('[data-view=pull]');page.click('#pullBtn');page.wait_for_timeout(600)
 page.locator('.results .card img').first.evaluate('i=>i.decode()')
 print('mobile',page.evaluate('[innerWidth,document.documentElement.scrollWidth]'))
 assert page.evaluate('innerWidth>=document.documentElement.scrollWidth')
 if release:
  page.set_viewport_size({'width':1440,'height':850});page.goto((root/'preview.html').as_uri());page.wait_for_timeout(360)
  assert page.locator('#prints .t-EX').count()==5 and page.locator('#rating .rt-peak b').inner_text()=='11'
  page.screenshot(path=root/'gallery.png',full_page=True);page.click('#prints .v4');page.wait_for_timeout(240);page.screenshot(path=root/'zoom.png');page.keyboard.press('Escape')
  for i,effect in enumerate(('mint','mind','heat','glass','quill')):
   page.select_option('#finish',str(i));page.click('#watch')
   assert page.locator(f'#cine.open[data-scene="eclipse"][data-finish="{i}"] .imprint-{effect}').first.evaluate("el=>getComputedStyle(el).animationName.startsWith('imprint-')")
   assert page.locator('#cineCard .die').evaluate("(el,i)=>getComputedStyle(el).backgroundImage.includes('foil/'+i+'.webp')",i)
   page.keyboard.press('Escape')
  for tab in page.locator('#gallery nav button').all():
   tab.click();assert page.locator('#prints .tier').first.inner_text()==tab.inner_text()
  for tier,mid,axis in [('EX','rm-gpt63astra','能力'),('SP','r1','影响力'),('OR','gpt35','调用量'),('XR','transformer','开创性'),('UR','neon','体感')]:
   page.get_by_role('button',name=tier,exact=True).click();page.select_option('#printList',mid)
   assert page.locator('#rating .rt-peak').get_attribute('aria-label')==axis+' 11 分，单项极限'
   assert page.locator('#rating .pips i').count()==40
  for tier,mid,total in [('XR','fable52',38),('LR','rm-seedance26',35),('UR','rm-happywan',34)]:
   page.get_by_role('button',name=tier,exact=True).click();page.select_option('#printList',mid)
   assert page.locator('#rating .rt-peak').count()==0 and page.locator('#rating .pips i.on').count()==total
  page.get_by_role('button',name='XR',exact=True).click();page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(250)
  assert page.evaluate('innerWidth>=document.documentElement.scrollWidth');page.screenshot(path=root/'phone.png',full_page=True)
  page.emulate_media(reduced_motion='reduce');page.select_option('#finish','4');page.click('#watch')
  assert page.locator('#cine[data-static][data-ultra].open').count()==1
  for item in ['#cineCard .card','#bangContinue']:
   assert page.locator(item).evaluate('e=>{const b=e.getBoundingClientRect();return b.top>=0 && b.left>=0 && b.right<=innerWidth && b.bottom<=innerHeight}')
  page.keyboard.press('Escape')
 print('errors',len(errs));page.close();assert not errs

with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 if '--release' not in sys.argv:check_gpu(b)
 run(b,'--release' in sys.argv);b.close()
if '--assets' in sys.argv:
 for folder,size in [('art',768),('compact',240),('thumb',96)]:
  for name,*_ in json.loads((root/'paint.json').read_text('utf8')):
   with Image.open(root/folder/(name+'.webp')) as im:
    im.load();assert im.size==(size,size)
  print(folder,'passed')
 for v in range(5):
  with Image.open(root/'foil'/f'{v}.webp') as im:
   im.load(); assert im.size==(768,768) and im.getpixel((384,365))[3]==0
 print('5 foil plates passed')

