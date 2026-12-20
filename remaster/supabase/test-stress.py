from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
root=Path('dist/online-pages').resolve()
html=(root/'index.html').read_text('utf8')
assert 'frontier-pull-remaster-save-v2' not in html and 'worldFeedAt' in html
fixture=Path('remaster/supabase/test-snapshot.py').read_text('utf8').split("fixture=('''")[1].split(' const start=')[0]+''' $('#intro').style.display='none';
 window.stress=async()=>{
 S.tokens=1e18;let n=0,a=performance.now();for(let j=0;j<100000;j++){n+=settlePull(PACKS[0],false,null).res.length;}
 const ms=performance.now()-a;
 for(const m of MODELS)S.cards[m.id]=[1,1,1,1,1];invalidate();
 const refresh={};
 for(const [name,render] of Object.entries({pull:renderPull,research:renderResearch,feats:renderFeats})){
   showView(name);render();document.body.offsetWidth;
   const mutations=new MutationObserver(()=>{});mutations.observe(document.querySelector('#view-'+name),{childList:true,subtree:true});
   const start=performance.now();for(let j=0;j<30;j++){render();document.body.offsetWidth;}
   refresh[name]=[Math.round(performance.now()-start),mutations.takeRecords().length];mutations.disconnect();
 }
 const times=[],nodes=[];let bytes=0;
 for(let i=0;i<30;i++){
 const t=performance.now();showView(i%2?'models':'dex');bytes=JSON.stringify(cloudSaveSnapshot(S)).length;document.body.offsetWidth;times.push(performance.now()-t);nodes.push(document.querySelectorAll('*').length);await new Promise(requestAnimationFrame);}
 const wait=()=>new Promise(resolve=>setTimeout(resolve,250)), samples=[];
 for(const [view,selector,child] of [['models','#vault .card','.art'],['dex','#dexLabGroups .dex-row','.ic']]){
   showView(view);await wait();
   const cards=[...document.querySelectorAll(selector)];
   for(const i of [0,Math.floor(cards.length/2),cards.length-1,0]){
     cards[i].scrollIntoView({block:'center',behavior:'instant'});await wait();
     if(!cards[i].querySelector(child))throw Error(view+' missing '+i+' y='+cards[i].getBoundingClientRect().y+' scroll='+scrollY+' connected='+cards[i].isConnected+' view='+currentView);
     samples.push([document.querySelectorAll('*').length,document.querySelectorAll(selector+' '+child).length]);
   }
 }
 const search=$('#dexSearch');search.value='zzzznotamodel';filterDexTier();if(dexGrid.rows.some(r=>!r.el.hidden))throw Error('search');
 search.value='';filterDexTier();S.set.hideCompleteDex=true;filterDexTier();if(dexGrid.rows.some(r=>!r.el.hidden)||!$('#dexSeries .sic'))throw Error('hide');
 S.set.hideCompleteDex=false;filterDexTier();showView('models');await wait();
 const before=new Map([...document.querySelectorAll('#vault .card')].map(el=>[el.dataset.model,el]));
 const filterStart=performance.now();
 for(const v of ['0','2','3','4','1']){
   $('#vaultVariant').value=v;renderModels();document.body.offsetWidth;
   for(const el of document.querySelectorAll('#vault .card')){
     if(before.get(el.dataset.model)!==el || el.dataset.modelVariant!==v)throw Error('variant identity');
     if(el.querySelector('.art') && !el.classList.contains('v'+v))throw Error('stale face');
   }
 }
 const filterMs=Math.round(performance.now()-filterStart);
 $('#vaultVariant').value='1';renderModels();await wait();
 const first=$('#vault .card');first.scrollIntoView({behavior:'instant'});await wait();if(!first.querySelector('.art')||first.dataset.modelVariant!=='1')throw Error('variant');
 first.click();await wait();if(!$('.modal-back.open'))throw Error('detail');
 return {filterMs,refresh,samples,n,ms,models:MODELS.length,bytes,first:nodes.slice(0,2),last:nodes.slice(-2),p95:times.sort((a,b)=>a-b)[28],max:times[29]};};}'''
html=html.replace('}bootAccount();','}window.runFixture='+fixture+';bootAccount();')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w in [1280,360]:
  p=b.new_page(viewport={'width':w,'height':800});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:4173':
    if u.path=='/':return r.fulfill(content_type='text/html; charset=utf-8',body=html)
    f=(root/unquote(u.path[1:])).resolve()
    if f.is_relative_to(root) and f.is_file():return r.fulfill(path=f)
   r.abort()
  p.route('**/*',route);p.goto('http://localhost:4173/',wait_until='domcontentloaded');p.wait_for_timeout(300);p.evaluate('runFixture()');print(w,p.evaluate('stress()'),errors,flush=True);assert not errors;p.close()
 b.close()

