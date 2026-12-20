from pathlib import Path
import json,time,sys
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse,unquote
root=Path('dist/online-pages').resolve()
html=(root/'index.html').read_text('utf8')
fixture=Path('remaster/supabase/test-snapshot.py').read_text('utf8').split("fixture=('''")[1].split(' const start=')[0]+''' $('#intro').style.display='none';
 for(const m of MODELS) S.cards[m.id]=[1,1,1,1,1];invalidate();
 window.exercise=(i)=>{showView(i%2?'models':'dex');const rows=document.querySelectorAll(i%2?'#vault .card':'#dexLabGroups .dex-row'); const target=rows[[0,Math.floor(rows.length/2),rows.length-1][Math.floor(i/2)%3]];if(!target)throw Error('missing grid');target.scrollIntoView({behavior:'instant',block:'center'});window.checkFace=()=>{const sel=i%2?'.art':'.ic', rect=target.getBoundingClientRect(),visible=Array.from(rows).slice(Math.max(0,Array.prototype.indexOf.call(rows,target)-36),Array.prototype.indexOf.call(rows,target)+37).filter(el=>{const r=el.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight});return {i,y:rect.y,h:rect.height,scrollY,connected:target.isConnected,face:!!target.querySelector(sel),visible:visible.length,blank:visible.filter(el=>!el.querySelector(sel)).length,images:visible.flatMap(el=>Array.from(el.querySelectorAll('img'),im=>im.complete&&im.naturalWidth>0))}};window.recenter=()=>target.scrollIntoView({behavior:'instant',block:'center'});};}'''
html=html.replace('}bootAccount();','}window.runFixture='+fixture+';bootAccount();')
seconds=int(sys.argv[1]);out=Path('output')/('soak-'+str(seconds)+'.jsonl');out.parent.mkdir(exist_ok=True)
with sync_playwright() as pw,out.open('w',encoding='utf8') as log:
 b=pw.chromium.launch(channel='msedge',headless=True);p=b.new_page(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers='block');errors=[];p.on('pageerror',lambda e:errors.append(str(e)[:120]))
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc=='localhost:4173':
   if u.path=='/':return r.fulfill(content_type='text/html; charset=utf-8',body=html)
   f=(root/unquote(u.path[1:])).resolve()
   if f.is_relative_to(root) and f.is_file():return r.fulfill(path=f)
  r.abort()
 p.route('**/*',route);p.goto('http://localhost:4173/',wait_until='domcontentloaded',timeout=60000);p.wait_for_timeout(500);p.evaluate('runFixture()');c=p.context.new_cdp_session(p);c.send('Emulation.setCPUThrottlingRate',{'rate':4});start=time.monotonic();i=0;miss=0
 while True:
  p.evaluate('i=>exercise(i)',i);p.wait_for_timeout(1000);state=p.evaluate('checkFace()')
  if not state['face'] or state['blank'] or not all(state['images']) or not state['visible']:
   print('initial',state,flush=True);p.wait_for_timeout(700);state=p.evaluate('checkFace()');print('settled',state,flush=True)
   if state['y']>=800 or state['y']+state['h']<=0:
    p.evaluate('recenter()');p.wait_for_timeout(1000);state=p.evaluate('checkFace()');print('recenter',state,flush=True)
  miss+=int(not state['face'] or state['blank']>0 or not all(state['images']) or not state['visible']);elapsed=round(time.monotonic()-start,2)
  if i%6==5 or elapsed>=seconds or not i:
   c.send('HeapProfiler.collectGarbage');row=dict(seconds=elapsed,steps=i+1,heapMB=round(c.send('Runtime.getHeapUsage')['usedSize']/1048576,2),**c.send('Memory.getDOMCounters'),miss=miss,errors=errors[:3]);print(json.dumps(row),file=log,flush=True);print(row,flush=True)
  if elapsed>=seconds and i>=5:break
  i+=1;p.wait_for_timeout(9000 if seconds>=3600 else 150)
 b.close()
 if errors or miss:sys.exit(1)
