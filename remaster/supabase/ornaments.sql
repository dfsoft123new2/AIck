create table if not exists rm.ornaments(uid uuid references rm.accounts on delete cascade, slot text check(slot in ('frame','bubble')), key text, design jsonb, worn boolean default false, primary key(uid,slot,key));
create unique index if not exists ornament_slot on rm.ornaments(uid,slot) where worn;
revoke all on rm.ornaments from public,anon,authenticated,service_role;
create or replace function rm.outfit(u uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_object_agg(slot,design) from rm.ornaments where uid=u and worn and (key<>'frog' or exists(select from rm.admins where uid=u))
$$;
revoke all on function rm.outfit(uuid) from public,anon,authenticated,service_role;
create function public.frontier_wardrobe(p_wear jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); boss boolean:=exists(select from rm.admins where uid=me); part text; begin
 perform 1 from rm.accounts where uid=me for update;
 insert into rm.ornaments(uid,slot,key,design) select me,s,t.name,jsonb_build_object('key',t.name,'name',t.name) from rm.titles t cross join unnest(array['frame','bubble']) s where t.uid=me and t.style='auto' and t.color='#ffdb95' and t.name in ('星炉初鸣','恒序铸界','无尽源潮','星核裂界','引力终域','概率观测','星海穷举','因果尽算','星渊解码','维度跃迁','奇点终见') on conflict do nothing;
 if boss then insert into rm.ornaments(uid,slot,key,design) select me,s,'frog','{"key":"frog","name":"奶蛙 · 荷塘奶霜"}'::jsonb from unnest(array['frame','bubble']) s on conflict do nothing; end if;
 if p_wear is not null then foreach part in array array['frame','bubble'] loop
 if p_wear ? part then update rm.ornaments set worn=false where uid=me and slot=part and worn;
 if coalesce(p_wear->>part,'')<>'' then update rm.ornaments set worn=true where uid=me and slot=part and key=p_wear->>part and (key<>'frog' or boss); if not found then raise exception 'NOT_OWNED'; end if; end if; end if; end loop; end if;
 return jsonb_build_object('admin',boss,'wear',rm.outfit(me),'items',(select coalesce(jsonb_agg(design||jsonb_build_object('slot',slot) order by key),'[]') from rm.ornaments where uid=me and (key<>'frog' or boss)));end $$;
create function public.frontier_ornament_grant(p_player uuid,p_slot text,p_name text,p_a text,p_b text,p_shape int) returns void language plpgsql security definer set search_path='' as $$
declare boss uuid:=rm.actor(false,true); k text:='custom:'||trim(p_name);begin
 if (p_slot in ('frame','bubble','both') and length(trim(p_name)) between 1 and 20 and p_a~'^#[0-9a-fA-F]{6}$' and p_b~'^#[0-9a-fA-F]{6}$' and p_shape between 0 and 538410) is not true then raise exception 'INVALID_DESIGN'; end if;
 insert into rm.ornaments(uid,slot,key,design) select p_player,s,k,jsonb_build_object('key',k,'name',trim(p_name),'a',p_a,'b',p_b,'shape',case when p_shape>=48411 then (p_shape-48411)/(case when s='frame' then 1 else 35 end)%35 when p_shape<11 then p_shape when s='frame' then (p_shape-11)%11 else (p_shape-11)/11%11 end) || case when p_shape>=48411 then jsonb_build_object('edge',(p_shape-48411)/1225%5,'grain',(p_shape-48411)/6125%5,'halo',(p_shape-48411)/30625%4,'motion',(p_shape-48411)/122500%4) when p_shape<11 then '{}'::jsonb else jsonb_build_object('edge',(p_shape-11)/121%5,'grain',(p_shape-11)/605%5,'halo',(p_shape-11)/3025%4,'motion',(p_shape-11)/12100%4) end from unnest(array['frame','bubble']) s where p_slot in ('both',s) on conflict(uid,slot,key) do update set design=excluded.design;
 insert into rm.audit(target,action,detail) values(p_player,'ornament',jsonb_build_object('by',boss,'slot',p_slot,'name',p_name));end $$;

-- Milestone cosmetics follow title changes within the same transaction.
create or replace function rm.wear_title_set() returns trigger language plpgsql set search_path='' as $$
begin
 if new.style='auto' and new.color='#ffdb95' and new.name in ('星炉初鸣','恒序铸界','无尽源潮','星核裂界','引力终域','概率观测','星海穷举','因果尽算','星渊解码','维度跃迁','奇点终见') then
  perform public.frontier_wardrobe(jsonb_build_object('frame',new.name,'bubble',new.name));
 end if;
 return new;
end $$;
revoke all on function rm.wear_title_set() from public,anon,authenticated,service_role;
drop trigger if exists wear_title_set on rm.titles;
create trigger wear_title_set after update of equipped on rm.titles for each row when (new.equipped) execute function rm.wear_title_set();
