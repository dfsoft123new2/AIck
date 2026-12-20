// Online guests can retry loading their cache, never transfer progress through files.
const saveRecoveryDialog = $('#saveRecoveryDialog');
$('#saveRecoveryReload').onclick = () => location.reload();
function showOnlineSaveError(title, detail) {
  $('#saveRecoveryTitle').textContent = title;
  $('#saveRecoveryDetail').textContent = detail;
  if (!saveRecoveryDialog.open) saveRecoveryDialog.showModal();
}
function showSaveVaultLoadError(error, guestRaw = undefined) {
  const message = guestRaw !== undefined
    ? guestRaw === null ? '浏览器未允许读取本机游客档。' : '本机游客档格式异常，未开始新游戏。'
    : error instanceof SyntaxError ? '存档数据损坏。' : error.message;
  showOnlineSaveError('本机存档无法读取', message + ' 原存档未被覆盖。');
}
function showGuestSaveWriteError() {
  showOnlineSaveError('游客档未保存', '浏览器未能写入在线游客缓存，抽卡已暂停。请检查浏览器存储权限后重新载入，登录账号后由云档保存进度。');
}
function closeGuestSaveWriteError() {
  if (saveRecoveryDialog.open) saveRecoveryDialog.close();
}

function renderSaveVaultPrefs() {
  $('#saveVaultPref').hidden = !saveVaultManagesLocal();
  $('#saveVaultStatus').textContent = saveVaultError;
}
$('#saveVaultNow').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await withSaveVaultWrite(() => persistOfflineSave(S));
    toast('本机存档已写入');
  } catch (error) { reportSaveVaultError(error); }
  finally { button.disabled = false; }
});
saveRecoveryDialog.addEventListener('cancel', event => event.preventDefault());
window.addEventListener('storage', event => {
  if (saveVaultManagesLocal() && simulationReady && (event.key === SAVE_VAULT_KEY || event.key === SAVE_KEY || event.key === null) &&
      saveVaultChangedElsewhere()) reportSaveVaultError(saveVaultConflictError());
});
