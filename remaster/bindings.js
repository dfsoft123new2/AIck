/* =================== BINDINGS =================== */
function on(sel, ev, fn) { const el = $(sel); if (el) el.addEventListener(ev, fn); }
on('#rail', 'click', e => { const b = e.target.closest('.nav-btn[data-view]'); if (!b) return; const v = b.dataset.view; if (location.hash !== '#' + v) location.hash = '#' + v; else showView(v); });
on('#packs', 'click', e => { const b = e.target.closest('[data-pack]'); if (!b) return; const id = Number(b.dataset.pack); if (S.pack !== id) resetAutoPull(); S.pack = id; playTick(); markDirty('pull'); renderActive(true); });
on('#upLab', 'change', e => {
  if (!chooseUpLab(e.currentTarget.value)) { renderUpBanner(); return; }
  renderUpBanner();
  if (news?.def.type === 'uplab') renderNews();
  saveLocal();
});
let manualFrame = 0, previousManual = -Infinity;
function manualPull(button) {
  const now = performance.now();
  const rapid = now - previousManual < 230;
  if (!doPull(false, rapid ? null : button) || pureMode) return;
  previousManual = now;
  if (rapid) lastResultMeta.fly = false;
  markDirty('pullLite');
  if (!manualFrame) manualFrame = requestAnimationFrame(() => {
    manualFrame = 0;
    if (currentView === 'pull' && !pureMode && (dirty.has('pullLite') || dirty.has('pull'))) renderActive(true);
  });
}
on('#pullBtn', 'click' , e => {
  if (!DEV_BUILD && !e.isTrusted) return;
  if (!pureMode) initAudio();
  manualPull(e.currentTarget);
});
on('#pureModeBtn', 'click', () => setPureMode(!pureMode));
on('#autoSw', 'click', e => {
  if ((!DEV_BUILD && !e.isTrusted) || debugGuardBlocksPlay()) return;
  initAudio(); setNormalAutoPull(!S.auto); renderPullBox();
});
on('#autoModeOfficial', 'click', e => {
  if (!e.isTrusted || drawPlayBlocked()) return;
  if (setOfficialRapidPull(!officialRapidPull)) renderPullBox();
});
for (const sel of ['#results', '#vault', '#benchHero', '#dexLabs', '#dexSeries']) on(sel, 'click', e => { const b = e.target.closest('[data-model]'); if (b) openDetail(b.dataset.model, Number(b.dataset.modelVariant)); });
on('#dexTier', 'change', filterDexTier);
on('#dexSearch', 'input', filterDexTier);
on('#jumpDexFilter', 'click', () => {
  $('#dexLabs .dex-labs-head').scrollIntoView({block:'center'});
  $('#dexSearch').focus({preventScroll:true});
});
on('#sortSeg', 'click', e => { const b = e.target.closest('[data-sort]'); if (!b) return; vaultSort = b.dataset.sort; for (const x of $$('#sortSeg button')) x.setAttribute('aria-pressed', x === b); renderModels(); });
on('#labFilter', 'click', e => { const b = e.target.closest('[data-lab]'); if (!b) return; vaultLab = b.dataset.lab; renderModels(); });
on('#vaultVariant', 'change', renderModels);
on('#benchHero', 'click', e => {
  if (e.target.closest('#benchBtn')) { initAudio(); runBench(false); renderActive(true); }
  else if (e.target.closest('#autoBenchSw')) { S.autoBench = !S.autoBench; renderBench(); }
});
on('#upgList', 'click', e => { const b = e.target.closest('[data-up]'); if (b) { initAudio(); buyUpgrade(b.dataset.up); renderActive(true); } });
on('#bulkUpgradeBtn', 'click', () => { initAudio(); openResearchBulk(false); });
on('#bulkTechBtn', 'click', () => { initAudio(); openResearchBulk(true); });
on('#rebirthPanel', 'click', e => {
  if (e.target.closest('#rebirthBtn')) doRebirth(false);
  else if (e.target.closest('#autoRebSw')) { S.autoReb = !S.autoReb; renderResearch(); }
});
on('#techGrid', 'click', e => { const b = e.target.closest('[data-tech]'); if (b) { initAudio(); buyTech(b.dataset.tech); renderActive(true); } });
on('#lbSeg', 'click', e => { const b = e.target.closest('[data-lb]'); if (!b) return; lbMode = b.dataset.lb; renderWorld(); });
for (const root of ['#lbWrap','#feed']) on(root, 'click', e => {
  const link = e.target.closest('.lab-link');
  if (link) openLabProfile(link);
});
function saveName() {
  const v = $('#labName').value.replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!v) { toast('名称不能为空', '给实验室起个名字吧'); return; }
  S.name = v; cloudBump(true); toast('实验室名称已保存', v); renderWorld();
}
on('#saveName', 'click', saveName);
on('#labName', 'keydown', e => { if (e.key === 'Enter') saveName(); });
on('#aiBtn', 'click', runAI);
on('#aiStop', 'click', () => { if (aiAbort) aiAbort.abort(); });
on('#dailyPanel', 'click', e => { if (e.target.closest('#dailyBtn')) { initAudio(); claimDaily(); renderActive(true); } });
on('#codeBtn', 'click', () => { redeem($('#codeIn').value); $('#codeIn').value = ''; });
on('#codeIn', 'keydown', e => { if (e.key === 'Enter') { redeem($('#codeIn').value); $('#codeIn').value = ''; } });
on('#prefList', 'click', e => {
  const mode = e.target.closest('[data-cine-mode]');
  if (mode) {
    const cine = S.set.cine ??= defaultCinePrefs();
    cine.custom = mode.dataset.cineMode === 'custom';
    for (const b of $$('[data-cine-mode]')) b.setAttribute('aria-pressed', b === mode);
    $('#cineTiers').hidden = !cine.custom;
    saveLocal(); return;
  }
  const b = e.target.closest('[data-pref]');
  if (b) {
    const k = b.dataset.pref; S.set[k] = !S.set[k]; b.setAttribute('aria-checked', S.set[k]);
    if (k === 'hideCompleteDex') markDirty('dex');
    if (k === 'fx') applyTheme();
    saveLocal(); return;
  }
  const format = e.target.closest('[data-number-format]');
  if (format) {
    const next = normalizeNumberFormat(format.dataset.numberFormat);
    if (S.set.numberFormat === next) return;
    S.set.numberFormat = next;
    for (const button of $$('[data-number-format]', format.parentElement)) button.setAttribute('aria-pressed', button === format);
    renderHUD(true);
    renderNews();
    saveLocal(); return;
  }
  const t = e.target.closest('[data-theme-opt]');
  if (t) { S.set.theme = t.dataset.themeOpt; applyTheme(); renderPrefs(); saveLocal(); }
});
on('#prefList', 'change', e => {
  const { cineTier, mute } = e.target.dataset;
  if (cineTier) S.set.cine.tiers = $$('#cineTiers input:checked').map(x => x.dataset.cineTier);
  else if (mute) {
    S.set.mutedInfo = $$('#prefList [data-mute]:checked').map(x => x.dataset.mute);
    if (e.target.checked) for (const el of $$('#toasts [data-info]')) { if (el.dataset.info === mute) el.remove(); }
    if (mute === 'log') markDirty('pull');
  } else return;
  saveLocal();
});
on('#resetBtn', 'click', () => {
  if (S.packetDebit) return toast('红包尚未确认', '请联网确认红包结果后再重置。');
  confirmModal('重置进度', '全部卡片、升级、科技和成就都会被清空，并且无法恢复。', null, '确认重置', async () => {
    if (moderation.level === 2 || S.packetDebit) return;
    if (account.uid) {
      try { await resetAccountProgress(); }
      catch (error) { toast('清档未确认', error instanceof Error ? error.message : '请检查账号同步状态。'); return; }
    } else {
      if (accountPaused()) return;
      const fresh = defaultState(); fresh.set = S.set; fresh.saveEpoch = S.saveEpoch; fresh.itemReceipts = S.itemReceipts;
      if (saveVaultManagesLocal()) {
        try { await withSaveVaultWrite(async () => { await persistOfflineSave(fresh); installSave(fresh); },true); }
        catch (error) { toast('未重置进度', error.message); return; }
      } else { installSave(fresh); saveLocal(); }
      cloudTick(true); cloudBump(true);
    }
    markDirty(...VIEWS, 'hud'); renderActive(true); toast('进度已重置', `从一张 N 级标准版 ${STARTER.n} 重新开始`);
  });
});
on('#hudMulBtn', 'click', showMulBreakdown);
on('#newsPill', 'click', e => {
  if ((!DEV_BUILD && !e.isTrusted) || debugGuardBlocksPlay()) return;
  initAudio(); claimNews();
});
on('#newsSlot', 'pointerenter', e => { if (e.pointerType === 'mouse') setNewsTip(true); });
on('#newsSlot', 'pointerleave', e => { if (e.pointerType === 'mouse' && !$('#newsPill').matches(':focus-visible')) setNewsTip(false); });
on('#newsPill', 'focus', () => setNewsTip(true));
on('#newsSlot', 'focusout', e => { if (!e.currentTarget.contains(e.relatedTarget)) setNewsTip(false); });
on('#newsInfo', 'click', () => setNewsTip($('#newsTip').hidden));
document.addEventListener('pointerdown', e => { if (!$('#newsTip').hidden && !e.target.closest('#newsSlot')) setNewsTip(false); });
on('#cine', 'click', () => {
  if (typeof archiveMaterialRuntime !== 'undefined' && archiveMaterialRuntime.skipCine()) return;
  closeCine();
});
on('#cine', 'keydown', e => {
  if (e.key !== 'Tab') return;
  e.preventDefault();
  $('#bangContinue').focus();
});
on('#modalBack', 'click', e => { if (e.target.id === 'modalBack') closeModal(); });
window.addEventListener('keydown', e => {
  if (e.key === 'F12') e.preventDefault();
}, { capture: true });
document.addEventListener('keydown', e => {
  if ($('#adminCardReveal').open || $('.edition-loupe[open]')) return;
  if (e.key === 'Escape' && pureMode && !$('dialog[open]')) { e.preventDefault(); setPureMode(false); return; }
  if (e.key === 'Escape' && openBuff) { closeBuffTip(); return; }
  if (e.key === 'Escape') {
    setNewsTip(false);
    if ($('#cine').classList.contains('open')) closeCine();
    else if ($('#modalBack').classList.contains('open')) closeModal();
    return;
  }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName);
  if (typing) return;
  if ((e.key === ' ' || e.code === 'Space') && currentView === 'pull' && !accountPaused() && !$('#modalBack').classList.contains('open') && document.activeElement === document.body) {
    e.preventDefault();
    if (!DEV_BUILD && !e.isTrusted) return;
    if (pureMode) { doPull(false, $('#pullBtn')); return; }
    initAudio(); if (cineOpen) closeCine(); else manualPull($('#pullBtn'));
  }
});

