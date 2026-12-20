create table if not exists rm.reactions(
 uid uuid not null references rm.accounts(uid) on delete cascade,
 msg uuid references rm.messages(id) on delete cascade,
 dm uuid references rm.direct_notes(id) on delete cascade,
 face int not null check(face between 1 and 408),
 check(num_nonnulls(msg,dm)=1));
alter table rm.reactions drop constraint if exists reactions_msg_uid_key,drop constraint if exists reactions_dm_uid_key;
create unique index if not exists reactions_msg_user_face on rm.reactions(msg,uid,face);
create unique index if not exists reactions_dm_user_face on rm.reactions(dm,uid,face);
alter table rm.reactions drop constraint if exists reactions_face_check;
alter table rm.reactions add constraint reactions_face_check check(face between 1 and 408);
revoke all on rm.reactions from public,anon,authenticated;
create or replace function rm.faces(mid uuid,viewer uuid,private_msg boolean) returns jsonb language sql stable set search_path='' as $$
 select jsonb_agg(jsonb_build_array(face,n,mine) order by n desc,face) from (
 select face,count(*) n,bool_or(uid=viewer) mine from rm.reactions where (private_msg and dm=mid) or (not private_msg and msg=mid) group by face) q
$$;
revoke all on function rm.faces from public,anon,authenticated;
create or replace function public.frontier_react(p_id uuid,p_dm boolean,p_face int) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); author_id uuid; begin
 if p_dm is null or p_face is null or p_face=0 or p_face not between -408 and 408 then raise exception 'FACE_INVALID'; end if;
 if exists(select from rm.accounts where uid=me and level>0) then raise exception 'MUTED'; end if;
 if p_dm then
  select case when sender=me then recipient else sender end into author_id from rm.direct_notes where id=p_id and me in (sender,recipient);
  if author_id is null or exists(select from rm.direct_blocks where (owner=author_id and peer=me) or (owner=me and peer=author_id)) then raise exception 'FACE_TARGET'; end if;
  if p_face<0 then delete from rm.reactions where dm=p_id and uid=me and face=-p_face;
  else insert into rm.reactions(dm,uid,face) values(p_id,me,p_face) on conflict(dm,uid,face) do nothing; end if;
 else
  if not exists(select from rm.messages where id=p_id and channel='chat') then raise exception 'FACE_TARGET'; end if;
  if p_face<0 then delete from rm.reactions where msg=p_id and uid=me and face=-p_face;
  else insert into rm.reactions(msg,uid,face) values(p_id,me,p_face) on conflict(msg,uid,face) do nothing; end if;
 end if;
 return coalesce(rm.faces(p_id,me,p_dm),'[]');
end $$;
revoke all on function public.frontier_react from public,anon,service_role;
grant execute on function public.frontier_react to authenticated;
create or replace function public.frontier_face_people(p_id uuid,p_dm boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); begin
 if p_dm is null then raise exception 'FACE_TARGET'; end if;
 if p_dm then
  if not exists(select from rm.direct_notes where id=p_id and sender=me) then raise exception 'FACE_TARGET'; end if;
 elsif not exists(select from rm.messages where id=p_id and channel='chat' and player_id=me) then raise exception 'FACE_TARGET'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_array(q.label,q.icons) order by q.label),'[]'::jsonb) from (
 select case when r.uid=me then '我' else coalesce(nullif(s.name,''),'未命名实验室') end label,array_agg(r.face order by r.face) icons
 from rm.reactions r left join rm.scores s on s.player_id=r.uid
 where (p_dm and r.dm=p_id) or (not p_dm and r.msg=p_id) group by r.uid,s.name) q);
end $$;
revoke all on function public.frontier_face_people from public,anon,service_role;
grant execute on function public.frontier_face_people to authenticated;
