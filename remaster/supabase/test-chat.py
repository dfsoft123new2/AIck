from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import tempfile
root=Path('dist/online-pages').resolve()
html=(root/'index.html').read_text('utf8')
setup=Path('remaster/supabase/test-snapshot.py').read_text('utf8').split("fixture=('''")[1].split(' const start=')[0]
setup+='''
 $('#intro').style.display='none';
 S.tech.onlineGpu=1; lastYield=1e29;caches.onlineGpu={mr:9};renderResearch();window.gpuLine=$('#gpuIncome').textContent;
 const peer='00000000-0000-4000-8000-000000000002';
 const msg={player_id:peer,name:'北辰实验室',id:'1',sent_at:new Date().toISOString(),body:'今天终于抽到这张了！',sig:'rm-adaline',sig_variant:0};
 const messages=[msg,{...msg,id:'2',player_id:user.id,name:'星河',body:'恭喜！看看卡面？'}];
 const rpc=api.rpc;window.actions=[];
 api.rpc=async(name,args)=>{
 if(name!=='frontier_community_chat')return rpc(name,args);
 const a=args.p_action;
 if(a!=='list'){
 actions.push(a);const social=a==='poke'?{kind:'poke',target:peer,name:msg.name}:a==='share_stats'?{kind:'stats',values:{tps:18000,power:240}}:{kind:'card',model:args.p_body,variant:args.p_mentions[0],count:1};
 messages.push({...msg,player_id:user.id,name:'星河',id:args.p_id,social});}
 return {data:messages};};
 showView('chat');}'''
html=html.replace('}bootAccount();','}window.runFixture='+setup+';bootAccount();')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w in [1100,360]:
  p=b.new_page(viewport={'width':w,'height':900},has_touch=True);p.set_default_timeout(3000)
  p.on('pageerror',lambda e: print('ERROR',e))
  def handle(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:4173':
    if u.path=='/':return r.fulfill(content_type='text/html; charset=utf-8',body=html)
    f=(root/u.path[1:]).resolve()
    if f.is_relative_to(root) and f.is_file():return r.fulfill(path=f)
   r.abort()
  p.route('**/*',handle);p.goto('http://localhost:4173/',wait_until='domcontentloaded');p.wait_for_timeout(300);p.evaluate('runFixture()');p.wait_for_timeout(180)
  print(p.evaluate('gpuLine'),p.locator('#chatStatus').text_content());assert p.evaluate('gpuLine').startswith('3.8 ')
  avatar=p.locator('.chat-avatar').first
  if w>400: avatar.dblclick()
  else: avatar.tap();avatar.tap()
  p.locator('.room-poke').wait_for();p.click('#roomShow');p.click('#roomSend');p.click('.room-print');p.keyboard.press('Escape');p.click('#roomShow');p.click('.room-tabs button:last-child');p.click('[value=tps]');p.click('[value=power]');p.click('#roomSend');p.locator('.room-report').wait_for()
  assert p.evaluate('actions')==['poke','share_card','share_stats']
  p.locator('#view-chat').screenshot(path=str(Path(tempfile.gettempdir(),f'room{w}.png')))
  assert p.evaluate('document.querySelector("#chatMessages").scrollWidth<=document.querySelector("#chatMessages").clientWidth')
  p.close()
 b.close()
