import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const fresh=read('../../dist/remaster-online-fresh.sql');
if(!fresh.includes('begin;\nset local search_path')||!fresh.endsWith('commit;\n')) throw Error('Unexpected transaction structure');
const repair=read('repair-pre-request.sql');
writeFileSync(new URL('../../dist/remaster-online-repair.sql',import.meta.url),`begin;
${repair}commit;
select coalesce(d.datname,'all databases') as scope, c.setting as pre_request
from pg_catalog.pg_db_role_setting s join pg_catalog.pg_roles r on r.oid=s.setrole
left join pg_catalog.pg_database d on d.oid=s.setdatabase
cross join lateral unnest(s.setconfig) c(setting)
where r.rolname='authenticator' and (s.setdatabase=0 or d.datname=current_database())
  and split_part(c.setting,'=',1)='pgrst.db_pre_request';
`);
const restore=`insert into rm.names(uid,username) select uid,username from pg_temp.preserved_names
on conflict(uid) do update set username=case when rm.names.username=excluded.username then excluded.username else null end;
commit;
select count(*) as models, count(*) filter(where rarity='MR') as mr, (select count(*) from rm.names) as usernames from rm.catalog;
`;
writeFileSync(new URL('../../dist/remaster-online-reinstall.sql',import.meta.url),read('reset-legacy.sql')+repair+fresh.slice(fresh.indexOf('set local search_path'),-8)+restore);
