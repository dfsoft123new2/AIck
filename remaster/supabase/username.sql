-- 重置版专用 Supabase 项目。与游戏存档表独立，不修改已有账号或存档。
begin;
create schema if not exists remaster_entry;
revoke all on schema remaster_entry from public, anon, authenticated;
create table if not exists remaster_entry.names (
  uid uuid primary key references auth.users(id) on delete cascade,
  username text collate "C" not null unique check (username ~ '^[a-z0-9_]{3,24}$')
);
create table if not exists remaster_entry.buckets (
  bucket text primary key, until_at timestamptz not null, hits integer not null
);
create index if not exists entry_expiry on remaster_entry.buckets(until_at);
alter table remaster_entry.names enable row level security;
alter table remaster_entry.buckets enable row level security;
revoke all on all tables in schema remaster_entry from public, anon, authenticated;

-- Only server-managed app_metadata can bind a name. A duplicate rolls back the Auth write.
create or replace function remaster_entry.bind_name() returns trigger
language plpgsql security definer set search_path='' as $$
declare n text := lower(new.raw_app_meta_data->>'frontier_username');
begin
  if n is not null then
    insert into remaster_entry.names(uid,username) values(new.id,n)
    on conflict (uid) do update set username=excluded.username;
  end if;
  return new;
end $$;
revoke all on function remaster_entry.bind_name() from public,anon,authenticated;
drop trigger if exists remaster_bind_name on auth.users;
create trigger remaster_bind_name after insert or update of raw_app_meta_data on auth.users
for each row execute function remaster_entry.bind_name();
insert into remaster_entry.names(uid,username)
select id,lower(raw_app_meta_data->>'frontier_username') from auth.users
where lower(raw_app_meta_data->>'frontier_username') collate "C" ~ '^[a-z0-9_]{3,24}$'
on conflict (uid) do nothing;

-- Fixed windows begin on first use. One atomic upsert per key across Edge isolates.
create or replace function remaster_entry.take(k text, cap int, ttl interval) returns boolean
language plpgsql set search_path='' as $$
declare allowed boolean;
begin
  insert into remaster_entry.buckets as b values(k,now()+ttl,1)
  on conflict (bucket) do update set
    hits=case when b.until_at<=now() then 1 else b.hits+1 end,
    until_at=case when b.until_at<=now() then now()+ttl else b.until_at end
    where b.until_at<=now() or b.hits<cap returning true into allowed;
  return coalesce(allowed,false);
end $$;
revoke all on function remaster_entry.take(text,int,interval) from public,anon,authenticated;

create or replace function public.remaster_entry_gate(p_action text,p_hash text,p_name text,p_proof text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare found_uid uuid; identifier text;
begin
  if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_name is null or p_name collate "C" !~ '^[a-z0-9_]{3,24}$' then
    raise invalid_parameter_value;
  end if;
  if random()<0.04 then
    delete from remaster_entry.buckets where bucket in
      (select bucket from remaster_entry.buckets where until_at<=now() order by until_at limit 500) and until_at<=now();
  end if;
  if p_action='attempt' then
    return jsonb_build_object('ok',remaster_entry.take('attempt:'||p_hash,12,interval '10 minutes'));
  elsif p_action='register' then
    if p_proof is null or p_proof !~ '^[a-f0-9]{64}$' then raise invalid_parameter_value; end if;
    if not remaster_entry.take('proof:'||p_proof,1,interval '10 minutes') then return '{"code":"captcha_failed"}'::jsonb; end if;
    if not remaster_entry.take('reg:'||p_hash,3,interval '1 hour') then return '{"code":"account_rate_limit"}'::jsonb; end if;
  elsif p_action='login' then
    if not remaster_entry.take('login:'||p_hash,30,interval '10 minutes') or
       not remaster_entry.take('pair:'||p_hash||':'||p_name,8,interval '10 minutes') then
      return '{"code":"account_rate_limit"}'::jsonb;
    end if;
  else raise invalid_parameter_value;
  end if;
  select n.uid,u.email into found_uid,identifier from remaster_entry.names n join auth.users u on u.id=n.uid
    where n.username=p_name;
  if p_action='register' then
    if found_uid is not null then return '{"code":"username_taken"}'::jsonb; end if;
    return '{"ok":true}'::jsonb;
  end if;
  return jsonb_build_object('ok',true,'uid',found_uid,'identifier',identifier);
end $$;
revoke all on function public.remaster_entry_gate(text,text,text,text) from public,anon,authenticated;
grant execute on function public.remaster_entry_gate(text,text,text,text) to service_role;
notify pgrst,'reload schema';
commit;