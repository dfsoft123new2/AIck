-- Only remove the obsolete game hook when its target no longer exists.
do $repair$
declare
  old_hook constant text := 'pgrst.db_pre_request=public.frontier_account_request';
  scope record;
begin
  if to_regprocedure('public.frontier_account_request()') is not null then return; end if;
  for scope in
    select s.setdatabase from pg_catalog.pg_db_role_setting s
    join pg_catalog.pg_roles r on r.oid=s.setrole
    where r.rolname='authenticator' and old_hook=any(s.setconfig)
      and (s.setdatabase=0 or s.setdatabase=(select oid from pg_catalog.pg_database where datname=current_database()))
  loop
    if scope.setdatabase=0 then
      alter role authenticator reset pgrst.db_pre_request;
    else
      execute format('alter role authenticator in database %I reset pgrst.db_pre_request',current_database());
    end if;
  end loop;
end $repair$;
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
