-- 私有资料与账号入口。所有游戏操作都从 auth.uid()/session_id 确定调用者。
create schema rm;
revoke all on schema rm from public,anon,authenticated;
create table rm.catalog(id text primary key,name text not null,lab text not null,tier int check(tier between 0 and 10),rarity text not null,base numeric not null check(base>0));
insert into rm.catalog select * from jsonb_to_recordset(@@catalog@@) as m(id text,name text,lab text,tier int,rarity text,base numeric);
create table rm.rules(tech jsonb,up jsonb,ach jsonb);
insert into rm.rules values (@@tech@@,@@up@@,@@ach@@);
create table rm.admins(uid uuid primary key references auth.users on delete cascade);
create table rm.accounts(
 uid uuid primary key references auth.users on delete cascade,sid uuid,session_start timestamptz,
 revision bigint not null default 0,save jsonb,saved_at timestamptz default now(),epoch text not null default '',
 lock_code uuid unique,lock_reason text,level int not null default 0 check(level between 0 and 3),auto_ban boolean not null default false,
 reason text,expires_at timestamptz,notice jsonb,seconds bigint not null default 0,heartbeat timestamptz,tab text,
 draw_status jsonb,packets boolean not null default true,gpu numeric,tokens numeric);
create table rm.audit(at timestamptz default now(),actor uuid default auth.uid(),target uuid,action text,detail jsonb);
create index on rm.audit(target,at desc);
create table rm.attempts(at timestamptz default now(),ip_hash text,op text,username text,proof text unique);
create index on rm.attempts(ip_hash,op,at);
create table rm.names(username text primary key,uid uuid unique not null references auth.users on delete cascade);
create function rm.register_name() returns trigger language plpgsql security definer set search_path='' as $$
declare n text:=new.raw_app_meta_data->>'frontier_username'; begin
 if tg_op='UPDATE' then
  if n is not distinct from (old.raw_app_meta_data->>'frontier_username') then return new; end if;
  if old.raw_app_meta_data->>'frontier_username' is not null then raise exception 'NAME_CHANGE_REQUIRES_REVIEW'; end if;
 end if;
 if n is null then return new; end if;
 if n !~ '^[a-z0-9_]{3,24}$' then raise exception 'INVALID_NAME'; end if;
 if exists(select from auth.users u where u.id<>new.id and lower(btrim(u.raw_app_meta_data->>'frontier_username'))=n) then raise exception 'USERNAME_TAKEN'; end if;
 insert into rm.names values(n,new.id) on conflict(username) do nothing;
 if not exists(select from rm.names where uid=new.id and username=n) then raise exception 'USERNAME_TAKEN'; end if;
 return new;
end $$;
drop trigger if exists rm_new_user on auth.users;
create trigger rm_new_user after insert or update of raw_app_meta_data on auth.users for each row execute function rm.register_name();
-- Never pick a winner for a disputed name or overwrite a binding.
with candidates as (
 select id,raw_app_meta_data->>'frontier_username' as name,
 count(*) over(partition by lower(btrim(raw_app_meta_data->>'frontier_username'))) as copies
 from auth.users where raw_app_meta_data->>'frontier_username' is not null
)
insert into rm.names(username,uid) select name,id from candidates
where copies=1 and name ~ '^[a-z0-9_]{3,24}$' on conflict do nothing;
create function public.remaster_entry_gate(p_action text,p_hash text,p_name text,p_proof text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb; begin
 if (p_action in ('attempt','register','login') and p_hash ~ '^[a-f0-9]{64}$' and p_name ~ '^[a-z0-9_]{3,24}$') is not true then return '{"ok":false}'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_hash,97));
 delete from rm.attempts where at<now()-interval '1 day';
 if (select count(*)>=case p_action when 'attempt' then 12 when 'register' then 3 else 30 end or (p_action='login' and count(*) filter(where username=p_name)>=8)
 from rm.attempts where ip_hash=p_hash and op=p_action and at>now()-case when p_action='register' then interval '1 hour' else interval '10 min' end) then return '{"ok":false,"code":"account_rate_limit"}'; end if;
 if p_action='register' and coalesce(p_proof,'') !~ '^[a-f0-9]{64}$' then return '{"ok":false}'; end if;
 insert into rm.attempts(ip_hash,op,username,proof) values(p_hash,p_action,p_name,case when p_action='register' then p_proof end) on conflict do nothing;
 if not found then return '{"ok":false}'; end if;
 if p_action='login' then
  select jsonb_build_object('ok',true,'uid',u.id,'identifier',u.email) into r from rm.names n join auth.users u on u.id=n.uid where username=p_name;
  return coalesce(r,'{"ok":false}');
 elsif p_action='register' and (exists(select from rm.names where username=p_name) or exists(select from auth.users where lower(btrim(raw_app_meta_data->>'frontier_username'))=p_name)) then return '{"ok":false,"code":"username_taken"}'; end if;
 return '{"ok":true}';
end $$;
create function rm.identity() returns uuid language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid(); begin
 if not exists(select from auth.sessions s join auth.users u on s.user_id=u.id where s.user_id=me and s.id=(auth.jwt()->>'session_id')::uuid and not coalesce(u.is_anonymous,false) and u.email_confirmed_at is not null) then raise exception 'FRONTIER_ACCOUNT_SESSION'; end if;
 return me;
end $$;
create function rm.actor(allow_ban boolean default false,admin_only boolean default false) returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.identity(); a rm.accounts; begin
 select * into a from rm.accounts where uid=me for update;
 if not found or a.sid is distinct from (auth.jwt()->>'session_id')::uuid then raise exception 'FRONTIER_ACCOUNT_REPLACED'; end if;
 if a.lock_code is not null then raise exception 'FRONTIER_DEBUG_LOCK'; end if;
 if not allow_ban and a.level>=2 and (a.expires_at is null or a.expires_at>now()) then raise exception 'FRONTIER_AUTO_BAN'; end if;
 if admin_only and not exists(select from rm.admins where uid=me) then raise exception 'ADMIN_ONLY' using errcode='42501'; end if;
 return me;
end $$;
create function public.frontier_remaster_guard(p_reason text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.identity(); code uuid; begin
 if p_reason is not null then
  if p_reason not in ('desktop','eruda','vconsole') then raise exception 'INVALID_REPORT'; end if;
  insert into rm.accounts(uid) values(me) on conflict do nothing;
  update rm.accounts set lock_code=gen_random_uuid(),lock_reason=p_reason,heartbeat=null where uid=me and lock_code is null;
  if found then insert into rm.audit(target,action,detail) values(me,'debug_lock',jsonb_build_object('reason',p_reason)); end if;
 end if;
 select lock_code into code from rm.accounts where uid=me;
 return jsonb_build_object('uid',me,'locked',code is not null,'code',code);
end $$;
create function public.frontier_remaster_unlock(p_code uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(false,true); victim uuid; begin
 update rm.accounts set lock_code=null,lock_reason=null,revision=revision+1,heartbeat=null where lock_code=p_code and uid<>me returning uid into victim;
 if not found then return false; end if;
 insert into rm.audit(target,action,detail) values(victim,'debug_unlock',jsonb_build_object('code',p_code)); return true;
end $$;
-- 严格大于；不将客户端提供的在线时长作为证据。
create function rm.excess(gpu numeric,tps numeric,pulls numeric,seconds bigint,stage numeric) returns text language sql immutable set search_path='' as $$
 select case when gpu>500000 then 'GPU 余额超过 50 万' when tps>1e40 then '基础秒产超过 1 正' when pulls>10000000000 then '抽卡超过 100 亿' when seconds>1000000 then '累计在线超过 100 万秒' when stage>150 then '评测超过 150 关' end
$$;
create function rm.suspend(target_id uuid,why text) returns boolean language plpgsql set search_path='' as $$
begin
 if why is null then return false; end if;
 update rm.accounts set level=2,auto_ban=true,reason=why,expires_at=null,heartbeat=null,revision=revision+1 where uid=target_id and level<3 and not auto_ban;
 if found then insert into rm.audit(target,action,detail) values(target_id,'auto_ban',jsonb_build_object('level',2,'reason',why)); end if;
 return true;
end $$;

