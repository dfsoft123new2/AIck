// Account entry is the only online boot path. Auth and game RPC readiness are separate.
const accountDialog = $('#accountDialog'), accountLockDialog = $('#accountLock');
const accountForm = $('#accountForm'), accountName = accountForm.elements.login_name;
const accountPassword = accountForm.elements.password, accountSubmit = $('#accountSubmit');
const accountStatus = $('#accountFormStatus'), entryMode = $('#entryMode'), entryRetry = $('#entryRetry');
let registering=false, entryBusy=false;
async function entryRequest(body) {
  const response=await fetch(new URL('/functions/v1/frontier-entry',WORLD_CONFIG.url),{
    method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
    headers:{apikey:WORLD_CONFIG.key,'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout(35000),
  });
  const data=await response.json().catch(()=>null);
  if (response.status===404) entryFail('entry_missing');
  if (response.status===429) entryFail('account_rate_limit');
  if (!response.ok || !data) entryFail(data?.code||'username_unavailable');
  return data;
}
function refreshEntrySubmit() { accountSubmit.disabled=entryBusy || !!account.uid; }
const verifiedPlayer = u => !!u?.id && !u.is_anonymous && !!u.email && !!u.email_confirmed_at;
const sameAccount = session => verifiedPlayer(session?.user) && session.user.id === account.uid;

function renderAccountPanel() {
  $('#accountPref').hidden = !account.uid;
  $('#accountSummary').textContent = account.blocked || [account.loginName,account.savedAt ?
    '上次同步 ' + new Date(account.savedAt).toLocaleTimeString('zh-CN') : '等待首次同步'].join(' · ');
  $('#accountLogin').textContent = '切换账号';
  $('#accountLogout').hidden = false;
  $('#accountLogin').disabled = $('#accountLogout').disabled = account.working;
}
function showAccountLock(message,canReload = false) {
  $('.shell').inert = true;
  $('#accountLockDetail').textContent = message;
  $('#accountLockReload').hidden = !canReload;
  if (!accountLockDialog.open) accountLockDialog.showModal();
}
for (const dialog of [accountLockDialog, accountDialog]) dialog.addEventListener('cancel',e=>e.preventDefault());
$('#accountLockReload').onclick = () => location.reload();
async function leaveAccount() {
  if (account.working) return;
  const target = account.blocked ? $('#accountLockStatus') : $('#accountSummary');
  if (S.packetDebit && !account.blocked && moderation.level !== 2) {
    target.textContent = '请先等红包结算完成。'; return;
  }
  beginAccountSwitch();
  try {
    await waitForBoard(cloud.board);
    await flushOutgoingAccount();
    unwrap(await accountClient().auth.signOut({scope:'local'}));
    simulationReady = false;
    cloud.board.presence?.disconnect();
    lsDel(ACCOUNT_KEY);
    location.reload();
  } catch {
    finishAccountSwitch();
    target.textContent = '未能退出，请检查网络与存档同步状态后重试。';
  }
}
$('#accountLockLogin').onclick = $('#accountLogin').onclick = $('#accountLogout').onclick = leaveAccount;
function entryForm(register, message = '') {
  registering = register;
  accountPassword.value='';
  accountPassword.minLength=register?8:1;
  accountPassword.autocomplete=register?'new-password':'current-password';
  accountName.maxLength=register?24:254;
  if (register && accountName.value.includes('@')) accountName.value='';
  accountName.placeholder=register?'3–24 位字母、数字或下划线':'用户名或原有邮箱';
  $('#accountNameLabel').textContent=register?'用户名':'账号';
  $('#accountDialogTitle').textContent=register?'创建账号':'登录账号';
  $('#accountNameHelp').hidden=!register;
  $('#accountNameHelp').textContent='用户名不区分大小写，密码至少 8 位。无需邮箱，请妥善保存密码，无法通过邮件找回。';
  accountSubmit.textContent=register?'注册并进入游戏':'登录并读取云档';
  entryMode.textContent=register?'已有账号，去登录':'没有账号，去注册';
  accountStatus.textContent=message;
  if (!accountDialog.open) accountDialog.showModal();
  entryRetry.hidden=true;
  refreshEntrySubmit();
}
entryMode.onclick=()=>{ if (!entryBusy) { entryForm(!registering); accountName.focus(); } };
entryRetry.onclick=()=>{ if (!entryBusy) location.reload(); };
function entryError(e) {
  if (e?.message==='Invalid login credentials') return '账号或密码不正确。';
  if (missingWorldRPC(e)) return '账号已验证，但服务器缺少云存档接口 frontier_account。请管理员部署重置版账号服务后重试。';
  if (accountStale(e) || authSessionLost(e)) return '登录已过期或已在其他设备登录，请重新登录。';
  if (e?.status === 429) return '请求过于频繁，请稍后重试。';
  return ({invalid_credentials:'账号或密码不正确。',email_not_confirmed:'旧邮箱尚未验证。请先点击原邮件中的确认链接，再返回这里登录。',
    invalid_username:'用户名需为 3–24 位英文字母、数字或下划线。',username_taken:'这个用户名已被使用，请换一个或直接登录。',
    weak_password:'密码至少 8 位，最多 72 字节，不能全为空格。',account_rate_limit:'当前网络请求过于频繁，请稍后重试。',
    username_unavailable:'用户名服务未就绪，请检查账号函数及数据库配置。',entry_missing:'服务器尚未部署 frontier-entry 账号服务。',
    entry_ip:'账号服务无法确认网络来源，请联系管理员。',
    registered_login_required:'账号已创建，请使用刚才的用户名和密码登录。',register_uncertain:'未能确认注册结果，请先尝试登录。',
    ENTRY_STORAGE:'无法保存账号，请允许浏览器使用本地存储。',ENTRY_SAVE:'账号已验证，但云端返回的存档无效。请重试或联系管理员。',
    ENTRY_USER:'请使用正式账号登录。',ENTRY_LOCK:'账号状态已变化，请重新登录。',
  })[e?.code] || (account.uid ? '游戏初始化失败，请刷新重试。' : '暂时无法连接账号或存档服务，请检查网络后重试。');
}
function entryFail(code) { throw Object.assign(new Error(code),{code}); }
async function enterVerified(session,explicit) {
  const auth = accountClient().auth;
  // Never trust only the user object in local storage.
  // Independent read-only checks; both must pass before claiming a save.
  const [identity,locked] = await Promise.all([auth.getUser(),readAccountGuard()]);
  const {user} = unwrap(identity);
  if (!verifiedPlayer(user) || user.id !== session.user.id) entryFail('ENTRY_USER');
  if (locked) return;
  accountStatus.textContent = '正在读取云存档…';
  const resume = !explicit && user.id === lsGet(ACCOUNT_KEY);
  let data = await accountCall(resume ? 'resume' : 'claim');
  if (!data?.session_id || !Number.isSafeInteger(data.revision) || data.revision < 0 || !Object.hasOwn(data,'save')) entryFail('ENTRY_SAVE');

  const current = unwrap(await auth.getSession()).session;
  if (current?.user?.id !== user.id || !verifiedPlayer(current.user)) entryFail('ENTRY_LOCK');
  if (!lsSet(ACCOUNT_KEY,user.id)) entryFail('ENTRY_STORAGE');
  await installAccountSession(user,data,data.restored_local === true);
  init();
  accountDialog.close();
  $('#introGo').focus();
}
async function entryRun(action) {
  if (entryBusy || simulationReady) return;
  entryBusy = true;
  const controls = [accountName,accountPassword,entryMode,accountSubmit,entryRetry];
  controls.forEach(el=>el.disabled=true);
  accountStatus.textContent = '正在连接账号服务…';
  try { await action(); }
  catch(e) {
    if (registering && !['registered_login_required','register_uncertain'].includes(e?.code)) {
      accountStatus.textContent=entryError(e);
    } else {
      entryForm(false,entryError(e));
      entryRetry.textContent='重试连接'; entryRetry.hidden=false;
    }
  } finally {
    entryBusy=false;
    controls.forEach(el=>el.disabled=!!account.uid && el!==entryRetry);
    refreshEntrySubmit();
  }
}
accountForm.onsubmit=e=>{
  e.preventDefault();
  if (entryBusy) return;
  const name=accountName.value.trim().toLowerCase(), password=accountPassword.value;
  const legacyEmail=!registering && name.includes('@');
  if (!legacyEmail && !/^[a-z0-9_]{3,24}$/.test(name)) {
    accountStatus.textContent=entryError({code:'invalid_username'}); return;
  }
  if (registering && (!password.trim() || password.length<8 || new TextEncoder().encode(password).length>72)) {
    accountStatus.textContent=entryError({code:'weak_password'}); return;
  }
  void entryRun(async()=>{
    const client=accountClient();
    const result=legacyEmail?unwrap(await client.auth.signInWithPassword({email:name,password})):await signInUsername(client,name,password,registering);
    entryForm(false);
    await enterVerified(result.session,true);
  });
};
async function bootAccount() {
  $('.entry-brand svg').innerHTML = logoSVG();
  const recent = recentAccountNames()[0];
  entryForm(!recent && !lsGet(ACCOUNT_KEY));
  if (recent) accountName.value = recent;
  await entryRun(async()=>{
    if (!initLeaderboard(WORLD_CONFIG)) entryFail('ENTRY_INIT');
    const {session} = unwrap(await accountClient().auth.getSession());
    if (!session || session.user?.is_anonymous) { accountStatus.textContent = ''; return; }
    entryForm(false);
    await enterVerified(session,false);
  });
}
