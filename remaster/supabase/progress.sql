-- 云档、批次核对与榜单
create table rm.orders(id uuid primary key default gen_random_uuid(),uid uuid references rm.accounts on delete cascade,kind text not null,amount bigint not null check(amount between 0 and 9007199254740991),model text references rm.catalog,variant int check(variant between 0 and 4),created timestamptz default now(),consumed boolean default false,acked boolean default false,check(kind not in ('card','gift_card') or (model is not null and variant is not null)));
create index on rm.orders(uid,created) where not acked;
create table rm.scores(player_id uuid primary key references rm.accounts on delete cascade,name text not null,sig text,sig_variant int,tps numeric,dex int,stage int,pulls bigint,power numeric,achievements int,lifetime numeric,online_seconds bigint,rating numeric,top_cards jsonb,save_epoch text,updated_at timestamptz default now());
create index on rm.scores(tps desc,player_id);
create index on rm.scores(pulls desc,player_id);
create index on rm.scores(power desc,player_id);
create index on rm.scores(online_seconds desc,player_id);
create index on rm.scores(lifetime desc,player_id);
create index on rm.scores(rating desc,player_id);
create view public.leaderboard_players as select s.* from rm.scores s join rm.accounts a on a.uid=s.player_id where a.lock_code is null and (a.level=0 or a.expires_at<=now());
create table rm.hits(player_id uuid references rm.accounts on delete cascade,event_id uuid,name text,pack int,model text,variant int check(variant between 0 and 4),chance numeric,drawn_at bigint,primary key(player_id,event_id));
create index on rm.hits(drawn_at desc,event_id desc);
create view public.leaderboard_hits as select h.* from rm.hits h join public.leaderboard_players using(player_id);
revoke all on public.leaderboard_players, public.leaderboard_hits from public,anon,authenticated;
grant select on public.leaderboard_players,public.leaderboard_hits to authenticated;
create function rm.n(v jsonb,cap numeric default 9007199254740991,whole boolean default true) returns numeric language plpgsql immutable set search_path='' as $$
declare x numeric; begin
 if jsonb_typeof(v) is distinct from 'number' then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 x:=v::numeric;
 if x<0 or x>cap or (whole and x<>trunc(x)) then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 return x;
end $$;
create function rm.validate(a rm.accounts,s jsonb) returns void language plpgsql set search_path='' as $$
declare r rm.rules; prev jsonb:=coalesce(a.save->'cards','{"rm-adaline":[1]}');
 g text; caps jsonb; rec record; i int; delta numeric; total_hits numeric:=0; maxcopies numeric; oldcount numeric; extra numeric; o rm.orders;
 gain numeric[]:=array_fill(0::numeric,array[11],array[0]);
begin
 select * into r from rm.rules;
 if (s->>'v'='1' and s->>'remasterSchema'='2' and s->>'variantSchema'='5' and s->>'saveEpoch'=a.epoch and jsonb_typeof(s->'cards')='object' and jsonb_typeof(s->'ach')='object' and jsonb_array_length(s#>'{stats,byTier}')=11 and jsonb_array_length(s->'itemReceipts')<=200 and coalesce(s->>'hiddenCard','')='') is not true or pg_column_size(s)>2000000 then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 perform rm.n(s->'baseTps',1e40,false),rm.n(s->'basePower',1e300,false),rm.n(s->'tokens',1e300,false),rm.n(s->'gpu',500000,false),rm.n(s->'lifetime',1e300,false),rm.n(s->'stage',150),rm.n(s#>'{stats,pulls}',1e10);
 if (s->>'lifetime')::numeric<(a.save->>'lifetime')::numeric or (s->>'stage')::int<(a.save->>'stage')::int then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 foreach g in array array['tech','up','train'] loop
  caps:=case when g='up' then r.up else r.tech end;
  if jsonb_typeof(s->g) is distinct from 'object' then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
  for rec in select * from jsonb_each(s->g) loop
   if g='train' then
    if not exists(select from rm.catalog where id=rec.key) then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
    perform rm.n(rec.value,650);
   else perform rm.n(rec.value,coalesce((caps->>rec.key)::numeric,0)); end if;
  end loop;
 end loop;
 if exists(select from jsonb_object_keys(s->'ach') k where not r.ach?k) then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 -- Only apply previously unconsumed grant receipts to the expected inventory.
 for o in select * from rm.orders where uid=a.uid and not acked and not consumed and (s->'itemReceipts')?id::text order by created loop
  if o.kind in ('card','gift_card','all_cards_v2') then
   for rec in select id from rm.catalog where id=o.model or o.kind='all_cards_v2' loop
    select jsonb_set(prev,array[rec.id],jsonb_agg(case when o.variant is not null and o.variant<>v then coalesce((prev->rec.id->>v)::numeric,0) when o.kind='card' then o.amount else coalesce((prev->rec.id->>v)::numeric,0)+o.amount end order by v)) into prev from generate_series(0,4) v;
   end loop;
  end if;
  update rm.orders set consumed=true where id=o.id;
 end loop;
 if exists(select from jsonb_object_keys(prev) k where not (s->'cards')?k) then
  raise exception 'FRONTIER_UNVERIFIED_INVENTORY' using detail='inventory.missing';
 end if;
 for rec in select j.key,j.value,c.tier from jsonb_each(s->'cards') j left join rm.catalog c on j.key=c.id loop
  if rec.tier is null then
   raise exception 'FRONTIER_UNVERIFIED_INVENTORY' using detail='catalogue.'||rec.key;
  end if;
  if jsonb_typeof(rec.value)<>'array' or jsonb_array_length(rec.value)>5 then
   raise exception 'FRONTIER_UNVERIFIED_INVENTORY' using detail='inventory.'||rec.key;
  end if;
  if rec.value=prev->rec.key then continue; end if;
  for i in 0..4 loop
   delta:=rm.n(coalesce(rec.value->i,'0'))-coalesce((prev->rec.key->>i)::numeric,0);
   if delta<0 then
    raise exception 'FRONTIER_UNVERIFIED_INVENTORY' using detail='inventory.'||rec.key||'.v'||i;
   end if;
   gain[rec.tier]:=gain[rec.tier]+delta;
  end loop;
 end loop;
 maxcopies:=(1+coalesce((s#>>'{up,clone}')::numeric,0))*(1+coalesce((s#>>'{tech,doubleCopies}')::numeric,0))*10;
 for i in 0..10 loop
  delta:=rm.n(s#>'{stats,byTier}'->i)-coalesce((a.save#>'{stats,byTier}'->>i)::numeric,0);
  if delta<0 or gain[i] not between delta and delta*maxcopies then raise exception 'FRONTIER_UNVERIFIED_INVENTORY' using detail='stats.byTier'; end if;
  total_hits:=total_hits+delta;
 end loop;
 extra:=(s#>>'{stats,pulls}')::numeric-coalesce((a.save#>>'{stats,pulls}')::numeric,0)-total_hits;
 delta:=rm.n(s->'leaks')-coalesce((a.save->>'leaks')::numeric,0);
 if extra<0 or delta not between extra and extra*(1+coalesce((s#>>'{tech,doubleCopies}')::numeric,0)) then raise exception 'FRONTIER_UNVERIFIED_INVENTORY'; end if;
end $$;
create function rm.snapshot(a rm.accounts) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('session_id',a.sid,'revision',a.revision,'save',a.save,'saved_at',a.saved_at,'age_ms',greatest(0,floor(extract(epoch from now()-a.saved_at)*1000)))
$$;
create function public.frontier_account(p_action text,p_revision bigint default null,p_save jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.identity(); sess uuid:=(auth.jwt()->>'session_id')::uuid; a rm.accounts; started timestamptz; begin
 if p_action='claim' and p_save is null then
  select created_at into strict started from auth.sessions where id=sess and user_id=me;
  insert into rm.accounts(uid) values(me) on conflict do nothing;
  update rm.accounts set sid=sess,session_start=started,heartbeat=null where uid=me and lock_code is null and (sid is null or sid=sess or session_start<started);
 elsif p_action is null or p_action not in ('resume','save') then raise exception 'FRONTIER_ACCOUNT_SESSION'; end if;
 perform rm.actor(true); select * into strict a from rm.accounts where uid=me;
 if p_action<>'save' then return rm.snapshot(a); end if;
 perform rm.actor();
 if p_revision=a.revision-1 and p_save=a.save then return jsonb_build_object('revision',a.revision,'saved_at',a.saved_at); end if;
 if p_revision is distinct from a.revision then raise exception 'FRONTIER_ACCOUNT_CONFLICT'; end if;
 if rm.suspend(me,rm.excess((p_save->>'gpu')::numeric,(p_save->>'baseTps')::numeric,(p_save#>>'{stats,pulls}')::numeric,a.seconds,(p_save->>'stage')::numeric)) then return '{"blocked":"FRONTIER_AUTO_BAN"}'; end if;
 perform rm.validate(a,p_save);
 update rm.accounts set revision=revision+1,save=p_save,saved_at=now(),gpu=(p_save->>'gpu')::numeric,tokens=(p_save->>'tokens')::numeric where uid=me returning * into a;
 return jsonb_build_object('revision',a.revision,'saved_at',a.saved_at);
end $$;
create function rm.reset_save(me uuid) returns jsonb language plpgsql set search_path='' as $$
declare a rm.accounts; e text:=gen_random_uuid()::text; begin
 delete from rm.hits where player_id=me; delete from rm.scores where player_id=me;
 update rm.accounts set revision=revision+1,epoch=e,save=jsonb_build_object('v',1,'remasterSchema',2,'saveEpoch',e,'created',floor(extract(epoch from now())*1000),'cards','{"rm-adaline":[1]}'::jsonb),saved_at=now(),tokens=1000,gpu=0,heartbeat=null,seconds=0,draw_status=null where uid=me returning * into a;
 return rm.snapshot(a);
end $$;
create function public.frontier_reset_progress(p_revision bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); begin
 if not exists(select from rm.accounts where uid=me and revision=p_revision and level=0) then raise exception 'FRONTIER_ACCOUNT_CONFLICT'; end if;
 return rm.reset_save(me);
end $$;
create function public.frontier_score(p_row jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); a rm.accounts; s rm.scores; mr_variants numeric:=0; begin
 select * into a from rm.accounts where uid=me;
 if a.level>0 or p_row->>'player_id' is distinct from me::text or coalesce(p_row->>'save_epoch','')<>a.epoch then raise exception 'FRONTIER_SAVE_REPLACED'; end if;
 if rm.suspend(me,rm.excess(a.gpu,(p_row->>'tps')::numeric,(p_row->>'pulls')::numeric,a.seconds,(p_row->>'stage')::numeric)) then return '{"blocked":"FRONTIER_AUTO_BAN"}'; end if;
 s.player_id:=me; s.name:=left(coalesce(p_row->>'name','实验室'),16); s.sig:=p_row->>'sig'; s.sig_variant:=(p_row->>'sig_variant')::int; s.top_cards:=p_row->'top_cards'; s.save_epoch:=a.epoch; s.updated_at:=now();
 -- Rank the accepted snapshot, not a second independently reported set of totals.
 if a.save->'baseTps' is null then return '{"pending":true}'; end if;
 s.tps:=(a.save->>'baseTps')::numeric; s.lifetime:=(a.save->>'lifetime')::numeric; s.power:=(a.save->>'basePower')::numeric;
 s.stage:=(a.save->>'stage')::int; s.pulls:=(a.save#>>'{stats,pulls}')::bigint; s.online_seconds:=a.seconds;
 select count(*) into s.dex from jsonb_each(a.save->'cards') c cross join lateral jsonb_array_elements_text(c.value) v(n) where v.n::numeric>0;
 select count(*) into mr_variants
 from jsonb_each(a.save->'cards') c
 join rm.catalog cat on cat.id=c.key and cat.tier=10
 cross join lateral jsonb_array_elements_text(c.value) v(n)
 where v.n::numeric>0;
 select count(*) into s.achievements from jsonb_each(a.save->'ach') where value not in ('false','null','0');
 if pg_column_size(p_row)>16384 then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 s.rating:=round(0.1*s.dex+mr_variants+5*(s.stage+s.achievements)+10*(log(greatest(1,s.tps))+log(greatest(1,s.lifetime)))+20*log(greatest(1,s.power))+50*log(greatest(1,s.pulls::numeric))+100*log(greatest(1,a.seconds::numeric))-100,2);
 insert into rm.scores select s.* on conflict(player_id) do update set (name,sig,sig_variant,tps,dex,stage,pulls,power,achievements,lifetime,online_seconds,rating,top_cards,save_epoch,updated_at)=(s.name,s.sig,s.sig_variant,s.tps,s.dex,s.stage,s.pulls,s.power,s.achievements,s.lifetime,s.online_seconds,s.rating,s.top_cards,s.save_epoch,s.updated_at);
 return jsonb_build_object('rating',s.rating);
end $$;
create function public.frontier_hits(p_rows jsonb) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); begin
 insert into rm.hits select me,x.event_id,left(x.name,16),x.pack,x.model,x.variant,x.chance,least(x.drawn_at,floor(extract(epoch from now())*1000)::bigint) from jsonb_to_recordset(p_rows) x(event_id uuid,name text,pack int,model text,variant int,chance numeric,drawn_at bigint) where x.pack between 1 and 12 and (x.model='leak' or exists(select from rm.catalog where id=x.model)) and x.chance between 0 and 1 limit 64 on conflict do nothing;
end $$;
create function public.leaderboard_totals() returns jsonb language plpgsql security definer set search_path='' as $$
begin perform rm.actor(); return (select jsonb_build_object('progress',coalesce(sum(least(pulls,200000000)),0),'pulls',coalesce(sum(pulls),0)) from public.leaderboard_players where player_id not in(select uid from rm.admins)); end $$;
create function public.frontier_report_balances(p_gpu numeric,p_tokens numeric) returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); begin
 if rm.suspend(me,rm.excess(p_gpu,null,null,null,null)) then return true; end if;
 update rm.accounts set gpu=p_gpu,tokens=p_tokens where uid=me; return false;
end $$;
create function public.frontier_online_gpu(p_tab text,p_resume boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); n bigint; begin
 update rm.accounts set seconds=seconds+case when not p_resume and tab=p_tab and heartbeat between now()-interval '120 seconds' and now() then floor(extract(epoch from now()-heartbeat))::bigint else 0 end,heartbeat=now(),tab=left(p_tab,96) where uid=me returning seconds into n;
 return jsonb_build_object('local_rewards',true,'seconds',n,'blocked',rm.suspend(me,rm.excess(null,null,null,n,null)));
end $$;
create function public.frontier_draw_status(p_batch numeric default null,p_interval_ms numeric default null,p_auto boolean default false,p_measured numeric default null,p_player uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(false,p_player is not null); begin
 if p_player is not null then return (select draw_status||jsonb_build_object('fresh',heartbeat>now()-interval '30 seconds') from rm.accounts where uid=p_player); end if;
 update rm.accounts set draw_status=jsonb_build_object('batch',p_batch,'interval_ms',p_interval_ms,'auto',p_auto,'measured',p_measured,'reported_at',now()) where uid=me; return '{}';
end $$;
create function public.frontier_lab_status(p_player uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform rm.actor(); return (select jsonb_build_object('name',s.name,'level',least(2,a.level)) from rm.accounts a left join rm.scores s on a.uid=s.player_id where a.uid=p_player); end $$;
create function public.frontier_inventory_totals() returns jsonb language plpgsql security definer set search_path='' as $$
begin perform rm.actor(false,true);
 return jsonb_build_object('players',(select count(*) from rm.accounts where save is not null),'latest',(select max(saved_at) from rm.accounts),'cards',(select coalesce(jsonb_object_agg(id,counts),'{}') from (select j.key id,jsonb_agg(j.n::text order by j.i) counts from (select c.key,i,sum(coalesce((c.value->>i)::numeric,0)) n from rm.accounts a cross join lateral jsonb_each(a.save->'cards') c cross join generate_series(0,4) i group by c.key,i) j group by j.key) z));
end $$;
