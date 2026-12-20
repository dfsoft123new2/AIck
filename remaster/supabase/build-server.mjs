import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const file=p=>new URL(p,import.meta.url);
const literal=x=>"'"+JSON.stringify(x).replaceAll("'","''")+"'::jsonb";
export async function buildServer({MODELS,TIERS,TECH,ACH,VARIANTS,UPGRADES}) {
  const models=MODELS.map(({id,n,lab,t,base})=>({id,name:n,lab,tier:t,rarity:TIERS[t].id,base:base??TIERS[t].base}));
  assert(models.every(m=>m.id && m.name && m.lab && Number.isInteger(m.tier) && m.base>0));
  assert.equal(new Set(models.map(m=>m.id)).size,models.length);
  assert(models.some(m=>m.id==='rm-adaline' && m.tier===0));
  assert.equal(VARIANTS.length,5);
  const caps=arr=>Object.fromEntries(arr.map(t=>[t.key,t.max??Number.MAX_SAFE_INTEGER]));
  const data={catalog:models,tech:caps(TECH),up:caps(UPGRADES),ach:ACH.map(a=>a.id)};
  // Existing deployments validate every save against rm.rules, independently of the client.
  const raised = {luck:data.tech.luck,leak:data.tech.leak};
  assert(raised.luck>=12 && raised.leak>=7);
  await writeFile(file('../../dist/remaster-online-gpu-caps.sql'),`-- Existing online game only. Safe to repeat; never lowers newer caps.
begin;
set local lock_timeout = '5s';
lock table rm.rules in share row exclusive mode;
do $$
declare current_caps jsonb;
begin
  select tech into strict current_caps from rm.rules;
  if jsonb_typeof(current_caps->'luck') is distinct from 'number' or
     jsonb_typeof(current_caps->'leak') is distinct from 'number' then
    raise exception 'Unexpected rm.rules.tech; no changes applied';
  end if;
  update rm.rules set tech = tech || jsonb_build_object(
    'luck', greatest((tech->>'luck')::int, ${raised.luck}),
    'leak', greatest((tech->>'leak')::int, ${raised.leak}))
  where (tech->>'luck')::int < ${raised.luck} or (tech->>'leak')::int < ${raised.leak};
end $$;
commit;
select tech->>'luck' as luck_max, tech->>'leak' as leak_max from rm.rules;
`);
  const parts=await Promise.all(['guard','progress','world','ornaments','community'].map(n=>readFile(file(n+'.sql'),'utf8')));
  const onlineGpu=parts[1].match(/create function public\.frontier_online_gpu\([\s\S]*?end \$\$;/)?.[0];
  assert(onlineGpu?.includes("interval '120 seconds'"));
  await writeFile(file('../../dist/remaster-online-background-time.sql'),`-- 重置版在线服：允许后台标签页的低频心跳累计在线时间。不会改动存档或账号数据。
begin;
set local lock_timeout='5s';
${onlineGpu.replace('create function','create or replace function')}
notify pgrst,'reload schema';
commit;
`);
  const lab=await readFile(file('lab.sql'),'utf8');
  const session=parts[2].match(/create function public\.frontier_session[\s\S]*?end \$\$;/)[0];
  const nextSession=session.replace("'orders',coalesce", "'drawTicket',rm.ticket(me),'orders',coalesce");
  assert.notEqual(session,nextSession);
  parts[2]=lab+'\n'+parts[2].replace(session,()=>nextSession);
  await writeFile(file('../../dist/remaster-online-lab.sql'),`begin;
set local lock_timeout='5s';
${lab}
${nextSession.replace('create function','create or replace function')}
notify pgrst,'reload schema';
commit;`);
  const direct=await readFile(file('direct.sql'),'utf8');
  await writeFile(file('../../dist/remaster-online-direct.sql'),"begin;\n"+direct+"\nnotify pgrst,'reload schema';\ncommit;\n");
  const grantDesign=parts[3].split('create function public.frontier_ornament_grant')[1].split('end $$;')[0];
  await writeFile(file('../../dist/remaster-online-chat-plus.sql'),`begin;
${direct}
create or replace function public.frontier_ornament_grant${grantDesign}end $$;
revoke all on function public.frontier_ornament_grant from public,anon,service_role;
grant execute on function public.frontier_ornament_grant to authenticated;
notify pgrst,'reload schema';
commit;`);
  const faces=await readFile(file('reactions.sql'),'utf8');
  const chatFn=parts[4].match(/create function public\.frontier_community_chat\([\s\S]*?end \$\$;/)[0];
  const withFaces=chatFn.replace('select m.id,m.player_id','select rm.faces(m.id,me,false) faces,m.id,m.player_id');
  const directFaces=direct.replace('select id,body,play,stamp','select rm.faces(id,me,true) faces,id,body,play,stamp');
  assert(withFaces!==chatFn && directFaces!==direct);
  await writeFile(file('../../dist/remaster-online-reactions.sql'),`begin;
set local lock_timeout='5s';
${directFaces.slice(0,directFaces.indexOf('create or replace function public.frontier_direct'))}
${faces}
${withFaces.replace('create function','create or replace function')}
${directFaces.slice(directFaces.indexOf('create or replace function public.frontier_direct'))}
notify pgrst,'reload schema';
commit;`);
  const cut=directFaces.indexOf('create or replace function public.frontier_direct');
  const sql=[...parts.slice(0,4),directFaces.slice(0,cut),parts[4].replace(chatFn,()=>faces+"\n"+withFaces),directFaces.slice(cut)].join('\n').replace(/@@(\w+)@@/g,(_,key)=>literal(data[key]));
  const ornaments=parts[3],community=parts[4].slice(parts[4].indexOf('alter table rm.messages'));
  const customize=parts[2].split('create function public.frontier_title_customize')[1].split('end $$;')[0];
  const social='create function public.frontier_title_customize'+customize+'end $$;\n'+ornaments+'\n'+community.slice(0,community.indexOf('create function public.frontier_community_image'));
  assert(social.includes("p_action='share_stats'"));
  await writeFile(file('../../dist/remaster-online-chat-social.sql'),`-- 重置版在线服：聊天室互动与展示，可重复执行，保留已有消息和存档。
begin;
set local lock_timeout='5s';
${social.replaceAll('create function ','create or replace function ')}
revoke all on function public.frontier_wardrobe, public.frontier_ornament_grant from public,anon,service_role; grant execute on function public.frontier_wardrobe, public.frontier_ornament_grant to authenticated;
revoke all on function public.frontier_community_chat(text,uuid,text,text,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.frontier_community_chat(text,uuid,text,text,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
`);
  await writeFile(file('../../dist/remaster-online-ornaments.sql'),await readFile(file('../../dist/remaster-online-chat-social.sql')));
  const patch=ornaments+'\n'+community;
  const packetGrants=[...patch.matchAll(/^create (?:or replace )?function public\.(\w+)\(/gmi)].map(([,n])=>`revoke all on function public.${n} from public,anon,authenticated,service_role; grant execute on function public.${n} to authenticated;`).join('\n');
  await writeFile(file('../../dist/remaster-online-packets.sql'),`begin;
set local lock_timeout='5s';
${patch.replaceAll('create function ','create or replace function ')}
${packetGrants}
revoke all on rm.packets,rm.packet_reservations from public,anon,authenticated;
revoke all on function rm.reserve_packet(),rm.packet_access(uuid) from public,anon,authenticated;
notify pgrst,'reload schema';
commit;`);
  const binding=sql.slice(sql.indexOf('create function rm.register_name'),sql.indexOf('create function rm.identity()'));
  assert(binding.includes('create function public.remaster_entry_gate'));
  await writeFile(file('../../dist/remaster-online-repair-names.sql'),`-- 重置版在线服：修复用户名绑定。不会改名、合并账号或修改存档。
begin;
set local lock_timeout='5s';
${binding.replaceAll('create function ','create or replace function ')}
revoke all on function rm.register_name() from public,anon,authenticated;
revoke all on function public.remaster_entry_gate(text,text,text,text) from public,anon,authenticated;
grant execute on function public.remaster_entry_gate(text,text,text,text) to service_role;
commit;
select (select count(*) from rm.names) as bound,
 count(*) filter(where u.raw_app_meta_data->>'frontier_username' is not null and n.username is distinct from (u.raw_app_meta_data->>'frontier_username')) as needs_review,
 count(*) filter(where n.uid is null and u.raw_app_meta_data->>'frontier_username' is null) as no_login_name
from auth.users u left join rm.names n on n.uid=u.id;
`);
  const rpc=[...sql.matchAll(/^create (?:or replace )?function public\.(\w+)\(/gmi)].map(m=>m[1]);
  assert.equal(new Set(rpc).size,rpc.length);
  const grants=rpc.map(n=>`revoke all on function public.${n} from public, anon, authenticated, service_role;\ngrant execute on function public.${n} to ${n==='remaster_entry_gate'?'service_role':'authenticated'};`).join('\n');
  const header=`-- 算力祈愿 · 重置版在线专用 | 空 Supabase 项目一次性初始化，不是升级脚本。
-- ${models.length} 款模型 / ${models.length*5} 图鉴 / ${ACH.length} 成就 / ${TECH.length} 研究
begin;
set local search_path = pg_catalog, public;
do $$ begin
 if to_regnamespace('rm') is not null or to_regclass('public.leaderboard_hits') is not null or exists (select from pg_proc where pronamespace='public'::regnamespace and proname in (${rpc.map(n=>`'${n}'`).join(',')})) or to_regclass('public.leaderboard_players') is not null then
   raise exception 'EXISTING_GAME: 请换用空项目，不要在已有游戏库执行';
 end if;
end $$;`;
  await writeFile(file('../../dist/remaster-online-fresh.sql'),[header,sql,grants,`revoke all on all functions in schema rm from public,anon,authenticated;
revoke all on all tables in schema rm from public,anon,authenticated;
notify pgrst,'reload schema';
commit;\n`].join('\n'));
  console.log(`独立 SQL：${models.length} models, ${rpc.length} RPC`);
}

