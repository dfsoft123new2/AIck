-- 仅在本项目 SQL Editor 执行。请填登录用户名（旧邮箱账号填完整邮箱）和 Authentication 中的 User UID，勿用邮箱前缀。
do $admin$
declare
  login_name text := lower(btrim('替换为登录用户名', E' \t\r\n　'));
  user_id uuid := btrim('替换为用户UUID', E' \t\r\n　')::uuid;
  bound_name text;
  auth_email text;
begin
  select lower(u.email) into auth_email from auth.users u where u.id=user_id for update;
  if not found then
    raise exception '当前项目没有这个 User UID。请检查是否复制了邮箱前缀、会话 ID 或其他项目的 UID。';
  end if;
  select n.username into bound_name from rm.names n where n.uid=user_id for update;
  if not found then
    -- Legacy email sign-in does not create a row in rm.names.
    if auth_email is null or auth_email not like '%@%' or auth_email like '%@frontier-login.invalid'
       or auth_email is distinct from login_name then
      raise exception '此 UID 未绑定用户名。旧账号请填写完整登录邮箱；新版账号请检查绑定。未授权。';
    end if;
  elsif bound_name is distinct from login_name then
    raise exception '登录名不匹配：该 UID 绑定的是 %。请先核对账号归属，未授权。', bound_name;
  end if;
  if not exists(select from auth.users u where u.id=user_id and not coalesce(u.is_anonymous,false) and u.email_confirmed_at is not null) then
    raise exception '账号未确认或为匿名账号，未授权。';
  end if;
  insert into rm.admins(uid) values(user_id) on conflict(uid) do nothing;
end $admin$;

select n.username as login_name, a.uid, true as is_admin
from rm.admins a left join rm.names n on n.uid=a.uid order by n.username;
