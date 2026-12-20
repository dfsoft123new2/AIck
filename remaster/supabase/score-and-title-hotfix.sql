-- Remaster incremental hotfix: MR variant score and rating title thresholds.
-- Execute once on the deployed remaster database. Do not run on the legacy game.

create or replace function public.frontier_score(p_row jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); a rm.accounts; s rm.scores; mr_variants numeric:=0; begin
 select * into a from rm.accounts where uid=me;
 if a.level>0 or p_row->>'player_id' is distinct from me::text or coalesce(p_row->>'save_epoch','')<>a.epoch then raise exception 'FRONTIER_SAVE_REPLACED'; end if;
 if rm.suspend(me,rm.excess(a.gpu,(p_row->>'tps')::numeric,(p_row->>'pulls')::numeric,a.seconds,(p_row->>'stage')::numeric)) then return '{"blocked":"FRONTIER_AUTO_BAN"}'; end if;
 s.player_id:=me; s.name:=left(coalesce(p_row->>'name',U&'\\5B9E\\9A8C\\5BA4'),16); s.sig:=p_row->>'sig'; s.sig_variant:=(p_row->>'sig_variant')::int; s.top_cards:=p_row->'top_cards'; s.save_epoch:=a.epoch; s.updated_at:=now();
 if a.save->'baseTps' is null then return '{"pending":true}'; end if;
 s.tps:=(a.save->>'baseTps')::numeric; s.lifetime:=(a.save->>'lifetime')::numeric; s.power:=(a.save->>'basePower')::numeric; s.stage:=(a.save->>'stage')::int; s.pulls:=(a.save#>>'{stats,pulls}')::bigint; s.online_seconds:=a.seconds;
 select count(*) into s.dex from jsonb_each(a.save->'cards') c cross join lateral jsonb_array_elements_text(c.value) v(n) where v.n::numeric>0;
 select count(*) into mr_variants from jsonb_each(a.save->'cards') c join rm.catalog cat on cat.id=c.key and cat.tier=10 cross join lateral jsonb_array_elements_text(c.value) v(n) where v.n::numeric>0;
 select count(*) into s.achievements from jsonb_each(a.save->'ach') where value not in ('false','null','0');
 if pg_column_size(p_row)>16384 then raise exception 'FRONTIER_INVALID_PROGRESS'; end if;
 s.rating:=round(0.1*s.dex+mr_variants+5*(s.stage+s.achievements)+10*(log(greatest(1,s.tps))+log(greatest(1,s.lifetime)))+20*log(greatest(1,s.power))+50*log(greatest(1,s.pulls::numeric))+100*log(greatest(1,a.seconds::numeric))-100,2);
 insert into rm.scores select s.* on conflict(player_id) do update set (name,sig,sig_variant,tps,dex,stage,pulls,power,achievements,lifetime,online_seconds,rating,top_cards,save_epoch,updated_at)=(s.name,s.sig,s.sig_variant,s.tps,s.dex,s.stage,s.pulls,s.power,s.achievements,s.lifetime,s.online_seconds,s.rating,s.top_cards,s.save_epoch,s.updated_at);
 return jsonb_build_object('rating',s.rating);
end $$;

create or replace function rm.admin_score_breakdown(a rm.accounts, s rm.scores default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare dex numeric:=coalesce(s.dex,(select count(*) from jsonb_each(coalesce(a.save->'cards','{}'::jsonb)) c cross join lateral jsonb_array_elements_text(c.value) v(n) where v.n::numeric>0)); mr_variants numeric:=(select count(*) from jsonb_each(coalesce(a.save->'cards','{}'::jsonb)) c join rm.catalog cat on cat.id=c.key and cat.tier=10 cross join lateral jsonb_array_elements_text(c.value) v(n) where v.n::numeric>0); stage numeric:=coalesce(s.stage,(a.save->>'stage')::numeric,0); achievements numeric:=coalesce(s.achievements,(select count(*) from jsonb_each(coalesce(a.save->'ach','{}'::jsonb)) where value not in ('false','null','0'))); tps numeric:=coalesce(s.tps,(a.save->>'baseTps')::numeric,0); lifetime numeric:=coalesce(s.lifetime,(a.save->>'lifetime')::numeric,0); power numeric:=coalesce(s.power,(a.save->>'basePower')::numeric,0); pulls numeric:=coalesce(s.pulls,(a.save#>>'{stats,pulls}')::numeric,0); online_seconds numeric:=greatest(0,coalesce(a.seconds,0)); dex_part numeric:=0.1*dex; mr_variant_part numeric:=mr_variants; progress_part numeric:=5*(stage+achievements); production_part numeric:=10*(log(greatest(1,tps))+log(greatest(1,lifetime))); power_part numeric:=20*log(greatest(1,power)); pulls_part numeric:=50*log(greatest(1,pulls)); online_part numeric:=100*log(greatest(1,online_seconds)); total numeric; begin total:=round(dex_part+mr_variant_part+progress_part+production_part+power_part+pulls_part+online_part-100,2); return jsonb_build_object('dex',dex,'stage',stage,'achievements',achievements,'tps',tps,'lifetime',lifetime,'power',power,'pulls',pulls,'online_seconds',online_seconds,'dex_part',round(dex_part,2),'mr_variants',mr_variants,'mr_variant_part',round(mr_variant_part,2),'progress_part',round(progress_part,2),'production_part',round(production_part,2),'power_part',round(power_part,2),'pulls_part',round(pulls_part,2),'online_part',round(online_part,2),'offset',-100,'total',total); end $$;

create or replace function public.frontier_title_milestones(p_draws jsonb default null,p_peak_tps numeric default null,p_epoch text default null)
returns int language plpgsql security definer set search_path='' as $$
declare me uuid:=rm.actor(); s rm.scores; n int; begin
 select * into s from rm.scores where player_id=me and save_epoch=coalesce(p_epoch,'');
 insert into rm.titles(uid,name,color,style) select me,v.name,'#ffdb95','auto' from (values (U&'\661F\7089\521D\9E23',s.tps>=1e24),(U&'\6052\5E8F\94F8\754C',s.tps>=1e28),(U&'\65E0\5C3D\6E90\6F6E',s.tps>=1e32),(U&'\661F\6838\88C2\754C',s.power>=1e16),(U&'\5F15\529B\7EC8\57DF',s.power>=1e20),(U&'\6982\7387\89C2\6D4B',s.pulls>=1e7),(U&'\661F\6D77\7A77\4E3E',s.pulls>=1e8),(U&'\56E0\679C\5C3D\7B97',s.pulls>=1e9),(U&'\661F\6E0A\89E3\7801',s.rating>=2500),(U&'\7EF4\5EA6\8DC3\8FC1',s.rating>=3000),(U&'\5947\70B9\7EC8\89C1',s.rating>=3500))v(name,ok) where v.ok on conflict do nothing;
 get diagnostics n=row_count; return n; end $$;

