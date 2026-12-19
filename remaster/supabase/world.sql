-- 管理操作及称号
create function public.frontier_session(p_action text default 'status',p_order uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(true); a rm.accounts; begin
 update rm.accounts set level=0,reason=null,expires_at=null where uid=me and expires_at<=now();
 select * into a from rm.accounts where uid=me;
 if p_action='reset' then
  if a.level=3 then raise exception 'FRONTIER_TIER3_BAN'; end if;
  if a.level<>2 or a.auto_ban then raise exception 'FRONTIER_AUTO_BAN'; end if;
  perform rm.reset_save(me); update rm.accounts set level=0,reason=null,expires_at=null where uid=me;
  insert into rm.audit(target,action) values(me,'self_reset');
 elsif p_action='ack' and a.level=0 then update rm.orders set acked=true where uid=me and id=p_order and consumed;
 elsif p_action='notice_ack' then update rm.accounts set notice=null where uid=me and notice->>'id'=p_order::text;
 end if;
 select * into a from rm.accounts where uid=me;
 return jsonb_build_object('level',least(2,a.level),'tier3',a.level=3,'auto_ban',a.auto_ban,'until',a.expires_at,'reason',a.reason,'notice',a.notice,'epoch',a.epoch,'revision',a.revision,'admin_id',(select uid from rm.admins order by (uid=me) desc,uid limit 1),'orders',coalesce((select jsonb_agg(t) from (select id,kind,amount,model,variant from rm.orders where uid=me and not acked and a.level=0 order by created limit 20)t),'[]'));
end $$;
create function rm.notice_body(id uuid,body text,lvl int) returns jsonb language sql set search_path='' as $$
 select jsonb_build_object('id',id,'body',left(body,500),'level',lvl,'at',now()) where length(trim(body))>0
$$;
create function public.frontier_admin(p_action text,p_args jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(false,true); who uuid:=(p_args->>'player_id')::uuid; q text:=coalesce(p_args->>'query',''); lvl int; mins int; k text:=p_args->>'kind'; begin
 if p_action='list' then return (select coalesce(jsonb_agg(t.data),'[]') from (
 select coalesce(to_jsonb(s),'{}')||jsonb_build_object('player_id',a.uid,'name',coalesce(s.name,n.username,'实验室'),'level',a.level,'expires_at',a.expires_at,'flags','[]'::jsonb,'lock_code',a.lock_code) data
 from rm.accounts a left join rm.scores s on a.uid=s.player_id left join rm.names n on n.uid=a.uid
 where (not coalesce((p_args->>'flagged')::boolean,false) or a.auto_ban or a.lock_code is not null) and (q='' or a.uid::text ilike '%'||q||'%' or s.name ilike '%'||q||'%' or n.username ilike '%'||q||'%')
 order by case when p_args->>'sort' in ('tps','power','rating','online_seconds','lifetime','stage','dex','achievements') then (to_jsonb(s)->>(p_args->>'sort'))::numeric else s.pulls end desc nulls last,a.uid limit 25 offset greatest(0,(p_args->>'offset')::int)) t); end if;
 if not exists(select from rm.accounts where uid=who) then raise exception 'UNKNOWN_PLAYER'; end if;
 if p_action='ban' then
  lvl:=(p_args->>'level')::int; mins:=(p_args->>'minutes')::int;
  if who=me or (lvl between 1 and 3 and mins between 0 and 525600) is not true then raise exception 'INVALID_BAN'; end if;
  update rm.accounts set level=lvl,expires_at=now()+make_interval(mins=>nullif(mins,0)),reason=left(p_args->>'reason',200),auto_ban=false,notice=rm.notice_body(gen_random_uuid(),p_args->>'notice',lvl),heartbeat=null where uid=who;
 elsif p_action='unban' then update rm.accounts set level=0,auto_ban=false,expires_at=null,reason=null where uid=who;
 elsif p_action='items' and k in ('gpu','tokens','card') then
  insert into rm.orders(uid,kind,amount,model,variant) values(who,k,rm.n(to_jsonb((p_args->>'amount')::numeric)),case when k='card' then p_args->>'model' end,case when k='card' then (p_args->>'variant')::int end);
 else raise exception 'INVALID_ACTION'; end if;
 insert into rm.audit(target,action,detail) values(who,p_action,p_args); return '{"ok":true}';
end $$;
create function public.frontier_admin_player(p_player uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform rm.actor(false,true); return (select jsonb_build_object('score',s,'lock_code',a.lock_code,'hold',case when a.level>0 then jsonb_build_object('level',a.level,'expires_at',a.expires_at,'reason',a.reason) end,'flags','[]'::jsonb,'online',jsonb_build_object('seconds',a.seconds,'last_seen',a.heartbeat),'pending',(select count(*) from rm.orders where uid=p_player and not acked),'audit',coalesce((select jsonb_agg(t) from (select at,action,detail from rm.audit where target=p_player order by at desc limit 30)t),'[]')) from rm.accounts a left join rm.scores s on a.uid=s.player_id where a.uid=p_player); end $$;
create function public.frontier_send_notice(p_player uuid,p_body text,p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin perform rm.actor(false,true); update rm.accounts set notice=rm.notice_body(p_id,p_body,0) where uid=p_player;
 if not found then raise exception 'UNKNOWN_PLAYER'; end if;
 insert into rm.audit(target,action,detail) values(p_player,'send_notice',jsonb_build_object('id',p_id)); return true; end $$;
create function public.frontier_send_private_gift(p_player uuid,p_body text,p_id uuid,p_kind text,p_amount bigint,p_model text default null,p_variant int default null) returns boolean language plpgsql security definer set search_path='' as $$
begin perform rm.actor(false,true);
 if p_amount<1 or p_kind not in ('tokens','gpu','card') or (p_kind='card' and (p_model is null or p_variant is null)) then raise exception 'INVALID_GIFT'; end if;
 insert into rm.orders(id,uid,kind,amount,model,variant) values(p_id,p_player,'gift_'||p_kind,p_amount,p_model,p_variant) on conflict do nothing;
 if found then
  if length(trim(p_body))>0 then perform public.frontier_send_notice(p_player,p_body,p_id); end if;
  insert into rm.audit(target,action,detail) values(p_player,'private_gift',jsonb_build_object('id',p_id,'kind',p_kind,'amount',p_amount));
 end if; return true; end $$;
create function public.frontier_grant_all_cards_v2(p_id uuid,p_amount bigint,p_all_variants boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(false,true); begin
 if p_amount not between 1 and 1000000000 then raise exception 'INVALID_AMOUNT'; end if;
 insert into rm.orders(id,uid,kind,amount,variant) values(p_id,me,'all_cards_v2',p_amount,case when not p_all_variants then 0 end) on conflict do nothing;
 if found then insert into rm.audit(target,action,detail) values(me,'grant_all_cards',jsonb_build_object('amount',p_amount)); end if; return true; end $$;
create function public.frontier_admin_card(p_claim boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
begin return jsonb_build_object('player_id',rm.actor(false,true),'owned',true); end $$;
create function public.frontier_admin_progress(p_player uuid,p_group text default null,p_key text default null,p_level int default null,p_revision bigint default null,p_reason text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare a rm.accounts; r rm.rules; cap numeric; begin
 perform rm.actor(false,true); select * into strict a from rm.accounts where uid=p_player for update; select * into r from rm.rules;
 if p_group is null then return jsonb_build_object('revision',a.revision,'tech',coalesce(a.save->'tech','{}'),'up',coalesce(a.save->'up','{}'),'train',coalesce(a.save->'train','{}'),'caps',jsonb_build_object('tech',r.tech,'up',r.up),'train_cap',650); end if;
 cap:=case when p_group='up' then (r.up->>p_key)::numeric when p_group='tech' then (r.tech->>p_key)::numeric when p_group='train' and exists(select from rm.catalog where id=p_key) then 650 end;
 if (p_level between 0 and cap and p_revision=a.revision and jsonb_typeof(a.save->p_group)='object') is not true then raise exception 'FRONTIER_ACCOUNT_CONFLICT'; end if;
 update rm.accounts set save=jsonb_set(save,array[p_group,p_key],to_jsonb(p_level)),revision=revision+1 where uid=p_player;
 insert into rm.audit(target,action,detail) values(p_player,'edit_progress',jsonb_build_object('group',p_group,'key',p_key,'level',p_level,'reason',p_reason)); return jsonb_build_object('revision',a.revision+1,'level',p_level); end $$;
create table rm.titles(uid uuid references rm.accounts on delete cascade,id uuid default gen_random_uuid() primary key,name text,color text,style text,mark text,suffix text,equipped boolean default false,unique(uid,name));
create unique index on rm.titles(uid) where equipped;
create function public.frontier_title_milestones(p_draws jsonb default null,p_peak_tps numeric default null,p_epoch text default null) returns int language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); s rm.scores; n int; begin
 select * into s from rm.scores where player_id=me and save_epoch=coalesce(p_epoch,'');
 insert into rm.titles(uid,name,color,style) select me,v.name,'#ffdb95','auto' from (values ('星炉初鸣',s.tps>=1e24),('恒序铸界',s.tps>=1e28),('无尽源潮',s.tps>=1e32),('星核裂界',s.power>=1e16),('引力终域',s.power>=1e20),('概率观测',s.pulls>=1e7),('星海穷举',s.pulls>=1e8),('因果尽算',s.pulls>=1e9),('星渊解码',s.rating>=2500),('维度跃迁',s.rating>=3000),('奇点终见',s.rating>=3500))v(name,ok) where v.ok on conflict do nothing;
 get diagnostics n=row_count; return n; end $$;
create function rm.title_list(who uuid) returns jsonb language sql stable set search_path='' as $$ select coalesce(jsonb_agg(to_jsonb(t)-'uid' order by name),'[]') from rm.titles t where uid=who $$;
create function public.frontier_title_inventory() returns jsonb language plpgsql security definer set search_path='' as $$ begin return rm.title_list(rm.actor()); end $$;
create function public.frontier_admin_title_inventory(p_player uuid) returns jsonb language plpgsql security definer set search_path='' as $$ begin perform rm.actor(false,true); return rm.title_list(p_player); end $$;
create function public.frontier_title_equip(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); begin
 update rm.titles set equipped=false where uid=me and equipped;
 if p_id is not null then update rm.titles set equipped=true where uid=me and id=p_id; if not found then raise exception 'UNKNOWN_TITLE'; end if; end if;
 return rm.title_list(me); end $$;
create function public.frontier_lab_titles(p_players uuid[]) returns jsonb language plpgsql security definer set search_path='' as $$ begin perform rm.actor(); return (select coalesce(jsonb_object_agg(uid,to_jsonb(t)-'uid'),'{}') from rm.titles t where uid=any(p_players) and equipped); end $$;
create function public.frontier_title_customize(p_player uuid,p_name text,p_color text,p_style text default 'auto',p_mark text default null,p_suffix text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare k uuid; begin perform rm.actor(false,true);
 if trim(p_name) in ('星炉初鸣','恒序铸界','无尽源潮','星核裂界','引力终域','概率观测','星海穷举','因果尽算','星渊解码','维度跃迁','奇点终见') then raise exception 'RESERVED_TITLE'; end if;
 if length(p_name) not between 1 and 32 or p_color !~ '^#[a-fA-F0-9]{6}$' then raise exception 'INVALID_TITLE'; end if;
 insert into rm.titles(uid,name,color,style,mark,suffix) values(p_player,p_name,p_color,p_style,p_mark,p_suffix) on conflict(uid,name) do update set color=p_color,style=p_style,mark=p_mark,suffix=p_suffix returning id into k;
 insert into rm.audit(target,action,detail) values(p_player,'title_grant',jsonb_build_object('name',p_name)); return k; end $$;
-- 全服活动和专属热点，发布权限只属于管理员
create table rm.events(id uuid primary key,owner uuid references rm.accounts on delete cascade,title text,effects jsonb,ends timestamptz not null);
create index on rm.events(owner,ends);
create function rm.event_op(who uuid,op text,k uuid,label text,mins int,mods jsonb) returns jsonb language plpgsql set search_path='' as $$
declare result jsonb; begin
 if op in ('start','stop') then
  perform rm.actor(false,true); perform pg_advisory_xact_lock(hashtextextended(coalesce(who::text,'world'),2));
  if op='stop' then delete from rm.events where id=k and owner is not distinct from who;
  else
   if (mins between 1 and case when who is null then 10080 else 1440 end and jsonb_typeof(mods)='object' and mods<>'{}' and length(label) between 1 and 100) is not true then raise exception 'INVALID_EVENT'; end if;
   if who is null then delete from rm.events where owner is null and id<>k;
   elsif (select count(*) from rm.events where owner=who and ends>now() and id<>k)>=10 then raise exception 'EVENT_LIMIT'; end if;
   insert into rm.events values(k,who,label,mods,now()+make_interval(mins=>mins)) on conflict do nothing;
  end if;
  insert into rm.audit(target,action,detail) values(who,'event_'||op,jsonb_build_object('id',k));
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'effects',effects,'remaining_ms',floor(extract(epoch from ends-now())*1000)) order by ends),'[]') into result from rm.events where owner is not distinct from who and ends>now();
 return jsonb_build_object('event',result->0,'events',result); end $$;
create function public.frontier_world_event(p_action text default 'status',p_id uuid default null,p_title text default null,p_minutes int default null,p_effects jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$ begin perform rm.actor(); return rm.event_op(null,p_action,p_id,p_title,p_minutes,p_effects); end $$;
create function public.frontier_personal_hotspot(p_action text default 'status',p_id uuid default null,p_title text default null,p_minutes int default null,p_effects jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$ begin return rm.event_op(rm.actor(),p_action,p_id,p_title,p_minutes,p_effects); end $$;
create function public.frontier_admin_personal_hotspot(p_player uuid,p_action text default 'status',p_id uuid default null,p_title text default null,p_minutes int default null,p_effects jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$ begin perform rm.actor(false,true); return rm.event_op(p_player,p_action,p_id,p_title,p_minutes,p_effects); end $$;
