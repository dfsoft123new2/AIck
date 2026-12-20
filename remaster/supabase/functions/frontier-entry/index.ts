// Supabase Edge Function. Never forward a caller-supplied Authorization header to the admin API.
const headers = {
  'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Access-Control-Allow-Headers':'apikey, authorization, content-type, x-client-info', 'Cache-Control':'no-store',
};
const reply = (data:unknown,status=200) => Response.json(data,{status,headers});
const fail = (code:string,status=400) => reply({code},status);
const encoder = new TextEncoder();
async function digest(value:string) {
  const bytes = await crypto.subtle.digest('SHA-256',encoder.encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function input(req:Request) {
  if (!req.body || req.headers.get('content-type')?.split(';')[0].trim()!=='application/json') return null;
  const reader=req.body.getReader(), decoder=new TextDecoder();
  let size=0, text='';
  for (;;) {
    const {value,done}=await reader.read();
    if (done) { try { return JSON.parse(text+decoder.decode()); } catch { return null; } }
    size+=value.byteLength;
    if (size>4096) { await reader.cancel(); return null; }
    text+=decoder.decode(value,{stream:true});
  }
}
export function frontierEntry(env:(key:string)=>string|undefined, send:typeof fetch=fetch) {
  const key=(name:string,legacy:string)=>{
    // Do not fail on cold start if a key map is missing or malformed.
    try {
      const value=JSON.parse(env(name)||'{}')?.default;
      if(typeof value==='string' && value.trim()) return value.trim();
    } catch { /* Older projects provide only the individual variables. */ }
    return env(legacy)?.trim();
  };
  // Log only controlled stage names, HTTP status and short upstream error codes.
  const unavailable=(stage:string,status=0,detail:unknown=null,code='username_unavailable')=>{
    const reason=typeof detail==='string' && /^[a-zA-Z0-9_]{1,36}$/.test(detail)?detail:'unknown';
    console.error(`[frontier-entry] ${stage} status=${status} reason=${reason}`);
    return reply({code,stage},503);
  };
  const url=env('SUPABASE_URL'), admin=key('SUPABASE_SECRET_KEYS','SUPABASE_SERVICE_ROLE_KEY');
  const pub=key('SUPABASE_PUBLISHABLE_KEYS','SUPABASE_ANON_KEY');
  async function api(path:string,k:string,body:unknown) {
    const res=await send(new URL(path,url),{method:'POST',signal:AbortSignal.timeout(7500),
      headers:{apikey:k,'Content-Type':'application/json',...(k.startsWith('eyJ')?{Authorization:'Bearer '+k}:{})},
      body:JSON.stringify(body)});
    return {ok:res.ok,status:res.status,data:await res.json().catch(()=>null)};
  }
  return async (req:Request) => {
    if (req.method==='OPTIONS') return new Response(null,{status:204,headers});
    if (!url || !admin || !pub) return unavailable(!url?'CONFIG_URL':!admin?'CONFIG_ADMIN':'CONFIG_PUBLIC');
    if (req.method!=='POST') return fail('invalid_request',405);
    let created=false, stage='INPUT';
    try {
      const {action,username,password}=await input(req)||{};
      if (action!=='login' && action!=='register') return fail('invalid_request');
      if (typeof username!=='string' || !/^[a-z0-9_]{3,24}$/.test(username)) return fail('invalid_username');
      const register=action==='register';
      if (typeof password!=='string'|| !password || password.length>256 ||
          (register && (password.length<8 || !password.trim() || encoder.encode(password).length>72))) return fail('weak_password');
      // Hosted Supabase gateway only. No fallback to an IP supplied in the JSON or by the browser.
      const ip=req.headers.get('cf-connecting-ip');
      if (!ip || !/^[a-f0-9:.]{2,45}$/i.test(ip)) return unavailable('IP_HEADER',0,null,'entry_ip');
      const hash=await digest('remaster-ip:'+admin+':'+ip);
      const gate=async (step:string,proof:string|null=null)=>{
        stage='GATE_'+step.toUpperCase();
        const result=await api('/rest/v1/rpc/remaster_entry_gate',admin,{p_action:step,p_hash:hash,p_name:username,p_proof:proof});
        if (!result.ok || !result.data) return {failure:unavailable(stage,result.status,result.data?.code)};
        return result.data;
      };
      let identifier:string, uid:string;
      if (register) {
        const attempt=await gate('attempt');
        if (attempt.failure) return attempt.failure;
        if (attempt.ok!==true) return fail('account_rate_limit',429);
        // Unique server-side request ID for the existing gate RPC.
        const permit=await gate('register',await digest(crypto.randomUUID()));
        if (permit.failure) return permit.failure;
        if (permit.ok!==true) return fail(permit.code||'username_unavailable',permit.code==='account_rate_limit'?429:400);
        // Private, non-deliverable Auth identifier. Not a user-supplied or verified mailbox.
        identifier=crypto.randomUUID()+'@frontier-login.invalid';
        stage='AUTH_CREATE';
        const result=await api('/auth/v1/admin/users',admin,{email:identifier,email_confirm:true,password,app_metadata:{frontier_username:username}});
        if (result.status===429) return fail('account_rate_limit',429);
        if (!result.ok || !result.data) return result.data?.error_code==='weak_password'?fail('weak_password'):unavailable(stage,result.status,result.data?.error_code,'register_uncertain');
        uid=result.data.id;
        created=true;
        if (!uid || result.data.app_metadata?.frontier_username!==username) return unavailable(stage,result.status,result.data?.error_code,'register_uncertain');
      } else {
        const lookup=await gate('login');
        if (lookup.failure) return lookup.failure;
        if (lookup.code==='account_rate_limit') return fail('account_rate_limit',429);
        if (!lookup.ok || !lookup.identifier || !lookup.uid) return fail('invalid_credentials',401);
        identifier=lookup.identifier;
        uid=lookup.uid;
      }
      stage='AUTH_LOGIN';
      const result=await api('/auth/v1/token?grant_type=password',pub,{email:identifier,password});
      const {access_token,refresh_token,user}=result.data;
      if (result.ok && user?.id===uid && !user.is_anonymous && user.email_confirmed_at && access_token && refresh_token)
        return reply({uid,access_token,refresh_token});
      if (created) return unavailable(stage,result.status,result.data?.error_code,'registered_login_required');
      if (result.status===429) return fail('account_rate_limit',429);
      return result.status>=500?unavailable(stage,result.status,result.data?.error_code):fail('invalid_credentials',401);
    } catch (e) {
      return unavailable(stage,0,e instanceof DOMException && e.name==='TimeoutError'?'TIMEOUT':'REQUEST_FAILED',created?'registered_login_required':stage==='AUTH_CREATE'?'register_uncertain':'username_unavailable');
    }
  };
}
if (typeof Deno!=='undefined') Deno.serve(frontierEntry(name=>Deno.env.get(name)));