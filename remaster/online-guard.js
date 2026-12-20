// A report locks only the current authenticated account. Authority remains in rm.accounts.
const debugGuardDialog = $('#debugGuard');
let guardStopped=false,guardReport=null,guardBusy=false,guardTimer;
let scriptBlocked=false;
const debugGuardBlocksPlay=()=>guardStopped || scriptBlocked;
const guardTitle=debugGuardDialog.querySelector('h1,h2,h3,[id="debugGuardTitle"]');
const guardDetail=$('#debugGuardDetail').textContent;
function guardMode(script) {
  if (guardTitle) guardTitle.textContent=script?'游戏已暂停':'账号已锁定';
  $('#debugGuardDetail').textContent=script?'检测到此页有油猴脚本信号，抽卡已暂停。请停用此站的油猴脚本后刷新。':guardDetail;
  $('#debugGuardScriptActions').hidden=!script;
  $('#debugGuardUnlock').hidden=script;
  $('#debugGuardScriptStatus').textContent='';
}
function scanPageTools() {
  if (guardStopped) return;
  const blocked=tampermonkeyPageSignal();
  if (blocked===scriptBlocked) return;
  scriptBlocked=blocked;
  resetAutoPull();
  guardMode(blocked);
  if (!blocked) debugGuardDialog.close();
  else if (!debugGuardDialog.open) debugGuardDialog.showModal();
}
$('#debugGuardScriptCheck').onclick=()=>{
  scanPageTools();
  if (scriptBlocked && !guardStopped) $('#debugGuardScriptStatus').textContent='仍检测到油猴脚本信号。';
};
function showGuard(code) {
  guardStopped=true;
  guardMode(false);
  $('#debugGuardCode').textContent=code || '等待服务器确认';
  $('#debugGuardStatus').textContent=code?'请关闭调试工具并将编号交给管理员。解锁后将自动刷新。':'正在同步账号锁，断网后将自动重试。';
  if (!debugGuardDialog.open) debugGuardDialog.showModal();
  guardTimer ??= setInterval(refreshAccountGuard,8000);
}
async function readAccountGuard(reason=null) {
  const result=unwrap(await accountClient().rpc('frontier_remaster_guard',{p_reason:reason}));
  if (!result?.uid || typeof result.locked!=='boolean') throw Error('ENTRY_LOCK');
  if (result.locked) { guardReport=null; showGuard(result.code); }
  return result.locked;
}
async function refreshAccountGuard() {
  if (guardBusy) return;
  guardBusy=true;
  try { if (!await readAccountGuard(guardReport) && guardStopped && !guardReport) location.reload(); }
  catch { if(guardStopped) $('#debugGuardStatus').textContent='无法连接服务器，稍后自动重试。'; }
  finally { guardBusy=false; }
}
function initDebugGuard() {
  const probe=()=>{
    if (guardStopped || document.hidden) return;
    scanPageTools();
    if (!account.uid) return;
    const mobile=document.querySelector('#__vconsole .vc-panel');
    let reason=erudaPanelOpen()?'eruda':mobile?.closest('.vc-toggle') && mobile.offsetHeight && getComputedStyle(mobile).visibility==='visible'?'vconsole':null;
    if (!reason) {
      const start=performance.now();
      debugger;
      if (!document.hidden && performance.now()-start>1500) reason='desktop';
    }
    if(reason) { guardReport=reason; showGuard(); void refreshAccountGuard(); }
  };
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) scanPageTools(); });
  setInterval(probe,2300); probe();
}
debugGuardDialog.oncancel=e=>e.preventDefault();
$('#debugGuardRefresh').onclick=refreshAccountGuard;
function debugGuardAdminHTML(){return `<details class="admin-notice" id="debugGuardAdmin"><summary>账号调试锁 · 单次解除</summary><form><input class="input" name="code" required placeholder="玩家提供的解除编号" maxlength="36"><button class="btn small">解除本次锁定</button><p role="status"></p></form></details>`;}
function refreshDebugGuardAdmin(){const box=$('#debugGuardAdmin');if(box)box.hidden=!canGrantAllCards();}
function bindDebugGuardAdmin(){
  refreshDebugGuardAdmin();
  $('#debugGuardAdmin form').onsubmit=async e=>{
    e.preventDefault();const form=e.currentTarget,out=form.querySelector('[role=status]');
    try {const ok=unwrap(await accountClient().rpc('frontier_remaster_unlock',{p_code:form.elements.code.value.trim()}));out.textContent=ok?'本次锁定已解除。':'编号无效或已处理。';}
    catch {out.textContent='解除失败，请检查权限及编号。';}
  };
}
