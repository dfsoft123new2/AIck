-- 管理员玩家详情增量更新
-- 在已有重置版数据库上单独执行，不修改旧 SQL。

create or replace function rm.admin_score_breakdown(a rm.accounts, s rm.scores default null)
returns jsonb
language plpgsql
stable
security definer
set search_path=''
as $$
declare
  dex numeric := coalesce(s.dex,(
    select count(*) from jsonb_each(coalesce(a.save->'cards','{}'::jsonb)) c
    cross join lateral jsonb_array_elements_text(c.value) v(n)
    where v.n::numeric > 0
  ));
  mr_variants numeric := (
    select count(*) from jsonb_each(coalesce(a.save->'cards','{}'::jsonb)) c
    join rm.catalog cat on cat.id=c.key and cat.tier=10
    cross join lateral jsonb_array_elements_text(c.value) v(n)
    where v.n::numeric > 0
  );
  stage numeric := coalesce(s.stage,(a.save->>'stage')::numeric,0);
  achievements numeric := coalesce(s.achievements,(
    select count(*) from jsonb_each(coalesce(a.save->'ach','{}'::jsonb))
    where value not in ('false','null','0')
  ));
  tps numeric := coalesce(s.tps,(a.save->>'baseTps')::numeric,0);
  lifetime numeric := coalesce(s.lifetime,(a.save->>'lifetime')::numeric,0);
  power numeric := coalesce(s.power,(a.save->>'basePower')::numeric,0);
  pulls numeric := coalesce(s.pulls,(a.save#>>'{stats,pulls}')::numeric,0);
  online_seconds numeric := greatest(0,coalesce(a.seconds,0));
  dex_part numeric := 0.1*dex;
  mr_variant_part numeric := mr_variants;
  progress_part numeric := 5*(stage+achievements);
  production_part numeric := 10*(log(greatest(1,tps))+log(greatest(1,lifetime)));
  power_part numeric := 20*log(greatest(1,power));
  pulls_part numeric := 50*log(greatest(1,pulls));
  online_part numeric := 100*log(greatest(1,online_seconds));
  total numeric;
begin
  total := round(dex_part+mr_variant_part+progress_part+production_part+power_part+pulls_part+online_part-100,2);
  return jsonb_build_object(
    'dex',dex,'stage',stage,'achievements',achievements,'tps',tps,
    'lifetime',lifetime,'power',power,'pulls',pulls,'online_seconds',online_seconds,
    'dex_part',round(dex_part,2),'mr_variants',mr_variants,'mr_variant_part',round(mr_variant_part,2),'progress_part',round(progress_part,2),
    'production_part',round(production_part,2),'power_part',round(power_part,2),
    'pulls_part',round(pulls_part,2),'online_part',round(online_part,2),
    'offset',-100,'total',total
  );
end $$;

create or replace function public.frontier_admin_player_detail(p_player uuid)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  a rm.accounts;
  s rm.scores;
begin
  perform rm.actor(false,true);
  select * into strict a from rm.accounts where uid=p_player;
  select * into s from rm.scores where player_id=p_player;
  return jsonb_build_object(
    'score',case when s.player_id is null then null else to_jsonb(s) end,
    'save',coalesce(a.save,'{}'::jsonb),
    'score_breakdown',rm.admin_score_breakdown(a,s),
    'lock_code',a.lock_code,
    'hold',case when a.level>0 then jsonb_build_object('level',a.level,'expires_at',a.expires_at,'reason',a.reason) end,
    'flags','[]'::jsonb,
    'online',jsonb_build_object('seconds',a.seconds,'last_seen',a.heartbeat),
    'pending',(select count(*) from rm.orders where uid=p_player and not acked),
    'audit',coalesce((select jsonb_agg(t) from (select at,action,detail from rm.audit where target=p_player order by at desc limit 30)t),'[]'::jsonb)
  );
end $$;

create or replace function rm.refresh_admin_score(p_player uuid)
returns void
language plpgsql
security definer
set search_path=''
as $$
declare
  a rm.accounts;
  s rm.scores;
  b jsonb;
begin
  select * into strict a from rm.accounts where uid=p_player;
  if a.save is null then return; end if;
  select * into s from rm.scores where player_id=p_player;
  b:=rm.admin_score_breakdown(a,s);
  insert into rm.scores(
    player_id,name,tps,dex,stage,pulls,power,achievements,lifetime,online_seconds,rating,top_cards,save_epoch,updated_at
  ) values(
    p_player,coalesce(s.name,'实验室'),(b->>'tps')::numeric,(b->>'dex')::int,(b->>'stage')::int,
    (b->>'pulls')::bigint,(b->>'power')::numeric,(b->>'achievements')::int,(b->>'lifetime')::numeric,
    (b->>'online_seconds')::bigint,(b->>'total')::numeric,coalesce(s.top_cards,'[]'::jsonb),a.epoch,now()
  ) on conflict(player_id) do update set
    tps=excluded.tps,dex=excluded.dex,stage=excluded.stage,pulls=excluded.pulls,power=excluded.power,
    achievements=excluded.achievements,lifetime=excluded.lifetime,online_seconds=excluded.online_seconds,
    rating=excluded.rating,save_epoch=excluded.save_epoch,updated_at=excluded.updated_at;
end $$;

create or replace function public.frontier_admin_set_attribute(
  p_player uuid,
  p_path text,
  p_value jsonb
) returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  me uuid:=rm.actor(false,true);
  a rm.accounts;
  parts text[]:=string_to_array(trim(p_path),'.');
  root text:=parts[1];
  n numeric;
  idx int;
begin
  select * into strict a from rm.accounts where uid=p_player for update;
  if a.save is null or trim(p_path)='' or array_length(parts,1) is null then raise exception 'INVALID_ATTRIBUTE'; end if;

  if root='seconds' then
    if jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_ATTRIBUTE'; end if;
    n:=p_value::numeric; if n<0 or n>1000000000000 or n<>trunc(n) then raise exception 'INVALID_ATTRIBUTE'; end if;
    update rm.accounts set seconds=n::bigint,revision=revision+1,saved_at=now() where uid=p_player;
  elsif root in ('gpu','tokens') then
    if array_length(parts,1)<>1 or jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_ATTRIBUTE'; end if;
    n:=p_value::numeric; if n<0 or n>1e300 then raise exception 'INVALID_ATTRIBUTE'; end if;
    if root='gpu' then update rm.accounts set gpu=n,save=jsonb_set(save,'{gpu}',p_value,true),revision=revision+1,saved_at=now() where uid=p_player;
    else update rm.accounts set tokens=n,save=jsonb_set(save,'{tokens}',p_value,true),revision=revision+1,saved_at=now() where uid=p_player; end if;
  elsif root in ('baseTps','basePower','lifetime','stage','rebirths','leaks','pack') then
    if array_length(parts,1)<>1 or jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_ATTRIBUTE'; end if;
    n:=p_value::numeric;
    if n<0 or (root in ('stage','rebirths','leaks','pack') and n<>trunc(n)) or root='stage' and n>150 or root in ('baseTps','lifetime') and n>1e300 or root='basePower' and n>1e300 then raise exception 'INVALID_ATTRIBUTE'; end if;
    update rm.accounts set save=jsonb_set(save,array[root],p_value,true),revision=revision+1,saved_at=now() where uid=p_player;
  elsif root='stats' and array_length(parts,1)=2 and parts[2] in ('pulls','news','spent') then
    if jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_ATTRIBUTE'; end if;
    n:=p_value::numeric; if n<0 or n<>trunc(n) or n>1e12 then raise exception 'INVALID_ATTRIBUTE'; end if;
    update rm.accounts set save=jsonb_set(save,array[root,parts[2]],p_value,true),revision=revision+1,saved_at=now() where uid=p_player;
  elsif root in ('tech','up','train') and array_length(parts,1)=2 then
    if jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_ATTRIBUTE'; end if;
    n:=p_value::numeric;
    if n<0 or n<>trunc(n) or (root='train' and n>650) then raise exception 'INVALID_ATTRIBUTE'; end if;
    if root='train' and not exists(select from rm.catalog where id=parts[2]) then raise exception 'UNKNOWN_MODEL'; end if;
    if root in ('tech','up') and not exists(select from rm.rules where (root='tech' and tech ? parts[2]) or (root='up' and up ? parts[2])) then raise exception 'UNKNOWN_UPGRADE'; end if;
    update rm.accounts set save=jsonb_set(save,array[root,parts[2]],p_value,true),revision=revision+1,saved_at=now() where uid=p_player;
  elsif root='cards' and array_length(parts,1)=3 then
    if not exists(select from rm.catalog where id=parts[2]) or parts[3] !~ '^[0-4]$' or jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_CARD_ATTRIBUTE'; end if;
    idx:=parts[3]::int; n:=p_value::numeric;
    if n<0 or n<>trunc(n) or n>1e12 then raise exception 'INVALID_CARD_ATTRIBUTE'; end if;
    update rm.accounts set save=jsonb_set(save,array[root,parts[2],parts[3]],p_value,true),revision=revision+1,saved_at=now() where uid=p_player;
  elsif root='ach' and array_length(parts,1)=2 then
    if not exists(select from rm.rules where ach ? parts[2]) or jsonb_typeof(p_value) not in ('boolean','number') then raise exception 'INVALID_ACHIEVEMENT'; end if;
    update rm.accounts set save=jsonb_set(save,array[root,parts[2]],p_value,true),revision=revision+1,saved_at=now() where uid=p_player;
  else
    raise exception 'ATTRIBUTE_NOT_ALLOWED';
  end if;
  perform rm.refresh_admin_score(p_player);
  insert into rm.audit(target,action,detail) values(p_player,'admin_attribute',jsonb_build_object('path',p_path,'value',p_value,'actor',me));
  return public.frontier_admin_player_detail(p_player);
end $$;

revoke all on function public.frontier_admin_player_detail(uuid) from public,anon;
grant execute on function public.frontier_admin_player_detail(uuid) to authenticated;
revoke all on function public.frontier_admin_set_attribute(uuid,text,jsonb) from public,anon;
grant execute on function public.frontier_admin_set_attribute(uuid,text,jsonb) to authenticated;
