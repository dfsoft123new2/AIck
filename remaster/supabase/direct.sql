create table if not exists rm.direct_notes(
 id uuid primary key, sender uuid not null references rm.accounts(uid) on delete cascade,
 recipient uuid not null references rm.accounts(uid) on delete cascade, body text not null check(length(body) between 1 and 300),
 stamp timestamptz not null default clock_timestamp(),seen boolean not null default false,check(sender<>recipient));
alter table rm.direct_notes add column if not exists play jsonb;
create index if not exists direct_from on rm.direct_notes(sender,stamp desc);
create index if not exists direct_to on rm.direct_notes(recipient,stamp desc);
create index if not exists direct_unread on rm.direct_notes(recipient,sender) where not seen;
create table if not exists rm.direct_blocks(owner uuid references rm.accounts(uid) on delete cascade,peer uuid references rm.accounts(uid) on delete cascade,primary key(owner,peer),check(owner<>peer));
revoke all on rm.direct_notes,rm.direct_blocks from public,anon,authenticated;
create or replace function public.frontier_direct(p_op text default 'inbox',p_peer uuid default null,p_id uuid default null,p_text text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); blocked boolean; result jsonb; action text; payload jsonb; invite jsonb; ref uuid; a int; b int; sides int; begin
 if p_op='badge' then return to_jsonb(exists(select from rm.direct_notes where recipient=me and not seen)); end if;
 if p_op='inbox' then
 return (select coalesce(jsonb_agg(to_jsonb(q) order by q.stamp desc nulls last),'[]') from (
 with contacts as (select recipient peer,stamp from rm.direct_notes where sender=me union all select sender,stamp from rm.direct_notes where recipient=me union all select peer,null from rm.direct_blocks where owner=me),
 recent as (select peer,max(stamp) stamp from contacts group by peer)
 select r.peer,r.stamp,coalesce(s.name,'实验室') as name,exists(select from rm.direct_blocks b where b.owner=me and b.peer=r.peer) as blocked,(select count(*) from rm.direct_notes n where n.recipient=me and n.sender=r.peer and not seen) as unread from recent r left join rm.scores s on s.player_id=r.peer)q); end if;
 if p_peer is null or p_peer=me or not exists(select from rm.accounts where uid=p_peer) then raise exception 'DM_TARGET';end if;
 if left(p_op,5)='play:' then action:=substr(p_op,6); p_op:='send';end if;
 if p_op in ('block','unblock','send') then
 perform pg_advisory_xact_lock(hashtext('direct'),hashtext(me::text));
 perform pg_advisory_xact_lock(hashtext(least(me,p_peer)::text),hashtext(greatest(me,p_peer)::text));end if;
 if p_op='block' then insert into rm.direct_blocks values(me,p_peer) on conflict do nothing;
 elsif p_op='unblock' then delete from rm.direct_blocks where owner=me and peer=p_peer;
 elsif p_op='send' then
 if exists(select from rm.accounts where uid=me and level>0) then raise exception 'MUTED';end if;
 if exists(select from rm.direct_blocks where (owner=me and peer=p_peer) or (owner=p_peer and peer=me)) then raise exception 'DM_BLOCK';end if;
 if action is not null then
 if action='accept' then
 ref:=p_text::uuid;
 select play into invite from rm.direct_notes where id=ref and sender=p_peer and recipient=me for update;
 if invite is null or not (invite ? 'pending') or invite->>'pending'<>'true' then raise exception 'DM_DONE';end if;
 action:=invite->>'kind';
 sides:=case action when 'dice' then 6 when 'rps' then 3 when 'luck' then 100 else 1 end;
 a:=1+floor(random()*sides)::int; b:=1+floor(random()*sides)::int;
 payload:=jsonb_build_object('kind',action,'a',a,'b',b,'ref',ref);
 update rm.direct_notes set play=play-'pending'||jsonb_build_object('done',true) where id=ref;
 p_text:=case action when 'high' then '击掌成功！' else '挑战已揭晓' end;
 elsif action in ('dice','rps','luck','high') then
 payload:=jsonb_build_object('kind',action,'pending',true);
 p_text:=case action when 'dice' then '邀请你比点数' when 'rps' then '邀请你猜拳' when 'luck' then '邀请你比欧气' else '等你击掌' end;
 elsif action in ('poke','hug','tea','star','flower','fortune','coin') then
 payload:=jsonb_build_object('kind',action);
 p_text:=case action when 'poke' then '轻轻戳了戳你' when 'hug' then '送来一个拥抱' when 'tea' then '请你喝奶茶' when 'star' then '祝你下一抽出 EX！' when 'flower' then '送你一束星光花' when 'coin' then case when random()<0.5 then '硬币落地 · 正面' else '硬币落地 · 反面' end else (array['星签 · 今天适合攒一波十连','星签 · 好运正向你的实验室靠近','星签 · 把第一份欧气分给朋友','星签 · 今晚的流星为你停留','星签 · 灵感即将突破算力上限'])[1+floor(random()*5)::int] end;
 else raise exception 'DM_PLAY';end if;
 end if;
 if p_id is null or nullif(btrim(p_text),'') is null or length(p_text)>300 then raise exception 'DM_TEXT';end if;
 if exists(select from rm.direct_notes where sender=me and id<>p_id and stamp>clock_timestamp()-interval '2 seconds') then raise exception 'DM_FAST';end if;
 insert into rm.direct_notes(id,sender,recipient,body,play) values(p_id,me,p_peer,btrim(p_text),payload) on conflict do nothing;
 if action is not null and not found then raise exception 'DM_DONE';end if;
 if not exists(select from rm.direct_notes where id=p_id and sender=me and recipient=p_peer and body=btrim(p_text)) then raise exception 'DM_TEXT';end if;
 elsif p_op is distinct from 'read' then raise exception 'DM_OP';end if;
 select exists(select from rm.direct_blocks where owner=me and peer=p_peer) into blocked;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.stamp),'[]') into result from (select id,body,play,stamp,sender=me as mine from rm.direct_notes where (sender=me and recipient=p_peer) or (recipient=me and sender=p_peer) order by stamp desc limit 60)q;
 update rm.direct_notes set seen=true where recipient=me and sender=p_peer and not seen and stamp<=(result->-1->>'stamp')::timestamptz;
 return jsonb_build_object('blocked',blocked,'messages',result);end $$;
revoke all on function public.frontier_direct(text,uuid,uuid,text) from public,anon,service_role;
grant execute on function public.frontier_direct(text,uuid,uuid,text) to authenticated;
