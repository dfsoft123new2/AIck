create table if not exists rm.draw_tickets(
 uid uuid primary key references rm.accounts on delete cascade,
 version bigint not null default 1,id uuid,model text references rm.catalog,variant int check(variant between 0 and 4));
revoke all on rm.draw_tickets from public,anon,authenticated;
create or replace function rm.ticket(owner_id uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce((select to_jsonb(t)-'uid' from rm.draw_tickets t where uid=owner_id),'{"version":0}'::jsonb)
$$;
create or replace function rm.finish_ticket() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update rm.draw_tickets set version=version+1,id=null,model=null,variant=null where uid=new.uid and id is not null and
 (old.epoch is distinct from new.epoch or (id::text=new.save->>'drawReceipt' and
 coalesce((new.save->'cards'->model->>variant)::numeric,0)>coalesce((old.save->'cards'->model->>variant)::numeric,0)));
 return new;
end $$;
drop trigger if exists rm_ticket_saved on rm.accounts;
create trigger rm_ticket_saved after update of save,epoch on rm.accounts for each row
 when (old.epoch is distinct from new.epoch or (old.save->>'drawReceipt') is distinct from (new.save->>'drawReceipt')) execute function rm.finish_ticket();
create or replace function public.frontier_admin_lab(p_player uuid,p_action text,p_model text default null,p_variant int default null,p_key text default null,p_value numeric default null,p_revision bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(false,true); a rm.accounts; path text[]; cap numeric; begin
 select * into strict a from rm.accounts where uid=p_player for update;
 if p_action='set' then
  if p_model is null or p_variant is null then raise exception 'LAB_CARD'; end if;
  insert into rm.draw_tickets(uid,id,model,variant) values(p_player,gen_random_uuid(),p_model,p_variant)
  on conflict(uid) do update set version=rm.draw_tickets.version+1,id=excluded.id,model=excluded.model,variant=excluded.variant;
 elsif p_action='clear' then
  update rm.draw_tickets set version=version+1,id=null,model=null,variant=null where uid=p_player;
 elsif p_action='edit' then
  if me<>p_player or a.revision is distinct from p_revision or a.save is null then raise exception 'LAB_CONFLICT'; end if;
  cap:=case p_key when 'gpu' then 500000 when 'seconds' then 1000000 when 'stage' then 150 when 'pulls' then 10000000000
   when 'tokens' then 1e300 when 'lifetime' then 1e300 when 'rebirths' then 9007199254740991 when 'leaks' then 9007199254740991 end;
  if (p_value between 0 and cap and (p_key in ('gpu','tokens','lifetime') or p_value=trunc(p_value))) is not true then raise exception 'LAB_RANGE'; end if;
  path:=case when p_key='pulls' then array['stats','pulls'] else array[p_key] end;
  update rm.accounts set revision=revision+1,saved_at=now(),
   seconds=case when p_key='seconds' then p_value::bigint else seconds end,
   heartbeat=case when p_key='seconds' then now() else heartbeat end,
   gpu=case when p_key='gpu' then p_value else gpu end,tokens=case when p_key='tokens' then p_value else tokens end,
   save=case when p_key='seconds' then save else jsonb_set(save,path,to_jsonb(p_value)) end where uid=me returning * into a;
 elsif p_action is distinct from 'read' then raise exception 'LAB_ACTION'; end if;
 if p_action<>'read' then insert into rm.audit(target,action,detail) values(p_player,'lab_'||p_action,jsonb_build_object('model',p_model,'variant',p_variant,'key',p_key,'value',p_value)); end if;
 return jsonb_build_object('drawTicket',rm.ticket(p_player),'revision',a.revision,'seconds',a.seconds,'value',p_value);
end $$;
revoke all on function rm.ticket,rm.finish_ticket,public.frontier_admin_lab from public,anon,authenticated,service_role;
grant execute on function public.frontier_admin_lab to authenticated;
