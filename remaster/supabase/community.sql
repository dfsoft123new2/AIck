-- 聊天、全服通知与福利。图片只在点击读取时返回。
create table rm.messages(
 id uuid primary key,player_id uuid not null references rm.accounts on delete cascade,
 channel text not null check(channel in ('chat','world')),sent_at timestamptz not null default now(),
 title text,body text check(length(body)<=2000),image text check(length(image) between 4 and 349546 and image ~ '^[A-Za-z0-9+/]+=*$'),
 reply_to uuid references rm.messages on delete set null,mentions jsonb,
 kind text check(kind in ('gpu','tokens')),amount numeric check(amount>0 and amount<=1e300),check((kind is null)=(amount is null)));
create index on rm.messages(channel,sent_at desc);
create index on rm.messages(player_id,sent_at desc);
create table rm.delivery(uid uuid references rm.accounts on delete cascade,id uuid references rm.messages on delete cascade,seen boolean default false,claimed boolean default false,acked boolean default false,primary key(uid,id));
alter table rm.messages add column if not exists social jsonb;
alter table rm.delivery add column if not exists payout numeric, add column if not exists received_at timestamptz;
create table if not exists rm.packets(id uuid primary key references rm.messages on delete cascade, slots int not null, lucky boolean not null,remaining numeric not null, claimed int not null default 0, check(claimed between 0 and slots and remaining>=0));
create table if not exists rm.packet_reservations(uid uuid primary key references rm.accounts on delete cascade, payload jsonb not null, paid numeric not null);
create or replace function rm.reserve_packet() returns trigger language plpgsql set search_path='' as $$
declare request jsonb:=new.save#>'{packetDebit,payload}'; k text:=request->>'p_kind'; begin
 if request is distinct from (old.save#>'{packetDebit,payload}') then
  delete from rm.packet_reservations where uid=new.uid;
  if k in ('tokens','gpu') and old.save->>k is not null and new.save->>k is not null then
   insert into rm.packet_reservations values(new.uid,request,(old.save->>k)::numeric-(new.save->>k)::numeric);
  end if;
 end if;
 return new;
end $$;
drop trigger if exists reserve_packet on rm.accounts;
create trigger reserve_packet after update of save on rm.accounts for each row execute function rm.reserve_packet();
create function public.frontier_community_chat(p_action text default 'list',p_id uuid default null,p_body text default null,p_image text default null,p_reply_to uuid default null,p_mentions jsonb default '[]') returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); payload jsonb; target_id uuid; label text; variant int; copies numeric; fields jsonb; begin
 if p_action='delete' then
  perform rm.actor(false,true); delete from rm.messages where id=p_id and channel='chat' and not exists(select from rm.packets where id=p_id);
  insert into rm.audit(action,detail) values('delete_message',jsonb_build_object('id',p_id));
 elsif p_action in ('send','poke','share_card','share_stats','duel','fortune','cheer') then
  if exists(select from rm.accounts where uid=me and level>0) then raise exception 'MUTED'; end if;
  if (p_action='send' and nullif(trim(p_body),'') is null and p_image is null) or length(p_body)>500 or jsonb_array_length(p_mentions)>12 or pg_column_size(p_mentions)>1024 then raise exception 'INVALID_MESSAGE'; end if;
  if exists(select from rm.messages where player_id=me and sent_at>now()-interval '1 second' and id<>p_id) then raise exception 'CHAT_RATE_LIMIT'; end if;
  if p_action in ('duel','fortune','cheer') then
   perform pg_advisory_xact_lock(hashtext('room-play'),hashtext(me::text));
   if exists(select from rm.messages where player_id=me and social->>'kind' in ('duel','fortune','cheer') and sent_at>now()-interval '15 seconds' and id<>p_id) then raise exception 'PLAY_RATE'; end if;
   if p_action='fortune' then
    variant:=1+floor(random()*6)::int;
    label:=(array['星轨相合','云开见月','流星来信','极光满载','引力共鸣','双星交汇'])[variant];
    payload:=jsonb_build_object('kind','fortune','sign',variant,'title',label);
    p_body:='抽到了星签 · '||label;
   else
    select m.player_id,coalesce(s.name,'实验室') into target_id,label from rm.messages m left join rm.scores s on s.player_id=m.player_id where m.id=p_reply_to and m.channel='chat' and m.player_id<>me;
    if not found then raise exception 'POKE_TARGET'; end if;
    payload:=jsonb_build_object('kind',p_action,'target',target_id,'name',label);
    if p_action='duel' then
     variant:=1+floor(random()*6)::int;
     copies:=1+floor(random()*6)::int;
     payload:=payload||jsonb_build_object('left',variant,'right',copies);
     p_body:='与 '||label||' 比点数 · '||variant||' : '||copies;
    else
     if (p_body in ('祝你一抽入魂','接一束星光','祝你十连出奇迹')) is not true then raise exception 'INVALID_SHARE'; end if;
     payload:=payload||jsonb_build_object('wish',p_body);
     p_body:='送给 '||label||' · '||p_body;
    end if;
   end if;
  elsif p_action='poke' then
   if exists(select from rm.messages where player_id=me and social->>'kind'='poke' and sent_at>now()-interval '6 seconds' and id<>p_id) then raise exception 'POKE_RATE'; end if;
   select m.player_id,coalesce(s.name,'实验室') into target_id,label from rm.messages m left join rm.scores s on s.player_id=m.player_id where m.id=p_reply_to and m.channel='chat' and m.player_id<>me;
   if not found then raise exception 'POKE_TARGET'; end if;
   payload:=jsonb_build_object('kind','poke','target',target_id,'name',label);
   p_body:='戳了戳 '||label;
  elsif p_action='share_card' then
   if (jsonb_array_length(p_mentions)=1 and p_mentions->>0 ~ '^[0-4]$') is not true then raise exception 'INVALID_SHARE'; end if;
   variant:=(p_mentions->>0)::int;
   if p_body='leak' and variant=3 then
    label:='权重泄露'; select (save->>'leaks')::numeric into copies from rm.accounts where uid=me;
   else
    select c.name,(a.save->'cards'->c.id->>variant)::numeric into label,copies from rm.catalog c join rm.accounts a on a.uid=me where c.id=p_body;
   end if;
   if coalesce(copies,0)<1 then raise exception 'NO_CARD'; end if;
   payload:=jsonb_build_object('kind','card','model',p_body,'variant',variant,'count',copies);
   p_body:='展示了卡牌 · '||label;
  elsif p_action='share_stats' then
   if (jsonb_array_length(p_mentions) between 1 and 6) is not true then raise exception 'INVALID_SHARE'; end if;
   select jsonb_build_object('tps',tps,'power',power,'pulls',pulls,'rating',rating,'online_seconds',online_seconds,'lifetime',lifetime,'dex',dex,'stage',stage,'achievements',achievements) into fields from rm.scores where player_id=me;
   if fields is null then raise exception 'NO_STATS'; end if;
   select jsonb_object_agg(key,value) into fields from jsonb_each(fields) where p_mentions ? key;
   if (select count(*) from jsonb_object_keys(fields))<>jsonb_array_length(p_mentions) then raise exception 'INVALID_SHARE'; end if;
   payload:=jsonb_build_object('kind','stats','values',fields);
   p_body:='展示了个人数据';
  end if;
  if payload is not null then p_image:=null; p_reply_to:=null; p_mentions:='[]'; end if;
  insert into rm.messages(id,player_id,channel,body,image,reply_to,mentions,social) values(p_id,me,'chat',coalesce(nullif(trim(p_body),''),'[图片]'),p_image,p_reply_to,p_mentions,payload) on conflict do nothing;
 end if;
 return (select coalesce(jsonb_agg(to_jsonb(x) order by x.sent_at,x.id),'[]') from (
 select m.id,m.player_id,m.sent_at,m.body,m.social,rm.outfit(m.player_id) outfit,
 case when not pk.lucky then jsonb_build_object('kind',m.kind,'amount',m.amount,'slots',pk.slots,'claimed',pk.claimed,'mine',coalesce(rec.claimed,false),'my_amount',rec.payout) end packet,
 case when pk.lucky then jsonb_build_object('kind',m.kind,'total',m.amount,'slots',pk.slots,'claimed',pk.claimed,'mine',coalesce(rec.claimed,false),'my_amount',rec.payout) end lucky_packet,m.mentions,m.reply_to,m.image is not null has_image,coalesce(s.name,'实验室') name,s.sig,s.sig_variant,a.level,d.uid is not null is_admin,to_jsonb(t)-'uid' lab_title,
 case when r.id is not null then jsonb_build_object('name',coalesce(rs.name,'实验室'),'body',left(r.body,120)) end reply
 from rm.messages m left join rm.packets pk on pk.id=m.id left join rm.delivery rec on rec.id=m.id and rec.uid=me join rm.accounts a on a.uid=m.player_id left join rm.scores s on s.player_id=m.player_id left join rm.admins d on d.uid=m.player_id left join rm.titles t on t.uid=m.player_id and t.equipped left join rm.messages r on r.id=m.reply_to and r.channel='chat' left join rm.scores rs on rs.player_id=r.player_id
 where m.channel='chat' order by m.sent_at desc,m.id desc limit 50)x);
end $$;
create function public.frontier_community_image(p_id uuid) returns text language plpgsql security definer set search_path='' as $$
begin perform rm.actor(); return (select image from rm.messages where id=p_id); end $$;
create function public.frontier_community_publish(p_id uuid,p_channel text,p_title text,p_body text,p_kind text default null,p_amount numeric default null,p_slots int default null,p_image text default null) returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(false,true); begin
 if p_channel is distinct from 'world' or nullif(trim(p_title),'') is null or length(p_title)>100 then raise exception 'INVALID_NOTICE'; end if;
 insert into rm.messages(id,player_id,channel,title,body,image,kind,amount) values(p_id,me,'world',p_title,p_body,p_image,p_kind,p_amount) on conflict do nothing;
 if found then insert into rm.audit(action,detail) values('publish',jsonb_build_object('id',p_id,'kind',p_kind,'amount',p_amount)); end if; return true;
end $$;
create function rm.pending(me uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'amount',coalesce(payout,amount)) order by sent_at),'[]') from rm.delivery join rm.messages using(id) where uid=me and claimed and not acked
$$;
create function public.frontier_community_inbox(p_seen uuid default null,p_after timestamptz default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); notice jsonb; begin
 if p_seen is not null then insert into rm.delivery(uid,id,seen) select me,id,true from rm.messages where channel='world' and id=p_seen on conflict(uid,id) do update set seen=true; end if;
 select jsonb_build_object('id',id,'title',title,'body',body,'has_image',image is not null,'kind',kind,'amount',amount,'mine',coalesce(claimed,false),'sent_at',sent_at) into notice from rm.messages left join (select * from rm.delivery where uid=me) d using(id) where true and channel='world' and not coalesce(seen,false) and (p_after is null or sent_at>=p_after) order by sent_at limit 1;
 return jsonb_build_object('notice',notice,'pending',rm.pending(me)); end $$;
create function public.frontier_community_claim(p_ack uuid default null,p_id uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); pk rm.packets; n int; prize numeric; begin
 if p_id is not null then
  select * into pk from rm.packets where id=p_id for update;
  if found and pk.claimed<pk.slots and not exists(select from rm.delivery where uid=me and id=p_id) then
   n:=pk.slots-pk.claimed;
   if n=1 then prize:=pk.remaining;
   elsif pk.lucky then prize:=1+floor(random()::numeric*least(pk.remaining-n+1,floor(2*pk.remaining/n)));
   else select amount into prize from rm.messages where id=p_id; end if;
   insert into rm.delivery(uid,id,claimed,payout,received_at) values(me,p_id,true,prize,clock_timestamp());
   update rm.packets set claimed=claimed+1,remaining=remaining-prize where id=p_id;
  end if;
  insert into rm.delivery(uid,id,claimed) select me,id,true from rm.messages where channel='world' and kind is not null and id=p_id and sent_at>=(select created_at from auth.users where id=me) on conflict(uid,id) do update set claimed=true where not rm.delivery.seen; end if;
 if p_ack is not null then update rm.delivery set acked=true where uid=me and id=p_ack and claimed and (select save->'itemReceipts' from rm.accounts where uid=me)?('gift:'||p_ack::text); end if;
 return rm.pending(me); end $$;
create or replace function rm.packet_access(player uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('enabled',a.packets and a.level=0,'free',d.uid is not null,
 'qualified',d.uid is not null or coalesce((a.save#>>'{stats,pulls}')::numeric>=5000000 and (a.save->>'lifetime')::numeric>1e16,false),
 'fee_bps',case when d.uid is null then 500 else 0 end)
 from rm.accounts a left join rm.admins d on d.uid=a.uid where a.uid=player
$$;
create function public.frontier_packet_access() returns jsonb language plpgsql security definer set search_path='' as $$
begin return rm.packet_access(rm.actor()); end $$;
create function public.frontier_admin_packet_controls(p_player uuid,p_enabled boolean default null,p_resolve_gpu boolean default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform rm.actor(false,true);
 if p_enabled is not null then update rm.accounts set packets=p_enabled where uid=p_player; end if;
 return rm.packet_access(p_player); end $$;
create function public.frontier_send_packet(p_id uuid,p_body text,p_kind text,p_amount text,p_slots int,p_lucky boolean,p_fee_bps int) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); rights jsonb:=rm.packet_access(me); amt numeric; total numeric; request jsonb; begin
 if exists(select from rm.packets join rm.messages using(id) where id=p_id and player_id=me) then return '{"sent":true}'; end if;
 if (p_id is not null and length(coalesce(p_body,''))<=120 and p_kind in ('gpu','tokens') and p_amount ~ '^[1-9][0-9]{0,100}$' and p_slots between 1 and 200 and p_lucky is not null and p_fee_bps=(rights->>'fee_bps')::int and (rights->>'enabled')::boolean and (rights->>'qualified')::boolean) is not true then return '{"sent":false,"reason":"PACKET_DENIED"}'; end if;
 amt:=p_amount::numeric;
 if amt>(case when p_kind='gpu' then 10000000 else 1e100 end) or (p_lucky and amt<p_slots) then return '{"sent":false,"reason":"INVALID_AMOUNT"}'; end if;
 total:=amt*case when p_lucky then 1 else p_slots end;
 if not (rights->>'free')::boolean then
  request:=jsonb_build_object('p_id',p_id,'p_body',p_body,'p_kind',p_kind,'p_amount',p_amount,'p_slots',p_slots,'p_lucky',p_lucky,'p_fee_bps',p_fee_bps);
  if not exists(select from rm.packet_reservations where uid=me and payload=request and paid>=total*1.05-0.000001) then return '{"sent":false,"reason":"PACKET_PAYMENT"}'; end if;
 end if;
 insert into rm.messages(id,player_id,channel,body,kind,amount) values(p_id,me,'chat',coalesce(nullif(trim(p_body),''),'恭喜发财'),p_kind,amt) on conflict do nothing;
 if not found then return '{"sent":false,"reason":"INVALID_MESSAGE"}'; end if;
 insert into rm.packets(id,slots,lucky,remaining) values(p_id,p_slots,p_lucky,total);
 insert into rm.audit(action,detail) values('packet',jsonb_build_object('id',p_id,'kind',p_kind,'total',total,'free',rights->'free'));
 return '{"sent":true}'; end $$;
create function public.frontier_packet_details(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); begin
 if not exists(select from rm.messages where id=p_id and player_id=me) then raise exception 'OWNER_ONLY' using errcode='42501'; end if;
 return (select jsonb_build_object('kind',m.kind,'amount',m.amount::text,'slots',p.slots,'lucky',p.lucky,'claimed',p.claimed,'receipts',
 (select coalesce(jsonb_agg(jsonb_build_object('player_id',d.uid,'name',s.name,'amount',d.payout::text,'at',d.received_at) order by d.received_at),'[]') from rm.delivery d left join rm.scores s on s.player_id=d.uid where d.id=p_id and d.claimed)) from rm.messages m join rm.packets p using(id) where m.id=p_id); end $$;
