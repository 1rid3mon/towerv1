/* The native QA Activity is single-task; a prior killed process cannot own its only WebView. */
if (window.top === window && typeof ACTIVE_TAB_KEY === 'string') {
    try { localStorage.removeItem(ACTIVE_TAB_KEY); } catch (_) {}
}
function qaSave() {
    if (!GameModeRuntime.isIsolatedStoryRuntime() && !GameModeRuntime.isStoryActive() &&
        !isDuplicateTab && readActiveTab()?.id === TAB_ID) saveGame(true);
}
function qaBack() {
    const el = id => document.getElementById(id);
    const shown = id => { const node = el(id); return node && getComputedStyle(node).display !== 'none'; };
    if (window.KumFeneriTutorial?.skip()) return true;
    if (el('dungeon-trial')?.open) el('dungeon-trial').close();
    else if (window.RelayRewardPreview?.back() || window.DungeonField?.back() || window.DungeonRoute?.back()) {}
    else if (el('story-preview')?.open) el('story-preview').close();
    else if (shown('theme-modal')) closeThemeModal();
    else if (shown('daily-missions-modal')) closeDailyMissionsModal();
    else if (el('meta-overlay')?.open || el('meta-center')?.open) window.MetaUI?.close();
    else if (shown('achievements-modal')) closeAchievementsModal();
    else if (shown('lootbox-anim-modal')) closeLootboxModal();
    else if (shown('confirm-modal')) closeConfirmModal();
    else if (shown('settings-modal')) closeSettingsModal();
    else if (shown('isolated-story-runtime-overlay')) closeStoryRuntimeFrame();
    else if (el('story-mode-screen')?.classList.contains('is-open')) {
        const interiorClose = el('story-episode-exit') || el('story-interior-exit');
        if (interiorClose && getComputedStyle(interiorClose).display !== 'none') interiorClose.click();
        else closeStoryMode();
    }
    else if (el('mode-main-menu')?.classList.contains('menu-hidden')) returnToMainMenu();
    else { qaSave(); return false; }
    return true;
}
