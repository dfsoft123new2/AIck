-- 重置版在线服：仅从旧版升级。永久清空游戏进度、管理权限、处罚与社区数据，保留 Auth 账号。
-- 仅限专用项目，请先备份、停服；整份一次执行，不要选段。重复运行将被拒绝。
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '8s';
select pg_advisory_xact_lock(661842733);
create temporary table preserved_names(uid uuid primary key,username text unique not null) on commit drop;
do $reset$
declare names text; f record; has_game boolean:=to_regclass('frontier_guard.accounts') is not null or to_regclass('frontier_guard.score_holds') is not null;
begin
 if to_regnamespace('rm') is not null then raise exception 'RESET_STOP: rm already exists. Do not repeat this installation.'; end if;
 if not has_game and to_regclass('remaster_entry.names') is null then raise exception 'RESET_STOP: legacy game not identified'; end if;
 if to_regclass('remaster_entry.names') is not null then
  insert into pg_temp.preserved_names select uid,username from remaster_entry.names;
 end if;
 if has_game and to_regclass('frontier_guard.login_names') is not null then
  insert into pg_temp.preserved_names select n.player_id,n.username from frontier_guard.login_names n join auth.users u on u.id=n.player_id where not u.is_anonymous and u.email_confirmed_at is not null on conflict(uid) do update set username=case when excluded.username=preserved_names.username then excluded.username else null end;
 end if;
 if exists(select from pg_trigger where tgrelid='auth.users'::regclass and tgname='remaster_bind_name' and tgfoid is distinct from to_regprocedure('remaster_entry.bind_name()')) then raise exception 'RESET_STOP: unexpected Auth trigger'; end if;
 drop trigger if exists remaster_bind_name on auth.users;
 if has_game then
  drop view if exists frontier_guard.remaster_catalog restrict;
  if to_regclass('public.leaderboard_players') is not null then drop function if exists frontier_guard.flags(public.leaderboard_players) restrict; end if;
  if to_regclass('frontier_guard.player_titles') is not null then drop function if exists frontier_guard.title_appearance(frontier_guard.player_titles) restrict; end if;
 end if;
 -- Only known tables. External dependencies abort the transaction instead of cascading.
 select string_agg(format('%I.%I',n.nspname,c.relname),',') into names from pg_class c join pg_namespace n on c.relnamespace=n.oid where c.relkind='r' and (
 (n.nspname='remaster_entry' and c.relname in ('names','buckets')) or
 (has_game and n.nspname='public' and c.relname in ('leaderboard_players','leaderboard_hits')) or
 (has_game and n.nspname='frontier_guard' and c.relname in ('accounts','admin_card_claims','administrator','audit','chat_messages','cloud_card_receipts','community_claims','community_posts','community_seen','debug_guard_exemptions','draw_admissions','draw_requests','draw_save_budgets','draw_status','gpu_reviews','inventory_snapshots','item_orders','login_names','notices','online_gpu','packet_attempts','packet_credits','packet_permissions','personal_hotspots','player_titles','remaster_locks','reset_epochs','score_holds','tier3_bans','world_events')));
 if names is not null then execute 'drop table '||names||' restrict'; end if;
 for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace where p.prokind='f' and (
 (n.nspname='public' and (p.proname='remaster_entry_gate' or (has_game and p.proname in ('frontier_account','frontier_account_request','frontier_admin','frontier_admin_card','frontier_admin_packet_controls','frontier_admin_personal_hotspot','frontier_admin_player','frontier_admin_progress','frontier_admin_title_inventory','frontier_admit_draws','frontier_chat','frontier_chat_v2','frontier_community_chat','frontier_community_claim','frontier_community_image','frontier_community_inbox','frontier_community_publish','frontier_community_publish_lucky','frontier_debug_guard','frontier_draw_status','frontier_grant_all_cards','frontier_grant_all_cards_v2','frontier_inventory_sync','frontier_inventory_totals','frontier_lab_status','frontier_lab_titles','frontier_online_gpu','frontier_packet_access','frontier_packet_details','frontier_packet_wallet','frontier_personal_hotspot','frontier_remaster_guard','frontier_remaster_unlock','frontier_report_balances','frontier_report_gpu','frontier_reset_progress','frontier_send_notice','frontier_send_packet','frontier_send_private_gift','frontier_session','frontier_title_customize','frontier_title_equip','frontier_title_grant','frontier_title_inventory','frontier_title_milestones','frontier_username_internal','frontier_world_event','leaderboard_totals')))) or
 (n.nspname='remaster_entry' and p.proname in ('bind_name','take')) or
 (has_game and n.nspname='frontier_guard' and p.proname in ('apply_auto_ban','assert_unlocked','ban_over_progress','check_account_progress','check_cloud_card_progress','check_draw_save_budget','check_hidden_copies','check_inventory_hidden_copies','check_pull_limit','check_reported_progress_limits','check_reported_pull_count','check_saved_achievement_limit','check_saved_pull_count','check_score','cloud_card_cells','cloud_model_ids','cloud_model_tiers','cloud_public_inventory','cloud_relic_ids','community_check_image','community_locked','community_pending','community_publish','consume_draw_admission','flags','hold_details','impossible_training','is_held','local_online_gpu_enabled','packet_earned_tokens','packet_has_required_pulls','packet_qualified','packet_refund','personal_hotspot_for','protect_tier3_hold','refresh_cloud_inventory','remaster_limit','remaster_rank_time','remaster_save_limit','remaster_score_limit','remaster_time_limit','report_balances','title_appearance','title_inventory','use_cloud_dex','use_cloud_inventory','valid_save_number','world_event_gpu'))) loop
  execute format('drop function %s restrict',f.signature);
 end loop;
 if has_game then drop schema frontier_guard restrict; end if;
 drop schema if exists remaster_entry restrict;
end $reset$;
