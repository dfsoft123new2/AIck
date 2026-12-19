import {transform} from 'esbuild';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const ts=await readFile(new URL('./functions/frontier-entry/index.ts',import.meta.url),'utf8');
const {code}=await transform(ts,{loader:'ts',format:'esm'});
const {frontierEntry}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const cfg={SUPABASE_URL:'https://demo.invalid',SUPABASE_SECRET_KEYS:'{"default":"admin"}',SUPABASE_PUBLISHABLE_KEYS:'{"default":"pub"}'};
let permit={ok:true}, creations=0;
const user={id:'example',is_anonymous:false,email_confirmed_at:'2026-01-01',app_metadata:{frontier_username:'alpha'}};
const send=async(url,opts)=>{
  const path=new URL(url).pathname;
  assert.equal(new URL(url).origin,cfg.SUPABASE_URL);
  const data=JSON.parse(opts.body);
  if(path.endsWith('/remaster_entry_gate')) {
    assert.equal(opts.headers.apikey,'admin');
    assert.match(data.p_hash,/^[a-f0-9]{64}$/);
    if(data.p_action==='attempt') return Response.json({ok:true});
    if(data.p_action==='login') return Response.json({ok:true,identifier:'alias@frontier-login.invalid',uid:user.id});
    assert.match(data.p_proof,/^[a-f0-9]{64}$/);
    return Response.json(permit);
  }
  if(path.endsWith('/admin/users')) {
    assert.equal(opts.headers.apikey,'admin');
    assert.equal(data.app_metadata.frontier_username,'alpha');
    creations++; return Response.json(user);
  }
  assert.equal(path,'/auth/v1/token'); assert.equal(opts.headers.apikey,'pub');
  return Response.json({access_token:'example-a',refresh_token:'example-b',user});
};
const post=async(change={},config=cfg)=>{
  const handler=frontierEntry(k=>config[k],send);
  const req=new Request(cfg.SUPABASE_URL,{method:'POST',headers:{'Content-Type':'application/json','cf-connecting-ip':'192.0.2.1'},body:JSON.stringify({action:'register',username:'alpha',password:'demo-pass',...change})});
  return (await handler(req)).json();
};
assert.equal((await post({username:'a@b'})).code,'invalid_username');
assert.equal((await post({password:'abc'})).code,'weak_password');
for(const code of ['username_taken','account_rate_limit']) {
  permit={code};assert.equal((await post()).code,code);
}
assert.equal(creations,0);
permit={ok:true};
assert.equal((await post()).uid,user.id);
assert.equal((await post({action:'login'})).uid,user.id);
assert.equal(creations,1);
console.log('OK: isolated Edge registration/login and rejection cases');
const logged=[];
const oldError=console.error;
try {
  console.error=msg=>logged.push(msg);
  assert.equal((await post({},{...cfg,SUPABASE_SECRET_KEYS:'broken'})).stage,'CONFIG_ADMIN');
  assert.equal((await post({action:'login'},{...cfg,SUPABASE_SECRET_KEYS:'broken',SUPABASE_SERVICE_ROLE_KEY:'admin'})).uid,user.id);
  const handler=frontierEntry(k=>cfg[k],async()=>Response.json({code:'42501',message:'private detail'},{status:403}));
  const res=await handler(new Request(cfg.SUPABASE_URL,{method:'POST',headers:{'Content-Type':'application/json','cf-connecting-ip':'192.0.2.1'},body:JSON.stringify({action:'register',username:'alpha',password:'demo-pass'})}));
  assert.equal(res.status,503);assert.equal((await res.json()).stage,'GATE_ATTEMPT');
  assert.match(logged.at(-1),/GATE_ATTEMPT status=403 reason=42501/);
  assert.doesNotMatch(logged.join(' '),/private detail|demo-pass|192\.0\.2\.1|alpha/);
} finally { console.error=oldError; }
console.log('OK: config fallback, RPC error diagnostics and log redaction');
