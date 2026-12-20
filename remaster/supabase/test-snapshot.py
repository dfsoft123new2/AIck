"""Exercise the compiled online game offline with a mock backend; export real save fixtures."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,tempfile
html=Path('dist/online-pages/index.html').read_text('utf8')
fixture=('''async()=>{
 const user={id:'00000000-0000-4000-8000-000000000001',email:'local@example.invalid',email_confirmed_at:'2026-01-01'},session={user};
 const api=accountClient();api.auth.getUser=async()=>({data:{user}});api.auth.getSession=async()=>({data:{session}});api.auth.onAuthStateChange=()=>{};
 api.rpc=async(name,args)=>({data:({frontier_remaster_guard:{uid:user.id,locked:false},frontier_account:{session_id:user.id,revision:0,save:null},frontier_session:{level:0,orders:[]},leaderboard_totals:{pulls:0,progress:0},frontier_title_inventory:[],frontier_community_inbox:{pending:[]},frontier_world_event:{},frontier_personal_hotspot:{events:[]}})[name]??{}});
 await enterVerified(session,true);
 const start=cloudSaveSnapshot(S);settlePull(PACKS[0]);invalidate();return [start,cloudSaveSnapshot(S),playerDoc()];}''')
html=html.replace('}bootAccount();','}window.runFixture='+fixture+';bootAccount();')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 p=b.new_page(); errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def handle(r):
  if r.request.url=='http://localhost:4173/':return r.fulfill(content_type='text/html; charset=utf-8',body=html)
  return r.abort()
 p.route('**/*',handle);p.goto('http://localhost:4173/',wait_until='domcontentloaded');p.wait_for_timeout(300)
 result=p.evaluate('window.runFixture()')
 assert result[1]['stats']['pulls']>0
 Path(tempfile.gettempdir(),'rm-save-sample.json').write_text(json.dumps(result),'utf8')
 p.wait_for_timeout(300);assert not errors,errors
 print('OK: online boot, mock login, starter and first draw snapshots')
 b.close()
