-- 重置版在线六榜增量补丁。仅在重置版库执行，不重建存档。
-- 依赖现有 leaderboard_players、frontier_guard.online_gpu 和在线 GPU 心跳。
-- 首次安装后，玩家下一次正常上报时纳入两个新榜，避免沿用带活动加成的旧成绩。
begin;

-- 重置版客户端已在本地结算 GPU。沿用心跳协议，避免同时在云端发奖；
-- 当服务端没有 local_rewards 标记时，旧客户端会把每次心跳都当作恢复连接。
do $setup$
begin
  if to_regprocedure('frontier_guard.local_online_gpu_enabled()') is null then
    execute 'create function frontier_guard.local_online_gpu_enabled() returns boolean language sql immutable as ''select true''';
    revoke all on function frontier_guard.local_online_gpu_enabled() from public, anon, authenticated;
  end if;
  perform online_time from frontier_guard.online_gpu limit 0;
end;
$setup$;

alter table public.leaderboard_players add column if not exists online_seconds bigint;

-- 从服务器认可的累计时长取快照。不能由客户端指定，不以首次注册时间代替在线时间。
create or replace function frontier_guard.remaster_rank_time() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.online_seconds := coalesce((select greatest(0, floor(extract(epoch from g.online_time)))::bigint
    from frontier_guard.online_gpu g where g.player_id = new.player_id), 0);
  return new;
end;
$$;
revoke all on function frontier_guard.remaster_rank_time() from public, anon, authenticated;
drop trigger if exists remaster_rank_time on public.leaderboard_players;
create trigger remaster_rank_time before insert or update on public.leaderboard_players
for each row execute function frontier_guard.remaster_rank_time();

-- PostgreSQL 的单参数 log 是常用对数。零值按 1 取对数；不封顶，排序用原始精度。
alter table public.leaderboard_players add column if not exists rating double precision generated always as (
  case when online_seconds is not null and lifetime is not null and power is not null and achievements is not null then
    0.1::double precision * dex + 5 * (stage + achievements)
    + 10 * (log(greatest(1::double precision, tps)) + log(greatest(1::double precision, lifetime)))
    + 20 * log(greatest(1::double precision, power))
    + 50 * log(greatest(1::double precision, pulls))
    + 100 * log(greatest(1::double precision, online_seconds)) - 100
  end
) stored;
create index if not exists remaster_online_rank on public.leaderboard_players(online_seconds desc, player_id) where online_seconds is not null;
create index if not exists remaster_rating_rank on public.leaderboard_players(rating desc, player_id) where rating is not null;
notify pgrst, 'reload schema';
commit;
select true as remaster_six_boards_ready;
