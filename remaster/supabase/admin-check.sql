-- 只读核对，不授予权限。填登录用户名，不是实验室昵称。
with input as (select lower(btrim('替换为登录用户名', E' \t\r\n　')) as login_name)
select i.login_name, n.uid as user_uid, (a.uid is not null) as is_admin,
  case when n.uid is null then '未找到登录名，请核对项目和登录用户名'
       when u.is_anonymous or u.email_confirmed_at is null then '账号未确认或为匿名账号'
       else '已找到，请核对 Authentication 的 User UID' end as status
from input i left join rm.names n on n.username=i.login_name
left join auth.users u on u.id=n.uid left join rm.admins a on a.uid=n.uid;
