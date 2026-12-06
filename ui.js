// ==========================================
// BÖLÜM: ARAYÜZ (UI), MENÜLER VE MOBİL HUD DÜZENİ
// ==========================================


/* Local, deterministic tactile SFX. Audio never changes gameplay. */
let battleSfxEnabled = true;
try { battleSfxEnabled = localStorage.getItem('lostSignal:battleSfx') !== 'off'; } catch {}
let battleAudioUnlocked = false;
let battleAudioContext = null;
let battleAudioResumePending = false;
let battleMasterGain = null;
let battleCompressor = null;
let battleCueLastAt = Object.create(null);
let battleTextureQuietUntil = -Infinity;
let battleMomentHideTimer = null;
let battleMomentBossTimer = null;
let battleMomentClearTimer = null;
let battleIntroWaveShown = null;

function resumeBattleAudio(audio) {
    if (audio.state !== 'suspended' || battleAudioResumePending) return;
    battleAudioResumePending = true;
    audio.resume().catch(() => {}).finally(() => { battleAudioResumePending = false; });
}

function unlockBattleAudio() {
    battleAudioUnlocked = true;
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioClass) return;
    if (battleAudioContext) {
        resumeBattleAudio(battleAudioContext);
        return;
    }
    try {
        battleAudioContext = new AudioClass();
        battleMasterGain = battleAudioContext.createGain();
        battleMasterGain.gain.value = 0.62;
        battleCompressor = battleAudioContext.createDynamicsCompressor();
        battleCompressor.threshold.value = -18;
        battleCompressor.knee.value = 16;
        battleCompressor.ratio.value = 4;
        battleCompressor.attack.value = 0.004;
        battleCompressor.release.value = 0.18;
        battleMasterGain.connect(battleCompressor);
        battleCompressor.connect(battleAudioContext.destination);
        resumeBattleAudio(battleAudioContext);
    } catch (error) {
        battleAudioContext = null;
        battleMasterGain = null;
        battleCompressor = null;
    }
}
document.addEventListener('pointerdown', unlockBattleAudio, { once: true, passive: true });
document.addEventListener('keydown', unlockBattleAudio, { once: true });

const BATTLE_FOLEY_GAPS = Object.freeze({
    shot: .14, impact: .104, enemyDown: .26, armorImpact: .125, guardImpact: .23, critical: .20, criticalWave: .72, ui: .11,
    towerHit: .21, wave: .34, clear: .36, reward: .39, boss: .85,
    bossKill: .55, titanLoad: .45, titanImpact: .30, upgrade: .16, lootbox: .56
});
const BATTLE_TEXTURE_HEADROOM = Object.freeze({critical:.10,reward:.14,enemyDown:.065,guardImpact:.08,towerHit:.14,boss:.33,bossKill:.26,titanLoad:.17,titanImpact:.19,criticalWave:.18});
function playBattleCue(kind) {
    if (!battleSfxEnabled || !battleAudioUnlocked || !battleAudioContext || !battleMasterGain || document.hidden) return;
    if (!Object.hasOwn(BATTLE_FOLEY_GAPS, kind)) return;
    const audio = battleAudioContext;
    if (audio.state !== 'running') {
        resumeBattleAudio(audio);
        return; // Never queue a burst while the Web Audio clock is suspended.
    }
    const now = audio.currentTime;
    if (now - (battleCueLastAt[kind] ?? -Infinity) < BATTLE_FOLEY_GAPS[kind]) return;
    // A hit or boss cue should cut through clustered volleys rather than pile on top.
    if ((kind === 'shot' || kind === 'impact' || kind === 'armorImpact' || kind === 'guardImpact' || kind === 'enemyDown') && now < battleTextureQuietUntil) return;
    const lastStrike = Math.max(battleCueLastAt.impact ?? -Infinity, battleCueLastAt.armorImpact ?? -Infinity);
    if (kind === 'shot' && now - lastStrike < .075) return;
    // A mix of armored and light targets must still share one impact lane.
    if ((kind === 'impact' || kind === 'armorImpact') && now - lastStrike < .104) return;
    if (window.TowerCommandSounds?.playFoley?.(audio, battleMasterGain, kind, true)) {
        battleCueLastAt[kind] = now;
        if (Object.hasOwn(BATTLE_TEXTURE_HEADROOM, kind))
            battleTextureQuietUntil = Math.max(battleTextureQuietUntil, now + BATTLE_TEXTURE_HEADROOM[kind]);
    }
}
function toggleBattleSfx() {
    battleSfxEnabled = !battleSfxEnabled;
    try { localStorage.setItem('lostSignal:battleSfx', battleSfxEnabled ? 'on' : 'off'); } catch {}
    const button = document.getElementById('battle-sfx-toggle');
    const label = document.getElementById('battle-sfx-label');
    if (button) {
        button.setAttribute('aria-pressed', String(battleSfxEnabled));
        button.setAttribute('aria-label', battleSfxEnabled ? 'Savaş ses efektlerini kapat' : 'Savaş ses efektlerini aç');
    }
    if (label) label.textContent = battleSfxEnabled ? 'SFX AÇIK' : 'SFX KAPALI';
    if (!battleSfxEnabled) window.TowerCommandSounds?.stopBattleFoley?.();
    if (battleSfxEnabled) {
        unlockBattleAudio();
        playBattleCue('wave');
    }
}
(function initBattlePresentationControls() {
    const button = document.getElementById('battle-sfx-toggle');
    if (button) button.addEventListener('click', toggleBattleSfx);
})();

function renderBattleMoment(kind, data) {
    const root = document.getElementById('battle-moment');
    const kicker = document.getElementById('battle-kicker');
    const title = document.getElementById('battle-title');
    const subtitle = document.getElementById('battle-subtitle');
    const rewards = document.getElementById('battle-rewards');
    if (!root || !kicker || !title || !subtitle || !rewards) return;

    clearTimeout(battleMomentHideTimer);
    clearTimeout(battleToastResumeTimer);battleToastResumeTimer=null;
    root.dataset.kind = kind;
    const reducedMotion = Boolean(window.Fx?.settings?.().reduced || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    const duelVictory = kind === 'clear' && typeof data.duelVictory === 'string' && data.duelVictory.trim();
    root.dataset.duelVictory = String(Boolean(duelVictory));
    root.dataset.nextWave = kind === 'clear' && data.nextWave ? String(data.nextWave) : '';
    root.dataset.reduced = String(reducedMotion);
    root.dataset.bossType = kind === 'boss' ? String(data.subtype || 'default') : '';
    root.dataset.duelOpening = String(kind === 'boss' && typeof isEndlessBossDuel === 'function' && isEndlessBossDuel());
    rewards.replaceChildren();
    if (kind === 'boss') {
        const bossName = String(data.name || 'BİLİNMEYEN HEDEF');
        const duel = root.dataset.duelOpening === 'true';
        kicker.textContent = duel ? 'BOSS DÜELLOSU · TEK HEDEF' : 'TEHDİT ALGILANDI  /  ÖNCELİKLİ HEDEF';
        title.textContent = bossName;
        // Each existing boss archetype gets a distinct tactical briefing; this is presentation only.
        if (bossName.includes('Titan')) subtitle.textContent = duel ? 'Titan kaya fırlatmadan önce kuleyi işaretler. Kalkanını hazır tut.' : 'Ağır zırh tespit edildi. Yakın menzilli darbelerine dikkat et.';
        else if (bossName.includes('Topçusu')) subtitle.textContent = 'Uzun menzilli topçu. Ateş baskısını kır ve kuleyi koru.';
        else if (bossName.includes('Vektörü')) subtitle.textContent = 'Yüksek hız ve ani atak. Saldırı penceresini iyi yakala.';
        else if (bossName.includes('Kryos')) subtitle.textContent = 'Kriyo saldırıları algılandı. Donma etkisi ateş ritmini kesebilir.';
        else if (bossName.includes('Leviathan')) subtitle.textContent = 'Çok yönlü saldırı paterni. Kritik anlarda savunmayı koru.';
        else subtitle.textContent = 'Ağır hedef yaklaşıyor. Kuleyi koru.';
        addBattleReward('BOSS  /  DALGA ' + String(Math.max(1, Number(data.wave) || 1)).padStart(2, '0'));
        playBattleCue('boss');
    } else if (kind === 'bossKill') {
        kicker.textContent = 'TEHDİT ETKİSİZ HALE GETİRİLDİ';
        title.textContent = 'BOSS İMHA EDİLDİ';
        subtitle.textContent = (data.name || 'Ağır hedef') + ' etkisiz. Savunma hattı nefes alıyor.';
        if (Number(data.gold) > 0) addBattleReward('ALTIN', Number(data.gold));
        if (Number(data.crystals) > 0) addBattleReward('KRİSTAL', Number(data.crystals));
        playBattleCue('bossKill');
    } else if (kind === 'clear') {
        const signalLabels={tr:'SİNYAL KRİSTALİ',en:'SIGNAL CRYSTALS',de:'SIGNALKRISTALLE',es:'CRISTALES DE SEÑAL'};
        const signalLabel=signalLabels[getGameLanguage()]||signalLabels.tr;
        if (duelVictory) {
            const wording = {
                tr: ['DÜELLO ZAFERİ', 'BOSS YENİLDİ', n => 'Sırada dalga ' + n, 'PARÇA'],
                en: ['DUEL VICTORY', 'BOSS DEFEATED', n => 'Next: wave ' + n, 'PARTS'],
                de: ['DUELLSIEG', 'BOSS BESIEGT', n => 'Als Nächstes: Welle ' + n, 'TEILE'],
                es: ['VICTORIA DEL DUELO', 'JEFE DERROTADO', n => 'Siguiente: oleada ' + n, 'PIEZAS']
            }[getGameLanguage()] || ['DUEL VICTORY', 'BOSS DEFEATED', n => 'Next: wave ' + n, 'PARTS'];
            kicker.textContent = wording[0] + ' · ' + duelVictory;
            title.textContent = wording[1];
            subtitle.textContent = wording[2](data.nextWave);
            if (Number(data.signalCrystals) > 0) {
                addBattleReward(signalLabel, Number(data.signalCrystals), false, 'signal');
                if(data.wave===5&&window.MetaModel?.starterOptions(window.MetaRuntime?.getState()||{salvage:{},archive:{skills:{}}})?.length){
                    const unlock={tr:'Arşiv’de bir protokol seç',en:'Choose a protocol in the Archive',de:'Wähle ein Protokoll im Archiv',es:'Elige un protocolo en el Archivo'};
                    subtitle.textContent += ' · '+(unlock[getGameLanguage()]||unlock.tr);
                }
            }
            if (data.sectorReward?.parts) addBattleReward(wording[3], data.sectorReward.parts, false, 'parts');
            else if (data.sectorReward?.item) addBattleReward(data.sectorReward.item);
        } else {
            kicker.textContent = 'BÖLGE GÜVENDE  /  DALGA TAMAMLANDI';
            title.textContent = 'DALGA ' + String(Math.max(1, Number(data.wave) || 1)).padStart(2, '0') + ' TEMİZLENDİ';
            const next = Number(data.nextWave);
            const stage = next > 0 ? window.EndlessSectors?.describe(next) : null;
            if (stage) {
                const language = getGameLanguage();
                const waveCopy = {
                    tr: [n => 'Sırada dalga ' + n, n => 'Boss’a ' + n + ' dalga', 'Sırada boss'],
                    en: [n => 'Next: wave ' + n, n => 'Boss in ' + n + (n === 1 ? ' wave' : ' waves'), 'Boss next'],
                    de: [n => 'Als Nächstes: Welle ' + n, n => 'Boss in ' + n + (n === 1 ? ' Welle' : ' Wellen'), 'Boss als Nächstes'],
                    es: [n => 'Siguiente: oleada ' + n, n => 'Jefe en ' + n + (n === 1 ? ' oleada' : ' oleadas'), 'Sigue el jefe']
                };
                const copy = waveCopy[language] || waveCopy.tr;
                subtitle.textContent = stage.bossWave ? copy[2] : copy[0](next) + ' · ' + copy[1](stage.remaining);
            } else {
                subtitle.textContent = 'Savunma hattı ayakta. Sonraki temas için sistemler hazırlanıyor.';
            }
        }
        // The first clear already pays this currency in the archive ledger.
        // Show that real reward on the receipt without adding another payout.
        const earnedFirstSignal = !duelVictory && Number(data.wave) === 1 && Number(data.signalCrystals) > 0;
        if (earnedFirstSignal)
            addBattleReward(signalLabel, Number(data.signalCrystals), false, 'signal');
        if (Number(data.gold) > 0) addBattleReward('ALTIN', Number(data.gold), !duelVictory, duelVictory ? 'gold' : '');
        if (Number(data.crystals) > 0) addBattleReward('KRİSTAL', Number(data.crystals), !duelVictory, duelVictory ? 'crystal' : '');
        playBattleCue(duelVictory ? 'bossKill' : (earnedFirstSignal || Number(data.crystals) > 0 ? 'reward' : 'clear'));
    } else {
        const wave = Math.max(1, Number(data.wave) || 1);
        const criticalWave = wave % 10 === 0;
        const bossWave = wave % 5 === 0;
        const swarmWave = wave % 3 === 0;
        kicker.textContent = criticalWave ? 'KIRMIZI ALARM  /  KRİTİK DALGA' : (bossWave ? 'SAVUNMA PROTOKOLÜ  /  BOSS DALGASI' : (swarmWave ? 'YÜKSEK YOĞUNLUK  /  SÜRÜ DALGASI' : 'SAVUNMA HATTI  /  TEMAS BEKLENİYOR'));
        title.textContent = 'DALGA ' + String(wave).padStart(2, '0');
        subtitle.textContent = criticalWave ? 'Tehdit seviyesi kritik. Bütün savunma sistemleri hazır olsun.' : (bossWave ? 'Ağır hedef sinyali bekleniyor. Pozisyonunu koru.' : (swarmWave ? 'Birden fazla temas algılandı. Alan kontrolünü bırakma.' : 'Yeni düşman sinyalleri tespit edildi.'));
        if (criticalWave) addBattleReward('TEHDİT: KRİTİK');
        else if (bossWave) addBattleReward('BOSS SİNYALİ');
        else if (swarmWave) addBattleReward('SÜRÜ HAREKETİ');
        playBattleCue(criticalWave ? 'criticalWave' : 'wave');
    }
    root.classList.remove('is-visible');
    // Restart the entrance transition even when two moments occur in the same frame.
    void root.offsetWidth;
    root.classList.add('is-visible');
    holdBattleToast();
    const duration = kind === 'boss' ? 3300 : (kind === 'bossKill' ? 2850 : (kind === 'clear' ? (duelVictory ? 3100 : 2250) : 1650));
    battleMomentHideTimer = setTimeout(() => {
        root.classList.remove('is-visible');
        clearTimeout(battleToastResumeTimer);
        battleToastResumeTimer = setTimeout(() => {battleToastResumeTimer=null;resumeBattleToast();}, 260);
    }, duration);
}

function addBattleReward(label, amount = null, countUp = true, material = '') {
    const rewards = document.getElementById('battle-rewards');
    if (!rewards) return;
    const chip = document.createElement('span');
    chip.className = 'battle-reward';
    if (material) chip.dataset.material = material;
    rewards.appendChild(chip);

    const numericAmount = Number(amount);
    if (amount === null || !Number.isFinite(numericAmount) || numericAmount <= 0) {
        chip.textContent = label;
        return;
    }

    const finalText = '+' + formatBattleNumber(numericAmount) + ' ' + label;
    chip.setAttribute('aria-label', finalText);
    const reducedMotion = window.Fx?.settings?.().reduced ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!countUp || reducedMotion || typeof requestAnimationFrame !== 'function') {
        chip.textContent = finalText;
        return;
    }

    const startedAt = performance.now();
    const duration = 520;
    chip.textContent = '+0 ' + label;
    const tick = (now) => {
        if (!chip.isConnected) return;
        const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
        const eased = 1 - Math.pow(1 - progress, 3);
        chip.textContent = '+' + formatBattleNumber(Math.round(numericAmount * eased)) + ' ' + label;
        if (progress < 1) requestAnimationFrame(tick);
        else chip.textContent = finalText;
    };
    requestAnimationFrame(tick);
}
function formatBattleNumber(value) {
    const number = Math.max(0, Math.round(Number(value) || 0));
    if (number >= 10000) return formatNumber(number);
    try { return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(number); }
    catch (error) { return String(number); }
}
function showBattleMoment(kind, data = {}) {
    if (kind === 'wave') {
        const wave = Math.max(1, Number(data.wave) || 1);
        if (battleIntroWaveShown === wave) return;
        const moment = document.getElementById('battle-moment');
        if (moment?.classList.contains('is-visible') && !GameModeRuntime.isStoryActive() &&
            moment.dataset.nextWave === String(wave)) {
            battleIntroWaveShown = wave;
            return;
        }
        battleIntroWaveShown = wave;
        if (typeof TowerLostSignalEventSound === "function") TowerLostSignalEventSound(kind);
        renderBattleMoment('wave', { wave });
        return;
    }
    if (typeof TowerLostSignalEventSound === "function") TowerLostSignalEventSound(kind === 'clear' && data.duelVictory ? 'bossKill' : kind);
    if (kind === 'boss') {
        clearTimeout(battleMomentBossTimer);
        clearTimeout(battleMomentClearTimer);
        const root = document.getElementById('battle-moment');
        // Let the just-earned wave reward breathe before the boss announcement takes over.
        const delay = root && root.classList.contains('is-visible') && root.dataset.kind === 'clear' ? 1500 : 0;
        battleMomentBossTimer = setTimeout(() => renderBattleMoment('boss', data), delay);
        return;
    }
    if (kind === 'bossKill') {
        clearTimeout(battleMomentBossTimer);
        clearTimeout(battleMomentClearTimer);
        renderBattleMoment('bossKill', data);
        return;
    }
    if (kind === 'clear') {
        const root = document.getElementById('battle-moment');
        clearTimeout(battleMomentClearTimer);
        if (data.quietSector) {
            clearTimeout(battleMomentBossTimer);
            clearTimeout(battleMomentHideTimer);
            clearTimeout(battleToastResumeTimer);
            battleToastResumeTimer = null;
            battleIntroWaveShown = Number(data.nextWave);
            window.TowerBossCinemaV15?.dismiss();
            root?.classList.remove('is-visible');
            resumeBattleToast();
            playBattleCue('bossKill');
            return;
        }
        if (data.duelVictory) {
            clearTimeout(battleMomentBossTimer);
            window.TowerBossCinemaV15?.dismiss();
            renderBattleMoment('clear', data);
            return;
        }
        // Preserve the boss takedown beat before showing the wave-clear reward.
        if (root && root.classList.contains('is-visible') && root.dataset.kind === 'bossKill') {
            battleMomentClearTimer = setTimeout(() => renderBattleMoment('clear', data), 1750);
        } else {
            renderBattleMoment('clear', data);
        }
    }
}

// Hata paneli: JavaScript hataları ve yakalanmamış Promise hatalarını anlaşılır göster.
function showDebugErrorBanner(message, details = '') {
    let errBanner = document.getElementById('debug-error-banner');
    if (!errBanner) {
        errBanner = document.createElement('div');
        errBanner.id = 'debug-error-banner';
        errBanner.setAttribute('role', 'alert');
        errBanner.style.cssText = 'position:fixed;bottom:max(12px,env(safe-area-inset-bottom));left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));max-height:35dvh;overflow:auto;background:rgba(127,29,29,0.97);color:#fff;padding:10px 12px;border-radius:12px;font-size:12px;font-family:ui-monospace,monospace;z-index:99999;border:1px solid #f87171;box-shadow:0 10px 25px rgba(0,0,0,0.5);';
        const heading = document.createElement('div');
        heading.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:800;margin-bottom:4px;';
        const title = document.createElement('span');
        title.textContent = '⚠️ OYUN HATASI';
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = 'Kapat';
        close.setAttribute('aria-label', 'Hata panelini kapat');
        close.style.cssText = 'padding:3px 8px;border:1px solid rgba(255,255,255,.35);border-radius:6px;background:rgba(0,0,0,.2);color:#fff;font-size:11px;';
        close.addEventListener('click', () => errBanner.remove());
        heading.append(title, close);
        const body = document.createElement('div');
        body.id = 'debug-error-message';
        body.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.4;';
        errBanner.append(heading, body);
        document.body.appendChild(errBanner);
    }
    const body = document.getElementById('debug-error-message');
    if (body) body.textContent = details ? message + '\n' + details : message;
}
window.addEventListener('error', function (e) {
    const file = e.filename ? e.filename.split('/').pop() : 'Bilinmeyen dosya';
    showDebugErrorBanner('JavaScript hatası: ' + (e.message || 'Bilinmeyen hata'), file + ' • Satır ' + (e.lineno || '?') + ':' + (e.colno || '?'));
});
window.addEventListener('unhandledrejection', function (e) {
    const reason = e.reason;
    const message = reason && reason.message ? reason.message : String(reason || 'Bilinmeyen Promise hatası');
    showDebugErrorBanner('İşlem tamamlanamadı: ' + message, 'Yakalanmamış Promise hatası');
});

// 60 FPS DOM Performans Önbelleği: Aynı metni saniyede 60 kez tekrar yazmayı engeller
const _domTextCache = {};
function setElText(id, text) {
    const str = String(text ?? '');
    const el = document.getElementById(id);
    if (el && el.textContent !== str) {
        el.textContent = str;
        _domTextCache[id] = str;
    }
}

// XSS Güvenlik Filtresi (Liderlik tablosu ve kullanıcı adları için)
function escapeHtml(str) {
    if (!str || typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
}

// Eksik olan renderItemIconHTML fonksiyonu (Tam Korumalı Yedekli Sürüm)
// render_4.js'deki sanatlı sürüm varsa onu ezmesin diye yalnızca YEDEK olarak tanımlanır
if (typeof window.renderItemIconHTML !== 'function') window.renderItemIconHTML = function (item, sizeCls = 'w-10 h-10') {
    if (!item) return `<div class="${sizeCls} rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center">❓</div>`;

    if (typeof window.customRenderItemIcon === 'function') {
        return window.customRenderItemIcon(item, sizeCls);
    }

    if (item.svg) {
        return `<div class="${sizeCls} rounded-xl bg-slate-950/90 border border-white/10 flex items-center justify-center p-1.5 shrink-0 shadow-inner overflow-hidden">${item.svg}</div>`;
    }

    if (item.img || item.image) {
        return `<img src="${item.img || item.image}" alt="${escapeHtml(item.name || '')}" class="${sizeCls} rounded-xl object-contain bg-slate-950/90 border border-white/10 p-1 shrink-0">`;
    }

    const colorCls = item.color || 'text-amber-400';
    if (item.icon && item.icon.includes('fa-')) {
        return `<div class="${sizeCls} rounded-xl bg-slate-950/90 border border-white/10 flex items-center justify-center shrink-0 shadow-inner ${colorCls}"><i class="${item.icon} text-lg"></i></div>`;
    }

    const emoji = item.emoji || item.icon || '🔮';
    return `<div class="${sizeCls} rounded-xl bg-slate-950/90 border border-white/10 flex items-center justify-center shrink-0 shadow-inner text-lg">${emoji}</div>`;
};

function toggleUpgradeDrawer() {
    isDrawerOpen = !isDrawerOpen;
    const drawer = document.getElementById('upgrade-drawer');
    if (!drawer) return;
    if (isDrawerOpen) {
        drawer.classList.remove('-translate-x-full');
        // Combat deliberately skips hidden upgrade DOM work. Opening while paused
        // must refresh affordability from the gold earned since the previous visit.
        refreshUpgradeButtonsState();
    } else {
        window.SignalTraining?.pause();
        drawer.classList.add('-translate-x-full');
    }
    syncHudPositionsWithDrawer();
    const toggle = document.getElementById('mobilePanelToggleBtn');
    if (toggle) {
        toggle.setAttribute('aria-expanded',String(isDrawerOpen));
        toggle.textContent = isDrawerOpen ? '🔽 Paneli Gizle' : '🔼 Yükseltmeleri Aç';
    }
}

function syncHudPositionsWithDrawer() {
    const topBar = document.getElementById('hud-top-bar');
    const quickStats = document.getElementById('hud-quick-stats');
    if (!topBar || !quickStats) return;

    if (isDrawerOpen) {
        topBar.classList.remove('left-2', 'sm:left-3');
        topBar.classList.add('left-2', 'sm:left-[442px]');

        quickStats.classList.remove('left-2', 'bottom-2');
        quickStats.classList.add('right-2', 'bottom-11', 'sm:left-[442px]', 'sm:right-auto', 'sm:bottom-2');
    } else {
        topBar.classList.remove('sm:left-[442px]');
        topBar.classList.add('left-2', 'sm:left-3');

        quickStats.classList.remove('right-2', 'bottom-11', 'sm:left-[442px]', 'sm:right-auto', 'sm:bottom-2');
        quickStats.classList.add('left-2', 'bottom-2');
    }
}


let devicePreferenceInitialized = false;
function setDeviceMode(mode, { announce = true } = {}) {
    if (typeof game === 'undefined') return;
    if (!devicePreferenceInitialized) {
        devicePreferenceInitialized = true;
        try { const saved = localStorage.getItem('lostSignal:device'); if (['auto','phone','tablet','pc'].includes(saved)) mode = saved; } catch {}
    }
    game.deviceMode = ['auto', 'phone', 'tablet', 'pc'].includes(mode) ? mode : 'auto';
    try { localStorage.setItem('lostSignal:device', game.deviceMode); } catch {}
    applyBodyClasses();
    ['auto', 'phone', 'tablet', 'pc'].forEach(m => {
        const btn = document.getElementById(`dev-${m}`);
        if (btn) btn.className = m === game.deviceMode ? 'py-2 rounded-xl bg-blue-600 text-white text-xs font-tech font-bold border border-blue-500 transition' : 'py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-tech font-bold border border-slate-700 transition';
    });
    if (announce) showToast(`Cihaz modu: ${game.deviceMode.toUpperCase()} olarak ayarlandı.`);
    if (typeof resizeCanvas === 'function') resizeCanvas();
}

function applyBodyClasses() {
    const body = document.getElementById('main-body');
    if (!body || typeof game === 'undefined') return;
    const preference = game.deviceMode || 'auto';
    const dev = preference === 'auto' ? (Math.min(innerWidth, innerHeight) <= 500 ? 'phone' : matchMedia('(pointer:coarse)').matches ? 'tablet' : 'pc') : preference;
    body.className = `h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden device-${dev} color-pastel`;
    if (typeof GameModeRuntime !== 'undefined' &&
        typeof GameModeRuntime.isIsolatedStoryRuntime === 'function' &&
        GameModeRuntime.isIsolatedStoryRuntime()) {
        body.classList.add('isolated-story-runtime');
    }
}

function legacyUpgradeQuote(def, level, offer) {
    const [now, next, cost] = ({
        tr: ['Şimdi', 'Sonra', 'Bedel'], en: ['Now', 'Next', 'Cost'],
        de: ['Jetzt', 'Danach', 'Kosten'], es: ['Ahora', 'Después', 'Coste']
    })[getGameLanguage()] || ['Now', 'Next', 'Cost'];
    const target = Math.min(def.maxLevel, level + Math.max(1, offer.count || 1));
    return { now, next, cost, value: offer.maxed || offer.lockedReason ? '' : def.getValueText(target) };
}

function buildUpgradesUI() {
    if (typeof UPGRADE_DEFS === 'undefined' || typeof game === 'undefined') return;
    const categories = { attack: 'attack-upgrades-list', defense: 'defense-upgrades-list', economy: 'economy-upgrades-list' };
    for (const [cat, containerId] of Object.entries(categories)) {
        const container = document.getElementById(containerId);
        if (!container) continue;
        container.innerHTML = '';
        for (const [key, def] of Object.entries(UPGRADE_DEFS)) {
            if (def.category !== cat) continue;
            const lvl = game.upgrades[key] || 0;
            const info = getBulkUpgradeInfo(key);
            const quote = legacyUpgradeQuote(def, lvl, info);
            let btnLabel = info.maxed ? 'MAKS' : (info.lockedReason ? info.lockedReason : `${formatNumber(info.totalCost)} 🪙`);
            let subLabel = (!info.maxed && !info.lockedReason && info.count > 1) ? `+${info.count} Sv` : '';

            container.innerHTML += `
                <div class="premium-card legacy-workshop-card p-2.5 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-9 h-9 rounded-xl bg-slate-900 border border-white/5 flex items-center justify-center shrink-0 ${def.color}">
                            <i class="${def.icon} text-sm"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5">
                                <span class="legacy-workshop-name font-tech font-bold text-xs sm:text-sm text-white">${localizeGameContent(def.name)}</span>
                                <span id="upg-lvl-${key}" class="text-[10px] font-tech px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">Sv.${lvl}</span>
                            </div>
                            <div class="text-[10px] text-slate-400 leading-tight">${localizeGameContent(def.desc)}</div>
                            <div class="legacy-upgrade-values"><span class="legacy-upgrade-stat"><small class="legacy-upgrade-tag" data-no-i18n>${quote.now}</small><span id="upg-val-${key}" class="text-[11px] font-tech font-bold text-blue-300">${def.getValueText(lvl)}</span></span><span id="upg-preview-${key}" class="legacy-upgrade-stat legacy-upgrade-next" ${quote.value ? '' : 'hidden'}><small data-no-i18n>${quote.next}</small><strong id="upg-next-${key}">${quote.value}</strong></span></div>
                        </div>
                    </div>
                    <button id="upg-btn-${key}" onclick="buyUpgrade('${key}')" ${(!info.canAfford || info.maxed || info.lockedReason) ? 'disabled' : ''} class="upgrade-btn px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-tech font-bold text-xs shrink-0 min-w-[82px] text-center">
                        <small id="upg-cost-label-${key}" class="legacy-upgrade-cost" data-no-i18n ${info.maxed || info.lockedReason ? 'hidden' : ''}>${quote.cost}</small>
                        <div id="upg-cost-${key}">${btnLabel}</div>
                        <div id="upg-sub-${key}" class="text-[9px] text-blue-200">${subLabel}</div>
                    </button>
                </div>
            `;
        }
    }
    buildCompanionsUI();
    buildPrestigeUI();
}

let latestBattleUpgrade = null;
let upgradeReceiptTimer = null;
function clearBattleUpgradeReceipt() {
    clearTimeout(upgradeReceiptTimer);
    latestBattleUpgrade = null;
    const receipt = document.getElementById('battle-upgrade-receipt');
    if (receipt) receipt.hidden = true;
    document.querySelector('.workshop-card[data-recent-upgrade]')?.removeAttribute('data-recent-upgrade');
}
function announceBattleUpgrade(key, def, before, after) {
    if (document.body.dataset.gameMode !== 'endless' || window.GameModeRuntime?.isStoryActive() ||
        !document.getElementById('mode-main-menu')?.classList.contains('menu-hidden')) return;
    const receipt = document.getElementById('battle-upgrade-receipt');
    if (!receipt) return;
    const repeated = !receipt.hidden && latestBattleUpgrade?.key === key;
    const first = repeated ? latestBattleUpgrade.before : before;
    if (!repeated) document.querySelector('.workshop-card[data-recent-upgrade]')?.removeAttribute('data-recent-upgrade');
    latestBattleUpgrade = {key,before:first};
    receipt.dataset.category = def.category;
    receipt.dataset.reduced = String(Boolean(window.Fx?.settings?.().reduced));
    receipt.querySelector('.upgrade-receipt-head strong').textContent = localizeGameContent(def.name);
    receipt.querySelector('.upgrade-receipt-head span').textContent = '+' + formatBattleNumber(after - first) + ' Sv.';
    receipt.querySelector('[data-upgrade-before]').textContent = def.getValueText(first);
    receipt.querySelector('[data-upgrade-after]').textContent = def.getValueText(after);
    receipt.hidden = false;
    document.querySelector('#meta-command-upgrades [data-upgrade-row="' + key + '"]')?.setAttribute('data-recent-upgrade','true');
    clearTimeout(upgradeReceiptTimer);
    upgradeReceiptTimer = setTimeout(clearBattleUpgradeReceipt,2800);
}

function buyUpgrade(key) {
    // Reject unknown upgrade keys and malformed state before reading costs or mutating progression.
    if (!game || !game.upgrades || !UPGRADE_DEFS ||
        typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(UPGRADE_DEFS, key) ||
        !Number.isFinite(game.gold) || !Number.isFinite(game.upgrades[key])) return;

    const def = UPGRADE_DEFS[key];
    const info = getBulkUpgradeInfo(key);
    if (!def || !info || info.maxed || info.lockedReason || !info.canAfford ||
        !Number.isFinite(info.totalCost) || info.totalCost < 0 || info.totalCost > game.gold ||
        !Number.isInteger(info.count) || info.count < 1 ||
        game.upgrades[key] + info.count > def.maxLevel) return;
    const previousLevel = game.upgrades[key];
    const prevMaxHp = getTowerMaxHp();
    game.gold -= info.totalCost;
    game.upgrades[key] += info.count;
    if (typeof window._syncShadow === 'function') window._syncShadow();
    if (key === 'maxHp') {
        const newMaxHp = getTowerMaxHp();
        tower.maxHp = newMaxHp;
        tower.hp = Math.min(newMaxHp, tower.hp + Math.max(0, newMaxHp - prevMaxHp));
    }
    if (key === 'shield') {
        tower.maxShield = getTowerMaxShield();
        tower.shield = tower.maxShield;
    }
    refreshUpgradeButtonsState();
    updateHUD();
    saveGame(true);
    if (typeof announceBattleUpgrade === 'function') announceBattleUpgrade(key,def,previousLevel,game.upgrades[key]);
    if (typeof window.pikoReactEvent === 'function') {
        const upgradeName = typeof localizeGameContent === 'function' ? localizeGameContent(def.name) : def.name;
        window.pikoReactEvent('upgrade', { key, name: upgradeName });
    }
}

function refreshUpgradeButtonsState() {
    if (typeof UPGRADE_DEFS === 'undefined' || typeof game === 'undefined') return;
    for (const [key, def] of Object.entries(UPGRADE_DEFS)) {
        const lvl = game.upgrades[key] || 0;
        const info = getBulkUpgradeInfo(key);
        const btn = document.getElementById(`upg-btn-${key}`),
              lvlEl = document.getElementById(`upg-lvl-${key}`),
              valEl = document.getElementById(`upg-val-${key}`),
              costEl = document.getElementById(`upg-cost-${key}`),
              subEl = document.getElementById(`upg-sub-${key}`);
        const previewEl = document.getElementById(`upg-preview-${key}`);
        if (previewEl) {
            const quote = legacyUpgradeQuote(def, lvl, info);
            previewEl.hidden = !quote.value;
            const nextEl = document.getElementById(`upg-next-${key}`);
            if (nextEl && nextEl.textContent !== quote.value) nextEl.textContent = quote.value;
            const label = document.getElementById(`upg-cost-label-${key}`);
            if (label) label.hidden = Boolean(info.maxed || info.lockedReason);
        }
        if (lvlEl) lvlEl.textContent = `Sv.${lvl}`;
        if (valEl) valEl.textContent = def.getValueText(lvl);
        if (costEl) costEl.textContent = info.maxed ? 'MAKS' : (info.lockedReason ? info.lockedReason : `${formatNumber(info.totalCost)} 🪙`);
        if (subEl) subEl.textContent = (!info.maxed && !info.lockedReason && info.count > 1) ? `+${info.count} Sv` : '';
        if (btn) btn.disabled = !info.canAfford || info.maxed || Boolean(info.lockedReason);
    }
    if (currentTab === 'companions') buildCompanionsUI();
    updatePrestigeUI();
    updateLootboxCollectionCounters();
}

function renderCompanionStars(starCount) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= starCount) html += `<i class="fa-solid fa-star text-amber-400 text-[10px] drop-shadow-[0_0_4px_rgba(251,191,36,0.6)]"></i>`;
        else html += `<i class="fa-regular fa-star text-slate-600 text-[10px]"></i>`;
    }
    return html;
}

// Existing companions stay active, but new field recruits are late-sector progression.
const COMPANION_RECRUIT_AFTER_WAVE = 35;
function isCompanionRecruitmentOpen(state = game) {
    return (Number(state?.highestWave) || 1) > COMPANION_RECRUIT_AFTER_WAVE;
}
function buildCompanionsUI() {
    const list = document.getElementById('companions-list');
    if (!list || typeof COMPANION_DEFS === 'undefined') return;
    const labels = {
        tr:['Savaş yoldaşları','Yoldaşlar kuleye kendiliğinden destek olur. Görünüm gücü değiştirmez.','Savaş kristali','Aktif','Kilitli','Şu an','Sonraki yıldız','Aç','Yükselt','En yüksek seviye','Eksik','Tek hedef','Yavaşlatma','Alan hasarı','Onarım','Zincir hasarı','kule hasarı','yavaşlatma','patlama yarıçapı','can ve varsa kalkan','hedef','düşmanın azami canı','sn','Yalnızca görünüm'],
        en:['Battle Companions','Unlocked companions aid the tower automatically. Skins do not add power.','Battle crystal','Active','Locked','Current','Next star','Unlock','Upgrade','Max rank','Needed','Single target','Slow','Area damage','Repair','Chain damage','tower damage','slow','blast radius','health and shield if unlocked','targets','enemy max health','s','Appearance only'],
        de:['Kampfbegleiter','Freigeschaltete Begleiter helfen automatisch. Designs geben keine Stärke.','Kampfkristall','Aktiv','Gesperrt','Aktuell','Nächster Stern','Freischalten','Verbessern','Maximaler Rang','Fehlen','Einzelziel','Verlangsamen','Flächenschaden','Reparatur','Kettenschaden','Turmschaden','Verlangsamung','Explosionsradius','Leben und vorhandener Schild','Ziele','max. Gegnerleben','s','Nur Aussehen'],
        es:['Compañeros de combate','Los compañeros desbloqueados ayudan automáticamente. Los aspectos no dan poder.','Cristal de combate','Activo','Bloqueado','Actual','Siguiente estrella','Desbloquear','Mejorar','Nivel máximo','Faltan','Un objetivo','Ralentización','Daño en área','Reparación','Daño en cadena','daño de torre','ralentización','radio de explosión','vida y escudo si está desbloqueado','objetivos','vida máxima del enemigo','s','Solo apariencia']
    };
    const lang = typeof getGameLanguage === 'function' ? getGameLanguage() : 'tr';
    const l = labels[lang] || labels.tr;
    const num = new Intl.NumberFormat(lang, { maximumFractionDigits:2 });
    const make = (tag, words, className) => {
        const el = document.createElement(tag);
        if (words !== undefined) el.textContent = words;
        if (className) el.className = className;
        return el;
    };
    const skinLabel = document.getElementById('comp-tab-active-skin');
    if (skinLabel && typeof COMPANION_SKIN_DATABASE !== 'undefined') {
        const skin = COMPANION_SKIN_DATABASE[activeOwnedCompanionSkin()] || COMPANION_SKIN_DATABASE.default_tech;
        if (skin) {
            skinLabel.textContent = cosmeticName(skin);
            paintInventoryCompanionPreview(document.getElementById('comp-tab-skin-preview'), skin);
        }
        const appearanceButton = document.getElementById('comp-tab-open-skins');
        if (appearanceButton) appearanceButton.textContent = ({
            tr:'Görünüm seç', en:'Choose appearance', de:'Aussehen wählen', es:'Elegir aspecto'
        })[lang] || 'Choose appearance';
        const heading = skinLabel.previousElementSibling;
        if (heading) heading.textContent = l[23];
    }
    const wallet = Math.max(0, Number(game.crystals) || 0);
    const intro = make('header',undefined,'companion-console-intro');
    intro.append(make('h3',l[0]),make('p',l[1]),make('strong',num.format(wallet)+' ◆ '+l[2],'companion-console-wallet'));
    const recruitmentOpen = isCompanionRecruitmentOpen();
    const recruitCopy = ({
        tr:['Yeni yoldaşlar 35. dalganın boss’unu yenince açılır. Eskiler sende kalır.','35. dalgadan sonra'],
        en:['Recruiting companions unlocks after the wave 35 boss. Already unlocked companions stay.','After wave 35'],
        de:['Neue Begleiter gibt es nach dem Boss in Welle 35. Freigeschaltete Begleiter bleiben.','Nach Welle 35'],
        es:['Recluta compañeros tras vencer al jefe de la oleada 35. Conservas los ya desbloqueados.','Tras la oleada 35']
    })[lang] || ['Recruiting unlocks after the wave 35 boss.','After wave 35'];
    if (!recruitmentOpen) intro.append(make('p',recruitCopy[0],'companion-console-gate'));
    const cards = [intro];
    const roleKeys = ['laserDrone','frostOrb','missileBot','repairDrone','plasmaSatellite'];
    const artKeys = ['critChance','slow','overload','hpRegen','bounce'];
    const hues = ['#d6ae88','#9fb9bf','#d5a383','#a8b79b','#b9adc4'];
    // Values come from the same definitions as the combat engine.
    const pct = value => num.format(value) + ' %';
    function effect(key, def, star) {
        const i = star - 1, damage = def.damageMults && pct(def.damageMults[i] * 100) + ' ' + l[16];
        switch(key) {
            case 'laserDrone': return damage+' / '+num.format(def.cooldowns[i])+' '+l[22]+(star===5?' · CRIT':'');
            case 'frostOrb': return pct(def.slowPcts[i])+' '+l[17]+' · '+damage;
            case 'missileBot': return damage+' · '+num.format(def.splashRadii[i])+' px '+l[18];
            case 'repairDrone': return '+'+pct(def.healPcts[i])+' '+l[19]+' / 2 '+l[22];
            case 'plasmaSatellite': return num.format(def.chainCounts[i])+' '+l[20]+' · '+damage+' + '+pct(def.maxHpPcts[i])+' '+l[21];
            default: return '';
        }
    }
    for (const [index,key] of roleKeys.entries()) {
        const def = COMPANION_DEFS[key];
        const st = game.companions?.[key];
        const star = st?.unlocked ? Math.min(5, Math.max(1, Number(st.level) || 1)) : 0;
        const max = star >= 5;
        const sectorLocked = !star && !recruitmentOpen;
        const cost = max ? 0 : def.starCosts[star];
        const panel = make('article',undefined,'companion-console-unit');
        panel.dataset.companion=key;
        panel.dataset.active=String(star>0);
        panel.style.setProperty('--unit-ink',hues[index]);
        const badge = make('span',undefined,'companion-console-art');
        badge.setAttribute('aria-hidden','true');
        if (window.StationArt?.svg) badge.innerHTML = window.StationArt.svg(artKeys[index],{color:hues[index]});
        else badge.append(make('i',undefined,def.icon));
        window.TowerCompanionSkinsV17?.mountRoleBadge(badge,key);
        const header = make('header',undefined,'companion-console-head');
        header.append(badge);
        const info = make('div');
        info.append(make('span',l[11+index],'companion-console-role'),make('h4',localizeGameContent(def.name)),make('small',star ? l[3]+' · '+star+'/5 ★' : l[4]));
        header.append(info);
        const comparison = make('dl',undefined,'companion-console-compare');
        if (star) comparison.append(make('dt',l[5]+' · '+star+'★'),make('dd',effect(key,def,star)));
        if (!max) comparison.append(make('dt',l[6]+' · '+(star+1)+'★'),make('dd',effect(key,def,star+1)));
        if (key === 'plasmaSatellite') {
            const [heading, cap] = ({
                tr:['35+ dalga boss’ları','Ek can hasarı: en çok ışın hasarının %85’i.'],
                en:['Wave 35+ bosses','Bonus up to 85% of beam damage.'],
                de:['Bosse ab Welle 35','Bonus bis 85 % des Strahlschadens.'],
                es:['Jefes de oleada 35+','Bono de hasta el 85 % del daño del rayo.']
            })[lang] || ['Wave 35+ bosses','Bonus up to 85% of beam damage.'];
            comparison.append(make('dt',heading), make('dd',cap));
        }
        const footer = make('footer',undefined,'companion-console-action');
        if (!max) footer.append(make('span',sectorLocked ? num.format(cost)+' ◆ '+l[2] : wallet<cost ? l[10]+': '+num.format(cost-wallet)+' ◆' : '◆ '+l[2]));
        const action = make('button',max ? l[9] : sectorLocked ? recruitCopy[1] : (star ? l[8] : l[7])+' · '+num.format(cost)+' ◆');
        action.type='button';
        action.disabled=max || sectorLocked || wallet<cost;
        action.onclick=()=>buyCompanion(key);
        footer.append(action);
        panel.append(header,comparison,footer);
        cards.push(panel);
    }
    const focus = document.activeElement?.closest('[data-companion]')?.dataset.companion;
    list.replaceChildren(...cards);
    if (focus) list.querySelector('[data-companion="'+focus+'"] button:not([disabled])')?.focus({preventScroll:true});
}

function buyCompanion(key) {
    // UI callbacks are user-controlled; validate the requested companion before dereferencing it.
    if (!game || !game.companions || !COMPANION_DEFS ||
        typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(COMPANION_DEFS, key) ||
        !Number.isFinite(game.crystals)) return;

    const def = COMPANION_DEFS[key];
    const st = game.companions[key];
    if (!def || !st || !Array.isArray(def.starCosts)) return;
    const star = st.unlocked ? Math.min(5, Math.max(1, Number(st.level) || 1)) : 0;
    if (star >= 5 || (star === 0 && !isCompanionRecruitmentOpen())) return;

    const cost = def.starCosts[star];
    if (!Number.isFinite(cost) || cost < 0 || game.crystals < cost) return;

    game.crystals -= cost;
    if (!st.unlocked) {
        st.unlocked = true;
        st.level = 1;
        showToast(`⭐ ${def.name} (1★) yörüngeye yerleşti!`);
    } else {
        st.level = Math.min(5, star + 1);
        showToast(`🌟 ${def.name} ${st.level}★ seviyesine yükseldi!`);
    }
    if (typeof window._syncShadow === 'function') window._syncShadow();
    buildCompanionsUI();
    updateHUD();
    saveGame(true);
}

function buildPrestigeUI() {
    const list = document.getElementById('prestige-upgrades-list');
    if (!list || typeof PRESTIGE_DEFS === 'undefined') return;
    list.innerHTML = '';
    for (const [key, def] of Object.entries(PRESTIGE_DEFS)) {
        const lvl = game.prestigeUpgrades[key] || 0;
        const cost = Math.floor(def.baseCost * Math.pow(def.costScale, lvl));
        const maxed = lvl >= def.maxLevel;
        list.innerHTML += `
            <div class="premium-card p-2.5 flex items-center justify-between gap-2">
                <div>
                    <div class="font-tech font-bold text-xs text-white"><i class="${def.icon} text-purple-400 mr-1"></i>${localizeGameContent(def.name)} <span class="text-[10px] text-purple-300">Lv.${lvl}</span></div>
                    <div class="text-[10px] text-slate-400">${localizeGameContent(def.desc)}</div>
                    <div class="text-[10px] font-tech text-purple-300">${def.getEffectText(lvl)}</div>
                </div>
                <button onclick="buyPrestigeUpgrade('${key}')" ${maxed || game.souls < cost ? 'disabled' : ''} class="upgrade-btn px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-tech font-bold text-xs shrink-0">${maxed ? 'MAKS' : `${cost} 🔥`}</button>
            </div>
        `;
    }
    updatePrestigeUI();
}

function setBuyMultiplier(val) {
    buyMultiplier = val;
    [1, 5, 10, 'MAX'].forEach(m => {
        const btn = document.getElementById(`mult-${m}`);
        if (btn) btn.className = m === val ? 'px-2.5 py-0.5 rounded text-xs font-tech font-bold bg-blue-600 text-white transition' : 'px-2.5 py-0.5 rounded text-xs font-tech font-bold text-slate-400 hover:text-white transition';
    });
    refreshUpgradeButtonsState();
}

function updatePrestigeUI() {
    if (typeof game === 'undefined' || typeof getMinPrestigeWave !== 'function') return;
    const countEl = document.getElementById('ui-prestige-count');
    const pendingEl = document.getElementById('ui-pending-souls');
    const minWaveEl = document.getElementById('ui-prestige-min-wave');
    const actionBtn = document.getElementById('btn-prestige-action');

    if (countEl) countEl.textContent = game.stats.prestiges;
    const minWave = getMinPrestigeWave();
    if (minWaveEl) minWaveEl.textContent = `Gereken: Dalga ${minWave}`;

    const pending = calculatePendingSouls();
    if (pendingEl) pendingEl.textContent = `+${formatNumber(pending)} Ruh`;

    if (actionBtn) {
        if (game.wave >= minWave) {
            actionBtn.disabled = false;
            actionBtn.classList.remove('bg-slate-700', 'text-slate-400');
            actionBtn.classList.add('bg-purple-600', 'hover:bg-purple-500', 'text-white');
        } else {
            actionBtn.disabled = true;
            actionBtn.classList.add('bg-slate-700', 'text-slate-400');
            actionBtn.classList.remove('bg-purple-600', 'hover:bg-purple-500', 'text-white');
        }
    }
}

function openPrestigeConfirm() {
    const pending = calculatePendingSouls();
    if (pending <= 0) {
        showToast(`Evrim için en az Dalga ${getMinPrestigeWave()} olmalısın.`);
        return;
    }
    openConfirmModal('Sıfırlama (Prestij)', `Dalgan ${getStartWaveLevel()}'e dönecek ancak ${formatNumber(pending)} Ruh Taşı kazanacaksın. Onaylıyor musun?`, () => {
        game.souls += pending;
        if (window._syncShadow) window._syncShadow(); // büyük ruh kazancı anti-cheat tarafından geri alınmasın
        game.stats.prestiges++;
        game.wave = getStartWaveLevel();
        game.bossRetryWave = 0;
        game.holdWave = false; game.holdWaveTimer = 0;
        game.consecutiveHoldWins = 0; game.consecutiveDefeats = 0;
        updateHoldWaveButton();
        if (typeof resetSectorBoss === 'function') resetSectorBoss();
        game.highestWave = Math.max(game.highestWave, game.wave);
        game.waveKills = 0; game.waveTargetKills = endlessWaveKillQuota(game.wave);

        game.upgrades = {
            damage: 1, attackSpeed: 1, range: 1, critChance: 0, critMult: 1, multishot: 0, bounce: 0, knockback: 0,
            maxHp: 1, hpRegen: 1, armor: 0, thorns: 0, shield: 0, lifesteal: 0,
            goldBonus: 0, waveGold: 0, crystalChance: 0, interest: 0
        };

        game.gold = game.wave === 1 ? 25 : Math.round(25 + getWaveBaseGold(game.wave) * 6 * getGoldMultiplier());

        tower.maxHp = getTowerMaxHp();
        tower.hp = tower.maxHp;
        tower.freezeTimer = 0; tower.freezeImmunityTimer = 0;
        tower.frostSlowTimer = 0; tower.normalFrostCooldown = 0;
        tower.overdriveTimer = 0;
        tower.maxShield = getTowerMaxShield();
        tower.shield = tower.maxShield;

        enemies = [];
        projectiles = [];

        if (typeof window._syncShadow === 'function') window._syncShadow();
        buildUpgradesUI();
        updateHUD();
        saveGame(true);
        showToast(`Evrimleşildi! +${formatNumber(pending)} Ruh Taşı kazanıldı.`);
    });
}

function buyPrestigeUpgrade(key) {
    if (!game || !game.prestigeUpgrades || !PRESTIGE_DEFS ||
        typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(PRESTIGE_DEFS, key) ||
        !Number.isFinite(game.souls)) return;

    const def = PRESTIGE_DEFS[key];
    if (!def || !Number.isFinite(def.baseCost) || !Number.isFinite(def.costScale) ||
        !Number.isFinite(def.maxLevel)) return;
    const lvl = game.prestigeUpgrades[key] || 0;
    if (!Number.isFinite(lvl) || lvl < 0 || !Number.isFinite(def.maxLevel) ||
        !Number.isFinite(def.baseCost) || !Number.isFinite(def.costScale)) return;
    const cost = Math.floor(def.baseCost * Math.pow(def.costScale, lvl));

    if (!Number.isFinite(cost) || cost < 0 || lvl >= def.maxLevel || game.souls < cost) return;

    game.souls -= cost;
    game.prestigeUpgrades[key] = lvl + 1;

    buildPrestigeUI();
    refreshUpgradeButtonsState();
    updateHUD();
    saveGame(true);
}

// Legacy tab ID is retained for saved UI/navigation compatibility.
function switchMiniGame() { window.SignalTraining?.open(); }

function boxTowerSkinIds(){
    if(typeof SKIN_DATABASE==='undefined')return [];
    return Object.keys(SKIN_DATABASE).filter(id=>!SKIN_DATABASE[id].passOnly);
}

function hasTowerSkin(id){
    const def=typeof SKIN_DATABASE!=='undefined'?SKIN_DATABASE[id]:null;
    if(!def||typeof game==='undefined')return false;
    if(def.passOnly)return ownsPassCosmetic(id);
    return game.ownedSkins?.includes(id)===true;
}

// Selection can remain on disk while an account is loading; don't render a
// Pass cosmetic until its separate owner-scoped entitlement is actually present.
function activeOwnedTowerSkin(){
    const saved=typeof game!=='undefined'?game.activeSkin:null;
    return saved&&hasTowerSkin(saved)?saved:'default_cyber';
}

function ownsPassCosmetic(id){
    return window.MetaRuntime?.ownsPassCosmetic?.(id)===true;
}
function hasCompanionSkin(id){
    const def=typeof COMPANION_SKIN_DATABASE!=='undefined'?COMPANION_SKIN_DATABASE[id]:null;
    return !!def&&(def.passOnly?ownsPassCosmetic(id):game?.ownedCompanionSkins?.includes(id)===true);
}
function boxCompanionSkinIds(){
    return Object.keys(COMPANION_SKIN_DATABASE).filter(id=>!COMPANION_SKIN_DATABASE[id].passOnly);
}
function activeOwnedCompanionSkin(){
    const id=game?.activeCompanionSkin;
    return id&&hasCompanionSkin(id)?id:'default_tech';
}
function canSelectTheme(id){
    const def=typeof THEME_DEFS!=='undefined'&&Object.hasOwn(THEME_DEFS,id)?THEME_DEFS[id]:null;
    return !!def&&(def.passOnly?ownsPassCosmetic(id):game.highestWave>=def.reqWave);
}
function activeOwnedTheme(){
    const id=game?.settings?.activeTheme;
    const def=typeof THEME_DEFS!=='undefined'&&Object.hasOwn(THEME_DEFS,id)?THEME_DEFS[id]:null;
    return def&&(!def.passOnly||ownsPassCosmetic(id))?id:'cyber';
}
function cosmeticName(def){
    return def.localizedNames?.[getGameLanguage()]||localizeGameContent(def.name);
}
function equipPassSet(tier,season=window.MetaModel?.seasonPeriod()){
    const cosmetics=window.MetaModel?.seasonCosmetics(season).filter(c=>c.track==='premium'&&c.tier===tier)||[];
    if(cosmetics.length!==3||cosmetics.some(c=>!ownsPassCosmetic(c.id)))return false;
    const ids=Object.fromEntries(cosmetics.map(c=>[c.kind,c.id]));
    if(!canSelectTheme(ids.theme)||!hasTowerSkin(ids.tower)||!hasCompanionSkin(ids.companion))return false;
    if(typeof GameModeRuntime.isStoryActive==='function'&&GameModeRuntime.isStoryActive())return false;
    game.settings.activeTheme=ids.theme;
    game.activeSkin=ids.tower;
    game.activeCompanionSkin=ids.companion;
    buildInventoryUI();buildCompanionsUI();saveGame(true);
    return true;
}

function seasonSkinLock(skin){
    if(!skin.passOnly)return 'KİLİTLİ';
    const scope={tr:['Ücretsiz Pass','Premium Pass'],en:['Free Pass','Premium Pass'],de:['Gratis-Pass','Premium-Pass'],es:['Pase gratuito','Pase prémium']};
    const locale=getGameLanguage(),labels=scope[locale]||scope.tr;
    const seasonName={tr:'Sezon',en:'Season',de:'Saison',es:'Temporada'}[locale]||'Sezon';
    return labels[skin.passTrack==='premium'?1:0]+(skin.passTier?' · '+skin.passTier:'')+' · '+seasonName+' '+(skin.passSeason||1);
}
function updateLootboxCollectionCounters() {
    if (typeof game === 'undefined') return;
    if (!Array.isArray(game.inventory)) game.inventory = [];
    if (!Array.isArray(game.ownedSkins)) game.ownedSkins = ['default_cyber'];
    if (!Array.isArray(game.ownedCompanionSkins)) game.ownedCompanionSkins = ['default_tech'];

    const totalItems = Object.keys(typeof ITEM_DATABASE !== 'undefined' ? ITEM_DATABASE : {}).length;
    const ownedItems = game.inventory.filter(id => typeof ITEM_DATABASE !== 'undefined' && ITEM_DATABASE[id]).length;
    const itemsFull = totalItems > 0 && ownedItems >= totalItems;

    const allSkins=Object.keys(typeof SKIN_DATABASE !== 'undefined' ? SKIN_DATABASE : {});
    const totalSkins=allSkins.length;
    const ownedSkins=allSkins.filter(hasTowerSkin).length;
    const boxes=boxTowerSkinIds(), ownedBoxSkins=boxes.filter(hasTowerSkin).length;
    const skinsFull=boxes.length>0&&ownedBoxSkins>=boxes.length;

    const allCompSkins = Object.keys(COMPANION_SKIN_DATABASE);
    const totalCompSkins = allCompSkins.length;
    const ownedCompSkins = allCompSkins.filter(hasCompanionSkin).length;
    const compBoxIds=boxCompanionSkinIds(), ownedCompBox=compBoxIds.filter(hasCompanionSkin).length;
    const compSkinsFull = compBoxIds.length > 0 && ownedCompBox >= compBoxIds.length;

    setElText('owned-items-count', `${ownedItems}/${totalItems}`);
    setElText('inv-gear-header-count', `${ownedItems}/${totalItems}`);
    setElText('owned-skins-count', `${ownedSkins}/${totalSkins}`);
    setElText('owned-compskins-count', `${ownedCompSkins}/${totalCompSkins}`);

    setElText('lootbox-item-badge', itemsFull ? 'TAMAMLANDI ✓' : `Koleksiyon: ${ownedItems}/${totalItems}`);
    setElText('lootbox-item-progress-info', itemsFull ? `🎉 Tüm Eşyalar Açıldı! (${ownedItems} / ${totalItems})` : `Açılan Eşya: ${ownedItems} / ${totalItems} (Kalan: ${totalItems - ownedItems})`);

    setElText('lootbox-skin-badge', skinsFull ? 'TAMAMLANDI ✓' : `Koleksiyon: ${ownedBoxSkins}/${boxes.length}`);
    setElText('lootbox-skin-progress-info', skinsFull ? `Kutudaki tüm kule görünümleri açıldı (${ownedBoxSkins} / ${boxes.length})` : `Kutudaki kule görünümleri: ${ownedBoxSkins} / ${boxes.length} (Kalan: ${boxes.length-ownedBoxSkins})`);

    setElText('lootbox-compskin-badge', compSkinsFull ? 'TAMAMLANDI ✓' : `Koleksiyon: ${ownedCompBox}/${compBoxIds.length}`);
    setElText('lootbox-compskin-progress-info', compSkinsFull ? `🎉 Tüm Yoldaş Skinleri Açıldı! (${ownedCompBox} / ${compBoxIds.length})` : `Açılan Yoldaş Skini: ${ownedCompBox} / ${compBoxIds.length} (Kalan: ${compBoxIds.length - ownedCompBox})`);

    const btnItem1 = document.getElementById('btn-open-item-1'), btnItem5 = document.getElementById('btn-open-item-5');
    if (btnItem1 && btnItem5) {
        btnItem1.disabled = itemsFull; btnItem5.disabled = itemsFull;
        btnItem1.innerHTML = itemsFull ? `<i class="fa-solid fa-check"></i> TAMAMLANDI` : `<i class="fa-solid fa-gem"></i> 25 Kristal (1'li)`;
        btnItem5.innerHTML = itemsFull ? `<i class="fa-solid fa-check"></i> ${ownedItems}/${totalItems} MAKS` : `<i class="fa-solid fa-gem"></i> 110 Kristal (5'li)`;
    }

    const btnSkin1 = document.getElementById('btn-open-skin-1'), btnSkin5 = document.getElementById('btn-open-skin-5');
    if (btnSkin1 && btnSkin5) {
        btnSkin1.disabled = skinsFull; btnSkin5.disabled = skinsFull;
        btnSkin1.innerHTML = skinsFull ? `<i class="fa-solid fa-check"></i> TAMAMLANDI` : `<i class="fa-solid fa-gem"></i> 25 Kristal (1'li)`;
        btnSkin5.innerHTML = skinsFull ? `<i class="fa-solid fa-check"></i> ${ownedBoxSkins}/${boxes.length} MAKS` : `<i class="fa-solid fa-gem"></i> 110 Kristal (5'li)`;
    }

    const btnComp1 = document.getElementById('btn-open-compskin-1'), btnComp5 = document.getElementById('btn-open-compskin-5');
    if (btnComp1 && btnComp5) {
        btnComp1.disabled = compSkinsFull; btnComp5.disabled = compSkinsFull;
        btnComp1.innerHTML = compSkinsFull ? `<i class="fa-solid fa-check"></i> TAMAMLANDI` : `<i class="fa-solid fa-gem"></i> 20 Kristal (1'li)`;
        btnComp5.innerHTML = compSkinsFull ? `<i class="fa-solid fa-check"></i> ${ownedCompSkins}/${totalCompSkins} MAKS` : `<i class="fa-solid fa-gem"></i> 90 Kristal (5'li)`;
    }
}

let lootboxAnimTimer = null;
let currentLootSession = null;

function openLootbox(count) {
    // Only the two UI-supported pack sizes are valid; negative counts would mint currency.
    if (![1, 5].includes(count) || !game || !Number.isFinite(game.crystals) ||
        !game.lootboxBonuses || !Number.isFinite(game.lootboxBonuses.totalOpened) ||
        !Array.isArray(game.inventory) || !ITEM_DATABASE) return;

    const totalItems = Object.keys(ITEM_DATABASE).length;
    const ownedItems = (game.inventory || []).filter(id => ITEM_DATABASE && ITEM_DATABASE[id]).length;
    if (totalItems > 0 && ownedItems >= totalItems) {
        showToast(`🎉 Tüm eşyaları (${ownedItems}/${totalItems}) zaten topladın!`);
        updateLootboxCollectionCounters();
        return;
    }

    const cost = count === 5 ? 110 : count * 25;
    if (game.crystals < cost) { showToast('Yeterli kristalin yok!'); return; }
    game.crystals -= cost;
    game.lootboxBonuses.totalOpened += count;

    let droppedEntries = [];
    let refundCrystals = 0;

    for (let i = 0; i < count; i++) {
        const roll = Math.random() * 100;
        let rarity = 'rare';
        if (roll < 1.2) rarity = 'legendary';
        else if (roll < 5.0) rarity = 'mythic';
        else if (roll < 17) rarity = 'epic';
        else if (roll < 45) rarity = 'super_rare';

        let pool = Object.values(ITEM_DATABASE).filter(item => item && item.rarity === rarity);
        // Keep opening functional if a rarity has no entries in the current item database.
        if (pool.length === 0) {
            pool = Object.values(ITEM_DATABASE).filter(item => item && typeof item.id === 'string' && !game.inventory.includes(item.id));
        }
        if (pool.length === 0) break;

        const item = pool[Math.floor(Math.random() * pool.length)];
        if (!item || typeof item.id !== 'string') continue;
        const isDuplicate = game.inventory.includes(item.id);

        if (!isDuplicate) game.inventory.push(item.id);
        else refundCrystals += 10;

        droppedEntries.push({ kind: 'item', data: item, isDuplicate });
    }

    if (refundCrystals > 0) game.crystals += refundCrystals;
    buildInventoryUI(); updateHUD(); saveGame(true);
    startLootboxModalAnimation('item', count, droppedEntries, refundCrystals);
    if (typeof window.pikoReactEvent === 'function') {
        const bestRarity = droppedEntries.reduce((best, entry) => {
            const rank = { rare: 0, super_rare: 1, epic: 2, mythic: 3, legendary: 4 };
            return (rank[entry.data?.rarity] || 0) > (rank[best] || 0) ? entry.data?.rarity : best;
        }, 'rare');
        window.pikoReactEvent('lootbox', { kind: 'item', count, rarity: bestRarity });
    }
}

function openSkinBox(count) {
    if (![1, 5].includes(count) || !game || !Number.isFinite(game.crystals)) return;
    if (!Array.isArray(game.ownedSkins)) game.ownedSkins = ['default_cyber'];
    const boxIds=boxTowerSkinIds();
    const totalSkins=boxIds.length;
    const ownedSkins=boxIds.filter(hasTowerSkin).length;
    if(totalSkins<=1)return;
    if (totalSkins > 0 && ownedSkins >= totalSkins) {
        showToast(`🎉 Tüm Kule Skinlerini (${ownedSkins}/${totalSkins}) zaten açtın!`);
        updateLootboxCollectionCounters();
        return;
    }

    const cost = count === 5 ? 110 : count * 25;
    if (game.crystals < cost) { showToast('Yeterli kristalin yok!'); return; }
    game.crystals -= cost;

    let droppedEntries = [];
    let refundCrystals = 0;
    const allBoxSkins = boxIds.filter(id=>id!=='default_cyber').map(id=>SKIN_DATABASE[id]);

    for (let i = 0; i < count; i++) {
        const roll = Math.random() * 100;
        let rarity = 'rare';
        if (roll < 2.2) rarity = 'legendary';
        else if (roll < 11) rarity = 'mythic';
        else if (roll < 32) rarity = 'epic';
        else if (roll < 60) rarity = 'super_rare';

        let pool = allBoxSkins.filter(s => s.rarity === rarity);
        if (pool.length === 0) pool = allBoxSkins;
        const skin = pool[Math.floor(Math.random() * pool.length)];
        const isDuplicate = game.ownedSkins.includes(skin.id);

        if (!isDuplicate) game.ownedSkins.push(skin.id);
        else refundCrystals += 10;

        droppedEntries.push({ kind: 'skin', data: skin, isDuplicate });
    }

    if (refundCrystals > 0) game.crystals += refundCrystals;
    buildInventoryUI(); updateHUD(); saveGame(true);
    startLootboxModalAnimation('skin', count, droppedEntries, refundCrystals);
    if (typeof window.pikoReactEvent === 'function') {
        const bestRarity = droppedEntries.reduce((best, entry) => {
            const rank = { rare: 0, super_rare: 1, epic: 2, mythic: 3, legendary: 4 };
            return (rank[entry.data?.rarity] || 0) > (rank[best] || 0) ? entry.data?.rarity : best;
        }, 'rare');
        window.pikoReactEvent('lootbox', { kind: 'tower-skin', count, rarity: bestRarity });
    }
}

function openCompanionSkinBox(count) {
    if (![1, 5].includes(count) || !game || !Number.isFinite(game.crystals)) return;
    if (!Array.isArray(game.ownedCompanionSkins)) game.ownedCompanionSkins = ['default_tech'];
    const boxIds=boxCompanionSkinIds();
    const totalCompSkins=boxIds.length, ownedCompSkins=boxIds.filter(hasCompanionSkin).length;
    if (totalCompSkins > 0 && ownedCompSkins >= totalCompSkins) {
        showToast(`🎉 Tüm Yoldaş Skinlerini (${ownedCompSkins}/${totalCompSkins}) zaten açtın!`);
        updateLootboxCollectionCounters();
        return;
    }

    const cost = count === 5 ? 90 : count * 20;
    if (game.crystals < cost) { showToast('Yeterli kristalin yok!'); return; }
    game.crystals -= cost;

    let droppedEntries = [];
    let refundCrystals = 0;
    const allCompSkins = boxIds.filter(id=>id!=='default_tech').map(id=>COMPANION_SKIN_DATABASE[id]);

    for (let i = 0; i < count; i++) {
        const roll = Math.random() * 100;
        let rarity = 'rare';
        if (roll < 3.0) rarity = 'legendary';
        else if (roll < 13) rarity = 'mythic';
        else if (roll < 35) rarity = 'epic';
        else if (roll < 65) rarity = 'super_rare';

        let pool = allCompSkins.filter(s => s.rarity === rarity);
        if (pool.length === 0) pool = allCompSkins;
        const cSkin = pool[Math.floor(Math.random() * pool.length)];
        const isDuplicate = game.ownedCompanionSkins.includes(cSkin.id);

        if (!isDuplicate) game.ownedCompanionSkins.push(cSkin.id);
        else refundCrystals += 8;

        droppedEntries.push({ kind: 'compskin', data: cSkin, isDuplicate });
    }

    if (refundCrystals > 0) game.crystals += refundCrystals;
    buildInventoryUI(); buildCompanionsUI(); updateHUD(); saveGame(true);
    startLootboxModalAnimation('compskin', count, droppedEntries, refundCrystals);
    if (typeof window.pikoReactEvent === 'function') {
        const bestRarity = droppedEntries.reduce((best, entry) => {
            const rank = { rare: 0, super_rare: 1, epic: 2, mythic: 3, legendary: 4 };
            return (rank[entry.data?.rarity] || 0) > (rank[best] || 0) ? entry.data?.rarity : best;
        }, 'rare');
        window.pikoReactEvent('lootbox', { kind: 'companion-skin', count, rarity: bestRarity });
    }
}

function startLootboxModalAnimation(boxType, count, entries, refundCrystals) {
    currentLootSession = { boxType, count, entries, refundCrystals };
    clearTimeout(lootboxAnimTimer);

    const modal = document.getElementById('lootbox-anim-modal');
    const stageChest = document.getElementById('loot-stage-chest');
    const stageReveal = document.getElementById('loot-stage-reveal');
    const chestIcon = document.getElementById('loot-chest-icon');
    const chestSubtitle = document.getElementById('loot-chest-subtitle');

    if (!modal || !stageChest || !stageReveal) return;
    modal.classList.remove('hidden');
    stageChest.classList.remove('hidden');
    stageReveal.classList.add('hidden');

    if (chestIcon && chestSubtitle) {
        if (boxType === 'skin') {
            chestIcon.className = 'fa-solid fa-crown text-6xl text-amber-300 drop-shadow-[0_0_20px_rgba(250,204,21,0.9)]';
            chestSubtitle.textContent = count > 1 ? '5x KULE SKİN KUTUSU AÇILIYOR...' : 'KULE SKİN KUTUSU AÇILIYOR...';
        } else if (boxType === 'compskin') {
            chestIcon.className = 'fa-solid fa-satellite text-6xl text-cyan-300 drop-shadow-[0_0_20px_rgba(34,211,238,0.9)]';
            chestSubtitle.textContent = count > 1 ? '5x YOLDAŞ SKİN KUTUSU AÇILIYOR...' : 'YOLDAŞ SKİN KUTUSU AÇILIYOR...';
        } else {
            chestIcon.className = 'fa-solid fa-cube text-6xl text-pink-400 drop-shadow-[0_0_20px_rgba(236,72,153,0.9)]';
            chestSubtitle.textContent = count > 1 ? '5x KUANTUM EŞYA SANDIĞI AÇILIYOR...' : 'KUANTUM EŞYA SANDIĞI AÇILIYOR...';
        }
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        revealLootboxCards();
    } else {
        lootboxAnimTimer = setTimeout(revealLootboxCards, 950);
    }
}

function skipLootboxAnim() {
    clearTimeout(lootboxAnimTimer);
    revealLootboxCards();
}

function revealLootboxCards() {
    if (!currentLootSession || currentLootSession.revealed) return;
    currentLootSession.revealed = true;
    clearTimeout(lootboxAnimTimer);
    const { boxType, count, entries, refundCrystals } = currentLootSession;

    const stageChest = document.getElementById('loot-stage-chest');
    const stageReveal = document.getElementById('loot-stage-reveal');
    const flashBurst = document.getElementById('loot-flash-burst');
    const cardsContainer = document.getElementById('loot-cards-container');
    const refundBanner = document.getElementById('loot-refund-banner');
    const refundText = document.getElementById('loot-refund-text');
    const reopenLabel = document.getElementById('loot-reopen-label');
    const reopenBtn = document.getElementById('loot-btn-reopen');

    if (stageChest) stageChest.classList.add('hidden');
    if (stageReveal) stageReveal.classList.remove('hidden');

    if (flashBurst) {
        flashBurst.classList.remove('hidden');
        flashBurst.style.animation = 'none';
        void flashBurst.offsetWidth;
        flashBurst.style.animation = 'flashBurst 0.55s ease-out forwards';
    }

    const boxCost = boxType === 'compskin' ? (count === 5 ? 90 : count * 20) : (count === 5 ? 110 : count * 25);

    let isCollectionMaxed = false;
    if (boxType === 'item') {
        const total = Object.keys(ITEM_DATABASE || {}).length;
        isCollectionMaxed = total > 0 && (game.inventory || []).length >= total;
    } else if (boxType === 'skin') {
        const boxIds=boxTowerSkinIds();
        isCollectionMaxed=boxIds.length>0&&boxIds.every(hasTowerSkin);
    } else if (boxType === 'compskin') {
        const boxIds=boxCompanionSkinIds();
        isCollectionMaxed=boxIds.length>0&&boxIds.every(hasCompanionSkin);
    }

    if (reopenBtn) reopenBtn.disabled = isCollectionMaxed;
    if (reopenLabel) {
        reopenLabel.textContent = isCollectionMaxed ? 'Koleksiyon Tamamlandı!' : `Tekrar Aç (${boxCost} 💎)`;
    }

    if (refundBanner && refundText) {
        if (refundCrystals > 0) {
            refundBanner.classList.remove('hidden');
            refundText.textContent = `Kopya ödüllerden +${refundCrystals} 💎 Kristal iade edildi!`;
        } else {
            refundBanner.classList.add('hidden');
        }
    }

    if (!cardsContainer) return;
    cardsContainer.innerHTML = entries.map((entry, idx) => {
        const d = entry.data;
        const rb = getRarityBadge(d.rarity);
        const glowClass = `rarity-glow-${d.rarity}`;
        const delayMs = idx * 110;
        const isSingle = entries.length === 1;
        const cardSizeCls = isSingle ? 'w-64 p-5' : 'w-36 sm:w-40 p-3';

        const statusBadge = entry.isDuplicate
            ? `<span class="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 text-[9px] font-tech font-bold">+${entry.kind === 'compskin' ? 8 : 10} 💎 KOPYA</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/60 text-emerald-300 text-[9px] font-tech font-bold animate-pulse">✨ YENİ!</span>`;

        const visualCenter = (entry.kind === 'skin' || entry.kind === 'compskin')
            ? `<div class="my-2 flex flex-col items-center justify-center loot-float">
                   <canvas id="loot-skin-canvas-${idx}" width="76" height="76" class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-950/90 border border-white/15 shadow-inner"></canvas>
               </div>`
            : `<div class="my-3 flex items-center justify-center loot-float">
                   ${renderItemIconHTML(d, 'w-16 h-16 sm:w-20 sm:h-20')}
               </div>`;

        return `
            <div style="animation-delay: ${delayMs}ms" class="loot-card-anim ${cardSizeCls} rounded-2xl bg-slate-900/95 border-2 ${rb.cls} ${glowClass} flex flex-col items-center justify-between text-center relative overflow-hidden">
                <div class="w-full flex items-center justify-between gap-1 mb-1">
                    <span class="px-2 py-0.5 rounded text-[9px] font-tech font-bold border ${rb.cls}">${rb.text}</span>
                    ${statusBadge}
                </div>
                ${visualCenter}
                <div>
                    <div class="font-tech font-bold ${isSingle ? 'text-base' : 'text-xs'} text-white leading-tight mb-1">${d.emoji ? d.emoji + ' ' : ''}${d.name}</div>
                    <div class="text-[10px] text-slate-300 leading-snug line-clamp-2">${d.desc}</div>
                </div>
            </div>
        `;
    }).join('');

    entries.forEach((entry, idx) => {
        if (entry.kind === 'skin' || entry.kind === 'compskin') {
            const cEl = document.getElementById(`loot-skin-canvas-${idx}`);
            if (cEl) {
                const cCtx = cEl.getContext('2d');
                cCtx.clearRect(0, 0, cEl.width, cEl.height);
                cCtx.save();
                if (entry.kind === 'skin' && typeof drawCustomTowerSkin === 'function') {
                    cCtx.translate(cEl.width / 2 - 2, cEl.height / 2);
                    const scale=window.TowerLostSignalTowers?.previewScale(entry.data.id,cEl.width,cEl.height,1.15,-2,0)??1.15;
                    cCtx.scale(scale,scale);
                    drawCustomTowerSkin(cCtx, entry.data.id, 0, 0, 1, performance.now());
                } else if (typeof drawCustomCompanionSkin === 'function') {
                    cCtx.translate(cEl.width / 2, cEl.height / 2);
                    // Match the live Stage 1.4 costume renderer rather than showing old
                    // emoji-like sprites in loot previews. Fit the 76px canvas safely.
                    cCtx.scale(1.22, 1.22);
                    const skinId = entry.data.id;
                    const when = performance.now();
                    const referenceDrawn = window.TowerUnifiedCharactersV17 &&
                        window.TowerUnifiedCharactersV17.drawCompanion(cCtx, skinId, 'laserDrone', 5, -Math.PI / 2, when);
                    const collectibleDrawn = !referenceDrawn && window.TowerCompanionSkinsV17 &&
                        window.TowerCompanionSkinsV17.drawCompanion(cCtx, skinId, 'laserDrone', 5, -Math.PI / 2, when);
                    if (!referenceDrawn && !collectibleDrawn)
                        drawCustomCompanionSkin(cCtx, skinId, 'laserDrone', 5, -Math.PI / 2, when);
                }
                cCtx.restore();
            }
        }
    });
}

function closeLootboxModal() {
    clearTimeout(lootboxAnimTimer);
    const m = document.getElementById('lootbox-anim-modal');
    if (m) m.classList.add('hidden');
    currentLootSession = null;
}

function reopenLastBox() {
    if (!currentLootSession) return;
    const { boxType, count } = currentLootSession;
    if (boxType === 'skin') openSkinBox(count);
    else if (boxType === 'compskin') openCompanionSkinBox(count);
    else openLootbox(count);
}

function selectTowerSkin(skinId) {
    if (!game || !Array.isArray(game.ownedSkins) || !SKIN_DATABASE ||
        typeof skinId !== 'string' || !Object.prototype.hasOwnProperty.call(SKIN_DATABASE, skinId) ||
        !hasTowerSkin(skinId)) return;
    const restoreFocus = document.activeElement?.id === 'skin-card-' + skinId;
    game.activeSkin = skinId;
    const skin = SKIN_DATABASE[skinId];
    showToast(localizeGameMessage(`Kule Skini Kuşanıldı: ${skin.emoji} ${cosmeticName(skin)}`));
    buildInventoryUI();
    const equippedCard=document.getElementById('skin-card-' + skinId);
    if (restoreFocus) equippedCard?.focus({preventScroll:true});
    equippedCard?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    saveGame(true);
}

function selectCompanionSkin(skinId) {
    if (!game) return;
    if (!Array.isArray(game.ownedCompanionSkins)) game.ownedCompanionSkins = ['default_tech'];
    if (!COMPANION_SKIN_DATABASE || typeof skinId !== 'string' ||
        !Object.prototype.hasOwnProperty.call(COMPANION_SKIN_DATABASE, skinId) ||
        !hasCompanionSkin(skinId)) return;
    const restoreFocus = document.activeElement?.id === 'compskin-card-' + skinId;
    game.activeCompanionSkin = skinId;
    const cSkin = COMPANION_SKIN_DATABASE[skinId];
    showToast(localizeGameMessage(`Yoldaş Skini Kuşanıldı: ${cSkin.emoji} ${cosmeticName(cSkin)}`));
    buildInventoryUI();
    const equippedCard=document.getElementById('compskin-card-' + skinId);
    if (restoreFocus) equippedCard?.focus({preventScroll:true});
    equippedCard?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    buildCompanionsUI(); saveGame(true);
}

function firstCrateCopy(language) {
    return ({
        tr:{short:'Sandık',ready:'İlk sandığını açabilirsin.'},
        en:{short:'Crate',ready:'You can open your first crate.'},
        de:{short:'Kiste',ready:'Du kannst deine erste Kiste öffnen.'},
        es:{short:'Caja',ready:'Ya puedes abrir tu primera caja.'}
    })[language] || {short:'Crate',ready:'You can open your first crate.'};
}
function openArchiveFromInventory() {
    if (GameModeRuntime.isStoryActive() || !window.MetaRuntime) return;
    if (isDrawerOpen) toggleUpgradeDrawer();
    window.MetaRuntime.route('archive');
}
function renderInventoryCosmetic(skin, owned, active, companion) {
    const prefix = companion ? 'compskin' : 'skin';
    const control = companion ? 'selectCompanionSkin' : 'selectTowerSkin';
    const tag = owned ? 'button' : 'article';
    const state = active ? 'active' : owned ? 'owned' : 'locked';
    const language = getGameLanguage();
    const labels = ({
        tr: ['Kuşanıldı', 'Mevcut', 'Kilitli'], en: ['Equipped', 'Available', 'Locked'],
        de: ['Ausgerüstet', 'Verfügbar', 'Gesperrt'], es: ['Equipado', 'Disponible', 'Bloqueado']
    })[language] || ['Equipped', 'Available', 'Locked'];
    const lock = !owned && skin.passOnly ? seasonSkinLock(skin) : '';
    const notes = escapeHtml(localizeGameContent(skin.desc));
    const detailLabel = ({ tr: 'Görünüm notu', en: 'Appearance notes', de: 'Designnotiz', es: 'Nota de aspecto' })[language] || 'Appearance notes';
    const equip = ({tr:'Kuşan',en:'Equip',de:'Anlegen',es:'Equipar'})[language] || 'Equip';
    const equipAction = owned && !active ? equip : '';
    const interaction = owned ? ` type="button" aria-pressed="${active}" onclick="${control}('${skin.id}')"` : '';
    return `<${tag} id="${prefix}-card-${skin.id}"${interaction} class="cosmetic-inventory-card" data-cosmetic-state="${state}">
        <canvas id="${prefix}-preview-${skin.id}" width="52" height="52" class="cosmetic-thumbnail" aria-hidden="true"></canvas>
        <span class="cosmetic-card-copy">
            <strong>${escapeHtml(cosmeticName(skin))}</strong>
            <span class="cosmetic-card-meta"><span>${getRarityBadge(skin.rarity).text}</span><span${equipAction ? ' class="tower-equip-tag"' : ''}>${equipAction || (active ? labels[0] : owned ? labels[1] : labels[2])}</span></span>
            ${lock ? `<small class="cosmetic-lock-source">${lock}</small>` : ''}
            ${owned ? `<small>${notes}</small>` : ''}
        </span>
        ${!owned && notes ? `<details class="cosmetic-card-details"><summary>${detailLabel}</summary><p>${notes}</p></details>` : ''}
    </${tag}>`;
}

// Pin the worn skin and keep unowned looks separate from wearable options.
function cosmeticCollectionMarkup(all, owns, activeId, companion) {
    const copy = ({
        tr:['Kuşanılan','Hangardaki görünümler','Keşfedilecek görünümler','Görünüm savaş gücünü değiştirmez.'],
        en:['Equipped','Available in the hangar','Looks to discover','Appearance does not change combat power.'],
        de:['Ausgerüstet','Im Hangar verfügbar','Zu entdecken','Das Aussehen ändert die Kampfkraft nicht.'],
        es:['Equipado','Disponibles en el hangar','Aspectos por descubrir','El aspecto no cambia la potencia de combate.']
    })[getGameLanguage()] || ['Equipped','Available in the hangar','Looks to discover','Appearance does not change combat power.'];
    const lanes = [[],[],[]];
    for (const skin of all) {
        const owned=owns(skin.id),active=owned&&skin.id===activeId;
        lanes[active?0:owned?1:2].push(renderInventoryCosmetic(skin,owned,active,companion));
    }
    return lanes.map((cards,i)=>cards.length ?
        '<h4 class="cosmetic-shelf-label">'+copy[i]+(i?'<small>'+cards.length+'</small>':'')+'</h4>'+
        cards.join('')+(i===0?'<p class="cosmetic-power-note">'+copy[3]+'</p>':'') : '').join('');
}

function switchInventorySubTab(sub) {
    const gP = document.getElementById('inv-panel-gear'), sP = document.getElementById('inv-panel-skins'), cP = document.getElementById('inv-panel-compskins');
    if (gP) gP.classList.toggle('hidden', sub !== 'gear');
    if (sP) sP.classList.toggle('hidden', sub !== 'skins');
    if (cP) cP.classList.toggle('hidden', sub !== 'compskins');

    for (const key of ['gear', 'skins', 'compskins']) {
        document.getElementById('inv-sub-' + key)?.setAttribute('aria-pressed', String(sub === key));
    }
    buildInventoryUI();
}

let inventoryRarityFilter = 'all';
let inventoryTypeFilter = 'all';
let inventorySearchQuery = '';

function setInventoryFilter(kind, value) {
    const normalized = String(value || 'all');
    if (kind === 'rarity') inventoryRarityFilter = normalized;
    else if (kind === 'type') inventoryTypeFilter = normalized;
    else if (kind === 'search') inventorySearchQuery = normalized.trim().toLocaleLowerCase('tr-TR');
    buildInventoryUI();
}

function showItemDetails(itemId) {
    const item = typeof ITEM_DATABASE !== 'undefined' ? ITEM_DATABASE[itemId] : null;
    if (!item) { showToast('Bu eşya artık mevcut değil.'); return; }
    const rarityNames = { rare: 'Nadir', super_rare: 'Süper Nadir', epic: 'Epik', mythic: 'Mitik', legendary: 'Efsanevi' };
    const typeNames = {
        damage: 'Hasar', damage_mult: 'Çarpan Hasarı', hp: 'Can', crit: 'Kritik Şans',
        critMult: 'Kritik Hasar', speed: 'Saldırı Hızı', lifesteal: 'Can Çalma',
        gold: 'Altın', range: 'Menzil', armor: 'Zırh', regen: 'Can Yenileme',
        crystal: 'Kristal', shield: 'Kalkan', multishot_buff: 'Çoklu Atış'
    };
    const rarity = rarityNames[item.rarity] || 'Eşya';
    const type = typeNames[item.type] || item.type || 'Özel';
    if (typeof window.showInspectPopup === 'function') {
        window.showInspectPopup(localizeGameContent(item.name), localizeGameContent(rarity) + ' • ' + localizeGameContent(type), localizeGameContent(item.desc || 'Açıklama yok.'), game.equippedItems.includes(itemId) ? localizeGameContent('KUŞANILDI') : localizeGameContent('ENVANTERDE'), '#38bdf8');
    } else {
        showToast(item.name + ': ' + (item.desc || rarity + ' • ' + type));
    }
}

function toggleRaritySortOrder() {
    raritySortDescending = !raritySortDescending;
    setElText('sort-rarity-label', raritySortDescending ? 'Nadirlik: En Yüksek' : 'Nadirlik: En Düşük');
    buildInventoryUI();
}

function toggleEquipItem(itemId) {
    if (!Array.isArray(game.equippedItems)) game.equippedItems = [];
    if (!Array.isArray(game.inventory)) game.inventory = [];

    // Normalize corrupted/legacy state first: only known owned items, unique IDs, max 3 slots.
    game.equippedItems = [...new Set(game.equippedItems)]
        .filter(id => typeof id === 'string' && ITEM_DATABASE[id] && game.inventory.includes(id))
        .slice(0, 3);

    if (typeof itemId !== 'string' || !ITEM_DATABASE[itemId] || !game.inventory.includes(itemId)) {
        showToast('🛡️ Bu eşyaya sahip değilsin veya eşya geçersiz.');
        return;
    }

    const idx = game.equippedItems.indexOf(itemId);
    if (idx > -1) {
        game.equippedItems.splice(idx, 1);
        showToast('Eşya çıkarıldı.');
    } else {
        if (game.equippedItems.length >= 3) {
            showToast('En fazla 3 farklı eşya kuşanabilirsin!');
            return;
        }
        game.equippedItems.push(itemId);
        showToast('Eşya kuşanıldı!');
    }
    if (typeof window._syncShadow === 'function') window._syncShadow();
    buildInventoryUI(); buildUpgradesUI(); updateHUD(); saveGame(true);
}

function getRarityBadge(rarity) {
    const map = { rare: { text: 'RARE', cls: 'text-blue-300 border-blue-500/30 bg-blue-500/10' }, super_rare: { text: 'S.RARE', cls: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10' }, epic: { text: 'EPIC', cls: 'text-purple-300 border-purple-500/30 bg-purple-500/10' }, mythic: { text: 'MYTHIC', cls: 'text-pink-300 border-pink-500/30 bg-pink-500/10' }, legendary: { text: 'LEGENDARY', cls: 'text-amber-300 border-amber-500/40 bg-amber-500/15' } };
    return map[rarity] || map.rare;
}

function buildInventoryUI() {
    const starterCrate=document.querySelector('#inventory-open-archive [data-first-crate]');
    if(starterCrate){
        const ready=!GameModeRuntime.isStoryActive()&&window.MetaModel?.firstEquipmentCrateReady(window.MetaRuntime?.getState());
        starterCrate.hidden=!ready;
        if(ready)starterCrate.textContent=firstCrateCopy(getGameLanguage()).ready;
    }
    if (typeof game === 'undefined') return;
    if (!Array.isArray(game.equippedItems)) game.equippedItems = [];
    if (!Array.isArray(game.inventory)) game.inventory = [];

    // Repair duplicate/invalid inventory IDs immediately, including data already loaded
    // into a live session before this guard ran. An item ID represents one unique owned item.
    const normalizedInventory = [...new Set(game.inventory)]
        .filter(id => typeof id === 'string' && typeof ITEM_DATABASE !== 'undefined' &&
            Object.prototype.hasOwnProperty.call(ITEM_DATABASE, id));
    const inventoryWasNormalized = normalizedInventory.length !== game.inventory.length;
    game.inventory = normalizedInventory;

    game.equippedItems = [...new Set(game.equippedItems)]
        .filter(id => typeof id === 'string' && ITEM_DATABASE[id] && game.inventory.includes(id))
        .slice(0, 3);
    if (!Array.isArray(game.ownedSkins)) game.ownedSkins = ['default_cyber'];
    if (!Array.isArray(game.ownedCompanionSkins)) game.ownedCompanionSkins = ['default_tech'];

    setElText('badge-equipped-count', `${game.equippedItems.length}/3`);
    updateLootboxCollectionCounters();

    // Persist a one-time cleanup so duplicates do not return after reload/cloud sync.
    if (inventoryWasNormalized && typeof saveGame === 'function') saveGame(true);

    const eqList = document.getElementById('equipped-items-list');
    if (eqList && typeof ITEM_DATABASE !== 'undefined') {
        eqList.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const itemId = game.equippedItems[i], item = ITEM_DATABASE[itemId];
            if (item) {
                const rb = getRarityBadge(item.rarity);
                eqList.innerHTML += `
                    <div onclick="toggleEquipItem('${item.id}')" class="cursor-pointer p-2 rounded-lg border ${rb.cls} flex flex-col items-center justify-center text-center relative hover:opacity-80 transition gap-1">
                        ${renderItemIconHTML(item, 'w-9 h-9')}
                        <div class="font-tech font-bold text-[10px] leading-tight line-clamp-1">${localizeGameContent(item.name)}</div>
                        <span class="text-[8px] opacity-75">Çıkar</span>
                    </div>`;
            } else {
                eqList.innerHTML += `<div class="p-2 rounded-lg border border-dashed border-slate-700 flex items-center justify-center text-[10px] text-slate-500">Boş Slot</div>`;
            }
        }
    }

    const invList = document.getElementById('inventory-items-list');
    if (invList && typeof ITEM_DATABASE !== 'undefined') {
        if (game.inventory.length === 0) {
            invList.innerHTML = `<div class="col-span-2 text-center py-6 text-xs text-slate-500">Henüz eşyan yok. Kutular sekmesinden sandık aç!</div>`;
        } else {
            const rOrder = typeof RARITY_ORDER !== 'undefined' ? RARITY_ORDER : { rare: 1, super_rare: 2, epic: 3, mythic: 4, legendary: 5 };
            const sortDesc = typeof raritySortDescending !== 'undefined' ? raritySortDescending : true;
            const sortedIds = [...game.inventory].filter(id => {
                const item = ITEM_DATABASE[id];
                if (!item) return false;
                if (inventoryRarityFilter !== 'all' && item.rarity !== inventoryRarityFilter) return false;
                if (inventoryTypeFilter !== 'all' && item.type !== inventoryTypeFilter) return false;
                if (inventorySearchQuery && !(String(item.name || '').toLocaleLowerCase('tr-TR').includes(inventorySearchQuery) ||
                    String(item.desc || '').toLocaleLowerCase('tr-TR').includes(inventorySearchQuery))) return false;
                return true;
            }).sort((a, b) => {
                const itemA = ITEM_DATABASE[a], itemB = ITEM_DATABASE[b];
                const rA = rOrder[itemA.rarity] || 0, rB = rOrder[itemB.rarity] || 0;
                if (rA !== rB) return sortDesc ? (rB - rA) : (rA - rB);
                return itemA.name.localeCompare(itemB.name, 'tr');
            });

            if (sortedIds.length === 0) {
                invList.innerHTML = '<div class="col-span-2 text-center py-6 text-xs text-slate-500">Bu filtrelerle eşya bulunamadı.</div>';
            } else invList.innerHTML = sortedIds.map(id => {
                const item = ITEM_DATABASE[id];
                const isEq = game.equippedItems.includes(id), rb = getRarityBadge(item.rarity);
                return `
                    <div onclick="toggleEquipItem('${item.id}')" class="cursor-pointer p-2.5 rounded-xl border ${isEq ? 'border-yellow-400 bg-yellow-500/10' : 'border-slate-800 bg-slate-900/50'} hover:border-slate-600 transition flex flex-col justify-between gap-1.5">
                        <div class="flex items-center justify-between">
                            <span class="px-1.5 py-0.5 rounded text-[8px] font-tech font-bold border ${rb.cls}">${rb.text}</span>
                            ${isEq ? '<span class="text-[9px] text-yellow-300 font-bold">TAKILI</span>' : ''}
                        </div>
                        <div class="flex items-center gap-2">
                            ${renderItemIconHTML(item, 'w-11 h-11')}
                            <div class="min-w-0 flex-1">
                                <div class="font-tech font-bold text-xs text-white leading-tight">${item.name}</div>
                                <div class="text-[10px] text-slate-400 leading-tight mt-0.5">${localizeGameContent(item.desc)}</div>
                            </div>
                        </div>
                        <button type="button" onclick="event.stopPropagation(); showItemDetails('${item.id}')" class="mt-1 w-full rounded-lg border border-white/10 bg-slate-800/80 py-1.5 text-[10px] font-bold text-cyan-200 hover:bg-slate-700" aria-label="${item.name} ayrıntıları"><i class="fa-solid fa-circle-info mr-1"></i>Detaylar</button>
                    </div>`;
            }).join('');
        }
    }

    if (typeof SKIN_DATABASE !== 'undefined') {
        const rOrder = typeof RARITY_ORDER !== 'undefined' ? RARITY_ORDER : { rare: 1, super_rare: 2, epic: 3, mythic: 4, legendary: 5 };
        const allSkins = Object.values(SKIN_DATABASE).sort((a, b) => (rOrder[b.rarity] || 0) - (rOrder[a.rarity] || 0));
        const activeId=activeOwnedTowerSkin(), activeSkinDef=SKIN_DATABASE[activeId]||SKIN_DATABASE.default_cyber;
        if (activeSkinDef) setElText('active-skin-title', cosmeticName(activeSkinDef));

        const skinsListEl = document.getElementById('skins-inventory-list');
        if (skinsListEl) {
            const markup = cosmeticCollectionMarkup(allSkins, hasTowerSkin, activeId, false);
            const changed = skinsListEl._cosmeticMarkup !== markup;
            if (changed) {
                skinsListEl.innerHTML = markup;
                skinsListEl._cosmeticMarkup = markup;
            }

            allSkins.forEach(skin => {
                const pCanvas = document.getElementById(`skin-preview-${skin.id}`);
                if (pCanvas && typeof drawCustomTowerSkin === 'function') {
                    const pCtx = pCanvas.getContext('2d');
                    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
                    pCtx.save();
                    pCtx.translate(pCanvas.width / 2, pCanvas.height / 2 - 1);
                    const scale=window.TowerLostSignalTowers?.previewScale(skin.id,pCanvas.width,pCanvas.height,.70,0,-1)??.70;
                    pCtx.scale(scale,scale);
                    drawCustomTowerSkin(pCtx, skin.id, 0, 0, 1, 0);
                    pCtx.restore();
                }
            });
        }
    }

    if (typeof COMPANION_SKIN_DATABASE !== 'undefined') {
        const rOrder = typeof RARITY_ORDER !== 'undefined' ? RARITY_ORDER : { rare: 1, super_rare: 2, epic: 3, mythic: 4, legendary: 5 };
        const allCompSkins = Object.values(COMPANION_SKIN_DATABASE).sort((a, b) => (rOrder[b.rarity] || 0) - (rOrder[a.rarity] || 0));
        const activeCompSkinDef = COMPANION_SKIN_DATABASE[activeOwnedCompanionSkin()] || COMPANION_SKIN_DATABASE.default_tech;
        if (activeCompSkinDef) setElText('active-compskin-title', cosmeticName(activeCompSkinDef));

        const compSkinsListEl = document.getElementById('compskins-inventory-list');
        if (compSkinsListEl) {
            const activeId = activeOwnedCompanionSkin();
            const markup = cosmeticCollectionMarkup(allCompSkins, hasCompanionSkin, activeId, true);
            const changed = compSkinsListEl._cosmeticMarkup !== markup;
            if (changed) {
                compSkinsListEl.innerHTML = markup;
                compSkinsListEl._cosmeticMarkup = markup;
            }

            allCompSkins.forEach(cSkin => paintInventoryCompanionPreview(
                document.getElementById(`compskin-preview-${cSkin.id}`), cSkin
            ));
        }
    }
}

// Cosmetics use their on-field artwork, without the battle animation or stat context.
function paintInventoryCompanionPreview(canvas, cSkin) {
    if (!canvas || !cSkin || typeof drawCustomCompanionSkin !== 'function') return;
    const pCtx = canvas.getContext('2d');
    if (!pCtx) return;
    pCtx.clearRect(0, 0, canvas.width, canvas.height);
    pCtx.save();
    pCtx.translate(canvas.width / 2, canvas.height / 2);
    // The equipped hero readout scales the whole 52px composition, keeping
    // the same safe inset and art preference as the inventory thumbnail.
    const size = Math.min(canvas.width, canvas.height);
    if (size !== 52) pCtx.scale(size / 52, size / 52);
    pCtx.scale(0.91, 0.91);
    const refDrawn = window.TowerUnifiedCharactersV17 &&
        window.TowerUnifiedCharactersV17.drawCompanion(pCtx, cSkin.id, 'laserDrone', 5, -Math.PI / 2, 0);
    const altDrawn = !refDrawn && window.TowerCompanionSkinsV17 &&
        window.TowerCompanionSkinsV17.drawCompanion(pCtx, cSkin.id, 'laserDrone', 5, -Math.PI / 2, 0);
    if (!refDrawn && !altDrawn)
        drawCustomCompanionSkin(pCtx, cSkin.id, 'laserDrone', 5, -Math.PI / 2, 0);
    pCtx.restore();
}

// Shared by the portrait and landscape Endless HUDs. Never changes the fight.
function describeEndlessBossGoal(wave, cleared = false) {
    const goal = window.EndlessSectors.bossGoal(wave,cleared);
    const language = getGameLanguage();
    const words = {
        tr:['Ara boss','Sektör bossu',n=>n+' dalga','Bu dalga'],
        en:['Mid boss','Sector boss',n=>n+(n===1?' wave':' waves'),'This wave'],
        es:['Minijefe','Jefe de sector',n=>n+(n===1?' oleada':' oleadas'),'Esta oleada'],
        de:['Zwischenboss','Sektor-Boss',n=>n+(n===1?' Welle':' Wellen'),'Diese Welle']
    };
    const labels=words[language]||words.tr;
    return {...goal,text:labels[goal.kind==='sector'?1:0]+' · '+(goal.remaining ? labels[2](goal.remaining) : labels[3])};
}
function hasEndlessBossReturnGoal(wave) {
    return !game.holdWave && bossRematchTarget(wave) > 0;
}
function syncEndlessBossReadout(card, boss, preparing, wave, returning = false, practice = false) {
    if (!card) return;
    const mode = boss ? 'active' : preparing ? 'preparing' : returning ? 'returning' : practice ? 'practice' : '';
    const title = boss?.name ? String(boss.name) : 'Boss';
    const ratio = boss && Number.isFinite(boss.hp) && Number.isFinite(boss.maxHp) && boss.maxHp > 0
        ? Math.min(1, Math.max(0, boss.hp / boss.maxHp)) : 0;
    const percent = Math.ceil(ratio * 100);
    const phase = Math.max(1, Number(boss?.v12Combat?.phase) || 1);
    const threat = endlessBossThreatCue(boss);
    const decreasedMotion = Boolean(window.Fx?.settings?.().reduced);
    const stamp = JSON.stringify([mode,boss ? title : null,boss ? percent : null,boss ? phase : null,preparing || returning || practice ? wave : null,decreasedMotion,threat,getGameLanguage()]);
    if (card.dataset.stamp === stamp) return;
    card.dataset.stamp = stamp;
    card.dataset.mode = mode;
    card.dataset.reduced = String(decreasedMotion);
    if (!mode) { card.replaceChildren(); return; }
    if (card.childElementCount === 0) {
        card.innerHTML = '<div class="boss-live-heading"><strong></strong><span></span></div>' +
            '<div class="boss-live-track" role="progressbar" aria-label="Boss canı" aria-valuemin="0" aria-valuemax="100"><i></i></div>' +
            '<small class="boss-live-detail" role="status"></small>';
    }
    const detail = card.querySelector('.boss-live-detail');
    const threatCopy = ({
        tr:{boulder:'Kaya atışı hazırlanıyor',contact:'Yakın darbe hazırlanıyor',dash:'Atılım geliyor',cannon:'Top şarj oluyor',volley:'Yaylım ateşi geliyor',frost:'Dondurucu atış geliyor'},
        en:{boulder:'Boulder winding up',contact:'Close strike winding up',dash:'Dash incoming',cannon:'Cannon charging',volley:'Volley incoming',frost:'Frost shot incoming'},
        de:{boulder:'Felswurf lädt',contact:'Nahschlag lädt',dash:'Ansturm naht',cannon:'Kanone lädt',volley:'Salve naht',frost:'Frostschuss naht'},
        es:{boulder:'Preparando lanzamiento',contact:'Preparando golpe cercano',dash:'Embestida inminente',cannon:'Cargando cañón',volley:'Ráfaga inminente',frost:'Disparo helado inminente'}
    })[getGameLanguage()] || {};
    if (threat) detail.dataset.threat = threat;
    else delete detail.dataset.threat;
    const practiceCopy = ({
        tr:['Toparlanma', 'Hazırsan dalgayı bitir ve ilerle.', 'Dalga '],
        en:['Recovery', 'When ready, clear this wave to advance.', 'Wave '],
        de:['Erholung', 'Beende diese Welle, wenn du bereit bist.', 'Welle '],
        es:['Recuperación', 'Completa la oleada cuando estés listo.', 'Oleada ']
    })[getGameLanguage()] || ['Recovery', 'When ready, clear this wave to advance.', 'Wave '];
    card.querySelector('strong').textContent = boss ? title : preparing ? 'Rövanş hazırlığı' : practice ? practiceCopy[0] : 'Boss’a dönüş';
    card.querySelector('.boss-live-heading span').textContent = boss ? '%' + percent : (practice ? practiceCopy[2] : 'Dalga ') + wave;
    const rematch = preparing || returning ? bossRematchTarget(wave) : 0;
    const detailText = boss ? (threat && threatCopy[threat] ? threatCopy[threat] : phase > 1 ? 'Faz ' + phase : '') : preparing
        ? 'Acele yok · Boss dalgası ' + rematch + ' · Gücün korunur'
        : practice ? practiceCopy[1] : rematch - wave === 2 ? 'İki dalga kaldı · Boss dalgası ' + rematch : 'Bu dalgayı bitir · Sırada boss';
    if (detail.textContent !== detailText) detail.textContent = detailText;
    detail.hidden = boss ? phase <= 1 && !threat : false;
    const track = card.querySelector('.boss-live-track');
    track.hidden = !boss;
    if (boss) {
        track.setAttribute('aria-valuenow',String(percent));
        track.style.setProperty('--boss-health',percent+'%');
    }
}

function refreshFirstUpgradeGuide() {
    if (typeof game === 'undefined' || typeof isPaused === 'undefined') return;
    const guide = document.getElementById('battle-first-upgrade');
    if (guide) {
        const open = document.body.dataset.gameMode === 'endless' &&
            document.getElementById('mode-main-menu')?.classList.contains('menu-hidden') &&
            game.wave === 1 && game.highestWave === 1 && !game.stats?.prestiges &&
            game.upgrades.damage === 1 && game.upgrades.maxHp === 1 && !isPaused;
        guide.hidden = !open;
        if (open) {
            const landscape = window.matchMedia('(orientation:landscape)').matches;
            const copy = ({
                tr: ['Kule otomatik ateş eder. İlk altınınla Hasar’ı artır.', 'Kule otomatik ateş eder. Atölye’den Hasar’ı artır.'],
                en: ['The tower fires automatically. Spend your gold on Damage.', 'The tower fires automatically. Upgrade Damage in the Workshop.'],
                de: ['Der Turm feuert automatisch. Erhöhe den Schaden mit Gold.', 'Der Turm feuert automatisch. Erhöhe den Schaden in der Werkstatt.'],
                es: ['La torre dispara sola. Usa el oro para mejorar el daño.', 'La torre dispara sola. Mejora el daño en el taller.']
            })[getGameLanguage()] || ['The tower fires automatically. Spend your gold on Damage.', 'The tower fires automatically. Upgrade Damage in the Workshop.'];
            const message = copy[landscape ? 0 : 1];
            if (guide.textContent !== message) guide.textContent = message;
        }
    }
}

function refreshFogCue(){
    const badge=document.getElementById('field-fog');
    if(!badge||!window.FieldSurvey)return;
    const inBattle=document.body.dataset.gameMode==='endless'&&!GameModeRuntime.isStoryActive()&&
        document.getElementById('mode-main-menu')?.classList.contains('menu-hidden')&&!isDefeated;
    const lang=getGameLanguage();
    const forecast=inBattle?FieldSurvey.fogBrief(game.wave,lang):null;
    badge.hidden=!forecast;
    if(!forecast)return;
    const stamp=lang+':'+forecast.state;
    if(badge.dataset.stamp!==stamp){
        badge.dataset.stamp=stamp;badge.dataset.state=forecast.state;
        badge.querySelector('[data-field-fog-label]').textContent=forecast.label+' · '+forecast.effect;
        badge.setAttribute('aria-label',FieldSurvey.labels(lang).name+' · '+forecast.label+' · '+forecast.effect);
    }
}
function updateHUD() {
    if (typeof game === 'undefined' || typeof tower === 'undefined') return;
    refreshFirstUpgradeGuide();
    refreshFogCue();
    const card = document.getElementById('portrait-boss-card');
    if (card) {
        const inBattle = document.body.dataset.gameMode === 'endless' && !GameModeRuntime.isStoryActive() &&
            document.getElementById('mode-main-menu')?.classList.contains('menu-hidden') && !isDefeated;
        const portrait = !window.matchMedia('(orientation:landscape)').matches;
        const boss = inBattle && portrait && typeof enemies !== 'undefined' ? enemies.find(e => e.type === 'boss' && e.hp > 0) : null;
        const preparing = Boolean(inBattle && portrait && typeof isBossPreparationWave === 'function' && isBossPreparationWave());
        const returning = Boolean(inBattle && portrait && hasEndlessBossReturnGoal(game.wave));
        const practice = Boolean(inBattle && portrait && typeof isEarlyWavePractice === 'function' && isEarlyWavePractice());
        card.hidden = !boss && !preparing && !returning && !practice;
        const rematch = card.querySelector('#portrait-boss-retry'), resume = card.querySelector('#portrait-practice-resume');
        if (rematch) rematch.hidden = !preparing;
        if (resume) resume.hidden = !practice;
        syncEndlessBossReadout(card.querySelector('[data-boss-readout]'),boss,preparing,game.wave,returning,practice);
    }
    setElText('ui-gold', formatNumber(window.Fx?.displayValue?.('gold', game.gold) ?? game.gold));
    setElText('ui-crystals', formatNumber(window.Fx?.displayValue?.('crystal', game.crystals) ?? game.crystals));
    setElText('ui-souls', formatNumber(game.souls));
    setElText('ui-hp-text', `${formatNumber(tower.hp)} / ${formatNumber(tower.maxHp)}`);
    const hpRatio = Math.max(0, Math.min(1, tower.hp / Math.max(1, tower.maxHp)));
    const hpBar = document.getElementById('ui-hp-bar');
    const hpCard = document.getElementById('hud-hp-card');
    const hpCriticalBadge = document.getElementById('ui-hp-critical');
    const hpText = document.getElementById('ui-hp-text');
    const isCriticalHp = tower.hp > 0 && hpRatio <= 0.25;
    if (hpBar) {
        hpBar.style.width = `${hpRatio * 100}%`;
        hpBar.classList.toggle('hud-critical-bar', isCriticalHp);
    }
    if (hpCard) hpCard.classList.toggle('hud-critical', isCriticalHp);
    if (hpCriticalBadge) hpCriticalBadge.classList.toggle('hidden', !isCriticalHp);
    if (hpText) hpText.classList.toggle('hud-critical-text', isCriticalHp);

    const shieldCont = document.getElementById('shield-container');
    if (shieldCont) {
        if (tower.maxShield > 0) {
            shieldCont.classList.remove('hidden');
            setElText('ui-shield-text', `${formatNumber(tower.shield)} / ${formatNumber(tower.maxShield)}`);
            const shBar = document.getElementById('ui-shield-bar');
            if (shBar) shBar.style.width = `${Math.max(0, Math.min(100, (tower.shield / tower.maxShield) * 100))}%`;
        } else {
            shieldCont.classList.add('hidden');
        }
    }

    const armorVal = formatNumber(getTowerArmor());
    const dmgVal = formatNumber(getTowerDamage());
    const spdVal = getTowerFireRate().toFixed(2);
    const critVal = `%${getTowerCritChance()}`;
    const multiVal = getEffectiveMultishot();

    setElText('ui-hud-regen', `${formatNumber(getTowerRegen())}/sn`);
    setElText('ui-hud-armor', armorVal);
    setElText('ui-wave-badge', `DALGA ${game.wave}`);
    if (window.EndlessSectors && !GameModeRuntime.isStoryActive()) {
        const sector = window.EndlessSectors.describe(game.wave);
        setElText('ui-wave-badge', `SEKTÖR ${sector.sector} · ${sector.stage}/10`);
        const brief = document.getElementById('ui-sector-detail');
        if (brief) {
            brief.hidden = false;
            const bossOnField = typeof enemies !== 'undefined' && enemies.some(e=>e.type==='boss' && e.hp>0);
            const bossCleared = sector.bossWave && !bossOnField &&
                typeof sectorBossOwner === 'function' && typeof sectorBossWaveKey !== 'undefined' &&
                sectorBossWaveKey === JSON.stringify([sectorBossOwner(),game.stats.prestiges,game.wave]);
            const goalStamp = [game.wave,bossCleared,getGameLanguage()].join(':');
            if (brief.dataset.bossGoal !== goalStamp) {
                const goal = describeEndlessBossGoal(game.wave,bossCleared);
                setElText('ui-sector-countdown',goal.text);
                setElText('ui-sector-boss-name',goal.bossName);
                brief.dataset.bossGoal = goalStamp;
            }
            const regionStamp = game.wave + ':' + getGameLanguage();
            if (brief.dataset.wave !== regionStamp) {
                brief.dataset.wave = regionStamp;
                setElText('ui-sector-name', window.EndlessSectors.label(sector,getGameLanguage()));
                const stages = document.getElementById('ui-sector-stages');
                if (stages) {
                    stages.setAttribute('aria-label', 'Aşama '+sector.stage+' / 10');
                    Array.from(stages.children).forEach((node,i)=>{node.dataset.state = i+1<sector.stage?'done':i+1===sector.stage?'current':'pending';});
                }
            }
        }
    } else {
        const brief = document.getElementById('ui-sector-detail');
        if (brief) brief.hidden = true;
    }
    const duel = typeof isEndlessBossDuel === 'function' && isEndlessBossDuel();
    const bossWarn = document.getElementById('ui-boss-warning');
    if (bossWarn) bossWarn.classList.toggle('hidden', !duel && (!GameModeRuntime.isStoryActive() || game.wave % 5 !== 0));
    const hold = document.getElementById('btn-hold-wave');
    if (hold) {
        const preparing = typeof isBossPreparationWave === 'function' && isBossPreparationWave();
        hold.hidden = preparing;
        hold.disabled = duel || preparing;
        if (duel) hold.title = 'Yenilince hazırlık için iki dalga geri dönersin.';
        else if (hold.title) hold.removeAttribute('title');
    }
    setElText('ui-wave-progress-text', duel ? 'Tek hedef' : `${game.waveKills} / ${game.waveTargetKills}`);
    const wBar = document.getElementById('ui-wave-bar');
    if (wBar) {
        wBar.parentElement.hidden = duel;
        if (!duel) wBar.style.width = `${Math.min(100, (game.waveKills / Math.max(1, game.waveTargetKills)) * 100)}%`;
    }
    setElText('ui-active-enemies', typeof enemies !== 'undefined' ? enemies.length : 0);

    setElText('ui-Quick-dmg', dmgVal);
    setElText('ui-Quick-spd', spdVal);
    setElText('ui-Quick-crit', critVal);
    setElText('ui-Quick-multi', multiVal);

    setElText('ui-drawer-hp', formatNumber(tower.hp));
    setElText('ui-drawer-armor', armorVal);
    setElText('ui-drawer-dmg', dmgVal);
    setElText('ui-drawer-spd', spdVal);
    setElText('ui-drawer-crit', critVal);
    setElText('ui-drawer-multi', multiVal);
}

function switchTab(tab) {
    if (tab !== 'casino') window.SignalTraining?.pause();
    currentTab = tab;
    const tabs = ['attack', 'defense', 'economy', 'companions', 'items', 'lootbox', 'prestige', 'casino', 'leaderboard'];
    tabs.forEach(t => {
        const content = document.getElementById(`tab-${t}`), btn = document.getElementById(`tab-btn-${t}`);
        if (content) content.classList.toggle('hidden', t !== tab);
        if (btn) { if (t === tab) btn.classList.add('tab-active'); else btn.classList.remove('tab-active'); }
    });
    if (tab === 'companions') buildCompanionsUI();
    if (tab === 'items' || tab === 'lootbox') buildInventoryUI();
    if (tab === 'prestige') buildPrestigeUI();
    if (tab === 'casino') window.SignalTraining?.open();
    if (tab === 'leaderboard') { refreshLeaderboard(false); renderFriends(); }
}

function toggleGameSpeed() {
    gameSpeed = gameSpeed === 1 ? 2 : (gameSpeed === 2 ? 3 : 1);
    setElText('ui-speed', `${gameSpeed}x`);
    const button = document.getElementById('btn-speed');
    if (button) button.setAttribute('aria-label', `Oyun hızı ${gameSpeed}x`);
}
function togglePause() {
    if (typeof GameModeRuntime !== 'undefined' && GameModeRuntime.isStoryActive() &&
        !GameModeRuntime.isStoryCombatActive()) {
        isPaused = true;
        syncPlaybackControls();
        return;
    }
    isPaused = !isPaused;
    refreshFirstUpgradeGuide();
    const ic = document.getElementById('icon-pause');
    const button = document.getElementById('btn-pause');
    if (ic) ic.className = isPaused ? 'fa-solid fa-play w-3 text-center' : 'fa-solid fa-pause w-3 text-center';
    if (button) {
        button.setAttribute('aria-label', isPaused ? 'Oyunu sürdür' : 'Oyunu duraklat');
        button.setAttribute('aria-pressed', String(isPaused));
    }
}
function syncPlaybackControls() {
    if (typeof refreshFirstUpgradeGuide === 'function') refreshFirstUpgradeGuide();
    setElText('ui-speed', `${gameSpeed}x`);
    const speedButton = document.getElementById('btn-speed');
    if (speedButton) speedButton.setAttribute('aria-label', `Oyun hızı ${gameSpeed}x`);
    const pauseButton = document.getElementById('btn-pause');
    const pauseIcon = document.getElementById('icon-pause');
    if (pauseIcon) pauseIcon.className = isPaused ? 'fa-solid fa-play w-3 text-center' : 'fa-solid fa-pause w-3 text-center';
    if (pauseButton) {
        pauseButton.setAttribute('aria-label', isPaused ? 'Oyunu sürdür' : 'Oyunu duraklat');
        pauseButton.setAttribute('aria-pressed', String(isPaused));
    }
}
function toggleRangeCircle() { game.settings.showRange = !game.settings.showRange; saveGame(true); }
function toggleDamageText() { game.settings.showDamageText = !game.settings.showDamageText; saveGame(true); }

let themePickerOpener = null;
function openThemeModal(opener = document.activeElement) {
    const modal = document.getElementById('theme-modal');
    const list = document.getElementById('theme-list');
    if (!modal || !list || typeof THEME_DEFS === 'undefined') return;
    const wasHidden = modal.classList.contains('hidden');
    if (wasHidden) themePickerOpener = opener;
    const focusedTheme = document.activeElement?.dataset.theme;
    const scrollTop = list.scrollTop;
    const labels = ({
        tr: ['AKTİF', 'SEÇ', 'Dalga'],
        en: ['ACTIVE', 'SELECT', 'Wave'],
        es: ['ACTIVO', 'ELEGIR', 'Oleada'],
        de: ['AKTIV', 'WÄHLEN', 'Welle']
    })[getGameLanguage()] || ['AKTİF', 'SEÇ', 'Dalga'];
    const equippedTheme = activeOwnedTheme();
    // Keep selectable scenes together and put the worn map at the first scroll position.
    const compare = theme => theme.id === equippedTheme ? 0 : canSelectTheme(theme.id) ? 1 : theme.passOnly ? 3 : 2;
    const choices = Object.values(THEME_DEFS).sort((a,b)=>compare(a)-compare(b)).map(theme => {
        const active = equippedTheme === theme.id;
        const unlocked = canSelectTheme(theme.id);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'theme-choice';
        button.dataset.theme = theme.id;
        if (theme.passOnly && !unlocked) button.dataset.passLock = 'true';
        button.disabled = !unlocked;
        button.setAttribute('aria-pressed', String(active));
        button.innerHTML = '<span class="theme-swatch" aria-hidden="true"></span><span class="theme-choice-copy"><span class="theme-choice-name"></span><span class="theme-choice-desc"></span></span><span class="theme-choice-state"></span>';
        const swatch = button.querySelector('.theme-swatch');
        const svgNS = 'http://www.w3.org/2000/svg';
        const thumb = document.createElementNS(svgNS, 'svg');
        thumb.setAttribute('viewBox', '0 0 48 34');
        thumb.setAttribute('focusable', 'false');
        const use = document.createElementNS(svgNS, 'use');
        use.setAttribute('href', 'assets/station/materials/theme-swatches.svg#' + theme.id);
        thumb.append(use);
        const fieldArt = theme.id === 'aurora' && typeof openingTerrain === 'function' ? openingTerrain(theme.id) : null;
        if (fieldArt) {
            const image = document.createElement('img');
            image.src = fieldArt.src;
            image.alt = '';
            image.decoding = 'async';
            swatch.replaceChildren(image,thumb);
            swatch.dataset.liveScene = 'true';
        } else swatch.replaceChildren(thumb);
        button.querySelector('.theme-choice-name').textContent = cosmeticName(theme);
        button.querySelector('.theme-choice-desc').textContent = theme.localizedDescriptions?.[getGameLanguage()]||localizeGameContent(theme.desc);
        button.querySelector('.theme-choice-state').textContent = active ? labels[0] : unlocked ? labels[1] : theme.passOnly ? seasonSkinLock(theme) : labels[2] + ' ' + theme.reqWave;
        button.addEventListener('click', () => selectTheme(theme.id));
        return button;
    });
    list.replaceChildren(...choices);
    modal.classList.remove('hidden');
    list.scrollTop = wasHidden ? 0 : scrollTop;
    if (wasHidden) document.getElementById('theme-modal-close')?.focus();
    else if (focusedTheme) choices.find(choice => choice.dataset.theme === focusedTheme)?.focus({preventScroll:true});
}
function closeThemeModal() {
    const modal = document.getElementById('theme-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    if (themePickerOpener?.isConnected) themePickerOpener.focus({preventScroll:true});
    themePickerOpener = null;
}
function handleThemeModalKeydown(event) {
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeThemeModal();
    } else if (event.key === 'Tab') {
        const buttons = Array.from(event.currentTarget.querySelectorAll('button:not(:disabled)'));
        const from = event.shiftKey ? buttons[0] : buttons.at(-1);
        if (document.activeElement !== from) return;
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
    }
}
function selectTheme(id) {
    if (!canSelectTheme(id)) return;
    game.settings.activeTheme = id;
    saveGame(true);
    openThemeModal();
}

function openSettingsModal(opener) {
    if (window.SignalSettings) { window.SignalSettings.open(opener); return; }
    setElText('stat-total-kills', formatNumber(game.stats.totalKills));
    setElText('stat-boss-kills', formatNumber(game.stats.bossKills));
    setElText('stat-max-wave', game.highestWave);
    applyBodyClasses();
    const m = document.getElementById('settings-modal');
    if (m) m.classList.remove('hidden');
}
function closeSettingsModal() { if (window.SignalSettings) { window.SignalSettings.close(); return; } const m = document.getElementById('settings-modal'); if (m) m.classList.add('hidden'); }
function openConfirmModal(title, desc, onYes) {
    setElText('confirm-title', title);
    setElText('confirm-desc', desc);
    const yesBtn = document.getElementById('confirm-yes-btn');
    if (yesBtn) yesBtn.onclick = () => { closeConfirmModal(); onYes(); };
    const m = document.getElementById('confirm-modal');
    if (m) m.classList.remove('hidden');
}
function closeConfirmModal() { const m = document.getElementById('confirm-modal'); if (m) m.classList.add('hidden'); }
function openHardResetConfirm() {
    openConfirmModal('Oyunu Sıfırla', 'Tüm ilerlemen kalıcı olarak sıfırlanacak. Emin misin?', () => {
        localStorage.removeItem(getEndlessStorageKey()); game = getDefaultState(); enemies = []; projectiles = [];
        tower.hp = getTowerMaxHp(); tower.shield = 0; applyBodyClasses(); buildUpgradesUI(); buildInventoryUI(); updateHUD(); closeSettingsModal(); showToast('Oyun tamamen sıfırlandı.');
    });
}

let toastTimeout = null, battleToastResumeTimer = null;
let parkedBattleToast = null, activeBattleToast = null;
function battleToastApplies(){
    return document.body.dataset.gameMode==='endless'&&
        document.getElementById('mode-main-menu')?.classList.contains('menu-hidden');
}
function showToast(msg) {
    const el = document.getElementById('toast-msg'), txt = document.getElementById('toast-text');
    if (!el || !txt) return;
    if(battleToastApplies()&&(battleToastResumeTimer||document.getElementById('battle-moment')?.classList.contains('is-visible'))){
        parkedBattleToast={msg,expiry:Date.now()+5500};
        return;
    }
    parkedBattleToast=null;
    activeBattleToast=battleToastApplies()?{msg,expiry:Date.now()+5500}:null;
    txt.textContent = typeof localizeGameMessage === 'function' ? localizeGameMessage(msg) : msg;
    el.classList.remove('opacity-0');el.removeAttribute('data-parked');
    clearTimeout(toastTimeout);toastTimeout = setTimeout(() => {
        el.classList.add('opacity-0');activeBattleToast=null;
    }, 2600);
}
function holdBattleToast(){
    if(!battleToastApplies()||!activeBattleToast)return;
    parkedBattleToast=activeBattleToast;activeBattleToast=null;
    clearTimeout(toastTimeout);clearTimeout(battleToastResumeTimer);
    const el=document.getElementById('toast-msg');
    el?.setAttribute('data-parked','');el?.classList.add('opacity-0');
}
function resumeBattleToast(){
    const parked=parkedBattleToast;
    if(!parked)return;
    if(!battleToastApplies()||parked.expiry<Date.now()){parkedBattleToast=null;return;}
    if(!document.getElementById('battle-moment')?.classList.contains('is-visible'))showToast(parked.msg);
}
function clearBattleNotices(){
    parkedBattleToast=null;activeBattleToast=null;
    for(const timer of [toastTimeout,battleToastResumeTimer,battleMomentHideTimer,battleMomentBossTimer,battleMomentClearTimer])clearTimeout(timer);
    battleToastResumeTimer=null;
    const toast=document.getElementById('toast-msg');
    toast?.classList.add('opacity-0');toast?.removeAttribute('data-parked');
    document.getElementById('battle-moment')?.classList.remove('is-visible');
    const cue=document.getElementById('cargo-live');if(cue)cue.textContent='';
    battleIntroWaveShown=null;
}
const CARGO_CUE={
    tr:{gold:'Altın',crystal:'Kristal',overdrive:'Takviye',first:'DOKUN',again:'TEKRAR DOKUN!',base:'TOPLA',bonus:'+%50',miss:'Bonus süresi doldu. Drona dokunarak normal ganimeti alabilirsin.'},
    en:{gold:'Gold',crystal:'Crystals',overdrive:'Overdrive',first:'TAP',again:'TAP AGAIN!',base:'COLLECT',bonus:'+50%',miss:'Bonus expired. Tap to collect the regular cargo.'},
    de:{gold:'Gold',crystal:'Kristalle',overdrive:'Boost',first:'TIPPEN',again:'NOCH MAL!',base:'SAMMELN',bonus:'+50 %',miss:'Bonus abgelaufen. Tippe für die normale Fracht.'},
    es:{gold:'Oro',crystal:'Cristales',overdrive:'Impulso',first:'TOCA',again:'¡TOCA OTRA VEZ!',base:'RECOGE',bonus:'+50 %',miss:'El bono venció. Toca para recoger la carga normal.'}
};
function cargoCue(d){
    const w=CARGO_CUE[getGameLanguage()]||CARGO_CUE.tr;
    return {name:w[d.rewardType],hint:d.qteActive?w.again:d.qteAttempted?w.base:w.first,bonus:w.bonus,miss:w.miss};
}
function announceCargo(d,state){
    const el=document.getElementById('cargo-live');if(!el)return;
    if(!d){el.textContent='';return;}
    const cue=cargoCue(d);
    el.textContent=state==='expired'?cue.miss:cue.name+' · '+cue.hint+(d.qteActive?' · '+cue.bonus:'');
}

// =======================================================
// KAYIT SİSTEMİ (LOCALSTORAGE + İMZA DOĞRULAMA + BULUT SENKRONİZASYONU)
// =======================================================
function isCompatibleSaveShape(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    if (typeof getDefaultState !== 'function') return false;

    const defaults = getDefaultState();
    let visited = 0;
    function matchesShape(value, template, depth) {
        if (++visited > 5000 || depth > 12) return false;
        if (Array.isArray(template)) return Array.isArray(value) && value.length <= 5000 && value.every(item => typeof item === 'string' && item.length <= 100);
        if (template === null) return value === null || value === undefined;
        if (typeof template === 'number') return typeof value === 'number' && Number.isFinite(value);
        if (typeof template === 'boolean') return typeof value === 'boolean';
        if (typeof template === 'string') return typeof value === 'string' && value.length <= 1000;
        if (template && typeof template === 'object') {
            if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
            if (Object.keys(value).length > 500) return false;
            for (const key of Object.keys(template)) {
                if (Object.prototype.hasOwnProperty.call(value, key) &&
                    !matchesShape(value[key], template[key], depth + 1)) return false;
            }
            return true;
        }
        return true;
    }

    let boundedNodes = 0;
    function isBoundedTree(value, depth) {
        if (++boundedNodes > 5000 || depth > 12) return false;
        if (value === null || typeof value === 'boolean') return true;
        if (typeof value === 'number') return Number.isFinite(value);
        if (typeof value === 'string') return value.length <= 1000;
        if (Array.isArray(value)) {
            if (value.length > 5000) return false;
            return value.every(item => isBoundedTree(item, depth + 1));
        }
        if (typeof value === 'object') {
            const keys = Object.keys(value);
            if (keys.length > 500) return false;
            return keys.every(key => isBoundedTree(value[key], depth + 1));
        }
        return false;
    }

    // Validate unknown fields too: they must not smuggle huge/deep objects into game state.
    return isBoundedTree(parsed, 0) && matchesShape(parsed, defaults, 0);
}

function applyParsedGameData(parsed) {
    if (!isCompatibleSaveShape(parsed)) return false;
    const def = getDefaultState();
    game = {
        ...def, ...parsed,
        stats: { ...def.stats, ...(parsed.stats || {}) },
        settings: { ...def.settings, ...(parsed.settings || {}) },
        upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
        companions: { ...def.companions, ...(parsed.companions || {}) },
        prestigeUpgrades: { ...def.prestigeUpgrades, ...(parsed.prestigeUpgrades || {}) },
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
        equippedItems: Array.isArray(parsed.equippedItems) ? parsed.equippedItems : [],
        ownedSkins: Array.isArray(parsed.ownedSkins) ? parsed.ownedSkins : ['default_cyber'],
        activeSkin: parsed.activeSkin || 'default_cyber',
        ownedCompanionSkins: Array.isArray(parsed.ownedCompanionSkins) ? parsed.ownedCompanionSkins : ['default_tech'],
        activeCompanionSkin: parsed.activeCompanionSkin || 'default_tech'
    };
    // Normalize semantic values as well as JSON shape: valid-looking saves can still contain
    // impossible levels, unknown inventory IDs, or duplicate equipment slots.
    if (typeof UPGRADE_DEFS !== 'undefined') {
        for (const key of Object.keys(game.upgrades)) {
            const upgradeDef = UPGRADE_DEFS[key];
            if (!upgradeDef) {
                delete game.upgrades[key];
                continue;
            }
            const rawLevel = Number(game.upgrades[key]);
            game.upgrades[key] = Math.min(upgradeDef.maxLevel, Math.max(0, Number.isFinite(rawLevel) ? Math.floor(rawLevel) : 0));
        }
    }
    if (typeof PRESTIGE_DEFS !== 'undefined') {
        for (const key of Object.keys(game.prestigeUpgrades)) {
            const prestigeDef = PRESTIGE_DEFS[key];
            if (!prestigeDef) {
                delete game.prestigeUpgrades[key];
                continue;
            }
            const rawLevel = Number(game.prestigeUpgrades[key]);
            game.prestigeUpgrades[key] = Math.min(prestigeDef.maxLevel, Math.max(0, Number.isFinite(rawLevel) ? Math.floor(rawLevel) : 0));
        }
    }
    if (typeof ITEM_DATABASE !== 'undefined') {
        game.inventory = [...new Set(game.inventory.filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(ITEM_DATABASE, id)))];
        game.equippedItems = [...new Set(game.equippedItems)]
            .filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(ITEM_DATABASE, id) && game.inventory.includes(id))
            .slice(0, 3);
    }
    if (typeof SKIN_DATABASE !== 'undefined') {
        game.ownedSkins = [...new Set(['default_cyber', ...game.ownedSkins.filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SKIN_DATABASE, id) && !SKIN_DATABASE[id].passOnly)])];
        if (!game.ownedSkins.includes(game.activeSkin) && !Object.prototype.hasOwnProperty.call(SKIN_DATABASE,game.activeSkin)) game.activeSkin='default_cyber';
        if (!game.ownedSkins.includes(game.activeSkin) && !SKIN_DATABASE[game.activeSkin]?.passOnly) game.activeSkin='default_cyber';
    }
    if (typeof COMPANION_SKIN_DATABASE !== 'undefined') {
        game.ownedCompanionSkins = [...new Set(['default_tech', ...game.ownedCompanionSkins.filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(COMPANION_SKIN_DATABASE, id))])];
        if (!game.ownedCompanionSkins.includes(game.activeCompanionSkin) && !COMPANION_SKIN_DATABASE[game.activeCompanionSkin]?.passOnly) game.activeCompanionSkin = 'default_tech';
    }
    if (typeof COMPANION_DEFS !== 'undefined') {
        for (const key of Object.keys(COMPANION_DEFS)) {
            if (!game.companions[key]) game.companions[key] = { unlocked: false, level: 0 };
            if (game.companions[key].unlocked) {
                const rawLevel = Number(game.companions[key].level);
                game.companions[key].level = Math.min(5, Math.max(1, Number.isFinite(rawLevel) ? Math.floor(rawLevel) : 1));
            } else {
                game.companions[key].level = 0;
            }
        }
        for (const key of Object.keys(game.companions)) {
            if (!Object.prototype.hasOwnProperty.call(COMPANION_DEFS, key)) delete game.companions[key];
        }
    }
    for (const key of ['gold', 'crystals', 'souls']) {
        const value = Number(game[key]);
        game[key] = Number.isFinite(value) ? Math.max(0, value) : 0;
    }
    game.wave = Math.max(1, Math.floor(Number(game.wave) || 1));
    game.highestWave = Math.max(game.wave, Math.floor(Number(game.highestWave) || 1));
    game.waveTargetKills = endlessWaveKillQuota(game.wave);
    game.waveKills = Math.max(0, Math.min(game.waveTargetKills - 1, Math.floor(Number(game.waveKills) || 0)));
    const retry = game.bossRetryWave;
    if (!Number.isInteger(retry) || retry < game.wave || retry > game.wave + 2 ||
        retry > game.highestWave || window.EndlessSectors?.describe(retry).bossWave !== true) game.bossRetryWave = 0;
    // Yüklenen kayıt (bulut / kod / hesap) meşru bir atlayış: anti-cheat gölgesini yeni duruma eşitle,
    // yoksa 400 ms sonra "geçersiz artış" diye dalga ve kristal geri alınır.
    if (typeof window._syncShadow === 'function') window._syncShadow();
    // DOMContentLoaded can run before the saved progression is applied on window.load.
    // Refresh the gate for local loads and later account/cloud imports alike.
    if (typeof updateStoryUnlockUI === 'function') updateStoryUnlockUI();
    if (typeof refreshEndlessMenu === 'function') refreshEndlessMenu();
}

// Legacy unowned saves remain at SAVE_KEY (guest). They are never silently
// attributed to a new account. They remain available in guest mode.
let endlessSaveSession = { scope: '', cloudReady: false, localLoaded: false, pullSequence: 0 };
let endlessStateReady = false;
let deletingEndlessSession = null;

function getEndlessStorageKey(scope = endlessSaveSession.scope) {
    return scope ? SAVE_KEY + '_owner_' + encodeURIComponent(scope) : SAVE_KEY;
}

function getEndlessSaveScope(user) {
    return user?.uid ? (user.isCloud ? 'cloud:' : 'local:') + user.uid : '';
}

function canPersistEndlessState() {
    return document.body?.dataset?.gameMode !== 'story' &&
        !GameModeRuntime.isStoryActive() && !GameModeRuntime.isIsolatedStoryRuntime();
}

// Keep raw bytes per save scope until a rejected/legacy record has a backup.
const endlessRecoveryPending = new Map();
function preserveEndlessSaveBytes(key, raw, suffix) {
    try {
        const backup = key + suffix;
        if (suffix === '_legacy_migration_backup' && localStorage.getItem(backup) !== null) return true;
        localStorage.setItem(backup, raw);
        return true;
    } catch (error) { return false; }
}
function protectEndlessSaveBytes(key, raw, suffix) {
    const preserved = preserveEndlessSaveBytes(key, raw, suffix);
    if (!preserved) endlessRecoveryPending.set(key, { raw, suffix });
    return preserved;
}
function rejectEndlessSave(key, raw, reason) {
    const preserved = protectEndlessSaveBytes(key, raw, '_rejected_backup');
    console.warn(reason);
    try {
        if (typeof showToast === 'function') showToast(preserved
            ? '⚠️ Kayıt okunamadı. Yedeği saklandı.'
            : '⚠️ Kayıt okunamadı. Yedek yazılamadı; orijinal kayda dokunulmadı.');
    } catch (error) {}
    return false;
}
function persistEndlessSave(key) {
    const pending = endlessRecoveryPending.get(key);
    if (pending && localStorage.getItem(key) === pending.raw &&
            !preserveEndlessSaveBytes(key, pending.raw, pending.suffix)) {
        throw new Error('ENDLESS_BACKUP_UNAVAILABLE');
    }
    game._sigVersion = 2;
    if (typeof window._generateSaveSignature === 'function') {
        game._sig = window._generateSaveSignature(game);
    }
    localStorage.setItem(key, JSON.stringify(game));
    endlessRecoveryPending.delete(key);
    if (key === SAVE_KEY && game._sig) localStorage.setItem(SIGNED_MARK_KEY, '1');
}

function saveGame(silent = false) {
    if (!canPersistEndlessState()) return false;
    try {
        if (typeof game === 'undefined') return;
        game.lastSaveTime = Date.now();
        persistEndlessSave(getEndlessStorageKey());
        scheduleCloudSave();
    } catch (e) {}
}

function loadGame() {
    try {
        const saveKey = getEndlessStorageKey();
        if (!GameModeRuntime.isIsolatedStoryRuntime()) endlessStateReady = true;
        const raw = localStorage.getItem(saveKey);
        if (!raw) return false;
        let parsed;
        try { parsed = JSON.parse(raw); } catch (error) {
            return rejectEndlessSave(saveKey, raw, 'Kayıt JSON olarak okunamadı.');
        }
        if (!isCompatibleSaveShape(parsed)) {
            return rejectEndlessSave(saveKey, raw, 'Kayıt yapısı geçersiz; yükleme reddedildi.');
        }
        if ((saveKey !== SAVE_KEY && !parsed._sig) || typeof window._verifySaveSignature !== 'function' || !window._verifySaveSignature(parsed)) {
            return rejectEndlessSave(saveKey, raw, 'Kayıt imzası doğrulanamadı.');
        }
        const isUnsignedLegacySave = !parsed._sig;
        applyParsedGameData(parsed);

        // One-time local migration: preserve the original bytes before upgrading an accepted
        // unsigned legacy save. Cloud saves and imported save codes use separate, stricter paths.
        if (saveKey === SAVE_KEY && isUnsignedLegacySave && canPersistEndlessState() && typeof window._generateSaveSignature === 'function') {
            try {
                if (!protectEndlessSaveBytes(saveKey, raw, '_legacy_migration_backup')) return true;
                game._sigVersion = 2;
                game._sig = window._generateSaveSignature(game);
                if (game._sig) {
                    localStorage.setItem(saveKey, JSON.stringify(game));
                    localStorage.setItem(SIGNED_MARK_KEY, '1');
                }
            } catch (migrationError) {
                // Keep the in-memory load usable; never report migration as successful here.
                console.warn('Eski kayıt yükseltilemedi; yedek ve kayıt alanı korunmaya çalışıldı.', migrationError);
            }
        }
        return true;
    } catch (e) { return false; }
}

// =======================================================
// 🔐 HESAP (LOGIN/KAYIT) + ☁️ BULUT KAYIT + 🏆 LİDERLİK TABLOSU
// =======================================================
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBzLARFUu-jpL3GBbmwXitR06_s-HX_spw",
    authDomain: "rid3mon-c311a.firebaseapp.com",
    projectId: "rid3mon-c311a",
    storageBucket: "rid3mon-c311a.firebasestorage.app",
    messagingSenderId: "598148206661",
    appId: "1:598148206661:web:fccfb31214ec5923e7d32c"
};

const LOCAL_ACCOUNTS_KEY = 'cyberTower_localAccounts_v1';
const LOCAL_CURRENT_USER_KEY = 'cyberTower_activeUser_v1';
const LOCAL_LEADERBOARD_KEY = 'cyberTower_leaderboard_v1';

let fbApp = null;
let fbAuth = null;
let fbDb = null;
let isFirebaseReady = false;
let currentUser = null;
let authFormMode = 'login';
let leaderboardSortBy = 'wave';
let cloudSaveDebounceTimer = null;

function clearEndlessCloudTimer() {
    clearTimeout(cloudSaveDebounceTimer);
    cloudSaveDebounceTimer = null;
}

function isEndlessSessionCurrent(session, user) {
    return session === endlessSaveSession && session !== deletingEndlessSession && !!user &&
        session.scope === getEndlessSaveScope(user) &&
        session.scope === getEndlessSaveScope(currentUser) &&
        (!user.isCloud || (fbAuth?.currentUser?.uid === user.uid));
}

function refreshEndlessSaveView() {
    enemies = []; projectiles = []; particles = []; floatingTexts = [];
    lightningBeams = []; rings = []; cargoDrones = [];
    spawnTimer = 0; playTimeAccum = 0; waveFrostSpawns = 0; cargoSpawnTimer = 45;
    isDefeated = false; defeatTimer = 0;
    if (typeof resetSectorBoss === 'function') resetSectorBoss();
    if (typeof clearBattleUpgradeReceipt === 'function') clearBattleUpgradeReceipt();
    tower.maxHp = getTowerMaxHp();
    tower.hp = tower.maxHp;
    tower.maxShield = getTowerMaxShield();
    tower.shield = tower.maxShield;
    Object.assign(tower, { fireCooldown: 0, recoil: 0, freezeTimer: 0, freezeImmunityTimer: 0,
        frostSlowTimer: 0, frostVisualTick: 0, overdriveTimer: 0, overdriveVisualTick: 0 });
    if (typeof window._syncShadow === 'function') window._syncShadow();
    setDeviceMode(game.deviceMode || 'auto', { announce: false });
    applyBodyClasses();
    buildUpgradesUI();
    buildInventoryUI();
    updateHoldWaveButton();
    updateHUD();
    if (typeof updateStoryUnlockUI === 'function') updateStoryUnlockUI();
    if (typeof refreshEndlessMenu === 'function') refreshEndlessMenu();
}

function selectEndlessSaveUser(user, { discardPrevious = false } = {}) {
    const scope = getEndlessSaveScope(user);
    if (scope === endlessSaveSession.scope || GameModeRuntime.isIsolatedStoryRuntime()) return;
    clearEndlessCloudTimer();
    if (GameModeRuntime.isStoryActive() && typeof exitStoryBattle === 'function') exitStoryBattle(true);
    if (!discardPrevious && endlessSaveSession !== deletingEndlessSession && endlessStateReady && canPersistEndlessState()) {
        // Snapshot the old scope without making idle sign-in/sign-out advance
        // its lastSaveTime and accidentally outrank a newer remote save.
        try { persistEndlessSave(getEndlessStorageKey()); } catch (error) {
            console.warn('[Local Save] Could not store previous account cache:', error?.name);
        }
    }
    endlessSaveSession = { scope, cloudReady: false, localLoaded: false, pullSequence: 0 };
    game = getDefaultState();
    endlessSaveSession.localLoaded = loadGame() === true;
    refreshEndlessSaveView();
}

function initAuthAndCloudSystem() {
    try {
        if (typeof firebase !== 'undefined' && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId) {
            fbApp = !firebase.apps.length ? firebase.initializeApp(FIREBASE_CONFIG) : firebase.app();
            fbAuth = firebase.auth();
            fbDb = firebase.firestore();
            // Automatically switch to long-polling where streaming channels are blocked by
            // restrictive browsers, privacy filters, or networks. Must be set before any reads/writes.
            fbDb.settings({ experimentalAutoDetectLongPolling: true });
            isFirebaseReady = true;

            fbAuth.onAuthStateChanged(async (user) => {
                // Auth events can be delivered after a newer sign-in/sign-out.
                if ((user?.uid || null) !== (fbAuth.currentUser?.uid || null)) return;
                selectEndlessSaveUser(user ? { uid: user.uid, isCloud: true } : null);
                if (typeof handleStoryAccountChange === 'function') handleStoryAccountChange(user?.uid || null);
                if (user) {
                    const cleanName = user.providerData?.some(provider => provider?.providerId === 'google.com')
                        ? googlePublicNickname(user)
                        : (user.displayName || (user.email ? user.email.split('@')[0] : 'Komutan'));
                    currentUser = { uid: user.uid, username: cleanName, email: user.email || '', isCloud: true };
                    clearTimeout(storyCloudSaveTimer);
                    updateAccountHeaderUI();
                    // The isolated Story realm may sync Story progression, but must never apply
                    // an Endless cloud save over its active mission simulation.
                    if (GameModeRuntime.isIsolatedStoryRuntime()) {
                        await pullStoryProgressFromCloud(true);
                        return;
                    }
                    const session = endlessSaveSession;
                    const owner = currentUser;
                    await forceCloudPull(true);
                    if (!isEndlessSessionCurrent(session, owner)) return;
                    await pullStoryProgressFromCloud(true);
                    if (!isEndlessSessionCurrent(session, owner)) return;
                    await pushScoreToLeaderboard();
                    if (isEndlessSessionCurrent(session, owner)) await renderFriends();
                } else {
                    currentUser = null;
                    updateAccountHeaderUI();
                    renderFriends();
                }
            });
            return;
        }
    } catch (err) {
        isFirebaseReady = false;
    }

    try {
        const savedUserRaw = localStorage.getItem(LOCAL_CURRENT_USER_KEY);
        if (savedUserRaw) {
            const savedUser = JSON.parse(savedUserRaw);
            if (savedUser?.uid && savedUser.isCloud === false && typeof savedUser.username === 'string') {
                selectEndlessSaveUser(savedUser);
                currentUser = savedUser;
                void forceCloudPull(true);
            }
        }
        updateAccountHeaderUI();
        pushScoreToLeaderboard();
    } catch (e) {}
}

function sanitizeUsernameToEmail(username) {
    const trMap = { 'ç':'c', 'ğ':'g', 'ı':'i', 'i':'i', 'ö':'o', 'ş':'s', 'ü':'u' };
    let clean = (username || '').trim().toLowerCase();
    clean = clean.replace(/[çğışöü]/g, char => trMap[char] || char);
    clean = clean.replace(/[^a-z0-9_.-]/g, '');
    return `${clean || 'oyuncu_' + Math.floor(Math.random()*1000)}@kulesavunma.local`;
}


function normalizeUsernameKey(username) {
    const trMap = { 'ç':'c', 'ğ':'g', 'ı':'i', 'i':'i', 'ö':'o', 'ş':'s', 'ü':'u' };
    return String(username || '').trim().toLowerCase()
        .replace(/[çğıiöşü]/g, char => trMap[char] || char)
        .replace(/[^a-z0-9_.-]/g, '');
}

// A Google account can lack a valid game nickname. Never publish its email.
function googlePublicNickname(user) {
    const display = String(user?.displayName || '').trim().slice(0, 18);
    if (!display.includes('@') && normalizeUsernameKey(display).length >= 3) return display;
    const suffix = String(user?.uid || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(-8);
    return suffix ? 'Komutan_' + suffix : 'Komutan';
}

// Reserve names in Firestore, not only in the UI. The transaction makes two users
// racing for the same normalized name mutually exclusive.
async function reserveUniqueUsername(uid, requestedName, oldName = '', allowSuffix = false) {
    if (!fbDb || !uid) throw new Error('USERNAME_REGISTRY_UNAVAILABLE');
    const base = String(requestedName || '').trim().slice(0, 18);
    if (base.length < 3) throw new Error('USERNAME_INVALID');

    const candidates = [base];
    if (allowSuffix) {
        for (let i = 2; i <= 100; i++) {
            const suffix = '_' + i;
            candidates.push(base.slice(0, 18 - suffix.length) + suffix);
        }
    }

    for (const candidate of candidates) {
        const key = normalizeUsernameKey(candidate);
        if (key.length < 3) continue;
        const candidateRef = fbDb.collection('usernameRegistry').doc(key);
        try {
            await fbDb.runTransaction(async tx => {
                const candidateSnap = await tx.get(candidateRef);
                if (candidateSnap.exists && candidateSnap.data().uid !== uid) {
                    throw new Error('USERNAME_TAKEN');
                }
                tx.set(candidateRef, {
                    uid,
                    username: key,
                    updatedAt: Date.now()
                });
            });
            return candidate;
        } catch (err) {
            if (err && err.message === 'USERNAME_TAKEN' && allowSuffix) continue;
            throw err;
        }
    }
    throw new Error('USERNAME_TAKEN');
}

async function releaseUsernameReservation(uid, username, keepUsername = '') {
    if (!fbDb || !uid || !username) return;
    const key = normalizeUsernameKey(username);
    const keepKey = normalizeUsernameKey(keepUsername);
    if (!key || key === keepKey) return;
    const ref = fbDb.collection('usernameRegistry').doc(key);
    await fbDb.runTransaction(async tx => {
        const snap = await tx.get(ref);
        if (snap.exists && snap.data().uid === uid) tx.delete(ref);
    });
}

function switchAuthMode(mode) {
    authFormMode = mode === 'register' ? 'register' : 'login';
    const tabLogin = document.getElementById('auth-tab-login');
    const tabReg = document.getElementById('auth-tab-register');
    const submitLbl = document.getElementById('auth-submit-label');
    const errEl = document.getElementById('auth-error-msg');
    if (errEl) errEl.classList.add('hidden');
    if (tabLogin) {
        tabLogin.className = authFormMode === 'login'
            ? 'py-1.5 rounded-lg font-tech font-bold text-xs bg-emerald-600 text-white transition'
            : 'py-1.5 rounded-lg font-tech font-bold text-xs text-slate-400 hover:text-white transition';
    }
    if (tabReg) {
        tabReg.className = authFormMode === 'register'
            ? 'py-1.5 rounded-lg font-tech font-bold text-xs bg-emerald-600 text-white transition'
            : 'py-1.5 rounded-lg font-tech font-bold text-xs text-slate-400 hover:text-white transition';
    }
    if (submitLbl) {
        submitLbl.textContent = authFormMode === 'register' ? 'YENİ HESAP OLUŞTUR' : 'HESABA GİRİŞ YAP';
    }
}

function showAuthError(msg) {
    const errEl = document.getElementById('auth-error-msg');
    if (errEl) {
        errEl.textContent = msg;
        errEl.classList.remove('hidden');
    } else {
        showToast(msg);
    }
}

function updateAccountHeaderUI() {
    const headerLabel = document.getElementById('ui-account-name');
    const guestView = document.getElementById('auth-guest-view');
    const loggedView = document.getElementById('auth-logged-view');
    const profileNameEl = document.getElementById('auth-profile-name');
    const badgeEl = document.getElementById('auth-cloud-mode-badge');

    const lbMyName = document.getElementById('lb-my-name');
    const lbMyStatus = document.getElementById('lb-my-status');
    const lbMyBtn = document.getElementById('lb-my-action-btn');

    if (badgeEl) {
        badgeEl.innerHTML = isFirebaseReady
            ? `<span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span> Firebase bağlantısı hazır`
            : `<span class="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span> Yerel kayıt`;
    }

    if (currentUser) {
        const sync = document.getElementById('auth-last-sync');
        if (sync) sync.textContent = currentUser.isCloud
            ? (endlessSaveSession.lastCloudWriteLabel || 'Bulut kaydı henüz doğrulanmadı.')
            : 'Kayıt bu cihazda saklanıyor.';
        if (headerLabel) headerLabel.textContent = currentUser.username;
        if (guestView) guestView.classList.add('hidden');
        if (loggedView) loggedView.classList.remove('hidden');
        if (profileNameEl) profileNameEl.textContent = currentUser.username;

        if (lbMyName) lbMyName.textContent = currentUser.username;
        if (lbMyStatus) lbMyStatus.textContent = `En Yüksek Dalga: ${Math.max(game?.highestWave || 1, game?.wave || 1)} • Sıralama Aktif`;
        if (lbMyBtn) lbMyBtn.textContent = 'Hesabım';
    } else {
        if (headerLabel) headerLabel.textContent = 'Giriş Yap';
        if (guestView) guestView.classList.remove('hidden');
        if (loggedView) loggedView.classList.add('hidden');

        if (lbMyName) lbMyName.textContent = 'Misafir Komutan';
        if (lbMyStatus) lbMyStatus.textContent = 'Sıralamaya adınla girmek için hesap bağla!';
        if (lbMyBtn) lbMyBtn.textContent = 'Hesap Bağla';
    }
}

function openAuthModal() {
    updateAccountHeaderUI();
    const errEl = document.getElementById('auth-error-msg');
    if (errEl) errEl.classList.add('hidden');
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.add('hidden');
}

let googleSignInPending = false;
async function signInWithGoogle() {
    if (!isFirebaseReady || !fbAuth) {
        showAuthError('Firebase bağlantısı hazır değil. Lütfen tekrar dene.');
        return;
    }
    if (googleSignInPending) return;
    googleSignInPending = true;
    try {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const result = await fbAuth.signInWithPopup(provider);
        const googleUser = result.user;
        if (!googleUser) {
            showAuthError('Google hesabı alınamadı. Tekrar dene.');
            return;
        }
        const stillCurrent = () => fbAuth.currentUser?.uid === googleUser.uid;
        if (!stillCurrent()) return;

        const requestedName = googlePublicNickname(googleUser);
        const previousGoogleName = googleUser.displayName || requestedName;
        let username = requestedName;
        let reservedNameForCleanup = '';
        try {
            username = await reserveUniqueUsername(googleUser.uid, requestedName, previousGoogleName, true);
            if (!stillCurrent()) return;
            reservedNameForCleanup = normalizeUsernameKey(username) !== normalizeUsernameKey(googleUser.displayName) ? username : '';
            if (username !== googleUser.displayName) {
                await googleUser.updateProfile({ displayName: username });
                if (!stillCurrent()) return;
                reservedNameForCleanup = '';
                await releaseUsernameReservation(googleUser.uid, previousGoogleName, username);
                if (!stillCurrent()) return;
            }
            if (currentUser && currentUser.uid === googleUser.uid) {
                currentUser.username = username;
                updateAccountHeaderUI();
            }
        } catch (reserveErr) {
            if (!stillCurrent()) return;
            if (reservedNameForCleanup) {
                try { await releaseUsernameReservation(googleUser.uid, reservedNameForCleanup); } catch (releaseErr) {
                    console.error('[Username Registry] Failed to release Google reservation:', releaseErr);
                }
            }
            if (!stillCurrent()) return;
            console.error('[Username Registry] Google name reservation failed:', reserveErr);
            try { await fbAuth.signOut(); } catch (signOutErr) {}
            if (fbAuth.currentUser && !stillCurrent()) return;
            if (currentUser?.uid === googleUser.uid) currentUser = null;
            localStorage.removeItem(LOCAL_CURRENT_USER_KEY);
            updateAccountHeaderUI();
            showAuthError('⚠️ Kullanıcı adı doğrulanamadı. Google ile tekrar giriş yapmayı dene.');
            return;
        }
        if (!stillCurrent()) return;
        closeAuthModal();
        showToast(`Google ile giriş başarılı, ${username}!`);
        refreshLeaderboard(false);
    } catch (err) {
        console.error('Google giriş hatası:', err);
        const messages = {
            'auth/popup-closed-by-user': 'Giriş penceresi kapatıldı.',
            'auth/popup-blocked': 'Tarayıcı Google penceresini engelledi. Açılır pencerelere izin verip tekrar dene.',
            'auth/unauthorized-domain': 'Bu adres Google girişi için yetkili değil. Oyunun ana adresinden tekrar dene.',
            'auth/network-request-failed': 'Google bağlantısı kurulamadı. İnternetini kontrol edip tekrar dene.'
        };
        showAuthError(messages[err?.code] || 'Google ile giriş tamamlanamadı. Tekrar dene.');
    } finally {
        googleSignInPending = false;
    }
}

async function submitUsernameAuth() {
    const userInp = document.getElementById('auth-username');
    const passInp = document.getElementById('auth-password');
    const username = (userInp ? userInp.value : '').trim();
    const password = (passInp ? passInp.value : '').trim();

    if (username.length < 3) { showAuthError('⚠️ Kullanıcı adı en az 3 karakter olmalı!'); return; }
    if (password.length < 4) { showAuthError('⚠️ Şifre en az 4 karakter olmalı!'); return; }

    if (isFirebaseReady && fbAuth) {
        if (authFormMode === 'register' && password.length < 6) {
            showAuthError('⚠️ Yeni hesap şifresi en az 6 karakter olmalı.');
            return;
        }
        const email = sanitizeUsernameToEmail(username);
        try {
            if (authFormMode === 'register') {
                const cred = await fbAuth.createUserWithEmailAndPassword(email, password);
                if (cred.user) {
                    await cred.user.updateProfile({ displayName: username });
                    let reservedNameForCleanup = '';
                    try {
                        const reservedName = await reserveUniqueUsername(cred.user.uid, username, '', true);
                        reservedNameForCleanup = reservedName;
                        if (reservedName !== username) await cred.user.updateProfile({ displayName: reservedName });
                        reservedNameForCleanup = '';
                    } catch (reserveErr) {
                        // Roll back a claim if the account/profile setup failed after reserving it.
                        if (reservedNameForCleanup) {
                            try { await releaseUsernameReservation(cred.user.uid, reservedNameForCleanup); } catch (releaseErr) {
                                console.error('[Username Registry] Failed to release rolled-back reservation:', releaseErr);
                            }
                        }
                        try { await cred.user.delete(); } catch (deleteErr) {
                            console.error('[Username Registry] Failed to roll back unreserved account:', deleteErr);
                        }
                        throw reserveErr;
                    }
                }
                showToast(`🎉 Hoş geldin ${fbAuth.currentUser.displayName || username}! Hesabın oluşturuldu.`);
            } else {
                const loginCred = await fbAuth.signInWithEmailAndPassword(email, password);
                if (loginCred.user) {
                    const existingName = loginCred.user.displayName || username;
                    let reservedNameForCleanup = '';
                    try {
                        const reservedName = await reserveUniqueUsername(loginCred.user.uid, existingName, existingName, true);
                        reservedNameForCleanup = reservedName !== existingName ? reservedName : '';
                        if (reservedName !== existingName) {
                            await loginCred.user.updateProfile({ displayName: reservedName });
                            reservedNameForCleanup = '';
                            await releaseUsernameReservation(loginCred.user.uid, existingName, reservedName);
                        }
                        reservedNameForCleanup = '';
                    } catch (reserveErr) {
                        if (reservedNameForCleanup) {
                            try { await releaseUsernameReservation(loginCred.user.uid, reservedNameForCleanup); } catch (releaseErr) {
                                console.error('[Username Registry] Failed to release rolled-back reservation:', releaseErr);
                            }
                        }
                        console.error('[Username Registry] Login name reservation failed:', reserveErr);
                        try { await fbAuth.signOut(); } catch (signOutErr) {}
                        currentUser = null;
                        localStorage.removeItem(LOCAL_CURRENT_USER_KEY);
                        updateAccountHeaderUI();
                        showAuthError('⚠️ Kullanıcı adı kontrol edilemedi; güvenli şekilde oturum kapatıldı. Firebase usernameRegistry kurallarını kontrol et.');
                        return;
                    }
                }
                showToast(`✅ Tekrar hoş geldin ${fbAuth.currentUser.displayName || username}!`);
            }
            if (passInp) passInp.value = '';
            closeAuthModal();
            refreshLeaderboard(false);
            return;
        } catch (err) {
            if (authFormMode === 'register' && err && err.code === 'auth/email-already-in-use') {
                showAuthError('⚠️ Bu kullanıcı adı alınmış! Lütfen başka bir kullanıcı adı seç veya Giriş Yap sekmesini kullan.');
            } else if (err && (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found')) {
                showAuthError('❌ Kullanıcı adı veya şifre hatalı. Bilgilerini kontrol et.');
            } else {
                showAuthError(`❌ Giriş Hatası: ${err.message || 'Bilgileri kontrol et.'}`);
            }
            return;
        }
    }

    // Never create new password accounts in localStorage: Base64 is reversible, not password hashing.
    // Keep the legacy local-login path below temporarily so existing local-only players are not locked out.
    if (authFormMode === 'register') {
        showAuthError('⚠️ Hesap oluşturmak için güvenli bağlantı gerekli. İnternet bağlantını kontrol edip tekrar dene.');
        return;
    }

    let accounts = {};
    try { accounts = JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '{}'); } catch (e) {}
    const key = username.toLowerCase();

    if (authFormMode === 'register') {
        if (accounts[key]) { showAuthError('⚠️ Bu kullanıcı adı zaten alınmış! Giriş yap sekmesini dene.'); return; }
        accounts[key] = {
            uid: 'local_' + Date.now().toString(36),
            username: username,
            password: btoa(unescape(encodeURIComponent(password))),
            savedGame: typeof game !== 'undefined' ? game : null,
            updatedAt: Date.now()
        };
        localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
        currentUser = { uid: accounts[key].uid, username: username, isCloud: false };
        localStorage.setItem(LOCAL_CURRENT_USER_KEY, JSON.stringify(currentUser));
        updateAccountHeaderUI();
        await pushScoreToLeaderboard();
        refreshLeaderboard(false);
        if (passInp) passInp.value = '';
        closeAuthModal();
        showToast(`🎉 ${username} hesabı oluşturuldu!`);
    } else {
        const acc = accounts[key];
        const encodedPass = btoa(unescape(encodeURIComponent(password)));
        if (!acc || acc.password !== encodedPass) { showAuthError('❌ Kullanıcı adı veya şifre hatalı!'); return; }
        const localUser = { uid: acc.uid, username: acc.username, isCloud: false };
        selectEndlessSaveUser(localUser);
        currentUser = localUser;
        localStorage.setItem(LOCAL_CURRENT_USER_KEY, JSON.stringify(currentUser));
        await forceCloudPull(true);
        updateAccountHeaderUI();
        await pushScoreToLeaderboard();
        refreshLeaderboard(false);
        if (passInp) passInp.value = '';
        closeAuthModal();
        showToast(`✅ Hoş geldin ${acc.username}!`);
    }
}

async function loginWithGoogle() {
    // Never simulate Google authentication: an offline/local profile is not a verified Google account.
    return signInWithGoogle();
}

async function changeDisplayNickname() {
    if (!currentUser) return;
    const newName = prompt('Liderlik tablosunda görünecek yeni komutan adını gir:', currentUser.username);
    if (!newName || newName.trim().length < 3) return;
    const cleanNick = newName.trim().slice(0, 18);
    if (cleanNick.length < 3) {
        showToast('⚠️ Komutan adı en az 3 karakter olmalı.');
        return;
    }

    if (isFirebaseReady && fbAuth && fbAuth.currentUser && currentUser.isCloud) {
        let reservedNameForCleanup = '';
        try {
            const reservedName = await reserveUniqueUsername(
                currentUser.uid, cleanNick, currentUser.username, false
            );
            reservedNameForCleanup = normalizeUsernameKey(reservedName) !== normalizeUsernameKey(currentUser.username) ? reservedName : '';
            if (fbAuth.currentUser.displayName !== reservedName) {
                await fbAuth.currentUser.updateProfile({ displayName: reservedName });
                reservedNameForCleanup = '';
            }
            await releaseUsernameReservation(currentUser.uid, currentUser.username, reservedName);
            currentUser.username = reservedName;
        } catch (err) {
            if (reservedNameForCleanup) {
                try { await releaseUsernameReservation(currentUser.uid, reservedNameForCleanup); } catch (releaseErr) {
                    console.error('[Username Registry] Failed to release nickname reservation:', releaseErr);
                }
            }
            if (err && err.message === 'USERNAME_TAKEN') {
                showToast('⚠️ Bu kullanıcı adı zaten alınmış. Başka bir ad seç.');
            } else {
                console.error('[Username Registry] Nickname update failed:', err);
                showToast('❌ İsim değişmedi. Benzersiz kullanıcı adı servisine ulaşılamadı.');
            }
            return;
        }
    } else {
        // Local-only profiles cannot enforce a global unique name; do not imply otherwise.
        showToast('⚠️ Benzersiz isim için Firebase hesabıyla giriş yapmalısın.');
        return;
    }
    localStorage.setItem(LOCAL_CURRENT_USER_KEY, JSON.stringify(currentUser));

    updateAccountHeaderUI();
    await forceCloudPush(true);
    refreshLeaderboard(false);
    showToast(`✨ Komutan adın "${currentUser.username}" olarak güncellendi!`);
}

function openDeleteAccountConfirm() {
    if (!currentUser || !currentUser.isCloud) { showToast('Önce bir hesapla giriş yapmalısın.'); return; }
    openConfirmModal(
        'Hesabı Sil',
        'Hesabın, bulut kaydın ve liderlik tablosu kaydın KALICI olarak silinecek. Bu işlem GERİ ALINAMAZ. Devam edilsin mi?',
        deleteMyAccount
    );
}

async function reauthenticateForAccountDeletion(authUser) {
    if (!authUser || typeof firebase === 'undefined' || !firebase.auth) throw new Error('AUTH_USER_MISSING');
    const providers = Array.isArray(authUser.providerData) ? authUser.providerData.map(p => p && p.providerId).filter(Boolean) : [];

    if (providers.includes('password')) {
        const password = window.prompt('Hesabını silmeden önce güvenlik için şifreni tekrar gir:');
        if (password === null) throw new Error('DELETE_CANCELLED');
        if (!password) throw new Error('PASSWORD_REQUIRED');
        const credential = firebase.auth.EmailAuthProvider.credential(authUser.email, password);
        await authUser.reauthenticateWithCredential(credential);
        return;
    }

    if (providers.includes('google.com')) {
        const provider = new firebase.auth.GoogleAuthProvider();
        await authUser.reauthenticateWithPopup(provider);
        return;
    }

    throw new Error('REAUTH_PROVIDER_UNSUPPORTED');
}

async function deleteMyAccount() {
    if (!currentUser || !currentUser.isCloud || !isFirebaseReady || !fbDb || !fbAuth || !fbAuth.currentUser) return;
    const uid = currentUser.uid;
    const authUser = fbAuth.currentUser;
    if (authUser.uid !== uid) {
        showToast('❌ Oturum kimliği eşleşmiyor; hesap silme durduruldu.');
        return;
    }

    // Reauthenticate before deleting any Firestore data so a recent-login failure
    // does not normally erase the player's save before Firebase Auth refuses deletion.
    try {
        await reauthenticateForAccountDeletion(authUser);
    } catch (e) {
        if (e && e.message === 'DELETE_CANCELLED') {
            showToast('Hesap silme iptal edildi; verilerin korunuyor.');
        } else if (e && e.code === 'auth/wrong-password') {
            showToast('❌ Şifre yanlış; hiçbir hesap verisi silinmedi.');
        } else if (e && e.code === 'auth/popup-closed-by-user') {
            showToast('Hesap silme iptal edildi; verilerin korunuyor.');
        } else {
            console.error('[Account Delete] Reauthentication failed:', e);
            showToast('❌ Yeniden kimlik doğrulama başarısız. Hiçbir hesap verisi silinmedi; tekrar giriş yapıp yeniden dene.');
        }
        return;
    }

    if (fbAuth.currentUser?.uid !== uid || currentUser?.uid !== uid) return;
    const deletingSession = endlessSaveSession;
    deletingEndlessSession = deletingSession;
    clearEndlessCloudTimer();
    let previousUserDoc = null;
    let previousBoardDoc = null;
    let previousStoryDoc = null;
    let previousUsernameDoc = null;
    const usernameKey = normalizeUsernameKey(currentUser.username);
    try {
        const userRef = fbDb.collection('users').doc(uid);
        const boardRef = fbDb.collection('leaderboard').doc(uid);
        const storyRef = fbDb.collection('storyProgress').doc(uid);
        const usernameRef = usernameKey ? fbDb.collection('usernameRegistry').doc(usernameKey) : null;
        const snapshots = await Promise.all([
            userRef.get(),
            boardRef.get(),
            storyRef.get(),
            usernameRef ? usernameRef.get() : Promise.resolve(null)
        ]);
        previousUserDoc = snapshots[0].exists ? snapshots[0].data() : null;
        previousBoardDoc = snapshots[1].exists ? snapshots[1].data() : null;
        previousStoryDoc = snapshots[2].exists ? snapshots[2].data() : null;
        previousUsernameDoc = snapshots[3] && snapshots[3].exists && snapshots[3].data().uid === uid ? snapshots[3].data() : null;

        // Remove incoming/outgoing friend requests owned by this account. Queries are
        // constrained to the authenticated UID, matching the Firestore read rules.
        const [outgoing, incoming] = await Promise.all([
            fbDb.collection('friendRequests').where('fromUid', '==', uid).get(),
            fbDb.collection('friendRequests').where('toUid', '==', uid).get()
        ]);
        const requestRefs = new Map();
        [...outgoing.docs, ...incoming.docs].forEach(doc => requestRefs.set(doc.ref.path, doc.ref));
        const refs = Array.from(requestRefs.values());
        for (let i = 0; i < refs.length; i += 400) {
            const batch = fbDb.batch();
            refs.slice(i, i + 400).forEach(ref => batch.delete(ref));
            await batch.commit();
        }

        // Release only this UID's username reservation. Rate-limit/security records
        // intentionally survive deletion under Firestore rules.
        if (usernameKey && previousUsernameDoc) await releaseUsernameReservation(uid, currentUser.username);
        await boardRef.delete();
        await storyRef.delete();
        await userRef.delete();
        await authUser.delete();
    } catch (e) {
        // Best-effort restore game records if a later step fails. Firestore/Auth is not
        // a cross-service transaction, so any restoration failure must be surfaced.
        const restoreErrors = [];
        try {
            if (previousUsernameDoc && usernameKey) await fbDb.collection('usernameRegistry').doc(usernameKey).set(previousUsernameDoc);
        } catch (restoreErr) { restoreErrors.push(restoreErr); }
        try {
            if (previousBoardDoc) await fbDb.collection('leaderboard').doc(uid).set(previousBoardDoc);
        } catch (restoreErr) { restoreErrors.push(restoreErr); }
        try {
            if (previousStoryDoc) await fbDb.collection('storyProgress').doc(uid).set(previousStoryDoc);
        } catch (restoreErr) { restoreErrors.push(restoreErr); }
        try {
            if (previousUserDoc) await fbDb.collection('users').doc(uid).set(previousUserDoc);
        } catch (restoreErr) { restoreErrors.push(restoreErr); }

        if (e && e.code === 'auth/requires-recent-login') {
            showToast('⚠️ Firebase hâlâ yeniden giriş istiyor. Hesap verilerini geri yüklemeyi denedim; tekrar giriş yapıp hesabı yeniden sil.');
        } else {
            console.error('[Account Delete] Deletion failed:', e, restoreErrors);
            showToast(restoreErrors.length
                ? '❌ Silme yarıda kaldı ve verilerin geri yüklenmesi tam doğrulanamadı. Hata kaydını kontrol et.'
                : '❌ Hesap silinemedi; kaldırılan oyun verileri geri yüklendi. Tekrar deneyebilirsin.');
        }
        if (deletingEndlessSession === deletingSession) deletingEndlessSession = null;
        return;
    }

    const deletedSaveKey = getEndlessStorageKey(getEndlessSaveScope({ uid, isCloud: true }));
    localStorage.removeItem(deletedSaveKey);
    localStorage.removeItem(deletedSaveKey + '_rejected_backup');
    localStorage.removeItem(deletedSaveKey + '_legacy_migration_backup');
    localStorage.removeItem(deletedSaveKey + '_before_first_cloud_restore');
    localStorage.removeItem(deletedSaveKey + '_before_manual_cloud_restore');
    const deletedStationKey = 'towerEndlessOperationsV1:' + uid;
    localStorage.removeItem(deletedStationKey);
    localStorage.removeItem(deletedStationKey + ':legacy-backup');
    localStorage.removeItem(STORY_ACCOUNT_CACHE_PREFIX + uid);
    // Auth may already have emitted sign-out. Do not reset a different account.
    if (deletingSession === endlessSaveSession) selectEndlessSaveUser(null, { discardPrevious: true });
    if (deletingEndlessSession === deletingSession) deletingEndlessSession = null;
    if (currentUser && currentUser.uid !== uid) return;
    currentUser = null;
    localStorage.removeItem(LOCAL_CURRENT_USER_KEY);
    localStorage.removeItem(STORY_PROGRESS_KEY);
    localStorage.removeItem(STORY_PROGRESS_OWNER_KEY);
    updateAccountHeaderUI();
    refreshLeaderboard(false);
    showToast('🗑️ Hesap, oyun kaydı, hikâye ilerlemesi, kullanıcı adı ve arkadaş istekleri silindi. Bazı güvenlik kayıtları ayrı tutulabilir.');
}

async function logoutAccount() {
    if (isFirebaseReady && fbAuth) {
        try { await fbAuth.signOut(); } catch (e) {
            showToast('❌ Hesaptan çıkılamadı; tekrar dene.');
            return;
        }
        if (fbAuth.currentUser) return;
    }
    selectEndlessSaveUser(null);
    currentUser = null;
    localStorage.removeItem(LOCAL_CURRENT_USER_KEY);
    updateAccountHeaderUI();
    refreshLeaderboard(false);
    showToast('👋 Hesaptan çıkış yapıldı.');
}

function scheduleCloudSave() {
    const session = endlessSaveSession;
    const owner = currentUser;
    if (!isEndlessSessionCurrent(session, owner)) return;
    clearEndlessCloudTimer();
    cloudSaveDebounceTimer = setTimeout(async () => {
        cloudSaveDebounceTimer = null;
        if (!isEndlessSessionCurrent(session, owner)) return;
        await forceCloudPush(true);
    }, 4000);
}

async function forceCloudPush(silent = false) {
    const session = endlessSaveSession;
    const owner = currentUser;
    if (!isEndlessSessionCurrent(session, owner) || !canPersistEndlessState() || typeof game === 'undefined') {
        if (!silent) showToast('⚠️ Önce giriş yapmalısın!');
        return;
    }
    if (session.pushInFlight) return;
    if (owner.isCloud && session.cloudConflict) {
        if (!silent) showToast('⚠️ Bulutta daha yeni bir kayıt var. Yerel kayıt korundu. Buluttan yüklemeden önce ilerlemeni kontrol et.');
        return;
    }
    if (owner.isCloud && !session.cloudReady) {
        await forceCloudPull(true);
        if (!isEndlessSessionCurrent(session, owner)) return;
        if (!session.cloudReady || !canPersistEndlessState()) {
            if (!silent) showToast('⚠️ Mevcut bulut kaydı doğrulanamadı. Yerel kayıt korunuyor.');
            return;
        }
    }
    if (typeof window._isSessionClean === 'function' && !window._isSessionClean()) return;

    if (session.pushInFlight) return;
    session.pushInFlight = true;
    try {
        // Bulut kopyası push anındaki değerlerle imzalansın (kayıttan sonra altın/kristal değişmiş olabilir)
        game._sigVersion = 2;
        if (typeof window._generateSaveSignature === 'function') game._sig = window._generateSaveSignature(game);
        if (isFirebaseReady && fbDb && owner.isCloud) {
            const ref = fbDb.collection('users').doc(owner.uid);
            const data = {
                username: owner.username,
                saveData: JSON.stringify(game),
                highestWave: Math.max(game.highestWave || 1, game.wave || 1),
                updatedAt: Date.now()
            };
            const checkpoint = session.cloudCheckpoint;
            const pullSequence = session.pullSequence;
            await fbDb.runTransaction(async tx => {
                const recorded = await tx.get(ref);
                if (!isEndlessSessionCurrent(session, owner) || session.pullSequence !== pullSequence ||
                    !canPersistEndlessState()) throw new Error('CLOUD_SESSION_CHANGED');
                const savedPayload = recorded.exists ? recorded.data().saveData : null;
                if (savedPayload !== checkpoint) throw new Error('CLOUD_SAVE_CONFLICT');
                tx.set(ref, data, { merge: true });
            });
            if (!isEndlessSessionCurrent(session, owner) || session.pullSequence !== pullSequence) return;
            session.cloudCheckpoint = data.saveData;
        } else if (!owner.isCloud) {
            let accounts = {};
            try { accounts = JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '{}'); } catch (e) {}
            const key = owner.username.toLowerCase();
            if (accounts[key]?.uid !== owner.uid) return;
            accounts[key].savedGame = game;
            accounts[key].updatedAt = Date.now();
            localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
        } else { return; }

        if (!isEndlessSessionCurrent(session, owner)) return;
        await pushScoreToLeaderboard();
        if (!isEndlessSessionCurrent(session, owner)) return;
        if (owner.isCloud) {
            session.lastCloudWriteLabel = `Son Bulut Kaydı: ${new Date().toLocaleTimeString('tr-TR')}`;
            setElText('auth-last-sync', session.lastCloudWriteLabel);
        }
        if (!silent) showToast('☁️ İlerlemen başarıyla buluta kaydedildi!');
    } catch (err) {
        if (err?.message === 'CLOUD_SESSION_CHANGED') return;
        if (err?.message === 'CLOUD_SAVE_CONFLICT') {
            if (isEndlessSessionCurrent(session, owner)) {
                session.cloudConflict = true;
                showToast('⚠️ Başka cihazdaki bulut kaydı değişti. İki kayıt da korundu.');
            }
            return;
        }
        // Keep autosave quiet, but retain diagnostics instead of swallowing Firestore failures.
        console.error('[Cloud Save] Firestore write failed:', err && err.code ? err.code : 'unknown', err);
        if (!silent && isEndlessSessionCurrent(session, owner)) {
            const code = err && err.code ? err.code : 'unknown';
            showToast(`❌ Bulut kaydı başarısız (${code}). Yerel kayıt korunuyor.`);
        }
    } finally {
        session.pushInFlight = false;
    }
}

async function forceCloudPull(silent = false) {
    const session = endlessSaveSession;
    const owner = currentUser;
    if (!isEndlessSessionCurrent(session, owner) || !canPersistEndlessState() || typeof game === 'undefined') return;
    const request = ++session.pullSequence;
    const stillCurrent = () => isEndlessSessionCurrent(session, owner) &&
        request === session.pullSequence && canPersistEndlessState();

    try {
        let cloudGame = null;
        let remoteCheckpoint = null;
        if (isFirebaseReady && fbDb && owner.isCloud) {
            const doc = await fbDb.collection('users').doc(owner.uid).get({ source: 'server' });
            if (!stillCurrent()) return;
            if (doc.exists) {
                const raw = doc.data().saveData;
                if (typeof raw !== 'string') return;
                remoteCheckpoint = raw;
                cloudGame = JSON.parse(raw);
                // Bound and validate the parsed payload before asking the signature routine to traverse it.
                if (!isCompatibleSaveShape(cloudGame)) {
                    if (!silent) showToast('⚠️ Kayıt yapısı bozuk; kayıt yüklenmedi.');
                    return;
                }
                if (!cloudGame._sig || typeof window._verifySaveSignature !== 'function' || !window._verifySaveSignature(cloudGame)) {
                    if (!silent) showToast('🛡️ Bulut kaydının imzası geçersiz; kayıt yüklenmedi.');
                    return;
                }
            }
        } else if (!owner.isCloud) {
            const accounts = JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '{}');
            const acc = accounts[owner.username.toLowerCase()];
            if (acc?.uid === owner.uid && acc.savedGame) cloudGame = acc.savedGame;
        } else { return; }
        if (!stillCurrent()) return;

        if (cloudGame && !isCompatibleSaveShape(cloudGame)) {
            if (!silent) showToast('⚠️ Kayıt yapısı bozuk; kayıt yüklenmedi.');
            return;
        }

        const firstRead = !session.cloudReady;
        if (cloudGame) {
            // On a silent login pull, preserve the higher best-wave progress. When best wave
            // ties, prefer the newer save timestamp so a fresh device can recover same-wave
            // upgrades/currency/inventory instead of silently keeping its default local state.
            if ((!session.localLoaded && firstRead) || shouldApplyCloudSave(cloudGame, game, silent)) {
                // A game may have autosaved while the initial account read was
                // pending. Keep an untouched recovery copy before swapping it.
                if (!silent || (firstRead && !session.localLoaded)) {
                    try {
                        const key = getEndlessStorageKey();
                        const unfinished = localStorage.getItem(key);
                        const backup = key + (silent ? '_before_first_cloud_restore' : '_before_manual_cloud_restore');
                        if (silent) {
                            if (unfinished && !localStorage.getItem(backup)) localStorage.setItem(backup, unfinished);
                        } else {
                            localStorage.setItem(backup, JSON.stringify(game));
                        }
                    } catch (error) {
                        console.warn('[Local Save] Cloud restore recovery copy failed:', error?.name);
                        if (!silent) showToast('⚠️ Mevcut kayıt yedeklenemedi; bulut geri yüklemesi durduruldu.');
                        return;
                    }
                }
                applyParsedGameData(cloudGame);
                refreshEndlessSaveView();
                session.localLoaded = true;
                // Cache the applied save under this UID; don't modify its timestamp
                // or create a cloud echo write just because it was read.
                try { persistEndlessSave(getEndlessStorageKey()); } catch (_) {}
                showToast(`☁️ Bulut kaydı yüklendi! (Dalga ${game.wave})`);
            }
        } else if (!silent) {
            showToast('ℹ️ Bulutta henüz kayıtlı veri bulunamadı.');
        }
        session.cloudCheckpoint = remoteCheckpoint;
        session.cloudConflict = false;
        session.cloudReady = true;
    } catch (err) {
        if (!silent && stillCurrent()) showToast('❌ Buluttan veri çekilemedi.');
    }
}

function shouldApplyCloudSave(cloudGame, localGame, silent) {
    if (!silent) return true;
    const cloudMax = Math.max(cloudGame.highestWave || 1, cloudGame.wave || 1);
    const localMax = Math.max(localGame.highestWave || 1, localGame.wave || 1);
    if (cloudMax > localMax) return true;
    if (cloudMax < localMax) return false;
    return Number(cloudGame.lastSaveTime || 0) > Number(localGame.lastSaveTime || 0);
}

function getCommanderBadge(highestWave = 1, prestiges = 0, bossKills = 0, totalKills = 0) {
    const wave = Math.max(1, Number(highestWave) || 1);
    const prestige = Math.max(0, Number(prestiges) || 0);
    const bosses = Math.max(0, Number(bossKills) || 0);
    const kills = Math.max(0, Number(totalKills) || 0);
    if (wave >= 250 || prestige >= 20) return { id: 'eternal', name: 'Sonsuz Komutan', icon: '♾️', className: 'text-fuchsia-200 bg-fuchsia-500/15 border-fuchsia-400/40' };
    if (wave >= 100 || prestige >= 10) return { id: 'legend', name: 'Efsane', icon: '👑', className: 'text-amber-200 bg-amber-500/15 border-amber-400/40' };
    if (wave >= 50 || prestige >= 5) return { id: 'elite', name: 'Elit Muhafız', icon: '💠', className: 'text-cyan-200 bg-cyan-500/15 border-cyan-400/40' };
    if (wave >= 25 || prestige >= 1) return { id: 'vanguard', name: 'Öncü', icon: '🛡️', className: 'text-emerald-200 bg-emerald-500/15 border-emerald-400/40' };
    if (kills >= 1000) return { id: 'slayer', name: 'İmha Ustası', icon: '🎯', className: 'text-rose-200 bg-rose-500/15 border-rose-400/40' };
    if (bosses >= 1) return { id: 'boss_scout', name: 'Boss Kâşifi', icon: '🐲', className: 'text-violet-200 bg-violet-500/15 border-violet-400/40' };
    return { id: 'rookie', name: 'Yeni Komutan', icon: '⚔️', className: 'text-slate-200 bg-slate-500/15 border-slate-400/30' };
}

const ACHIEVEMENT_GROUPS = {
    all: ['Tümü','All','Alle','Todos'],
    sectors: ['Sektörler','Sectors','Sektoren','Sectores'],
    combat: ['Muharebe','Combat','Kampf','Combate'],
    arsenal: ['Arşiv','Archive','Archiv','Archivo'],
    hangar: ['Hangar','Hangar','Hangar','Hangar'],
    service: ['Görev Kaydı','Service Log','Dienstakte','Registro'],
    story: ['Hikâye','Story','Geschichte','Historia']
};
let achievementCategory = 'all';
function achievementWords(words) {
    const index = ['tr','en','de','es'].indexOf(getGameLanguage());
    return words[index] || words[0];
}
function achievementStat(value) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function getAchievementDefinitions() {
    const stats = game?.stats || {};
    const highestWave = Math.max(Number(game?.highestWave) || 1, Number(game?.wave) || 1);
    const kills = Math.max(0, Number(stats.totalKills) || 0);
    const bosses = Math.max(0, Number(stats.bossKills) || 0);
    const prestiges = Math.max(0, Number(stats.prestiges) || 0);
    const seconds = Math.max(0, Number(stats.playTimeSeconds) || 0);
    const skins = Array.isArray(game?.ownedSkins) ? new Set(game.ownedSkins).size : 1;
    const items = Array.isArray(game?.inventory) ? new Set(game.inventory).size : 0;
    const unlockedCompanions = Object.values(game?.companions || {}).filter(c => c && c.unlocked).length;
    const storyProgress = typeof getStoryProgress === 'function' ? getStoryProgress() : {};
    const legacy = [
        { id: 'wave5', icon: '🌱', name: 'İlk Savunma', desc: '5. dalgaya ulaş', value: highestWave, target: 5, done: highestWave >= 5 },
        { id: 'wave25', icon: '🛡️', name: 'Öncü Komutan', desc: '25. dalgaya ulaş', value: highestWave, target: 25, done: highestWave >= 25 },
        { id: 'wave50', icon: '💠', name: 'Elit Muhafız', desc: '50. dalgaya ulaş', value: highestWave, target: 50, done: highestWave >= 50 },
        { id: 'wave100', icon: '👑', name: 'Dalga Efsanesi', desc: '100. dalgaya ulaş', value: highestWave, target: 100, done: highestWave >= 100 },
        { id: 'kills100', icon: '🎯', name: 'İlk Yüz', desc: '100 düşman imha et', value: kills, target: 100, done: kills >= 100 },
        { id: 'kills1000', icon: '💥', name: 'Temizleyici', desc: '1.000 düşman imha et', value: kills, target: 1000, done: kills >= 1000 },
        { id: 'boss1', icon: '🐲', name: 'İlk Boss', desc: 'İlk bossunu yen', value: bosses, target: 1, done: bosses >= 1 },
        { id: 'boss10', icon: '🐉', name: 'Boss Avcısı', desc: '10 boss yen', value: bosses, target: 10, done: bosses >= 10 },
        { id: 'prestige1', icon: '🔥', name: 'Yeniden Doğuş', desc: 'İlk prestijini yap', value: prestiges, target: 1, done: prestiges >= 1 },
        { id: 'skins5', icon: '🎨', name: 'Koleksiyoncu', desc: '5 kule görünümü topla', value: skins, target: 5, done: skins >= 5 },
        { id: 'companions3', icon: '🛰️', name: 'Filo Komutanı', desc: '3 yoldaşın kilidini aç', value: unlockedCompanions, target: 3, done: unlockedCompanions >= 3 },
        { id: 'play10h', icon: '⏱️', name: 'Kıdemli Savunmacı', desc: '10 saat oyna', value: seconds, target: 36000, done: seconds >= 36000, format: v => `${(v / 3600).toFixed(1)} sa` },
        { id: 'items10', icon: '💎', name: 'Emanetçi', desc: '10 farklı eşya biriktir', value: items, target: 10, done: items >= 10 },
        { id: 'wave150', icon: '🌌', name: 'Boşluğun Sınırında', desc: '150. dalgaya ulaş', value: highestWave, target: 150, done: highestWave >= 150 },
        { id: 'wave250', icon: '🪐', name: 'Yıldızlararası Efsane', desc: '250. dalgaya ulaş', value: highestWave, target: 250, done: highestWave >= 250 },
        { id: 'kills10000', icon: '☄️', name: 'Sonsuz Temizlik', desc: '10.000 düşman imha et', value: kills, target: 10000, done: kills >= 10000 },
        { id: 'boss50', icon: '👁️', name: 'Bossların Kâbusu', desc: '50 boss yen', value: bosses, target: 50, done: bosses >= 50 },
        { id: 'prestige10', icon: '♾️', name: 'Döngü Ustası', desc: '10 prestij yap', value: prestiges, target: 10, done: prestiges >= 10 },
        { id: 'play24h', icon: '🕰️', name: 'Nöbeti Bırakmayan', desc: 'Toplam 24 saat oyna', value: seconds, target: 86400, done: seconds >= 86400, format: v => (v / 3600).toFixed(1) + ' sa' },
        { id: 'skins20', icon: '🌈', name: 'Hangar Küratörü', desc: '20 kule görünümü topla', value: skins, target: 20, done: skins >= 20 },
        { id: 'companions5', icon: '🚀', name: 'Yoldaş Filosu', desc: '5 yoldaşın kilidini aç', value: unlockedCompanions, target: 5, done: unlockedCompanions >= 5 },
        { id: 'items25', icon: '🏺', name: 'Kayıp Emanetler', desc: '25 farklı eşya biriktir', value: items, target: 25, done: items >= 25 },
        { id: 'v12-wave75', icon: '🪖', name: 'Kuşatma Uzmanı', desc: '75. dalgaya ulaş', value: highestWave, target: 75, done: highestWave >= 75 },
        { id: 'v12-boss25', icon: '⚙️', name: 'Boss Analisti', desc: '25 boss yen', value: bosses, target: 25, done: bosses >= 25 },
        { id: 'v12-kills2500', icon: '⚡', name: 'Sinyal Muhafızı', desc: '2.500 düşman imha et', value: kills, target: 2500, done: kills >= 2500 },
        { id: 'v12-story19', icon: '📡', name: 'Echo Haritacısı', desc: 'Hikâye Görev 19: İmkânsız Yörüngeyi tamamla', value: storyProgress.mission19Complete ? 1 : 0, target: 1, done: storyProgress.mission19Complete === true },
        { id: 'v12-story27', icon: '🌠', name: 'Kayıp Sinyalin Tanığı', desc: 'Hikâye Görev 27: finali tamamla', value: storyProgress.mission27Complete ? 1 : 0, target: 1, done: storyProgress.mission27Complete === true }
    ];
    const meta = window.MetaRuntime?.getState?.() || {};
    const equipment = Object.values(meta.archive?.equipment || {}).filter(item => achievementStat(item?.level) > 0);
    const protocols = Object.values(meta.archive?.skills || {}).filter(item => achievementStat(item?.level) > 0);
    const maxGear = Math.max(0, ...equipment.map(item => achievementStat(item.level)));
    const starLevel = Math.max(0, ...Object.values(game?.companions || {}).map(c => c?.unlocked ? achievementStat(c.level) : 0));
    const sectorsCleared = Math.max(achievementStat(meta.offline?.cleared), achievementStat(meta.legacy?.cleared), achievementStat(window.MetaRuntime?.getLegacy?.()?.cleared));
    // Theme unlocks by wave are available without Premium or consumptive choices.
    const exploredThemes = typeof THEME_DEFS === 'undefined' ? 0 :
        Object.values(THEME_DEFS).filter(theme => !theme.passOnly && highestWave >= theme.reqWave).length;
    const newer = [
        ['sector1','sectors','◈',sectorsCleared,1,['Kör Kum Geçidi','Across Blind Sand','Durch den Blindsand','Cruce de Arena Ciega'],['Bir Sonsuz Mod sektörünü tamamla','Clear one Endless sector','Schließe einen Endlossektor ab','Completa un sector del modo Infinito']],
        ['sector5','sectors','◈',sectorsCleared,5,['Beş Hattın Ötesinde','Beyond Five Lines','Hinter fünf Linien','Tras cinco líneas'],['Sonsuz Modda 5 sektör tamamla','Clear 5 Endless sectors','Schließe 5 Endlossektoren ab','Completa 5 sectores del modo Infinito']],
        ['boss100','combat','◇',bosses,100,['Son Söz','The Last Word','Das letzte Wort','La última palabra'],['100 boss yen','Defeat 100 bosses','Besiege 100 Bosse','Derrota a 100 jefes']],
        ['archive-first','arsenal','▣',equipment.length,1,['İlk Parça','First Find','Erster Fund','Primer hallazgo'],['Arşiv’de ilk ekipmanını edin','Acquire your first Archive equipment','Erwirb deine erste Archivausrüstung','Consigue tu primer equipo del Archivo']],
        ['archive-fifteen','arsenal','▣',equipment.length,15,['Tezgâh Dolusu','A Full Workbench','Eine volle Werkbank','Banco de trabajo lleno'],['Arşiv’de 15 farklı ekipman topla','Collect 15 different Archive items','Sammle 15 verschiedene Archivobjekte','Reúne 15 equipos distintos del Archivo']],
        ['gear-level2','arsenal','▣',maxGear,2,['Usta İşi','Craftsman’s Mark','Handwerksarbeit','Trabajo de maestro'],['Bir Arşiv ekipmanını 2. seviyeye çıkar','Reach level 2 on any Archive equipment','Verbessere ein Archivobjekt auf Stufe 2','Sube un equipo del Archivo al nivel 2']],
        ['protocol-three','arsenal','▣',protocols.length,3,['Üç Frekans','Three Frequencies','Drei Frequenzen','Tres frecuencias'],['Arşiv’de 3 farklı protokol edin','Acquire 3 different Archive protocols','Erwirb 3 verschiedene Archivprotokolle','Consigue 3 protocolos distintos del Archivo']],
        ['companion-three-stars','hangar','✦',starLevel,3,['Usta Kanat','Ace Wing','Meisterflügel','Ala experta'],['Bir yoldaşı 3 yıldıza yükselt','Upgrade a companion to 3 stars','Verbessere einen Begleiter auf 3 Sterne','Mejora un compañero a 3 estrellas']],
        ['theme-four','hangar','✦',exploredThemes,4,['Dört Ufuk','Four Horizons','Vier Horizonte','Cuatro horizontes'],['Dalgalarla açılan 4 temaya eriş','Unlock 4 wave-based themes','Schalte 4 wellenbasierte Themen frei','Desbloquea 4 temas de oleadas']],
        ['supply-ten','service','⌁',achievementStat(meta.streak?.totalDays),10,['Düzenli İkmal','Steady Supply','Steter Nachschub','Suministro constante'],['Günlük ikmali 10 farklı günde al','Claim daily supplies on 10 different days','Hole an 10 verschiedenen Tagen Tagesnachschub','Recoge suministros diarios 10 días distintos']]
    ].map(([id,category,icon,value,target,name,desc])=>({id,category,icon,value,target,done:value>=target,name:achievementWords(name),desc:achievementWords(desc)}));
    return [...legacy.map(item=>{
        const id = item.id.replace(/^v12-/,'');
        const category = id.startsWith('wave') ? 'sectors' : /^(kills|boss)/.test(id) ? 'combat' :
            id.startsWith('items') ? 'arsenal' : /^(skins|companions)/.test(id) ? 'hangar' :
            id.startsWith('story') ? 'story' : 'service';
        return {...item, category, name:localizeGameContent(item.name), desc:localizeGameContent(item.desc)};
    }), ...newer];
}

const COMMANDER_TITLES = [
    { id: 'rookie', name: 'Yeni Komutan', en: 'Rookie Commander', icon: '⚔️', unlock: () => true },
    { id: 'wavebreaker', name: 'Dalga Kıran', en: 'Wavebreaker', icon: '🌊', unlock: () => Math.max(Number(game?.highestWave) || 1, Number(game?.wave) || 1) >= 50 },
    { id: 'bossbane', name: 'Bossların Kâbusu', en: 'Bane of Bosses', icon: '🐉', unlock: () => (Number(game?.stats?.bossKills) || 0) >= 50 },
    { id: 'voidveteran', name: 'Boşluk Gazisi', en: 'Void Veteran', icon: '🌌', unlock: () => Math.max(Number(game?.highestWave) || 1, Number(game?.wave) || 1) >= 150 },
    { id: 'loopmaster', name: 'Döngü Ustası', en: 'Loop Master', icon: '♾️', unlock: () => (Number(game?.stats?.prestiges) || 0) >= 10 },
    { id: 'starlegend', name: 'Yıldızlararası Efsane', en: 'Interstellar Legend', icon: '🪐', unlock: () => Math.max(Number(game?.highestWave) || 1, Number(game?.wave) || 1) >= 250 },
    { id: 'collector', name: 'Hangar Küratörü', en: 'Hangar Curator', icon: '🌈', unlock: () => (Array.isArray(game?.ownedSkins) ? new Set(game.ownedSkins).size : 1) >= 20 },
    { id: 'nightwatch', name: 'Son Nöbetçi', en: 'The Last Watch', icon: '🕰️', unlock: () => (Number(game?.stats?.playTimeSeconds) || 0) >= 86400 },
    { id: 'v12-analyst', name: 'Boss Analisti', en: 'Boss Analyst', icon: '⚙️', unlock: () => (Number(game?.stats?.bossKills) || 0) >= 25 },
    { id: 'v12-cartographer', name: 'Echo Haritacısı', en: 'Echo Cartographer', icon: '📡', unlock: () => typeof getStoryProgress === 'function' && getStoryProgress().mission19Complete === true },
    { id: 'v12-witness', name: 'Kayıp Sinyalin Tanığı', en: 'Witness of the Lost Signal', icon: '🌠', unlock: () => typeof getStoryProgress === 'function' && getStoryProgress().mission27Complete === true }
];
function setCommanderTitle(titleId) {
    const title = COMMANDER_TITLES.find(t => t.id === titleId && t.unlock());
    if (!title) { showToast(getGameLanguage() === 'en' ? 'This title is still locked.' : 'Bu unvan henüz kilitli.'); renderAchievementsModal(); return; }
    if (!game.settings) game.settings = {};
    game.settings.commanderTitle = title.id;
    if (typeof saveGame === 'function') saveGame(true);
    renderAchievementsModal();
    showToast(getGameLanguage() === 'en' ? 'Title equipped: ' + title.en : 'Unvan kuşanıldı: ' + title.name);
}
let achievementOpener = null;
function openAchievementsModal() {
    const modal = document.getElementById('achievements-modal');
    if (!modal) return;
    if (modal.classList.contains('hidden')) {
        const active = document.activeElement;
        achievementOpener = active?.matches('button') ? active : document.querySelector('[onclick="openAchievementsModal()"]');
    }
    renderAchievementsModal();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    modal.querySelector('[data-achievements-close]')?.focus({preventScroll:true});
}
function closeAchievementsModal() {
    const modal = document.getElementById('achievements-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (achievementOpener?.isConnected) achievementOpener.focus({preventScroll:true});
    achievementOpener = null;
}
function handleAchievementsKeys(event) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeAchievementsModal(); }
    if (event.key !== 'Tab') return;
    const buttons = [...event.currentTarget.querySelectorAll('button:not(:disabled),select,summary')].filter(node=>node.getClientRects().length>0);
    const active = document.activeElement;
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey ? active===first : active===last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
    }
}
function renderAchievementCollection(achievements) {
    const categories = document.getElementById('achievement-categories');
    const list = document.getElementById('achievements-list');
    if (!categories || !list) return;
    const build = (tag, value, className) => {
        const node = document.createElement(tag);
        if (value !== undefined) node.textContent = value;
        if (className) node.className = className;
        return node;
    };
    const paths = {
        sectors: 'M2 3h5v5H2zm9 0h5v5h-5zM2 12h5v5H2zm9 0h5v5h-5z',
        combat: 'M9 2v15M2 9h15M5 5h8v8H5z',
        arsenal: 'M2 6h14v10H2zM4 3h10l2 3M2 6l2-3m3 7h4',
        hangar: 'M2 9l7-6 7 6-7 6zm3 1 4-3 4 3',
        service: 'M4 2h11v15H4zM6 6h7M6 9h7M6 12h4',
        story: 'M9 3v13M9 5C6 3 4 3 2 4v10c2-1 4-1 7 1 3-2 5-2 7-1V4c-2-1-4-1-7 1z'
    };
    const stamp = (key, className) => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('class',className);
        svg.setAttribute('viewBox','0 0 18 18');
        svg.setAttribute('aria-hidden','true');
        const outline = document.createElementNS('http://www.w3.org/2000/svg','path');
        outline.setAttribute('d',paths[key] || 'M5 9l3 3 6-7');
        svg.append(outline);
        return svg;
    };
    const groupItems = key => key === 'all' ? achievements : achievements.filter(item=>item.category===key);
    categories.setAttribute('aria-label',achievementWords(['Başarım temaları','Achievement categories','Erfolgskategorien','Categorías de logros']));
    categories.replaceChildren(...Object.entries(ACHIEVEMENT_GROUPS).map(([key,label])=>{
        const group = groupItems(key);
        const button = build('button',achievementWords(label));
        button.type = 'button';
        button.dataset.achievementCategory = key;
        button.setAttribute('aria-pressed',String(achievementCategory===key));
        button.setAttribute('aria-controls','achievements-list');
        button.append(build('small',group.filter(item=>item.done).length+'/'+group.length));
        button.addEventListener('click',()=>{
            if (achievementCategory === key) return;
            achievementCategory = key;
            renderAchievementCollection(achievements);
            categories.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
        });
        return button;
    }));
    const progressLabel = achievementWords(['İlerleme','Progress','Fortschritt','Progreso']);
    const doneLabel = achievementWords(['Tamamlandı','Complete','Abgeschlossen','Completado']);
    const number = new Intl.NumberFormat(getGameLanguage(), {maximumFractionDigits:1});
    list.replaceChildren(...Object.keys(ACHIEVEMENT_GROUPS).slice(1).filter(key=>achievementCategory==='all'||achievementCategory===key).map(key=>{
        const items = groupItems(key);
        const completed = items.filter(item=>item.done).length;
        const group = build('section',undefined,'achievement-group');
        const heading = build('div',undefined,'achievement-group-heading');
        const label = build('h4',achievementWords(ACHIEVEMENT_GROUPS[key]));
        label.id = 'achievement-group-'+key;
        group.setAttribute('aria-labelledby',label.id);
        const groupMeter = build('progress');
        groupMeter.max = items.length || 1;
        groupMeter.value = completed;
        groupMeter.setAttribute('aria-label',label.textContent+' · '+progressLabel);
        heading.append(stamp(key,'achievement-category-mark'),label,groupMeter,build('small',number.format(completed)+' / '+number.format(items.length)));
        const cards = build('div',undefined,'achievement-cards');
        for (const a of items) {
            const current = Math.min(a.target,achievementStat(a.value));
            const card = build('article',undefined,'achievement-card');
            card.dataset.achievementId = a.id;
            card.dataset.earned = String(a.done);
            card.dataset.started = String(current>0);
            const icon = build('span',undefined,'achievement-icon');
            icon.append(stamp(a.done ? 'done' : key,'achievement-card-mark'));
            icon.setAttribute('aria-hidden','true');
            const copy = build('div',undefined,'achievement-card-copy');
            const title = build('h5',a.name);
            copy.append(title,build('p',a.desc));
            const meter = build('progress');
            meter.max = a.target;
            meter.value = current;
            meter.setAttribute('aria-label',a.name+' · '+progressLabel);
            const format = v => a.format ? number.format(v/3600)+' '+achievementWords(['sa','h','Std.','h']) : number.format(v);
            const note = build('div',undefined,'achievement-card-progress');
            note.append(build('span',format(current)+' / '+format(a.target)));
            if (a.done) note.append(build('strong','✓ '+doneLabel));
            copy.append(meter,note);
            card.append(icon,copy);
            cards.append(card);
        }
        group.append(heading,cards);
        return group;
    }));
}

function renderAchievementsModal() {
    if (typeof game === 'undefined') return;
    const stats = game.stats || {};
    const highWave = Math.max(Number(game.highestWave) || 1, Number(game.wave) || 1);
    const badge = getCommanderBadge(highWave, stats.prestiges, stats.bossKills, stats.totalKills);
    const minutes = Math.floor(Math.max(0, Number(stats.playTimeSeconds) || 0) / 60);
    const ownedSkins = Array.isArray(game.ownedSkins) ? new Set(game.ownedSkins).size : 1;
    const ownedItems = Array.isArray(game.inventory) ? new Set(game.inventory).size : 0;
    const achievements = getAchievementDefinitions();
    const unlocked = achievements.filter(a => a.done).length;
    const progressEl = document.getElementById('achievement-progress');
    if (progressEl) progressEl.textContent = unlocked + ' / ' + achievements.length + ' ' + achievementWords(['tamamlandı','complete','abgeschlossen','completados']);
    const close = document.querySelector('#achievements-modal [data-achievements-close]');
    if (close) close.setAttribute('aria-label',achievementWords(['Başarımları kapat','Close achievements','Erfolge schließen','Cerrar logros']));
    const profileSummary = document.querySelector('#achievements-modal .achievement-profile summary');
    if (profileSummary) profileSummary.textContent = achievementWords(['Komutan profili ve istatistikler','Commander profile and statistics','Kommandantenprofil und Statistik','Perfil y estadísticas del comandante']);
    const badgeEl = document.getElementById('profile-badge');
    if (badgeEl) {
        badgeEl.className = `inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold ${badge.className}`;
        badgeEl.innerHTML = `<span class="text-xl">${badge.icon}</span><span>${badge.name}</span>`;
    }
    const titleSelect = document.getElementById('commander-title-select');
    const titleHint = document.getElementById('commander-title-hint');
    const unlockedTitles = COMMANDER_TITLES.filter(t => t.unlock());
    const currentTitle = unlockedTitles.find(t => t.id === game?.settings?.commanderTitle) || COMMANDER_TITLES[0];
    if (titleSelect) {
        titleSelect.innerHTML = COMMANDER_TITLES.map(t => {
            const available = t.unlock();
            const label = getGameLanguage() === 'en' ? t.en : t.name;
            return '<option value="' + t.id + '" ' + (available ? '' : 'disabled ') + (t.id === currentTitle.id ? 'selected' : '') + '>' + t.icon + ' ' + label + (available ? '' : (getGameLanguage() === 'en' ? ' · LOCKED' : ' · KİLİTLİ')) + '</option>';
        }).join('');
        titleSelect.value = currentTitle.id;
    }
    if (titleHint) titleHint.textContent = getGameLanguage() === 'en' ? unlockedTitles.length + ' / ' + COMMANDER_TITLES.length + ' titles unlocked.' : unlockedTitles.length + ' / ' + COMMANDER_TITLES.length + ' unvan açık.';
    const equippedTitleEl = document.getElementById('profile-title-equipped');
    if (equippedTitleEl) equippedTitleEl.textContent = currentTitle.icon + ' ' + (getGameLanguage() === 'en' ? currentTitle.en : currentTitle.name) + (getGameLanguage() === 'en' ? ' · EQUIPPED' : ' · KUŞANILDI');
    const values = {
        'profile-stat-wave': formatNumber(highWave),
        'profile-stat-kills': formatNumber(stats.totalKills || 0),
        'profile-stat-bosses': formatNumber(stats.bossKills || 0),
        'profile-stat-prestige': formatNumber(stats.prestiges || 0),
        'profile-stat-time': minutes >= 60 ? `${Math.floor(minutes / 60)} sa ${minutes % 60} dk` : `${minutes} dk`,
        'profile-stat-skins': formatNumber(ownedSkins),
        'profile-stat-items': formatNumber(ownedItems),
        'profile-stat-gold': formatNumber(game.gold || 0)
    };
    Object.entries(values).forEach(([id, value]) => setElText(id, value));
    renderAchievementCollection(achievements);
}


const DAILY_MISSION_KEY = 'CoreTowerDefense_DailyMissions_v1';
let seasonMusicContext = null;
let seasonMusicOn = false;
let seasonMusicNodes = [];

function getLocalDayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function readDailyMissionState() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DAILY_MISSION_KEY) || 'null'); } catch (e) {}
    const today = getLocalDayKey();
    if (!saved || saved.date !== today || !saved.baseline) {
        saved = {
            date: today,
            baseline: {
                kills: Math.max(0, Number(game?.stats?.totalKills) || 0),
                bosses: Math.max(0, Number(game?.stats?.bossKills) || 0),
                playTime: Math.max(0, Number(game?.stats?.playTimeSeconds) || 0),
                wave: Math.max(1, Number(game?.wave) || 1)
            },
            claimed: []
        };
        try { localStorage.setItem(DAILY_MISSION_KEY, JSON.stringify(saved)); } catch (e) {}
    }
    if (!Array.isArray(saved.claimed)) saved.claimed = [];
    return saved;
}

function getDailyMissionDefinitions(state = readDailyMissionState()) {
    const stats = game?.stats || {};
    const kills = Math.max(0, Number(stats.totalKills) || 0) - state.baseline.kills;
    const bosses = Math.max(0, Number(stats.bossKills) || 0) - state.baseline.bosses;
    const playTime = Math.max(0, Number(stats.playTimeSeconds) || 0) - state.baseline.playTime;
    const waveDelta = Math.max(0, (Number(game?.wave) || 1) - state.baseline.wave);
    return [
        { id: 'daily-kills', icon: '🎯', title: 'Tehdit Temizliği', desc: 'Bugün 50 düşman imha et', progress: Math.min(50, kills), target: 50, rewardGold: 250, rewardCrystals: 4 },
        { id: 'daily-boss', icon: '🐉', title: 'Boss Avı', desc: 'Bugün 1 boss yen', progress: Math.min(1, bosses), target: 1, rewardGold: 200, rewardCrystals: 8 },
        { id: 'daily-time', icon: '⏱️', title: 'Nöbet Mesaisi', desc: 'Bugün 10 dakika savaş alanında kal', progress: Math.min(600, playTime), target: 600, rewardGold: 300, rewardCrystals: 5, format: v => `${Math.floor(v / 60)} ${getGameLanguage() === 'tr' ? 'dk' : 'min'}` },
        { id: 'daily-waves', icon: '🌊', title: 'Dalga Dalgaya', desc: 'Bugün 5 dalga ilerle', progress: Math.min(5, waveDelta), target: 5, rewardGold: 350, rewardCrystals: 6 }
    ];
}

let dailyMissionsTrigger = null;
let dailyMissionPeriod = 'daily';

function openDailyMissionsModal() {
    const modal = document.getElementById('daily-missions-modal');
    if (!modal || !modal.classList.contains('hidden')) return;
    dailyMissionsTrigger = document.activeElement;
    dailyMissionPeriod = 'daily';
    renderDailyMissions();
    const action = document.getElementById('daily-missions-close-action');
    const receipt = document.getElementById('daily-missions-receipt');
    if (receipt) receipt.textContent = '';
    if (action) action.textContent = dailyMissionWords()[dailyMissionsOpenedFromMainMenu ? 7 : 8];
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    // Modal entry/exit uses the native focus trap; manual focus on CSS-only
    // dialogs is unreliable in Safari touch and keyboard configurations.
    if (!modal.open && typeof modal.showModal === 'function') modal.showModal();
    else document.getElementById('daily-missions-close-icon')?.focus({preventScroll:true});
    modal.oncancel = event => { event.preventDefault(); closeDailyMissionsModal(); };
}

function closeDailyMissionsModal() {
    const modal = document.getElementById('daily-missions-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    if (modal.open && typeof modal.close === 'function') modal.close();
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (dailyMissionsOpenedFromMainMenu) {
        dailyMissionsOpenedFromMainMenu = false;
        if (typeof isPaused !== 'undefined') isPaused = true;
        const menu = document.getElementById('mode-main-menu');
        if (menu) menu.classList.remove('menu-hidden');
        document.getElementById('mode-menu-daily-missions')?.focus({ preventScroll: true });
    } else {
        dailyMissionsTrigger?.focus({ preventScroll: true });
    }
    dailyMissionsTrigger = null;
}

const DAILY_BOARD_COPY = {
    tr: ['İSTASYON EMİRLERİ','Günlük Görevler','Yerel gün değiştiğinde yenilenir','Alınan ödül','Alındı','Ödülü al','Sürüyor','ANA MENÜYE DÖN','SAVAŞA DÖN','Altın','Kristal',
        ['Tehdit Temizliği','50 düşman imha et','Boss Avı','1 boss yen','Nöbet Mesaisi','10 dakika savaş alanında kal','Dalga Dalgaya','5 dalga ilerle']],
    en: ['STATION ORDERS','Daily Missions','Resets at local midnight','Rewards claimed','Claimed','Claim reward','In progress','BACK TO MENU','BACK TO BATTLE','Gold','Crystal',
        ['Threat Sweep','Defeat 50 enemies','Boss Hunt','Defeat 1 boss','Watch Duty','Fight for 10 minutes','Wave Rider','Advance 5 waves']],
    de: ['STATIONSBEFEHLE','Tagesmissionen','Reset um Mitternacht (Ortszeit)','Belohnungen erhalten','Erhalten','Abholen','Läuft','ZUM HAUPTMENÜ','ZUR SCHLACHT','Gold','Kristall',
        ['Gefahrenabwehr','Besiege 50 Gegner','Bossjagd','Besiege 1 Boss','Wachdienst','Kämpfe 10 Minuten','Wellenreiter','Schaffe 5 Wellen']],
    es: ['ÓRDENES DE LA ESTACIÓN','Misiones diarias','Se renueva a medianoche local','Recompensas recibidas','Recibida','Recoger','En curso','VOLVER AL MENÚ','VOLVER A LA BATALLA','Oro','Cristal',
        ['Zona despejada','Derrota a 50 enemigos','Caza del jefe','Derrota a 1 jefe','Turno de guardia','Lucha durante 10 minutos','Entre oleadas','Avanza 5 oleadas']]
};
function dailyMissionWords() {
    return DAILY_BOARD_COPY[getGameLanguage()] || DAILY_BOARD_COPY.tr;
}
const MISSION_PERIOD_COPY = {
    tr:{tabs:['Günlük','Haftalık','Gelişim'],title:'Görevler',go:'Git',claim:'Al',claimed:'Alındı',locked:'Alınamıyor',
        battle:'Savaş görevleri',ops:'Sezon görevleri',daily:'Savaş görevleri 00.00’da, sezon görevleri 04.00’te yenilenir.',weekly:'Pazartesi 04.00’te yenilenir.',career:'İlerlemen sıfırlanmaz.',xp:'Sezon XP',labels:['3 dalga tamamla','1 boss yen','1 sektör tamamla','20 dalga tamamla','3 farklı sektör tamamla']},
    en:{tabs:['Daily','Weekly','Career'],title:'Missions',go:'Go',claim:'Claim',claimed:'Claimed',locked:'Unavailable',
        battle:'Battle missions',ops:'Season missions',daily:'Battle missions reset at midnight; season missions at 04:00.',weekly:'Resets Monday at 04:00.',career:'Progress does not reset.',xp:'Season XP',labels:['Clear 3 waves','Defeat 1 boss','Clear 1 sector','Clear 20 waves','Clear 3 different sectors']},
    de:{tabs:['Täglich','Wöchentlich','Karriere'],title:'Missionen',go:'Los',claim:'Abholen',claimed:'Erhalten',locked:'Nicht verfügbar',
        battle:'Kampfmissionen',ops:'Saisonmissionen',daily:'Kampfmissionen: 00:00. Saisonmissionen: 04:00.',weekly:'Reset Montag um 04:00 Uhr.',career:'Der Fortschritt bleibt erhalten.',xp:'Saison-EP',labels:['3 Wellen schaffen','1 Boss besiegen','1 Sektor abschließen','20 Wellen schaffen','3 verschiedene Sektoren abschließen']},
    es:{tabs:['Diarias','Semanales','Progreso'],title:'Misiones',go:'Ir',claim:'Recoger',claimed:'Recibida',locked:'No disponible',
        battle:'Misiones de combate',ops:'Misiones de temporada',daily:'Combate: 00:00. Temporada: 04:00.',weekly:'Se renueva el lunes a las 04:00.',career:'El progreso se conserva.',xp:'EXP de temporada',labels:['Supera 3 oleadas','Derrota a 1 jefe','Completa 1 sector','Supera 20 oleadas','Completa 3 sectores distintos']}
};

function switchDailyMissionPeriod(period) {
    if (!['daily','weekly','career'].includes(period)) return;
    dailyMissionPeriod = period;
    renderDailyMissions();
    const list = document.getElementById('daily-missions-list');
    if (list) list.scrollTop = 0;
    setElText('daily-missions-receipt','');
}

function goToMissionBattle() {
    const fromMenu = dailyMissionsOpenedFromMainMenu || !document.getElementById('mode-main-menu')?.classList.contains('menu-hidden');
    closeDailyMissionsModal();
    if (fromMenu && !window.GameModeRuntime?.isStoryActive()) enterGameMode('endless');
}

function claimMissionBoardOperation(period, stat) {
    const result = window.EndlessOperations?.claimTask(period,stat);
    renderDailyMissions();
    const words = MISSION_PERIOD_COPY[getGameLanguage()] || MISSION_PERIOD_COPY.tr;
    if (result?.ok) setElText('daily-missions-receipt','+ '+result.xp+' '+words.xp);
    else setElText('daily-missions-receipt',words.locked);
    document.querySelector('#daily-missions-modal [data-daily-period][aria-pressed="true"]')?.focus({preventScroll:true});
}

function renderDailyMissions() {
    if (typeof game === 'undefined') return;
    const state = readDailyMissionState();
    const missions = dailyMissionPeriod === 'daily' ? getDailyMissionDefinitions(state) : [];
    const words = MISSION_PERIOD_COPY[getGameLanguage()] || MISSION_PERIOD_COPY.tr;
    const [, , , , , , , , , gold, crystal, labels] = dailyMissionWords();
    const operations = (window.EndlessOperations?.taskRows() || []).map((row,index) => ({...row,title:words.labels[index]}))
        .filter(row => row.period === dailyMissionPeriod);
    const claimedCount = missions.filter(m => state.claimed.includes(m.id)).length + operations.filter(m => m.status==='claimed').length;
    const total = missions.length+operations.length;
    const battleReady=missions.filter(m=>!state.claimed.includes(m.id)&&m.progress>=m.target).length;
    const readyCount=battleReady+operations.filter(m=>m.status==='ready').length;
    const rewardReady=({tr:'Alınabilir ödül',en:'Rewards ready',de:'Belohnungen verfügbar',es:'Recompensas listas'})[getGameLanguage()]||'Rewards ready';
    const readyLine=document.getElementById('daily-missions-ready');
    if(readyLine){readyLine.hidden=readyCount===0;readyLine.textContent=readyCount+' · '+rewardReady;}
    const stateRank={ready:0,open:1,locked:2,claimed:3};
    const byState=(a,b)=>(stateRank[a.status]??1)-(stateRank[b.status]??1);
    setElText('daily-missions-kicker', '');
    setElText('daily-missions-title', words.title);
    const resetHour = String(window.MetaConfig?.daily.resetHour ?? 4).padStart(2,'0');
    setElText('daily-missions-date', words[dailyMissionPeriod].replace(/04(?=[.:]00)/g,resetHour));
    setElText('daily-missions-progress', claimedCount+' / '+total+' · '+words.claimed);
    document.querySelectorAll('#daily-missions-modal [data-daily-period]').forEach((b,i) => {
        b.textContent = words.tabs[i];
        b.setAttribute('aria-pressed', String(b.dataset.dailyPeriod === dailyMissionPeriod));
    });
    const meter = document.getElementById('daily-missions-count');
    if (meter) { meter.max = total || 1; meter.value = claimedCount; }
    const list = document.getElementById('daily-missions-list');
    if (!list) return;
    const icons = ['range','damage','signal','shield'];
    function taskRow({id,icon,title,note,value,target,amount,reward,status,claim,operation=false}) {
        const personal = operation ? 'data-ops-mission' : 'data-mission';
        const action = status==='claimed' ? `<span class="daily-ops-state">${words.claimed}</span>` :
            status==='locked' ? `<span class="daily-ops-state">${words.locked}</span>` :
            status==='ready' ? claim :
            `<button class="daily-ops-go" type="button" aria-label="${words.go}: ${title}" onclick="goToMissionBattle()">${words.go}</button>`;
        return `<article class="daily-ops-card" ${personal}="${id}" data-state="${status}">
            <span class="daily-ops-icon" aria-hidden="true">${window.StationArt?.svg(icon)||''}</span>
            <div class="daily-ops-objective"><h3>${title}</h3>${note?`<p>${note}</p>`:''}</div>
            <span class="daily-ops-amount">${amount}</span>
            <progress class="daily-ops-track" value="${value}" max="${target}" aria-label="${title}"></progress>
            <div class="daily-ops-payout">${reward}</div>
            <div class="daily-ops-step">${action}</div>
        </article>`;
    }
    const battle = missions.map((m,index) => {
        const value = Math.max(0,Number(m.progress)||0);
        const current = m.format ? m.format(value) : formatNumber(value);
        const target = m.format ? m.format(m.target) : formatNumber(m.target);
        const status = state.claimed.includes(m.id) ? 'claimed' : value >= m.target ? 'ready' : 'open';
        return {status,html:taskRow({id:m.id,icon:icons[index],title:labels[index*2+1],note:'',value,target:m.target,amount:current+' / '+target,
            reward:`<span>+${formatNumber(m.rewardGold)} ${gold}</span><span>+${m.rewardCrystals} ${crystal}</span>`,status,
            claim:`<button type="button" data-daily-claim="${m.id}" onclick="claimDailyMission('${m.id}')">${words.claim}</button>`})};
    }).sort(byState).map(row=>row.html);
    const xp = operations.slice().sort(byState).map(m => taskRow({id:m.period+':'+m.stat,operation:true,icon:m.stat==='bosses'?'damage':m.stat==='sectors'?'signal':'range',
        title:m.title,note:'',value:m.count,target:m.target,amount:m.count+' / '+m.target,reward:`<span>+${m.xp} ${words.xp}</span>`,status:m.status,
        claim:`<button type="button" data-ops-claim="${m.period}:${m.stat}" onclick="claimMissionBoardOperation('${m.period}','${m.stat}')">${words.claim}</button>`}));
    const group = (title,items) => items.length
        ? `<section class="daily-ops-group"><h3><span>${title}</span><small>${items.length}</small></h3>${items.join('')}</section>`
        : '';
    list.innerHTML = group(words.battle,battle)+group(words.ops,xp);

}

function claimDailyMission(missionId) {
    const state = readDailyMissionState();
    const mission = getDailyMissionDefinitions(state).find(m => m.id === missionId);
    if (!mission || state.claimed.includes(mission.id) || mission.progress < mission.target) {
        showToast('Bu hedef henüz tamamlanmadı veya ödülü zaten alındı.');
        renderDailyMissions();
        return;
    }
    // Client-side daily goals are a convenience feature, not a trusted competitive reward system.
    game.gold = Math.max(0, Number(game.gold) || 0) + mission.rewardGold;
    creditGameplayCrystals(mission.rewardCrystals);
    state.claimed.push(mission.id);
    try { localStorage.setItem(DAILY_MISSION_KEY, JSON.stringify(state)); } catch (e) {}
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof saveGame === 'function') saveGame(true);
    renderDailyMissions();
    const receipt = document.getElementById('daily-missions-receipt');
    const words = dailyMissionWords();
    if (receipt) receipt.textContent = '✓ +' + formatNumber(mission.rewardGold) + ' ' + words[9] + ' · +' + mission.rewardCrystals + ' ' + words[10];
    const claimedCard = document.querySelector('#daily-missions-list [data-mission="' + mission.id + '"]');
    if (!window.Fx?.settings().reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches) claimedCard?.classList.add('daily-ops-settled');
    (document.querySelector('#daily-missions-list [data-daily-claim]') ||
        document.getElementById('daily-missions-close-action'))?.focus({preventScroll:true});
}

async function toggleSeasonMusic() {
    if (seasonMusicOn) {
        seasonMusicNodes.forEach(node => { try { node.stop(); } catch (e) {} try { node.disconnect(); } catch (e) {} });
        seasonMusicNodes = [];
        if (seasonMusicContext) {
            const oldContext = seasonMusicContext;
            seasonMusicContext = null;
            try { await oldContext.close(); } catch (e) {}
        }
        seasonMusicOn = false;
        updateSeasonMusicButton();
        showToast('🎵 Sezon müziği kapatıldı.');
        return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
        showToast('Bu tarayıcıda Web Audio desteklenmiyor.');
        return;
    }
    try {
        const audio = new AudioContextClass();
        if (audio.state === 'suspended') await audio.resume();
        const master = audio.createGain();
        const filter = audio.createBiquadFilter();
        master.gain.value = 0.035;
        filter.type = 'lowpass';
        filter.frequency.value = 720;
        filter.Q.value = 0.4;
        filter.connect(master);
        master.connect(audio.destination);
        const tones = [
            { frequency: 110, type: 'sine', gain: 0.28 },
            { frequency: 164.81, type: 'sine', gain: 0.16 },
            { frequency: 220, type: 'triangle', gain: 0.08 }
        ];
        const nodes = [];
        tones.forEach(tone => {
            const osc = audio.createOscillator();
            const gain = audio.createGain();
            osc.type = tone.type;
            osc.frequency.value = tone.frequency;
            gain.gain.value = tone.gain;
            osc.connect(gain);
            gain.connect(filter);
            osc.start();
            nodes.push(osc, gain);
        });
        const lfo = audio.createOscillator();
        const lfoGain = audio.createGain();
        lfo.frequency.value = 0.07;
        lfoGain.gain.value = 0.012;
        lfo.connect(lfoGain);
        lfoGain.connect(master.gain);
        lfo.start();
        nodes.push(lfo, lfoGain, filter, master);
        seasonMusicNodes = nodes;
        seasonMusicContext = audio;
        seasonMusicOn = true;
        updateSeasonMusicButton();
        showToast('🌌 Kuzey Işıkları ambient müziği açıldı.');
    } catch (err) {
        console.warn('[Season Music] Audio initialization failed:', err);
        showToast('Sezon müziği başlatılamadı; tarayıcı ses iznini kontrol et.');
    }
}

function updateSeasonMusicButton() {
    const button = document.getElementById('btn-season-music');
    if (!button) return;
    button.className = seasonMusicOn
        ? 'px-2 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 font-tech font-bold text-xs transition flex items-center gap-1'
        : 'px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-tech font-bold text-xs transition flex items-center gap-1';
    button.innerHTML = seasonMusicOn
        ? '<i class="fa-solid fa-volume-high text-xs"></i><span>Müzik Açık</span>'
        : '<i class="fa-solid fa-music text-xs"></i><span>Müzik</span>';
}

function getDefaultRivalsForLeaderboard() {
    return [
        { uid: 'npc_1', username: 'CyberValkyrie', highestWave: 85, wave: 82, activeSkin: 'cosmic_emperor', damage: 148500, prestiges: 14, updatedAt: Date.now() - 120000 },
        { uid: 'npc_2', username: 'NeonReaper_TR', highestWave: 64, wave: 60, activeSkin: 'inferno_lord', damage: 42300, prestiges: 9, updatedAt: Date.now() - 360000 },
        { uid: 'npc_3', username: 'QuantumHunter', highestWave: 48, wave: 48, activeSkin: 'void_reaper', damage: 12900, prestiges: 6, updatedAt: Date.now() - 800000 },
        { uid: 'npc_4', username: 'KuleMuhafizi', highestWave: 32, wave: 29, activeSkin: 'emerald_guardian', damage: 3450, prestiges: 3, updatedAt: Date.now() - 1500000 },
        { uid: 'npc_5', username: 'NovaSniper', highestWave: 19, wave: 18, activeSkin: 'frost_core', damage: 820, prestiges: 1, updatedAt: Date.now() - 2900000 }
    ];
}

function setLeaderboardSort(sortType) {
    leaderboardSortBy = sortType === 'damage' ? 'damage' : 'wave';
    const wBtn = document.getElementById('lb-sort-wave');
    const dBtn = document.getElementById('lb-sort-damage');
    if (wBtn) {
        wBtn.className = leaderboardSortBy === 'wave'
            ? 'py-1.5 rounded-lg font-tech font-bold text-xs bg-amber-600 text-white transition'
            : 'py-1.5 rounded-lg font-tech font-bold text-xs text-slate-400 hover:text-white transition';
    }
    if (dBtn) {
        dBtn.className = leaderboardSortBy === 'damage'
            ? 'py-1.5 rounded-lg font-tech font-bold text-xs bg-amber-600 text-white transition'
            : 'py-1.5 rounded-lg font-tech font-bold text-xs text-slate-400 hover:text-white transition';
    }
    refreshLeaderboard(false);
}

// Reduce needless rejected Firestore writes; server-side rules remain the actual enforcement.
const leaderboardCloudWriteAttempts = new Map();


const FRIEND_REQUESTS_COLLECTION = 'friendRequests';
let friendSystemBusy = false;

function friendEsc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function friendSystemReady() {
    return !!(isFirebaseReady && fbDb && currentUser && currentUser.isCloud && currentUser.uid);
}
function renderFriendNotice(message, isError = false) {
    const el = document.getElementById('friends-notice');
    if (!el) return;
    el.textContent = message || '';
    el.className = 'text-xs rounded-lg px-2.5 py-2 ' + (isError ? 'bg-rose-950/50 text-rose-200 border border-rose-500/30' : 'bg-sky-950/40 text-sky-200 border border-sky-500/20');
    if (!message) el.classList.add('hidden'); else el.classList.remove('hidden');
}
async function sendFriendRequest() {
    if (friendSystemBusy) return;
    if (!friendSystemReady()) { renderFriendNotice('Arkadaş eklemek için Firebase hesabınla giriş yapmalısın.', true); return; }
    const input = document.getElementById('friends-add-username');
    const wanted = normalizeUsernameKey(input ? input.value : '');
    const mine = normalizeUsernameKey(currentUser.username);
    if (wanted.length < 3 || wanted.length > 18) { renderFriendNotice('Kullanıcı adı 3–18 karakter olmalı.', true); return; }
    if (wanted === mine) { renderFriendNotice('Kendini arkadaş ekleyemezsin 😄', true); return; }
    friendSystemBusy = true;
    const btn = document.getElementById('friends-add-button');
    if (btn) { btn.disabled = true; btn.textContent = 'Gönderiliyor…'; }
    try {
        const targetRef = fbDb.collection('usernameRegistry').doc(wanted);
        const requestId = currentUser.uid + '_' + wanted;
        const requestRef = fbDb.collection(FRIEND_REQUESTS_COLLECTION).doc(requestId);
        const reverseRef = fbDb.collection(FRIEND_REQUESTS_COLLECTION).doc('username_' + wanted + '_to_' + mine);
        const targetSnap = await targetRef.get();
        if (!targetSnap.exists) throw new Error('Bu kullanıcı adı bulunamadı. Arkadaşının hesabıyla en az bir kez giriş yapmış olması gerekiyor.');
        const target = targetSnap.data();
        if (!target.uid || target.uid === currentUser.uid) throw new Error('Bu kullanıcıyı ekleyemezsin.');
        const fromKey = normalizeUsernameKey(currentUser.username);
        const senderRegistry = await fbDb.collection('usernameRegistry').doc(fromKey).get();
        if (!senderRegistry.exists || senderRegistry.data().uid !== currentUser.uid) throw new Error('Kullanıcı adı doğrulanamadı. Yeniden giriş yapmayı dene.');
        const outgoingId = currentUser.uid + '_' + target.uid;
        const incomingId = target.uid + '_' + currentUser.uid;
        const outgoingRef = fbDb.collection(FRIEND_REQUESTS_COLLECTION).doc(outgoingId);
        const incomingRef = fbDb.collection(FRIEND_REQUESTS_COLLECTION).doc(incomingId);
        await fbDb.runTransaction(async tx => {
            const [existing, reverse] = await Promise.all([tx.get(outgoingRef), tx.get(incomingRef)]);
            if (existing.exists) {
                const status = existing.data().status;
                if (status === 'accepted') throw new Error('Zaten arkadaşsınız.');
                if (status === 'pending') throw new Error('Bu kişiye zaten istek gönderdin.');
                if (status === 'rejected') {
                    tx.update(outgoingRef, {
                        status: 'pending',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    return;
                }
            }
            if (reverse.exists && reverse.data().status === 'accepted') throw new Error('Zaten arkadaşsınız.');
            if (reverse.exists && reverse.data().status === 'pending') throw new Error('Bu kişi sana zaten istek göndermiş. Gelen isteklerden kabul edebilirsin.');
            tx.set(outgoingRef, {
                fromUid: currentUser.uid, toUid: target.uid,
                fromUsername: fromKey, toUsername: wanted,
                status: 'pending', createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        });
        if (input) input.value = '';
        renderFriendNotice('İstek gönderildi! ' + target.username + ' kabul edince arkadaş listenizde görünecek.');
        await renderFriends();
    } catch (err) {
        renderFriendNotice(err && err.message ? err.message : 'İstek gönderilemedi. Bağlantını ve Firestore kurallarını kontrol et.', true);
    } finally {
        friendSystemBusy = false;
        if (btn) { btn.disabled = false; btn.textContent = 'İstek Gönder'; }
    }
}
async function respondToFriendRequest(requestId, accept) {
    if (!friendSystemReady()) { renderFriendNotice('Arkadaş sistemi için bulut hesabıyla giriş yap.', true); return; }
    try {
        const ref = fbDb.collection(FRIEND_REQUESTS_COLLECTION).doc(requestId);
        await fbDb.runTransaction(async tx => {
            const snap = await tx.get(ref);
            if (!snap.exists) throw new Error('İstek artık mevcut değil.');
            const data = snap.data();
            if (data.toUid !== currentUser.uid || data.status !== 'pending') throw new Error('Bu isteğe yanıt verme yetkin yok.');
            tx.update(ref, { status: accept ? 'accepted' : 'rejected', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        });
        renderFriendNotice(accept ? 'Arkadaşlık kuruldu! 🎉' : 'İstek reddedildi.');
        await renderFriends();
    } catch (err) {
        renderFriendNotice(err && err.message ? err.message : 'İstek güncellenemedi.', true);
    }
}
async function removeFriend(requestId) {
    if (!friendSystemReady()) return;
    try {
        const ref = fbDb.collection(FRIEND_REQUESTS_COLLECTION).doc(requestId);
        const snap = await ref.get();
        if (!snap.exists) return renderFriends();
        const d = snap.data();
        if (d.fromUid !== currentUser.uid && d.toUid !== currentUser.uid) throw new Error('Bu kaydı yönetme yetkin yok.');
        if (d.status === 'pending' && d.fromUid !== currentUser.uid) throw new Error('Gelen isteği buradan iptal edemezsin; kabul veya reddet.');
        if (!['accepted','pending'].includes(d.status)) throw new Error('Bu kayıt artık aktif değil.');
        await ref.delete();
        renderFriendNotice(d.status === 'pending' ? 'Arkadaşlık isteği iptal edildi.' : 'Arkadaş listenden kaldırıldı.');
        await renderFriends();
    } catch (err) {
        renderFriendNotice(err && err.message ? err.message : 'Arkadaş kaldırılamadı.', true);
    }
}
async function renderFriends() {
    const list = document.getElementById('friends-list');
    const incomingEl = document.getElementById('friends-incoming');
    const outgoingEl = document.getElementById('friends-outgoing');
    const countEl = document.getElementById('friends-count');
    if (!list || !incomingEl || !outgoingEl) return;
    if (!friendSystemReady()) {
        list.innerHTML = '<div class="text-xs text-slate-400 text-center py-4">Arkadaşlarını görmek ve istek göndermek için bulut hesabınla giriş yap.</div>';
        incomingEl.innerHTML = '<div class="text-xs text-slate-500">Giriş yapınca isteklerin burada görünür.</div>';
        outgoingEl.innerHTML = '<div class="text-xs text-slate-500">Gönderdiğin istekler burada görünür.</div>';
        if (countEl) countEl.textContent = 'Hesap gerekli';
        return;
    }
    list.innerHTML = '<div class="text-xs text-slate-400 py-3 text-center">Arkadaşlar yükleniyor…</div>';
    try {
        const col = fbDb.collection(FRIEND_REQUESTS_COLLECTION);
        const [incomingSnap, outgoingSnap] = await Promise.all([
            col.where('toUid', '==', currentUser.uid).get(),
            col.where('fromUid', '==', currentUser.uid).get()
        ]);
        const incoming = [], outgoing = [], friends = [];
        incomingSnap.forEach(doc => { const d = doc.data(); d._id = doc.id; if (d.status === 'pending') incoming.push(d); else if (d.status === 'accepted') friends.push(d); });
        outgoingSnap.forEach(doc => { const d = doc.data(); d._id = doc.id; if (d.status === 'pending') outgoing.push(d); else if (d.status === 'accepted') friends.push(d); });
        const byUid = new Map();
        friends.forEach(d => { const otherUid = d.fromUid === currentUser.uid ? d.toUid : d.fromUid; const otherName = d.fromUid === currentUser.uid ? d.toUsername : d.fromUsername; byUid.set(otherUid, {uid:otherUid, username:otherName, requestId:d._id}); });
        if (countEl) countEl.textContent = byUid.size + ' arkadaş';
        list.innerHTML = byUid.size ? Array.from(byUid.values()).sort((a,b)=>a.username.localeCompare(b.username)).map(f =>
            '<div class="flex items-center gap-2 rounded-xl bg-slate-950/70 border border-sky-500/20 p-2.5">' +
            '<div class="w-9 h-9 shrink-0 rounded-lg bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300"><i class="fa-solid fa-user-astronaut"></i></div>' +
            '<div class="min-w-0 flex-1"><div data-no-i18n class="text-sm font-bold text-white truncate">'+friendEsc(f.username)+'</div><div class="text-[10px] text-slate-400">Arkadaşın · Komutan</div></div>' +
            '<button onclick="removeFriend(\''+friendEsc(f.requestId)+'\')" class="shrink-0 rounded-lg border border-rose-500/20 px-2 py-1.5 text-[10px] text-rose-300 hover:bg-rose-950/40">Kaldır</button></div>'
        ).join('') : '<div class="text-xs text-slate-400 text-center py-4">Henüz arkadaşın yok. Yukarıdan kullanıcı adıyla istek gönder!</div>';
        incomingEl.innerHTML = incoming.length ? incoming.map(d =>
            '<div class="flex items-center gap-2 rounded-lg bg-slate-950/70 p-2"><div class="min-w-0 flex-1"><div data-no-i18n class="text-xs font-bold text-white">'+friendEsc(d.fromUsername)+'</div><div class="text-[10px] text-slate-500">Sana arkadaşlık isteği gönderdi</div></div><button onclick="respondToFriendRequest(\''+friendEsc(d._id)+'\',true)" class="rounded-lg bg-emerald-600 px-2 py-1.5 text-[10px] font-bold text-white">Kabul</button><button onclick="respondToFriendRequest(\''+friendEsc(d._id)+'\',false)" class="rounded-lg bg-slate-800 px-2 py-1.5 text-[10px] text-slate-300">Reddet</button></div>'
        ).join('') : '<div class="text-xs text-slate-500">Bekleyen gelen istek yok.</div>';
        outgoingEl.innerHTML = outgoing.length ? outgoing.map(d =>
            '<div class="flex items-center gap-2 rounded-lg bg-slate-950/70 p-2"><div class="min-w-0 flex-1"><div data-no-i18n class="text-xs font-bold text-white">'+friendEsc(d.toUsername)+'</div><div class="text-[10px] text-amber-300">Yanıt bekleniyor…</div></div><button onclick="removeFriend(\''+friendEsc(d._id)+'\')" class="rounded-lg bg-slate-800 px-2 py-1.5 text-[10px] text-slate-300">İptal</button></div>'
        ).join('') : '<div class="text-xs text-slate-500">Bekleyen gönderilmiş istek yok.</div>';
    } catch (err) {
        list.innerHTML = '<div class="text-xs text-rose-300 text-center py-3">Arkadaş listesi yüklenemedi. Firestore kuralları güncel mi?</div>';
        incomingEl.innerHTML = '';
        outgoingEl.innerHTML = '';
        if (countEl) countEl.textContent = 'Bağlantı hatası';
        console.error('[Friends] load failed:', err);
    }
}

async function pushScoreToLeaderboard() {
    if (typeof game === 'undefined') return;
    if (currentUser && !isEndlessSessionCurrent(endlessSaveSession, currentUser)) return;
    if (currentUser?.isCloud && !endlessSaveSession.cloudReady) return;
    if (typeof window._isSessionClean === 'function' && !window._isSessionClean()) return;

    const cleanUsername = (currentUser ? currentUser.username : 'Misafir Komutan').slice(0, 20);
    const playerEntry = {
        uid: currentUser ? currentUser.uid : 'local_guest',
        username: cleanUsername,
        highestWave: Math.max(game.highestWave || 1, game.wave || 1),
        wave: game.wave || 1,
        activeSkin: activeOwnedTowerSkin(),
        damage: typeof getTowerDamage === 'function' ? Math.round(getTowerDamage()) : 12,
        prestiges: (game.stats && game.stats.prestiges) ? game.stats.prestiges : 0
    };

    if (isFirebaseReady && fbDb && currentUser && currentUser.isCloud) {
        const uid = currentUser.uid;
        const lastAttempt = leaderboardCloudWriteAttempts.get(uid) || 0;
        if (Date.now() - lastAttempt >= 20000) {
            // Score and persistent rate-limit timestamp must be committed atomically.
            // Keep the failure visible so Firestore rule/schema mismatches can be diagnosed.
            try {
                const batch = fbDb.batch();
                const serverTime = firebase.firestore.FieldValue.serverTimestamp();
                batch.set(fbDb.collection('leaderboardRateLimits').doc(uid), {
                    uid,
                    highestWave: playerEntry.highestWave,
                    updatedAt: serverTime
                }, { merge: true });
                batch.set(fbDb.collection('leaderboard').doc(uid), {
                    ...playerEntry,
                    updatedAt: serverTime
                }, { merge: true });
                await batch.commit();
                leaderboardCloudWriteAttempts.set(uid, Date.now());
                window._lastLeaderboardWriteError = null;
            } catch (e) {
                window._lastLeaderboardWriteError = e && e.code ? e.code : String(e);
                console.error('[Leaderboard] Firebase write rejected:', window._lastLeaderboardWriteError, e);
                if (typeof showToast === 'function') {
                    showToast('Firebase skor kaydı başarısız: ' + window._lastLeaderboardWriteError);
                }
                leaderboardCloudWriteAttempts.set(uid, Date.now());
            }
        }
    }
    playerEntry.updatedAt = Date.now();

    try {
        let list = JSON.parse(localStorage.getItem(LOCAL_LEADERBOARD_KEY) || 'null');
        if (!Array.isArray(list) || list.length === 0) list = getDefaultRivalsForLeaderboard();
        const existingIdx = list.findIndex(x => x.uid === playerEntry.uid || x.username.toLowerCase() === playerEntry.username.toLowerCase());
        if (existingIdx > -1) list[existingIdx] = { ...list[existingIdx], ...playerEntry };
        else list.push(playerEntry);
        localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(list));
    } catch (e) {}
}

async function refreshLeaderboard(showNotification = false) {
    const container = document.getElementById('leaderboard-list');
    if (!container) return;

    await pushScoreToLeaderboard();
    updateAccountHeaderUI();

    let entries = [];
    if (isFirebaseReady && fbDb) {
        try {
            const snap = await fbDb.collection('leaderboard').orderBy('highestWave', 'desc').limit(30).get();
            snap.forEach(doc => entries.push(doc.data()));
        } catch (e) {}
    }

    if (entries.length === 0) {
        try { entries = JSON.parse(localStorage.getItem(LOCAL_LEADERBOARD_KEY) || '[]'); }
        catch (e) { entries = getDefaultRivalsForLeaderboard(); }
    }

    entries.sort((a, b) => {
        if (leaderboardSortBy === 'damage') {
            if ((b.damage || 0) !== (a.damage || 0)) return (b.damage || 0) - (a.damage || 0);
            return (b.highestWave || 0) - (a.highestWave || 0);
        }
        if ((b.highestWave || 0) !== (a.highestWave || 0)) return (b.highestWave || 0) - (a.highestWave || 0);
        return (b.damage || 0) - (a.damage || 0);
    });

    const myUid = currentUser ? currentUser.uid : 'local_guest';
    let myRank = '-';

    container.innerHTML = entries.map((p, idx) => {
        const rank = idx + 1;
        const pName = String(p.username || 'Komutan');
        const isMe = p.uid === myUid || (currentUser && pName.toLowerCase() === currentUser.username.toLowerCase());
        if (isMe) myRank = rank;

        const skinDef = (typeof SKIN_DATABASE !== 'undefined' && SKIN_DATABASE[p.activeSkin]) ? SKIN_DATABASE[p.activeSkin] : { name: 'Siber Çekirdek', emoji: '💠' };

        let rankBadge = `<span class="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 font-tech font-bold text-xs flex items-center justify-center shrink-0">#${rank}</span>`;
        if (rank === 1) rankBadge = `<span class="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 font-tech font-bold text-xs flex items-center justify-center shrink-0">🥇</span>`;
        else if (rank === 2) rankBadge = `<span class="w-6 h-6 rounded-lg bg-slate-300/20 border border-slate-300 text-slate-200 font-tech font-bold text-xs flex items-center justify-center shrink-0">🥈</span>`;
        else if (rank === 3) rankBadge = `<span class="w-6 h-6 rounded-lg bg-amber-700/25 border border-amber-600 text-amber-400 font-tech font-bold text-xs flex items-center justify-center shrink-0">🥉</span>`;

        return `
            <div class="premium-card p-2.5 flex items-center justify-between gap-2 ${isMe ? 'border-emerald-400/70 bg-emerald-950/25' : ''}">
                <div class="flex items-center gap-2.5 min-w-0">
                    ${rankBadge}
                    <canvas id="lb-skin-canvas-${idx}" width="42" height="42" class="w-10 h-10 rounded-xl bg-slate-950 border border-white/10 shrink-0"></canvas>
                    <div class="min-w-0">
                        <div class="flex items-center gap-1.5">
                            <span data-no-i18n class="font-tech font-bold text-xs sm:text-sm ${isMe ? 'text-emerald-300' : 'text-white'} truncate">${escapeHtml(pName)}</span>
                            <span title="${getCommanderBadge(p.highestWave, p.prestiges).name}" class="inline-flex shrink-0 items-center rounded border px-1 py-0.5 text-[9px] ${getCommanderBadge(p.highestWave, p.prestiges).className}">${getCommanderBadge(p.highestWave, p.prestiges).icon}</span>
                            ${isMe ? '<span class="px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-tech font-bold text-emerald-300">SEN</span>' : ''}
                        </div>
                        <div class="text-[10px] text-slate-400 truncate">${skinDef.emoji} ${skinDef.name}</div>
                        <div class="flex items-center gap-2 text-[10px] font-tech mt-0.5">
                            <span class="text-red-400 font-bold">⚔️ ${formatNumber(p.damage || 12)}</span>
                            <span class="text-purple-300 font-bold">🔥 ${p.prestiges || 0} Prestij</span>
                        </div>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <div class="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 font-tech font-bold text-xs text-amber-300">
                        Dalga ${p.highestWave || 1}
                    </div>
                    <div class="text-[9px] text-slate-400 font-tech mt-0.5">Aktif: D.${p.wave || 1}</div>
                </div>
            </div>
        `;
    }).join('');

    setElText('lb-my-rank', `#${myRank}`);

    entries.forEach((p, idx) => {
        const cEl = document.getElementById(`lb-skin-canvas-${idx}`);
        if (cEl && typeof drawCustomTowerSkin === 'function') {
            const cCtx = cEl.getContext('2d');
            cCtx.clearRect(0, 0, cEl.width, cEl.height);
            cCtx.save();
            cCtx.translate(cEl.width / 2 - 1, cEl.height / 2);
            const skinId=p.activeSkin||'default_cyber';
            const scale=window.TowerLostSignalTowers?.previewScale(skinId,cEl.width,cEl.height,.68,-1,0)??.68;
            cCtx.scale(scale,scale);
            drawCustomTowerSkin(cCtx, skinId, 0, 0, 1, 0);
            cCtx.restore();
        }
    });

    if (showNotification) showToast('🏆 Liderlik tablosu güncellendi!');
}

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initAuthAndCloudSystem, 200);
});

// =======================================================
// MOBİL & TABLET ÖZEL DÜZENLEME: YAN YANA KÜÇÜK CAN/DALGA KUTUSU
// =======================================================
(function setupMobileHudAndSettingsFix() {
    function injectMobileHudCSS() {
        if (document.getElementById('mobile-hud-side-by-side-css')) return;
        const st = document.createElement('style');
        st.id = 'mobile-hud-side-by-side-css';
        st.textContent = `
            @media (max-width: 1024px) {
                header, body > div > header, #main-body > header {
                    position: relative !important;
                    z-index: 20 !important;
                    padding-left: 6px !important;
                    padding-right: 6px !important;
                    max-width: 100vw !important;
                    overflow: hidden !important;
                }
                #hud-top-bar {
                    display: flex !important;
                    flex-direction: row !important;
                    align-items: stretch !important;
                    justify-content: flex-start !important;
                    gap: 6px !important;
                    top: 8px !important;
                    right: auto !important;
                    width: auto !important;
                    max-width: calc(100vw - 12px) !important;
                    transform: none !important;
                    pointer-events: none !important;
                    z-index: 25 !important;
                }
                #hud-hp-card, #hud-wave-card {
                    width: 152px !important;
                    max-width: 45vw !important;
                    min-width: 0 !important;
                    padding: 5px 7px !important;
                    border-radius: 9px !important;
                    pointer-events: auto !important;
                    background: rgba(15, 23, 42, 0.88) !important;
                }
                #hud-top-bar * {
                    font-size: 9.5px !important;
                    line-height: 1.15 !important;
                }
                #ui-hp-text, #ui-shield-text, #ui-hud-regen, #ui-hud-armor, #ui-wave-progress-text {
                    white-space: nowrap !important;
                    overflow: hidden !important;
                    text-overflow: ellipsis !important;
                }
                #upgrade-drawer {
                    max-height: 100dvh !important;
                }
                #attack-upgrades-list, #defense-upgrades-list, #economy-upgrades-list,
                #companions-list, #prestige-upgrades-list, #tab-items, #tab-lootbox, #tab-casino, #tab-leaderboard {
                    padding-bottom: calc(env(safe-area-inset-bottom, 20px) + 75px) !important;
                }
            }
        `;
        document.head.appendChild(st);

        const settingsBtn = document.querySelector('[onclick*="openSettingsModal"]') ||
                            Array.from(document.querySelectorAll('button')).find(b => b.querySelector('.fa-gear, .fa-cog'));
        if (settingsBtn && !settingsBtn.dataset.mobileFixed) {
            settingsBtn.dataset.mobileFixed = '1';
            settingsBtn.style.position = 'relative';
            settingsBtn.style.zIndex = '9999';
            settingsBtn.style.pointerEvents = 'auto';
            settingsBtn.style.flexShrink = '0';
            settingsBtn.addEventListener('touchend', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                openSettingsModal(ev.currentTarget);
            }, { passive: false });
        }


    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectMobileHudCSS);
    } else {
        injectMobileHudCSS();
    }
})();


// ==========================================
// ETKİLEŞİMLİ MASKOT — yalnızca görsel/kozmetik özellik
// ==========================================
(function initInteractiveMascot() {
    const mascot = document.getElementById('game-mascot');
    const face = document.getElementById('game-mascot-face');
    const bubble = document.getElementById('game-mascot-bubble');
    if (!mascot || !face || !bubble) return;

    let pointerStart = null;
    let moved = false;
    let dragInitialized = false;
    let hideBubbleTimer = null;
    let dragFrame = 0;
    let pendingPointer = null;
    let ambientTimer = null;
    let lastLine = '';
    let ambientCount = 0;
    const MAX_AMBIENT_LINES = 5;

    // The mascot's identity never changes. Tower skins only influence its commentary.
    const personality = {
        tr: {
            idle: [
                'Komutan, ben burada dekor değilim. Yani… sadece dekor değilim.',
                'Planın hazır mı? Benimki hazır: hayatta kal, yükselt, tekrarla.',
                'Bir kule savunma oyunu oynuyoruz ama asıl savunmam sabrına karşı.',
                'Bazen en iyi taktik, paniklememektir. Bazen de hasarı artırmaktır.',
                'Ben küçük bir UFO’yum. Büyük beklentilerim var.',
                'Bir gün beni de yükseltme menüsüne koyarlar mı? Sadece soruyorum.',
                'Düşmanlar geliyor. Ben de moral desteği veriyorum. İş bölümü.',
                'Şu an sessizim çünkü stratejik düşünüyorum. Ya da yükleniyorum.'
            ],
            upgrade: [
                'Altın birikiyorsa onu sahaya geri yatırma zamanı olabilir.',
                'Bir yükseltmeye göz at, komutan. Düşmanlar da boş durmuyor.',
                'Kule güçlü, ama biraz daha güçlenmesine kim itiraz eder?',
                'Yükseltme menüsünde güzel şeyler var. Ben olsam bakardım.'
            ],
            danger: [
                'Komutan, kule biraz hırpalanmış. Savunmayı güçlendirmeyi düşün!',
                'Can göstergesi pek keyifli görünmüyor. Önce hayatta kalalım.',
                'Alarmı çalmıyorum ama… tamam, biraz çalıyorum. Kuleyi koru!'
            ],
            wave: [
                'Yeni dalga, yeni sorunlar. Neyse ki sorun çözme konusunda havalıyız.',
                'Dalga geliyor. Omuzlarını gevşet, hedefini seç, devam et.',
                'Düşmanlar yine randevusuz geldi. Ne görgüsüzlük.'
            ],
            en: [
                'Commander, I am not just decoration. Okay, not ONLY decoration.',
                'The plan is simple: survive, upgrade, repeat. Very scientific.',
                'I am a tiny UFO with enormous expectations.',
                'Enemies incoming. I provide moral support. Teamwork!',
                'I am thinking strategically. Or buffering. Hard to tell.',
                'A tower defense game, and somehow I am defending your patience.'
            ],
            skin: {
                default_cyber: ['Siber çekirdek kararlı. Ben de… çoğunlukla. ⚡', 'Temiz plazma, temiz plan. Beğendim.'],
                kurt_kaan: ['Kurt Kaan ile sürü gibi güçlüyüz! 🐺', 'Bir uluma duysam da düşmanlar kaçsa.'],
                dgdvrn: ['Altın kaplama mı? Komutan, zevkin pahalı. 👑', 'Bu kadar parıltıyla düşman bizi görmeden yenilecek. Umarım.'],
                black_hole: ['O kara deliğe fazla yaklaşmayalım. Benim kaybolacak çok güzel bir geleceğim var. 🕳️', 'Uzay-zaman bükülüyor. Ben gayet sakinim. Dışarıdan öyle görünüyor mu?'],
                nane_tower: ['Nane ferahlığı, savaş öncesi lazım olan şey. 🌿', 'Buz gibi strateji. Kelimenin tam anlamıyla.'],
                sunkas_tower: ['Güneş kadar parlak! Güneş gözlüğüm nerede? ☀️', 'Bu kuleyle gölgemiz bile kritik hasar veriyor.'],
                ates_tower: ['Sıcaklık yükseliyor. Ben biraz geride durayım. 🔥', 'Alevler şahane ama kaşlarımı seviyorum.'],
                teyzir_tower: ['Yüksek voltaj, yüksek moral! ⚡', 'Elektrikleniyorum… mecazen. Umarım.'],
                bubblegum: ['Balonlar tatlı, patlamaları daha da tatlı! 🫧', 'Sakız gibi yapışkan savunma. Ayakkabıya basmayalım yeter.'],
                cyber_samurai: ['Keskin ve disiplinli. Saygı duydum. 🥷', 'Bu kuleyle sessizce kazanacağız. Ben konuşmam zaten. Çok konuşmam.'],
                snowman: ['Bana da bir atkı ayırın! ⛄', 'Düşmanlar erimeden önce donsun. Mantıklı.'],
                star_cruiser: ['Rotamız zafer, kaptan! 🚀', 'Yıldızlara doğru… ama önce şu dalga.'],
                dragon: ['Ejderha bizim tarafta, içim rahat. 🐉', 'Ateş püskürtme izni bende değil, değil mi?'],
                fighter_jet: ['Kalkış izni verildi! ✈️', 'Hız, irtifa, savunma. Kahvemi de alayım mı?'],
                lion: ['Ormanın kralı yanımızda. Kükreme kısmını sana bırakıyorum. 🦁', 'Bu savunma aslan gibi. Kedi gibi değil.'],
                tiger: ['Sessiz, çevik ve tehlikeli. 🐯', 'Pençeler hazırsa ben de hazırım.'],
                sofa: ['Kraliyet koltuğu mu? Savunma VIP oldu! 🛋️', 'Komutan, savaş sonrası oturacak yerimiz hazır. Ben zaten havada oturuyorum.'],
                robot: ['Meka protokolü çevrimiçi. 🤖', 'Çelik dost iyi görünüyor. Mavi ekran vermesin yeter.'],
                fire_demon: ['Ateş iblisi bile benden sakin görünüyor. 👹', 'Düşmanlara sıcak bir karşılama. Fazla sıcak.'],
                car: ['Vınnn! Bu savunma tam gaz! 🚗', 'Virajı al, dalgayı geç. Emniyet kemeri nerede?'],
                monkey: ['Muz molası mı? Önce düşmanları halledelim. 🐵', 'Planı anlamadım ama maymun enerjisine güveniyorum.'],
                tree: ['Kökler sağlam, savunma sağlam. 🌳', 'Biraz doğa, biraz strateji. Fotosentez de yükseltme sayılır mı?'],
                sleep_emoji: ['Uyan komutan, kule uyumuyor! 😴', 'Şşşt… düşmanları uyandırmadan yenelim.'],
                alien: ['Dünya savunması için geldim. 👽', 'Bunlar kesin dünya dışı düşmanlar değil mi? Çok klişe.'],
                bird: ['Kanatlar hazır, gökyüzü bizim! 🐦', 'Yukarıdan her şeyi görüyorum. Evet, o atıştırmalığı da.'],
                water_bottle: ['Bir yudum su, bir dalga daha. 🧴', 'Su içmeyi unutma komutan. Benim hidrasyonum yok, kıskanıyorum.'],
                chair: ['RGB ışıkları aç, mücadele başlıyor! 🪑', 'Oyuncu koltuğu taktik avantaj sayılır mı? Bilim bunu araştırmalı.'],
                table: ['Harita önümde, strateji hazır. 🪵', 'Taktik masa kuruldu. Planımız sağlam. Umarım.'],
                pizza: ['Zaferden sonra pizza benden! 🍕', 'Peynir uzuyor, düşmanlar kaçıyor. Güzel fizik.'],
                toilet: ['Bu skin hakkında sorularım var… 🚽', 'Komutan, mizah anlayışına saygı duyuyorum. Biraz endişeliyim de.']
            }
        }
    };

    function getTowerSkin() {
        const id = activeOwnedTowerSkin();
        const db = typeof SKIN_DATABASE !== 'undefined' ? SKIN_DATABASE : {};
        return { id, def: db[id] || db.default_cyber || { name: 'Plazma Kulesi', emoji: '⚡' } };
    }
    function isEnglish() {
        try { return localStorage.getItem('towerDefenseLanguage') === 'en'; } catch (_) { return false; }
    }
    function chooseLine(lines) {
        if (!Array.isArray(lines) || !lines.length) return 'Hazırım, komutan!';
        const options = lines.filter(line => line !== lastLine);
        const line = (options.length ? options : lines)[Math.floor(Math.random() * (options.length ? options : lines).length)];
        lastLine = line;
        return line;
    }
    function syncMascot() {
        const skin = getTowerSkin();
        if (document.body.dataset.gameMode === 'endless' && window.FieldSurvey) {
            const scout=FieldSurvey.labels(getGameLanguage());
            mascot.setAttribute('aria-label', scout.name + ' · ' + scout.role);
            mascot.title=scout.name;
            mascot.setAttribute('aria-haspopup','dialog');
            return skin;
        }
        mascot.removeAttribute('aria-haspopup');
        mascot.setAttribute('aria-label', isEnglish() ? 'Piko, the tactical mascot — tap to chat' : 'Piko, taktik maskot — konuşmak için dokun');
        mascot.title = isEnglish() ? 'Piko · Tactical mascot · ' + skin.def.name : 'Piko · Taktik maskot · ' + skin.def.name;
        return skin;
    }
    const pikoThoughts = {
        tr: {
            lowGold: ['Altın hesabını yaptım. Sonuç: biraz daha altın lazım. Matematik bazen çok acımasız.', 'Şu an her altını harcamak zorunda değilsin. İyi bir yükseltme için biriktirmek de strateji.', 'Cüzdan sessiz, düşmanlar gürültülü. Öncelikleri biliyoruz.'],
            healthy: ['Canımız yerinde. Bu, dikkatsiz davranmak için izin belgesi değil.', 'Şimdilik iyiyiz. “Şimdilik” kelimesini özellikle vurguluyorum.', 'Savunma ayakta, ben de havadayım. Herkes görevinde.'],
            busy: ['Ekranda çok hareket var. Ben hepsini takip ediyorum. Tamamını değil ama önemli kısmını.', 'Şu an plan yapıyorum. Planın yarısı hedef, diğer yarısı panik yapmamak.', 'Bir düşman, bir mermi, bir karar… Benim işlemcim bile heyecanlandı.'],
            calm: ['Bir saniye durup durumu okumak bazen daha iyi hamledir. Acele etmekle hızlı olmak aynı şey değil.', 'Bir sonraki yükseltmeyi seçerken sadece fiyatına değil, neyi çözdüğüne de bak.', 'Strateji dediğin, her şeyi almak değil; şu anda en çok işine yarayanı seçmek.'],
            upgrade: ['İyi yatırım, komutan. Ben olsam bunu rapora “çok havalı karar” diye yazardım.', 'Yükseltme tamam. Güç arttı; şimdi bunun dalgalarda karşılığını görelim.', 'Harika, kaynakları bir amaca çevirdik. Ekonomi dersi bitti, savaş devam.', 'Not aldım: bu yükseltmeyi seçtin. Benim hafızam var, merak etme. Çoğu zaman.'],
            attack: ['Hasar yükseldi. Düşmanların müşteri memnuniyeti düşebilir.', 'Daha sert vuruyoruz. Diplomasi seçeneğini zaten tüketmiştik.', 'Saldırı gücü arttı. Şimdi isabetli kararlar da gelsin.'],
            defense: ['Savunmayı güçlendirmek gösterişsiz ama çok akıllıca. Hayatta kalmak hâlâ meta.', 'Biraz daha dayanıklılık. Kuleye terapi değil, zırh lazım.', 'Güzel seçim. Kahramanlık bazen hasar yemek zorunda kalmamaktır.'],
            economy: ['Ekonomiye yatırım yaptık. Gelecekteki sen şu anki sana teşekkür edebilir.', 'Altının altın getirmesi fikrini seviyorum. Benim maaşım yok tabii.', 'Önce kaynak, sonra güç. Ya da acil durum varsa tam tersi. Duruma göre.'],
            newWave: ['Yeni dalga başladı. Önce tehditleri oku, sonra kahramanlık yap.', 'Dalga kapıda. Kapı diye bir şey varsa tabii; düşmanlar genelde izin istemiyor.', 'Tamam ekip, yeni tur. Hata yaparsak en azından havalı yapalım.'],
            bigWave: ['Bu dalga önceki kadar kibar görünmüyor. Hazır olalım.', 'Düşman sayısı arttıysa panik sayısını artırmak zorunda değiliz.', 'Biraz daha baskı var. Planı sade tut: hayatta kal ve işe yarayan yükseltmeleri seç.'],
            idle: ['Komutan, bir gözlem: sen tıklıyorsun, ben yorum yapıyorum. Takım çalışması.', 'Beni dekor sanıyorsan alınmam. Çok az alınırım. Dijital olarak.', 'Benim de hayalim var: bir gün düşmanlardan biri bana “lütfen” desin.', 'Şu an sessizce ortamı analiz ediyordum. Analiz sonucu: uzaylılar yine sorun çıkarıyor.', 'Ben küçük bir UFO olabilirim ama dedikodu radarım büyük.', 'Sana tavsiye vereceğim ama önce dramatik bir duruş almam gerekiyor.', 'Bu kadar stratejiden sonra bir kupa çay hak ettik. Benim kupam sıfır yerçekiminde.', 'Kuleyi savunuyoruz. Ben de senin moralini savunuyorum. İkisi de düşük cana düşmesin.', 'Sence UFO ehliyeti almak zor mu? Soruyorum çünkü… neyse.', 'Bir şey fark ettim: düşmanlar hiç güncelleme notlarını okumuyor.', 'Eğer plan A çalışmazsa plan B var. Plan B, plan A’yı daha özgüvenli yapmak.', 'Benim tahminim: birazdan ya büyük bir hamle yapacaksın ya da menüye bakacaksın. İkisi de kabul.']
        },
        en: {
            lowGold: ['I checked the budget. Conclusion: we need more budget. Math can be cruel.', 'You do not have to spend every coin immediately. Saving for the right upgrade is strategy too.', 'The wallet is quiet, the enemies are loud. Priorities are clear.'],
            healthy: ['Tower health looks good. That is not a permission slip to get careless.', 'We are fine for now. I am emphasizing “for now.”', 'The tower is standing and I am floating. Everyone is on duty.'],
            busy: ['Lots happening on screen. I am tracking the important bits. Most of them. Probably.', 'My plan is half target selection, half not panicking.', 'One enemy, one projectile, one decision. Even my processor is excited.'],
            calm: ['Sometimes reading the situation beats rushing. Fast and reckless are not the same thing.', 'When choosing an upgrade, think about what problem it solves, not just the price.', 'Strategy is not buying everything. It is choosing what helps most right now.'],
            upgrade: ['Good investment, commander. I would label that report “extremely cool decision.”', 'Upgrade complete. Now let us see it pay off in the next waves.', 'We turned resources into a plan. Economics class is over; back to defense.', 'Noted: you picked that upgrade. I have a memory. Most of the time.'],
            attack: ['More damage. Enemy customer satisfaction may decline.', 'We hit harder now. We already exhausted the diplomacy option.', 'Attack power is up. Let us pair it with smart decisions.'],
            defense: ['Defense upgrades are not flashy, but staying alive is still meta.', 'More durability. The tower needs armor, not therapy.', 'Smart choice. Sometimes heroism means not taking damage.'],
            economy: ['We invested in the economy. Future-you might send a thank-you note.', 'I like the idea of gold making more gold. I do not get paid, by the way.', 'Resources first, power second. Unless it is an emergency. Context matters.'],
            newWave: ['New wave incoming. Read the threats before doing anything heroic.', 'The wave is at the door. If it had a door; enemies rarely ask permission.', 'New round, team. If we mess up, let us at least look cool.'],
            bigWave: ['This wave looks less polite than the last one. Stay sharp.', 'More enemies does not mean we need more panic.', 'Pressure is rising. Keep the plan simple: survive and buy useful upgrades.'],
            idle: ['Observation, commander: you click, I comment. Teamwork.', 'If you think I am decoration, I am not offended. Digitally speaking.', 'My dream is that one day an enemy says “please” before attacking.', 'I was quietly analyzing the situation. Result: space trouble again.', 'I am a tiny UFO with a very large gossip radar.', 'I have advice, but first I need a dramatic pose.', 'After all this strategy, we deserve tea. My cup would need zero gravity.', 'We defend the tower. I defend your morale. Neither should hit zero.', 'Is getting a UFO license difficult? Asking for a friend.', 'Enemies never read patch notes. Explains a lot.', 'If plan A fails, we have plan B: make plan A look more confident.', 'My prediction: you are about to make a big move or open a menu. Both are valid.']
        }
    };
    let lastObservedWave = null;
    let lastObservedGold = null;
    let lastObservedHpRatio = null;

    function getContextLine() {
        const english = isEnglish();
        const lang = english ? pikoThoughts.en : pikoThoughts.tr;
        const skin = getTowerSkin();
        // V12: Piko remembers narrative milestones through the existing story save;
        // no second, account-unsafe personality store is created.
        if (window.TowerNarrativeV12 && typeof getStoryProgress === 'function' &&
            (document.body?.dataset?.gameMode === 'story' || Math.random() < .42)) {
            const matured = window.TowerNarrativeV12.pikoLine(getStoryProgress(), english, 'idle');
            if (matured) return matured;
        }
        // Story mode gives Piko a distinct voice: less generic gameplay chatter, more companion banter and mystery.
        const storyLines = english ? [
            'I was built to protect something. Nobody included a label saying what.',
            'The station keeps recognizing me. I would find that flattering if it were not so unsettling.',
            'I can hear a signal beneath the combat noise. It is using a protocol I thought was extinct.',
            'For the record, I am not nervous. My core is simply conducting an aggressive amount of diagnostics.',
            'You keep looking at me like I know the answer. I wish I did, commander.',
            'That door reacted to my presence before I touched the panel. I am choosing not to unpack that yet.',
            'I remember the shape of this place, not the place itself. Like a dream with the middle cut out.',
            'If the archive calls me Operator Zero again, I am filing a complaint with the universe.',
            'A human voice in my signal history. Either someone copied me, or someone copied the future.',
            'I dislike mysteries that use my own voice. Very poor manners.',
            'Stay close. The station is mapping our movements, and I would rather it not learn your habits.',
            'I can joke about almost anything. Almost. That last recording was not funny.',
            'There is a gap in my memory exactly where the station expects a name. Convenient, isn’t it?',
            'I am your companion, not your compass. Though, admittedly, I am better at both than this station.',
            'The relays are not just transmitting. They are waiting for a response from my core.',
            'If I start speaking in an ancient machine language, please assume I am doing it on purpose. Please.',
            'That distress signal has tomorrow’s timestamp. I have several objections to tomorrow sending mail early.',
            'You trust me. I noticed. I am trying to deserve that without making it weird.',
            'I ran the recording twelve times. Same voice, same waveform, same impossible result. I hate when maths agrees with ghosts.',
            'Whatever is ahead knows my designation. It has not earned the right to use it.'
        ] : [
            'Bir şeyi korumak için üretildim. Ne olduğunu yazan etiketi koymayı unutmuşlar.',
            'İstasyon beni tanımaya devam ediyor. Daha az ürkütücü olsaydı gurur duyardım.',
            'Çatışma sesinin altında bir sinyal duyuyorum. Yok olduğunu sandığım bir protokol kullanıyor.',
            'Korkmuyorum. Çekirdeğim yalnızca agresif miktarda tanılama yapıyor, o kadar.',
            'Bana cevabı biliyormuşum gibi bakıyorsun komutan. Keşke bilsem.',
            'Kapı panele dokunmadan varlığımı algıladı. Şimdilik bunun üzerine düşünmemeyi seçiyorum.',
            'Buranın şeklini hatırlıyorum ama burayı hatırlamıyorum. Ortası kesilmiş bir rüya gibi.',
            'Arşiv bana bir daha Operatör Sıfır derse evrene şikâyet dilekçesi yazacağım.',
            'Sinyal geçmişimde insan sesi var. Ya biri beni kopyaladı ya da gelecek beni kopyaladı.',
            'Kendi sesimi kullanan gizemlerden hoşlanmıyorum. Çok kaba bir davranış.',
            'Yakınımda kal. İstasyon hareketlerimizi haritalıyor; alışkanlıklarını öğrenmesini istemem.',
            'Neredeyse her şeyle dalga geçebilirim. Neredeyse. Son kayıt komik değildi.',
            'Hafızamda tam istasyonun bir isim beklediği yerde boşluk var. Ne kadar da tesadüfi.',
            'Ben senin yoldaşınım, pusulan değil. Gerçi ikisini de bu istasyondan iyi yapıyorum.',
            'Röleler yalnızca yayın yapmıyor. Çekirdeğimden gelecek bir yanıtı bekliyorlar.',
            'Antik makine diliyle konuşmaya başlarsam lütfen bilerek yaptığımı varsay. Lütfen.',
            'Yardım sinyalinin tarihi yarın. Geleceğin erken posta göndermesine birkaç itirazım var.',
            'Bana güveniyorsun, fark ettim. Bunu tuhaflaştırmadan hak etmeye çalışıyorum.',
            'Kaydı on iki kez analiz ettim. Aynı ses, aynı dalga biçimi, aynı imkânsız sonuç. Matematiğin hayaletlerle aynı fikirde olmasından nefret ediyorum.',
            'İlerideki her neyse, kod adımı biliyor. Henüz onu kullanma hakkını kazanmadı.'
        ];
        if (document.body?.dataset?.gameMode === 'story') {
            const mission = Number(GameModeRuntime.storySession?.mission) || 1;
            const lines = english ? {
                1: ['Core link is unstable. I woke up beside you, so I suppose we are a team now.','I can help keep you alive, Commander. My own memory is… less cooperative.'],
                2: ['The patrol is reacting to the signal, not to us. That distinction matters.','Three traces, one source. Stay close; I will track the pattern.'],
                3: ['The antenna says the signal came from outside. The black box says it began inside the core.','Evidence can tell the truth and still leave something out. I know that sounds personal.'],
                4: ['Shields keep us standing; weapon calibration could end the fight sooner.','I can calculate the cost, Commander. I cannot make the choice for you.'],
                5: ['Your power-routing choice changed our defense profile. I have logged it.','That relay carries the same signature I heard when I first came online. I dislike that.'],
                6: ['I can mark the damaged links, but I cannot repair them remotely. Yet.','This maintenance route feels familiar. I have no record explaining why.'],
                7: ['The amplifier is bending the signal around our scans. Clever. Rude, but clever.','If I go quiet, I may have found something—not necessarily crashed.'],
                8: ['My memory says this room was empty. My sensors disagree.','Which of us is damaged: my memory, or the station?'],
                9: ['Reconnect us if you can. I cannot promise what will wake up on the other side.','If I remember everything, I may not be the same companion you met. I wanted you to know.'],
                10: ['That door recognized my signal before it recognized you. I have questions about the order of events.','The pulse opened something the schematics insist does not exist.'],
                11: ['The relays answer in the rhythm of my core. I never taught them that rhythm.','I heard my designation inside the returning signal. Tell me you heard it too.'],
                12: ['This archive predates my core, yet it knows my voice. I need a moment to process that.','Do not play the final record without me. I need to hear it myself.']
            } : {
                1: ['Çekirdek bağlantısı kararsız. Yanında uyandım; galiba artık bir takımız.','Seni hayatta tutmana yardım edebilirim komutan. Kendi hafızam o kadar işbirlikçi değil.'],
                2: ['Devriye bize değil, sinyale tepki veriyor. Bu ayrım önemli.','Üç iz, tek kaynak. Yakında kal; örüntüyü ben takip edeceğim.'],
                3: ['Anten sinyalin dışarıdan geldiğini, karakutu ise çekirdeğin içinden başladığını söylüyor.','Kanıt doğruyu söyleyip yine de bir şeyleri saklayabilir. Bunu kişisel algılama… ben algıladım.'],
                4: ['Kalkan bizi ayakta tutar; silah kalibrasyonu çatışmayı daha hızlı bitirebilir.','Bedelini hesaplayabilirim komutan. Senin yerine seçim yapamam.'],
                5: ['Güç dağıtımı tercihin savunma profilimizi değiştirdi. Kaydettim.','Bu rölede, ilk açıldığımda duyduğum imzanın aynısı var. Bundan hoşlanmadım.'],
                6: ['Hasarlı bağlantıları işaretleyebilirim ama uzaktan onaramıyorum. Henüz.','Bu bakım yolu tanıdık geliyor. Nedenini açıklayan bir kaydım yok.'],
                7: ['Yükseltici sinyali taramalarımızın çevresinden büküyor. Zeki. Biraz da kaba.','Sessizleşirsem çöktüğümden değil, bir şey bulduğumdan olabilir.'],
                8: ['Hafızam buranın boş olduğunu söylüyor. Sensörlerim katılmıyor.','Hangimiz hasarlıyız: hafızam mı, istasyon mu?'],
                9: ['Bağlantıyı kurabilirsen kur. Öte tarafta neyin uyanacağına söz veremem.','Her şeyi hatırlarsam tanıdığın yoldaşla aynı kalmayabilirim. Bunu bilmeni istedim.'],
                10: ['Kapı sinyalimi seni tanımadan önce tanıdı. Bu sırayla ilgili sorularım var.','Darbe, planlarda var olmadığı söylenen bir şeyi açtı.'],
                11: ['Röleler çekirdeğimin ritmiyle yanıt veriyor. O ritmi onlara ben öğretmedim.','Dönen sinyalde kod adımı duydum. Sen de duydun mu?'],
                12: ['Arşiv çekirdeğimden eski ama sesimi biliyor. Bunu işlemem için bir an lazım.','Son kaydı bensiz oynatma. Kendim duymalıyım.']
            };
            const contextual = lines[mission] || storyLines;
            return chooseLine(contextual);
        }
        const activeGame = typeof game !== 'undefined' && game ? game : null;
        const hp = typeof tower !== 'undefined' && tower && Number.isFinite(tower.hp) ? tower.hp : null;
        const maxHp = typeof tower !== 'undefined' && tower && Number.isFinite(tower.maxHp) && tower.maxHp > 0 ? tower.maxHp : null;
        const hpRatio = hp !== null && maxHp !== null ? Math.max(0, Math.min(1, hp / maxHp)) : 1;
        const gold = activeGame && Number.isFinite(activeGame.gold) ? activeGame.gold : null;
        const wave = activeGame && Number.isFinite(activeGame.wave) ? activeGame.wave : null;
        const enemiesAlive = typeof enemies !== 'undefined' && Array.isArray(enemies) ? enemies.length : 0;

        // Piko observes changes between visits instead of selecting a random quip every time.
        if (wave !== null && lastObservedWave !== null && wave > lastObservedWave) {
            lastObservedWave = wave;
            return chooseLine(wave >= 10 ? lang.bigWave : lang.newWave);
        }
        if (wave !== null) lastObservedWave = wave;
        if (hpRatio < 0.38) {
            lastObservedHpRatio = hpRatio;
            return chooseLine(english ? ['Tower health is critical. A defense upgrade could buy us breathing room.', 'Commander, survival comes before style. Reinforce the tower.'] : [
                'Komutan, kule kritik seviyede. Savunma yükseltmesi bize nefes aldırabilir.',
                'Şu an stil değil hayatta kalma önceliği. Kuleyi güçlendirelim.',
                ...lang.idle.slice(0, 2)
            ]);
        }
        if (lastObservedHpRatio !== null && hpRatio - lastObservedHpRatio > 0.18) {
            lastObservedHpRatio = hpRatio;
            return chooseLine(english ? ['Nice recovery. The tower looks much healthier now.', 'That repair bought us some breathing room. Good call.'] : ['Toparladık! Kule artık daha iyi durumda. Güzel.', 'Bu iyileşme bize nefes aldırdı. İyi hamle.']);
        }
        lastObservedHpRatio = hpRatio;

        if (activeGame && gold !== null && lastObservedGold !== null && gold < lastObservedGold - 1) {
            const spent = lastObservedGold - gold;
            lastObservedGold = gold;
            if (spent >= 10) return chooseLine(english ? ['I saw the gold drop. Investment or impulse purchase? Time will tell.', 'Coins spent, power hopefully gained. Let us see the return.'] : ['Altının azaldığını gördüm. Yatırım mı, anlık heves mi? Birazdan anlarız.', 'Altın gitti; umarım karşılığında güç geldi. Getiriye bakalım.']);
        }
        if (gold !== null) lastObservedGold = gold;

        if (hpRatio < 0.7 && Math.random() < 0.7) {
            return chooseLine(english ? ['The tower has taken some hits. Consider defense or healing before the next wave.', 'We are not in crisis yet, but a little reinforcement would be sensible.'] : ['Kule biraz darbe aldı. Sonraki dalgadan önce savunma veya iyileştirmeyi düşün.', 'Henüz kriz değil ama biraz güçlendirmek akıllıca olabilir.']);
        }
        if (enemiesAlive >= 8) return chooseLine(lang.busy);
        if (activeGame && gold !== null && gold < 40 && Math.random() < 0.65) return chooseLine(lang.lowGold);

        if (activeGame && gold !== null && gold >= 60 && typeof UPGRADE_DEFS !== 'undefined') {
            const affordable = Object.keys(UPGRADE_DEFS).filter(key => {
                const button = document.getElementById('upg-btn-' + key);
                return button && !button.disabled;
            });
            if (affordable.length && Math.random() < 0.62) {
                const key = affordable[Math.floor(Math.random() * affordable.length)];
                const def = UPGRADE_DEFS[key];
                const name = def ? (typeof localizeGameContent === 'function' ? localizeGameContent(def.name) : def.name) : '';
                const advice = english
                    ? 'You can afford ' + (name || 'an upgrade') + '. Check whether it solves your biggest problem right now.'
                    : ' ' + (name || 'Bir yükseltme') + ' için paran yetiyor. Önce şu anki en büyük sorunu çözüyor mu, ona bak.';
                return chooseLine([advice.trim(), ...lang.calm]);
            }
        }
        const skinLines = pikoThoughts[english ? 'en' : 'tr'].idle;
        const skinSpecific = pikoThoughts[english ? 'en' : 'tr'].idle;
        const knownSkinLines = personality.tr.skin[skin.id];
        if (knownSkinLines && Math.random() < 0.5) {
            if (english) return chooseLine([skin.def.name + ' looks pretty good, commander. ' + (skin.def.emoji || '✨'), 'I have thoughts about ' + skin.def.name + '. Mostly positive.']);
            return chooseLine(knownSkinLines);
        }
        if (wave !== null && wave > 1 && Math.random() < 0.32) return chooseLine(lang.calm);
        return chooseLine(skinLines.length ? skinLines : skinSpecific);
    }

    function reactToEvent(type, detail) {
        const english = isEnglish();
        const lang = english ? pikoThoughts.en : pikoThoughts.tr;
        let lines = lang.idle;
        if (type === 'upgrade') {
            if (typeof playBattleCue === 'function') playBattleCue('upgrade');
            const key = detail && detail.key;
            const attackKeys = ['damage', 'attackSpeed', 'critChance', 'critMult', 'multishot', 'bounce', 'knockback', 'range'];
            const defenseKeys = ['maxHp', 'hpRegen', 'armor', 'thorns', 'shield', 'lifesteal'];
            const economyKeys = ['goldBonus', 'waveGold', 'crystalChance', 'interest'];
            lines = attackKeys.includes(key) ? lang.attack : defenseKeys.includes(key) ? lang.defense : economyKeys.includes(key) ? lang.economy : lang.upgrade;
            if (detail && detail.name) lines = [english ? 'Upgrade confirmed: ' + detail.name + '. Let us see the payoff.' : 'Yükseltme onaylandı: ' + detail.name + '. Şimdi etkisini görelim.', ...lines];
        } else if (type === 'lootbox') {
            if (typeof playBattleCue === 'function') playBattleCue('lootbox');
            const rarity = detail && detail.rarity;
            const kind = detail && detail.kind;
            const count = detail && Number.isInteger(detail.count) ? detail.count : 1;
            const itemName = kind === 'tower-skin' ? (english ? 'tower skin' : 'kule skini')
                : kind === 'companion-skin' ? (english ? 'companion skin' : 'yoldaş skini')
                : (english ? 'equipment' : 'eşya');
            if (rarity === 'legendary' || rarity === 'mythic') {
                lines = english
                    ? ['Whoa—' + rarity + ' signal detected! That ' + itemName + ' is not ordinary loot, commander.', 'My scanners just lit up. A ' + rarity + ' find! Please tell me you saw that too.']
                    : ['Dur bir saniye—' + rarity + ' sinyali algıladım! Bu ' + itemName + ' sıradan bir ganimet değil komutan.', 'Tarayıcılarım parladı. ' + rarity + ' ganimet! Lütfen bunu sen de gördün.'];
            } else if (rarity === 'epic' || rarity === 'super_rare') {
                lines = english
                    ? ['A promising signal in that ' + itemName + ' crate. Not bad, commander.', 'I logged the ' + rarity + ' result. The crate was worth opening.']
                    : ['Bu ' + itemName + ' sandığında umut verici bir sinyal var. Fena değil komutan.', rarity + ' sonucu kaydettim. Sandığı açmaya değdi.'];
            } else {
                lines = english
                    ? [count > 1 ? 'Multiple crates opened. I counted every result—someone has to stay organized.' : 'Crate opened. I am checking the contents now.', 'I logged the new drop. Let us see how it fits the build.']
                    : [count > 1 ? 'Birden fazla sandık açıldı. Her sonucu saydım; düzeni korumak birinin işi.' : 'Sandık açıldı. İçindekileri tarıyorum.', 'Yeni ganimeti kaydettim. Bakalım dizilimimize nasıl uyacak.'];
            }
        } else if (type === 'boss') {
            const bossName = detail && detail.name;
            const wave = detail && Number.isFinite(Number(detail.wave)) ? Number(detail.wave) : null;
            lines = english
                ? ['Boss signature detected. Stay sharp, commander—I will track its movements.', 'That is no ordinary enemy. I am boosting threat scans; keep your defenses ready.']
                : ['Boss sinyali algılandı. Dikkatli ol komutan, hareketlerini takip edeceğim.', 'Bu sıradan bir düşman değil. Tehdit taramasını artırıyorum; savunmayı hazır tut.'];
            if (bossName) lines.unshift(english ? bossName + ' has entered the field. This could get interesting.' : bossName + ' sahaya çıktı. Bu iş ilginçleşecek.');
            if (wave !== null && wave % 5 === 0) lines.unshift(english ? 'Milestone wave ' + wave + '—and a boss to match. Let us make it count.' : wave + '. dönüm dalgası ve karşımızda bir boss. Bu fırsatı değerlendirelim.');
        } else if (type === 'bossKill') {
            const bossName = detail && detail.name;
            const crystals = detail && Number.isFinite(Number(detail.crystals)) ? Math.max(0, Math.round(Number(detail.crystals))) : 0;
            lines = english
                ? ['Boss neutralized. That is one less nightmare between us and the next wave.', 'Excellent work, commander. Threat removed; I am already scanning for the next one.']
                : ['Boss etkisiz hâle getirildi. Bir sonraki dalgaya kadar bir kabus eksildi.', 'Harika iş komutan. Tehdit temizlendi; şimdiden sıradakini tarıyorum.'];
            if (bossName) lines.unshift(english ? bossName + ' is down. I am saving that result to my highlight reel.' : bossName + ' düştü. Bu sonucu en iyi anlar kaydıma ekliyorum.');
            if (crystals > 0) lines.unshift(english ? 'Threat cleared. I counted ' + crystals + ' crystals in the reward.' : 'Tehdit temizlendi. Ödülde ' + crystals + ' kristal saydım.');
        } else if (type === 'wave') lines = lang.newWave;
        else if (type === 'danger') lines = lang.lowGold;
        if (type === 'boss' && window.TowerNarrativeV12 && typeof getStoryProgress === 'function') {
            const veteranLine = window.TowerNarrativeV12.pikoLine(getStoryProgress(), english, 'boss');
            if (veteranLine) lines = [veteranLine, ...lines];
        }
        showLine(chooseLine(lines));
    }
    window.pikoReactEvent = reactToEvent;
    function showLine(line) {
        syncMascot();
        bubble.textContent = line;
        const rect = mascot.getBoundingClientRect();
        const bubbleWidth = Math.min(260, window.innerWidth - 32);
        bubble.style.left = Math.max(8, Math.min(window.innerWidth - bubbleWidth - 8, rect.left + rect.width / 2 - bubbleWidth / 2)) + 'px';
        bubble.style.top = Math.max(8, rect.top - 64) + 'px';
        bubble.style.width = bubbleWidth + 'px';
        bubble.style.right = 'auto';
        bubble.style.bottom = 'auto';
        bubble.classList.add('is-visible');
        mascot.classList.remove('mascot-react');
        void mascot.offsetWidth;
        mascot.classList.add('mascot-react');
        clearTimeout(hideBubbleTimer);
        hideBubbleTimer = setTimeout(() => bubble.classList.remove('is-visible'), 3600);
    }
    function react() {
        if (document.body.dataset.gameMode === 'endless' && window.MetaUI && window.FieldSurvey) {
            window.MetaUI.open('field');
            return;
        }
        showLine(getContextLine());
    }
    // Story-specific Piko lines are spoken on mission entry and key narrative beats,
    // not only when the player happens to tap the mascot.
    const pikoStoryEvents = {
        tr: {
            missionStart: {
                1: 'Komutan? Beni duyabiliyor musun? Güzel. Çekirdek çökmek üzere ve benim hafızamda kocaman bir boşluk var. Önce hayatta kalalım.',
                2: 'Sinyal geri döndü. Bu kez onu yalnızca duymuyoruz; bizi de duyuyor olabilir.',
                3: 'İki kayıt, iki farklı başlangıç noktası. Birini seçelim ama diğerini unutmayalım.',
                4: 'Güç rezervi yalnızca bir sistemi tamir edecek. Karar senin; ne seçersen yanında olacağım.',
                5: 'Seçiminin sonuçlarını görüyorum. İtiraf edeyim, istasyonun bu kadar hızlı tepki vermesini beklemiyordum.',
                6: 'Bu panelleri tanıyorum. Bu imkânsız, çünkü bu bölgeye daha önce geldiğimi hatırlamıyorum.',
                7: 'Yükseltici sinyali büyütüyor. Onu kapatabilirsek belki ilk kez sessizliği duyabiliriz.',
                8: 'Bu oda hafızamda var ama içinde olmamamız gerekiyor. Lütfen kayıtları birlikte kontrol edelim.',
                9: 'Bağlantıyı kur. Korktuğumu söylemeyeceğim; sensörlerim zaten bunu benden önce söyleyecek.',
                10: 'Aşağıya iniyoruz. İstasyon planında bu kat yok… ama kapı benim geldiğimi biliyor.',
                11: 'Bu ağ istasyondan daha eski. Bir de röleler bana cevap veriyor. Bunların hiçbirini sevmiyorum.',
                12: 'Arşiv beni adıyla çağırdı. Komutan, bu kayıtları birlikte dinlememiz gerekiyor.'
            },
            combatClear: 'Tehdit temizlendi. Bir saniye… sinyal hâlâ burada. Bu düşmanlarla birlikte gelmedi.',
            choiceMade: 'Seçimini kaydettim. Sonuçlarını birlikte göreceğiz; fikrini değiştirirsen bunu da söyleyebilirsin.',
            clueFound: 'İpucunu kaydettim. Tek başına bir cevap değil ama örüntü biraz daha netleşti.',
            memoryConflict: 'Bu kayıt benim hatırladıklarımla çelişiyor. Hangisine güveneceğimi bilmiyorum… henüz.',
            archiveRecord: 'Bu sesin bana ait olması gerekiyor. Ama dinlerken kendimi dışarıdan duyuyorum.'
        },
        en: {
            missionStart: {
                1: 'Commander? Can you hear me? Good. The core is failing and my memory has a rather large hole in it. Let us survive first.',
                2: 'The signal is back. This time we are not just hearing it; it may be hearing us too.',
                3: 'Two records, two different origins. Choose one, but let us not forget the other.',
                4: 'The reserve can fully restore one system. Your call; whichever you choose, I am with you.',
                5: 'I can see the consequences of your choice. I did not expect the station to react this quickly.',
                6: 'I recognize these panels. That is impossible; I do not remember being here before.',
                7: 'The amplifier is strengthening the signal. If we shut it down, maybe we can finally hear the silence.',
                8: 'I remember this room, but we are not supposed to be here. Please, let us check the records together.',
                9: 'Reconnect us. I will not say I am afraid; my sensors will probably say it for me.',
                10: 'We are going down. This level is not on the station plans… but the door knows I am here.',
                11: 'This network is older than the station, and the relays answer me. I dislike both facts.',
                12: 'The archive called me by name. Commander, we need to listen to these records together.'
            },
            combatClear: 'Threat cleared. Wait… the signal is still here. It did not arrive with those hostiles.',
            choiceMade: 'I logged your choice. We will face the consequences together; if you change your mind, tell me.',
            clueFound: 'Clue logged. It is not an answer yet, but the pattern is a little clearer.',
            memoryConflict: 'This record contradicts what I remember. I do not know which version to trust… yet.',
            archiveRecord: 'That voice is supposed to be mine. But listening to it feels like hearing myself from outside.'
        }
    };
    window.pikoStoryEvent = function(eventName, missionNumber) {
        if (document.body?.dataset?.gameMode !== 'story') return;
        const bank = pikoStoryEvents[isEnglish() ? 'en' : 'tr'];
        const eventValue = bank[eventName];
        const line = eventName === 'missionStart' && eventValue && typeof eventValue === 'object'
            ? eventValue[Number(missionNumber) || 1] : eventValue;
        if (line) showLine(line);
    };
    function isGameVisible() {
        const menu = document.getElementById('mode-main-menu');
        return document.visibilityState === 'visible' && (!menu || menu.classList.contains('menu-hidden'));
    }
    function scheduleAmbientLine() {
        clearTimeout(ambientTimer);
        if (ambientCount >= MAX_AMBIENT_LINES) return;
        ambientTimer = setTimeout(() => {
            if (document.body.dataset.gameMode !== 'endless' && isGameVisible() && !bubble.classList.contains('is-visible') && !mascot.classList.contains('is-dragging')) {
                showLine(getContextLine());
                ambientCount++;
            }
            scheduleAmbientLine();
        }, 36000 + Math.random() * 30000);
    }

    function initializeMascotDrag() {
        if (dragInitialized || !pointerStart) return;
        // Do not alter fixed positioning on pointerdown: mobile Safari can
        // re-map fixed coordinates when its visual viewport/browser chrome shifts.
        // Only switch to explicit coordinates after a real drag has started.
        mascot.style.animation = 'none';
        mascot.style.left = pointerStart.left + 'px';
        mascot.style.top = pointerStart.top + 'px';
        mascot.style.right = 'auto';
        mascot.style.bottom = 'auto';
        mascot.style.transform = 'translate3d(0,0,0)';
        mascot.classList.remove('mascot-react');
        dragInitialized = true;
    }

    function applyDragPosition() {
        dragFrame = 0;
        if (!pointerStart || !pendingPointer || !dragInitialized) return;
        const dx = pendingPointer.x - pointerStart.x;
        const dy = pendingPointer.y - pointerStart.y;
        const maxLeft = Math.max(0, window.innerWidth - mascot.offsetWidth);
        const maxTop = Math.max(0, window.innerHeight - mascot.offsetHeight);
        const left = Math.max(0, Math.min(maxLeft, pointerStart.left + dx));
        const top = Math.max(0, Math.min(maxTop, pointerStart.top + dy));
        mascot.style.transform = 'translate3d(' + (left - pointerStart.left) + 'px,' + (top - pointerStart.top) + 'px,0)';
    }

    mascot.addEventListener('pointerdown', (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        event.preventDefault();
        const rect = mascot.getBoundingClientRect();
        pointerStart = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
        moved = false;
        dragInitialized = false;
        pendingPointer = { x: event.clientX, y: event.clientY };
        // A tap leaves the mascot's original CSS position completely untouched.
        mascot.setPointerCapture?.(event.pointerId);
    });
    mascot.addEventListener('pointermove', (event) => {
        if (!pointerStart) return;
        pendingPointer = { x: event.clientX, y: event.clientY };
        const dx = event.clientX - pointerStart.x;
        const dy = event.clientY - pointerStart.y;
        if (!moved && Math.hypot(dx, dy) > 5) {
            moved = true;
            initializeMascotDrag();
            mascot.classList.add('is-dragging');
        }
        if (moved && !dragFrame) dragFrame = requestAnimationFrame(applyDragPosition);
    });
    function finishPointer(event, cancelled = false) {
        if (!pointerStart) return;
        // pointercancel coordinates may be stale or reported as (0, 0) on mobile.
        // Keep the last actual pointermove position rather than teleporting the mascot.
        if (!cancelled && event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
            pendingPointer = { x: event.clientX, y: event.clientY };
        }
        if (dragFrame) {
            cancelAnimationFrame(dragFrame);
            dragFrame = 0;
            if (moved) applyDragPosition();
        }
        const wasDragged = moved;
        if (wasDragged && dragInitialized && pendingPointer) {
            const dx = pendingPointer.x - pointerStart.x;
            const dy = pendingPointer.y - pointerStart.y;
            const maxLeft = Math.max(0, window.innerWidth - mascot.offsetWidth);
            const maxTop = Math.max(0, window.innerHeight - mascot.offsetHeight);
            mascot.style.left = Math.max(0, Math.min(maxLeft, pointerStart.left + dx)) + 'px';
            mascot.style.top = Math.max(0, Math.min(maxTop, pointerStart.top + dy)) + 'px';
            mascot.style.transform = 'translate3d(0,0,0)';
        }
        pointerStart = null;
        pendingPointer = null;
        moved = false;
        dragInitialized = false;
        mascot.classList.remove('is-dragging');
        mascot.style.animation = '';
        // A canceled touch is not a tap; don't trigger a reaction animation on cancel.
        if (!wasDragged && !cancelled) react();
    }
    mascot.addEventListener('pointerup', (event) => finishPointer(event, false));
    mascot.addEventListener('pointercancel', (event) => finishPointer(event, true));
    mascot.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            react();
        }
    });
    syncMascot();
    if (typeof MutationObserver === 'function') new MutationObserver(syncMascot).observe(document.body,{attributes:true,attributeFilter:['data-game-mode']});
    scheduleAmbientLine();
})();


// ==========================================
// ANA MENÜ VE OYUN MODU SEÇİMİ
// ==========================================
let dailyMissionsOpenedFromMainMenu = false;

function getGameLanguage() {
    try { const language = localStorage.getItem('towerDefenseLanguage'); return ['tr','en','es','de'].includes(language) ? language : 'tr'; }
    catch (_) { return 'tr'; }
}

function refreshEndlessMenu(language = getGameLanguage()) {
    const action = document.getElementById('mode-endless-action');
    const progress = document.getElementById('mode-endless-progress');
    if (!action || !progress) return;
    const copy = ({
        tr: ['Başla', 'Devam et', 'Dalga', 'Zindan', 'Arşiv', 'Diğer bölümler', 'Sezon Geçidi', 'Görevler', 'Bir sinyal kayboldu. İstasyon hâlâ dinliyor.'],
        en: ['Start', 'Continue', 'Wave', 'Dungeon', 'Archive', 'More sections', 'Season Pass', 'Missions', 'A signal vanished. The station is still listening.'],
        de: ['Starten', 'Fortsetzen', 'Welle', 'Verlies', 'Archiv', 'Weitere Bereiche', 'Saisonpass', 'Aufgaben', 'Ein Signal ist verschwunden. Die Station hört weiter zu.'],
        es: ['Empezar', 'Continuar', 'Oleada', 'Mazmorra', 'Archivo', 'Más secciones', 'Pase de temporada', 'Misiones', 'Una señal se perdió. La estación sigue a la escucha.']
    })[language];
    if (!copy) return;
    const set = (node, text) => { if (node && node.textContent !== text) node.textContent = text; };
    const state = typeof game !== 'undefined' && !GameModeRuntime.isStoryActive() ? game : null;
    const wave = state?.wave;
    const hasProgress = Number.isInteger(wave) && wave >= 1 &&
        (wave > 1 || state.highestWave > 1 || state.waveKills > 0 || state.stats?.totalKills > 0);
    set(action, copy[hasProgress ? 1 : 0]);
    set(progress, hasProgress ? `${copy[2]} ${new Intl.NumberFormat(language).format(wave)}` : '');
    progress.hidden = !hasProgress;
    set(document.querySelector('#mode-menu-dungeon .mode-menu-tool-label'), copy[3]);
    set(document.querySelector('#mode-menu-archive .mode-menu-tool-label'), copy[4]);
    set(document.querySelector('#mode-menu-more summary'), copy[5]);
    set(document.querySelector('#mode-menu-season-pass .mode-menu-tool-label'), copy[6]);
    set(document.querySelector('#mode-menu-daily-missions .mode-menu-tool-label'), copy[7]);
    set(document.getElementById('mode-menu-subtitle'), copy[8]);
}

function enterGameMode(mode) {
    if (mode !== 'endless') return;
    const menu = document.getElementById('mode-main-menu');
    if (menu) menu.classList.add('menu-hidden');
    dailyMissionsOpenedFromMainMenu = false;
    document.body.dataset.gameMode = 'endless';
    // Record today's starting stats before the first enemy, not on first opening the board.
    if (typeof game !== 'undefined') readDailyMissionState();
    if (typeof isPaused !== 'undefined') {
        isPaused = false;
        syncPlaybackControls();
    }
    if (typeof resizeCanvas === 'function') resizeCanvas();
}

function openDailyMissionsFromMainMenu() {
    dailyMissionsOpenedFromMainMenu = true;
    if (typeof isPaused !== 'undefined') isPaused = true;
    const menu = document.getElementById('mode-main-menu');
    if (menu) menu.classList.add('menu-hidden');
    openDailyMissionsModal();
}

function returnToMainMenu() {
    clearBattleNotices();
    if (typeof clearBattleUpgradeReceipt === 'function') clearBattleUpgradeReceipt();
    if (GameModeRuntime.isStoryActive() && typeof exitStoryBattle === 'function') { exitStoryBattle(true); return; }
    if (typeof saveGame === 'function') saveGame(true);
    if (typeof updateStoryUnlockUI === 'function') updateStoryUnlockUI();
    if (typeof refreshEndlessMenu === 'function') refreshEndlessMenu();
    if (typeof isPaused !== 'undefined') isPaused = true;
    dailyMissionsOpenedFromMainMenu = false;
    const menu = document.getElementById('mode-main-menu');
    if (menu) menu.classList.remove('menu-hidden');
    const drawer = document.getElementById('upgrade-drawer');
    if (drawer) drawer.classList.add('-translate-x-full');
    if (typeof isDrawerOpen !== 'undefined') isDrawerOpen = false;
    if (typeof syncHudPositionsWithDrawer === 'function') syncHudPositionsWithDrawer();
    ['daily-missions-modal','achievements-modal','settings-modal','theme-modal','confirm-modal','auth-modal','update-notes-modal','lootbox-anim-modal'].forEach(id => {
        const modal = document.getElementById(id);
        if (modal) {
            if (modal.open && typeof modal.close === 'function') modal.close();
            modal.classList.add('hidden'); modal.classList.remove('flex');
        }
    });
}

// DİL DESTEĞİ — Türkçe / English
// UI metinleri çevrilir; oyun kayıtları ve mekanikler değişmez.
// ==========================================
const GAME_TRANSLATIONS = {
    "SAVUNMA PROTOKOLÜ · 01": "DEFENSE PROTOCOL · 01",
    "KULE SAVUNMA": "TOWER DEFENSE",
    "Nasıl bir mücadeleye hazırsın, komutan? Bir dünyayı kurtar ya da sınırlarını sonsuza kadar zorla.": "What challenge are you ready for, Commander? Save a world or push your limits forever.",
    "Hikâye Modu": "Story Mode",
    "Dünyaları keşfet, yeni tehditlerle yüzleş ve final boss'una ulaş. Hikâye yolculuğu hazırlanıyor.": "Explore worlds, face new threats, and reach the final boss. The story campaign is in development.",
    "Bilinmeyen sinyali araştır, ekibini kur ve istasyonun sırrını ortaya çıkar.": "Investigate the unknown signal, assemble your crew, and uncover the station's secret.",
    "Bölüme gir": "Enter chapter",
    "ATLA": "SKIP",
    "Yakında gelecek": "Coming soon",
    "Sonsuz Mod": "Endless Mode",
    "Mevcut savunmana devam et. Dalga sınırı yok; rekorunu geliştir, giderek güçlenen düşmanlara dayan.": "Continue your current defense. No wave limit—beat your record and survive increasingly powerful enemies.",
    "Savunmaya başla": "Start defending",
    "İLERLEMEN KORUNUR · SAVAŞ DENGESİ DEĞİŞMEZ": "YOUR PROGRESS IS PRESERVED · GAME BALANCE IS UNCHANGED",
    "Giriş Yap": "Log In",
    "Can": "Health",
    "Kalkan": "Shield",
    "Yenileme:": "Regeneration:",
    "Zırh:": "Armor:",
    "DALGA 1": "WAVE 1",
    "BOSS": "BOSS",
    "Düşman:": "Enemies:",
    "Oto İlerle": "Auto Advance",
    "HASAR": "DAMAGE",
    "ATIŞ HIZI": "FIRE RATE",
    "KRİTİK": "CRIT",
    "ÇOKLU": "MULTI",
    "Menzil": "Range",
    "Hasar": "Damage",
    "ÇEKİRDEK AŞIRI YÜKLENDİ!": "CORE OVERLOADED!",
    "Kule onarılıyor ve güvenli dalgaya çekiliyor...": "Tower repairing and retreating to a safe wave...",
    "Sistem Paneli": "System Panel",
    "CAN": "HP",
    "ZIRH": "ARMOR",
    "HIZ": "SPEED",
    "Saldırı": "Attack",
    "Savunma": "Defense",
    "Ekonomi": "Economy",
    "Yoldaş": "Companions",
    "Envanter": "Inventory",
    "Kutular": "Crates",
    "Prestij": "Prestige",
    "Kumar": "Casino",
    "Sıralama": "Leaderboard",
    "Aktif Yoldaş Görünümü:": "Active Companion Skin:",
    "Skin Değiştir": "Change Skin",
    "Kuşanılan Eşyalar (Maks 3)": "Equipped Items (Max 3)",
    "Envanterdeki Eşyalar (": "Inventory Items (",
    "Nadirlik: En Yüksek": "Rarity: Highest",
    "Tüm nadirlikler": "All rarities",
    "Nadir": "Rare",
    "Süper nadir": "Super Rare",
    "Epik": "Epic",
    "Mitik": "Mythic",
    "Efsanevi": "Legendary",
    "Tüm türler": "All types",
    "Hasar çarpanı": "Damage multiplier",
    "Kritik şans": "Critical chance",
    "Kritik hasar": "Critical damage",
    "Saldırı hızı": "Attack speed",
    "Can çalma": "Lifesteal",
    "Altın": "Gold",
    "Kalkan": "Shield",
    "Çoklu atış": "Multishot",
    "Aktif Kule Görünümü": "Active Tower Skin",
    "Klasik Plazma Kulesi": "Classic Plasma Tower",
    "AKTİF": "EQUIPPED",
    "Aktif Yoldaş Görünümü": "Active Companion Skin",
    "Koleksiyon: 0/0": "Collection: 0/0",
    "Eşya & Kuantum Sandığı": "Item & Quantum Crate",
    "ve özel eşyalar düşür!": "and special items!",
    "Açılan Eşya: 0 / 0": "Items opened: 0 / 0",
    "Kule Skin Kutusu": "Tower Skin Crate",
    "ve özel Kule Skinleri içerir!": "contains special Tower Skins!",
    "Açılan Kule Skini: 1 / 26": "Tower Skins unlocked: 1 / 26",
    "Yoldaş Skin Kutusu": "Companion Skin Crate",
    "Yörüngedeki yoldaşların için": "For your orbiting companions",
    "görünümleri!": "skins!",
    "Açılan Yoldaş Skini: 1 / 10": "Companion Skins unlocked: 1 / 10",
    "Kutu Düşme Oranları:": "Crate Drop Rates:",
    "EVRİM GEÇİR": "EVOLVE",
    "Sıfırlama:": "Reset:",
    "Dalganı sıfırlayarak Ruh Taşı kazan. (En az Başlangıç + 10. Dalgaya ulaşmalısın)": "Reset your wave to earn Soul Stones. (Reach at least Starting Wave + 10.)",
    "Kazanılacak:": "To earn:",
    "Gereken: Dalga 10": "Required: Wave 10",
    "SIFIRLA": "RESET",
    "Kristal Kumarhanesi": "Crystal Casino",
    "Para Birimi: Kristal": "Currency: Crystals",
    "Bahis Miktarı (Kristal):": "Bet Amount (Crystals):",
    "RULET": "ROULETTE",
    "BLACKJACK": "BLACKJACK",
    "KUANTUM": "QUANTUM",
    "ÇARK HAZIR": "WHEEL READY",
    "Renk seç, çarkı ve topu döndür!": "Pick a color, then spin the wheel and ball!",
    "KIRMIZI (x2)": "RED (x2)",
    "YEŞİL (x14)": "GREEN (x14)",
    "SİYAH (x2)": "BLACK (x2)",
    "Kasa (Bot):": "Dealer (Bot):",
    "Bekleniyor...": "Waiting...",
    "Sen (Oyuncu):": "You (Player):",
    "Kristal bahsini gir ve Dağıt'a bas.": "Enter your crystal bet and press Deal.",
    "KARTLARI DAĞIT": "DEAL CARDS",
    "KART ÇEK (HIT)": "HIT",
    "KAL (STAND)": "STAND",
    "FREKANSI BAŞLAT": "START FREQUENCY",
    "KÜRESEL LİDERLİK TABLOSU": "GLOBAL LEADERBOARD",
    "En yüksek dalgaya ulaşan kule komutanları ve aktif skinleri": "Tower commanders with the highest waves and their equipped skins",
    "Yenile": "Refresh",
    "Misafir Komutan": "Guest Commander",
    "Sıralamaya girmek için hesap aç!": "Create an account to appear on the leaderboard!",
    "Hesap Bağla": "Link Account",
    "En Yüksek Dalga": "Highest Wave",
    "Kule Hasarı": "Tower Damage",
    "Hesap & Bulut Sistemi": "Account & Cloud System",
    "Sunucu Durumu:": "Server Status:",
    "Hazır": "Ready",
    "arkadaşlarınla yarış!": "compete with your friends!",
    "Kayıt Ol": "Sign Up",
    "Kullanıcı Adı (Sıralamada Görünecek Adın):": "Username (shown on leaderboard):",
    "Şifre:": "Password:",
    "HESABA GİRİŞ YAP": "LOG IN",
    "VEYA TEK TIKLA": "OR WITH ONE CLICK",
    "Google ile Hızlı Bağlan": "Continue with Google",
    "Aktif Komutan Hesabı": "Active Commander Account",
    "Oyuncu": "Player",
    "Son Bulut Kaydı: Az önce": "Last Cloud Save: Just now",
    "Buluta Kaydet": "Save to Cloud",
    "Buluttan Çek": "Load from Cloud",
    "Hesaptan Çıkış Yap": "Log Out",
    "Hesabımı Kalıcı Olarak Sil": "Permanently Delete My Account",
    "Gizlilik Politikası": "Privacy Policy",
    "Tema Seçimi": "Theme Selection",
    "Ayarlar & Cihaz Modu": "Settings & Device Mode",
    "Dil / Language": "Language / Dil",
    "Dil tercihin bu cihazda hatırlanır.": "Your language preference is saved on this device.",
    "Cihaz Ekran Optimizasyonu:": "Device Display Optimization:",
    "Telefon": "Phone",
    "Tablet": "Tablet",
    "PC": "PC",
    "Genel İstatistikler": "General Statistics",
    "Toplam Düşman:": "Total Enemies:",
    "Boss Kesen:": "Bosses Defeated:",
    "En Yüksek Dalga:": "Highest Wave:",
    "Oyunu sıfırla:": "Reset game:",
    "Sıfırla": "Reset",
    "Onaylıyor musun?": "Are you sure?",
    "İptal": "Cancel",
    "Onayla": "Confirm",
    "KUANTUM MÜHRÜ KIRILIYOR...": "BREAKING THE QUANTUM SEAL...",
    "Hızlı Aç": "Quick Open",
    "KUTU AÇILDI!": "CRATE OPENED!",
    "KAZANILAN ÖDÜLLER": "REWARDS EARNED",
    "Kopya ödüllerden +10 Kristal iade edildi!": "+10 Crystals refunded for duplicate rewards!",
    "Tekrar Aç": "Open Again",
    "Harika! (Kapat)": "Great! (Close)",
    "Günlük Görevler": "Daily Quests",
    "Günlük hedefler": "Daily objectives",
    "Hedefleri tamamla, altın ve kristal kazan. Görevler yerel gün değiştiğinde yenilenir.": "Complete objectives to earn gold and crystals. Quests reset when the local day changes.",
    "SAVAŞ ALANINA DÖN": "RETURN TO BATTLEFIELD",
    "KOMUTAN DOSYASI": "COMMANDER DOSSIER",
    "Başarımlar & İstatistikler": "Achievements & Statistics",
    "İlerlemen mevcut kayıt verilerinden hesaplanır; eski kayıtların sıfırlanmaz.": "Progress is calculated from your current save data; existing saves are not reset.",
    "Komutan rozeti": "Commander Badge",
    "⚔️ Yeni Komutan": "⚔️ New Commander",
    "Başarım ilerlemesi": "Achievement Progress",
    "tamamlandı": "completed",
    "Müzik": "Music",
    "En yüksek dalga": "Highest Wave",
    "İmha edilen": "Defeated",
    "Yenilen boss": "Bosses defeated",
    "Oyun süresi": "Play time",
    "Kule görünümleri": "Tower skins",
    "Eşya koleksiyonu": "Item collection",
    "Eldeki altın": "Gold held",
    "Başarım koleksiyonu": "Achievement collection",
    "Ödüller otomatik hesaplanır": "Rewards are calculated automatically",
    "OYUNA DÖN": "RETURN TO GAME",
    "BÜYÜK SEZON GÜNCELLEMESİ": "MAJOR SEASON UPDATE",
    "Kule Savunma": "Tower Defense",
    "Savaş anları • Boss girişi • Özgün ses efektleri": "Battle moments • Boss entrances • Original sound effects",
    "V2.3 • Savaşın ritmi": "V2.3 • The rhythm of battle",
    "V2.1 • Envanter 2.0": "V2.1 • Inventory 2.0",
    "Komutan başarımları": "Commander achievements",
    "Yeni Kuzey Işıkları savaş alanı": "New Northern Lights battlefield",
    "Özgün sentetik ambient": "Original synthetic ambient",
    "Önceki güncellemeler korunuyor": "Previous updates preserved",
    "Geliştirme durumu": "Development status",
    "Bildirim": "Notification",
    "SAVUNMA HATTI": "DEFENSE LINE",
    "DALGA 01": "WAVE 01",
    "Temas bekleniyor.": "Awaiting contact.",
    "SFX AÇIK": "SFX ON",
    "Geri": "Back",
    "Devam Et": "Continue",
    "Satın Al": "Buy",
    "Yükselt": "Upgrade",
    "Maksimum": "Maximum",
    "Yetersiz Altın": "Not enough gold",
    "Yetersiz Kristal": "Not enough crystals",
    "Kapalı": "Closed",
    "Açık": "On",
    "Başarılı": "Success",
    "Hata": "Error",
    "Yükleniyor...": "Loading...",
    "Kaydediliyor...": "Saving...",
    "Kaydedildi": "Saved",
    "Durduruldu": "Paused",
    "Devam": "Resume",
    "Dalgayı Bitir": "End Wave",
    "Dalga": "Wave",
    "Altın": "Gold",
    "Kristal": "Crystals",
    "Ruh": "Soul",
    "Kristaller": "Crystals",
"Ana Menü": "Main Menu",
    "Görevler": "Quests",
    "Günlük Görevler": "Daily Quests",
    "Görevleri görüntüle ve ödüllerini topla.": "View your daily objectives and claim rewards.",
    "Günlük hedefler": "Daily objectives",
    "KUZEY IŞIKLARI SEZONU": "NORTHERN LIGHTS SEASON",
    "Hedefleri tamamla, altın ve kristal kazan. Görevler yerel gün değiştiğinde yenilenir.": "Complete objectives to earn gold and crystals. Quests reset when the local day changes.",
    "Günlük görevler bu cihazda saklanır ve istemci tarafında hesaplanır. Ödüller rekabetçi veya gerçek para değeri taşıyan ödüller değildir.": "Daily quests are stored on this device and calculated on the client. Rewards have no competitive or real-money value.",
    "SAVAŞ ALANINA DÖN": "RETURN TO BATTLEFIELD",
    "ANA MENÜYE DÖN": "RETURN TO MAIN MENU",
    "Tehdit Temizliği": "Threat Cleanup",
    "Bugün 50 düşman imha et": "Destroy 50 enemies today",
    "Boss Avı": "Boss Hunt",
    "Bugün 1 boss yen": "Defeat 1 boss today",
    "Nöbet Mesaisi": "On Duty",
    "Bugün 10 dakika savaş alanında kal": "Stay on the battlefield for 10 minutes today",
    "Dalga Dalgaya": "Wave Runner",
    "Bugün 5 dalga ilerle": "Advance 5 waves today",
    "ödül alındı": "rewards claimed",
    "ÖDÜLÜ AL": "CLAIM REWARD",
    "ALINDI ✓": "CLAIMED ✓",
    "DEVAM ET": "IN PROGRESS",
    "Hikâye modu için dünya haritası, bölüm ilerlemesi ve boss finalleri hazırlanıyor. Şimdilik Sonsuz Mod oynanabilir; mevcut ilerlemen güvende.": "The world map, chapter progression, and boss finales are in development. Endless Mode is playable now, and your current progress is safe.",
    "Görevler": "Quests",
    "Görev": "Quest",
    "Ayarlar": "Settings",
    "Hesap & Bulut Kayıt": "Account & Cloud Save",
    "Başarımlar ve istatistikler": "Achievements & statistics",
    "Kristal": "Crystals",
    "Ruh Taşı": "Soul Stone",
    "Yenilgi": "Defeat",
    "Yeniden Dene": "Try Again",
    "Devam Et": "Continue",
    "Savaş Alanına Dön": "Return to Battlefield",
    "Kule ağır hasar aldı! 2. yenilgide farm moduna geçilecek.": "The tower took heavy damage! Farm mode activates after a second defeat.",
    "Otomatik İlerleme Açıldı": "Auto Advance enabled",
    "Farm Modu Açıldı (4 dalga sonra oto döner)": "Farm Mode enabled (auto-advance returns after 4 waves)",
    "Farm modunda 4 dalga geçildi! Otomatik İlerleme aktif.": "Four waves cleared in Farm Mode! Auto Advance is now active.",
    "Oyun başka bir sekmede açık": "The game is open in another tab",
    "Oynamak için diğer oyun sekmesini kapatıp bu sayfayı yenile.": "Close the other game tab and refresh this page to play.",
    "Siber": "Cyber",
    "Plazma Kulesi": "Plasma Tower",
    "Kaydediliyor...": "Saving...",
    "Bulut kaydı başarılı": "Cloud save successful",
    "Bulut kaydı yüklenemedi": "Could not load cloud save",
    "Bağlantı hatası": "Connection error",
    "Günlük görev ödülü alındı!": "Daily quest reward claimed!",
    "Ödül alındı!": "Reward claimed!",
    "Yetersiz kaynak": "Insufficient resources",
    "Günlük görevler yenilendi!": "Daily quests refreshed!",
"Görevleri görüntüle": "View quests",
    "Eşyalar (": "Items (",
    "Yoldaş (": "Companions (",
    "Zırh": "Armor",
    "Sisifos'un Kayası": "Sisyphus' Rock",
    "Kanlı Kum Saati": "Bloody Hourglass",
    "Balonlu Sakız": "Bubble Gum",
    "Gölge Kunai": "Shadow Kunai",
    "Çubuk kayarken": "While the slider moves",
    "sarı": "yellow",
    "bölgede kilitle:": "lock in the zone:",
    "bölgede:": "in the zone:",
    ". Her başarı kombo çarpanını artırır, kaçırırsan kombo sıfırlanır.": ". Each success increases the combo multiplier; a miss resets the combo.",
    "Kombo Serisi: 0x (Çarpan: x1.0)": "Combo Streak: 0x (Multiplier: x1.0)",
    "Not: Sıralama puanları şu an oyun istemcisinden bildirilir; henüz sunucu tarafından oynanışla doğrulanmaz.": "Note: Leaderboard scores are currently reported by the game client and are not yet server-validated against gameplay.",
    "Sıralama değerleri şu an oyuncu istemcisinden gönderilir; sunucu tarafından doğrulanmaz. Bu nedenle hileye dayanıklı veya ödüllü rekabet için güvenilir skor sayılmaz.": "Leaderboard values are currently submitted by the player client and are not server-validated. They should not be treated as cheat-resistant scores for prize-based competition.",
    "Hesap oluşturarak ilerlemeni buluta yedekle! Telefondan kasıp tabletten veya PC'den aynı hesapla devam et ve": "Create an account to back up your progress to the cloud! Play on your phone and continue on a tablet or PC with the same account, and",
    "İsim": "Name",
    "🇹🇷 Türkçe": "🇹🇷 Turkish",
    "0 / 13 tamamlandı": "0 / 13 completed",
    "Rozet ve başarımlar mevcut oyun istatistiklerine dayanır. İstemci tarafında hesaplandıkları için tek başlarına hileye dayanıklı rekabet kanıtı değildir.": "Badges and achievements are based on current game statistics. Since they are calculated client-side, they are not by themselves proof of cheat-resistant competition.",
    "Dalga başında taktik çağrı, boss geldiğinde özel tehdit kartı ve dalga bitince altın/kristal ödül özeti. Gösterimler gerçek oyun olaylarına bağlıdır; ödülleri veya düşman dengesini değiştirmez.": "Tactical callouts at wave start, special threat cards for bosses, and gold/crystal summaries after waves. These displays reflect actual game events and do not change rewards or enemy balance.",
    "Eşyaları ada, açıklamaya, nadirliğe ve türe göre filtrele; ayrıntılarını aç ve tekrar eden envanter kayıtlarının temizlenmesini sağla.": "Filter items by name, description, rarity, and type; inspect details and clean up duplicate inventory entries.",
    "İlk boss, dalga rekorları ve imha istatistikleri profilinde takip edilir; komutan rozetleri kozmetik ilerleme sağlar.": "Your first boss, wave records, and elimination stats are tracked in your profile; commander badges provide cosmetic progression.",
    "Canvas üzerinde çizilen, hareketli aurora şeritleri, yıldız tozu ve kuantum halkalarıyla özgün sezon teması. Dış görsel veya müzik dosyası indirmez.": "An original seasonal theme with animated aurora bands, stardust, and quantum rings drawn on the canvas. No external image or music files are downloaded.",
    "Müzik düğmesiyle açılıp kapatılabilen, Web Audio API ile üretilen düşük sesli atmosferik tonlar. Otomatik başlamaz ve dış servise bağlanmaz.": "Soft atmospheric tones generated with the Web Audio API, toggled with the music button. They do not start automatically or connect to external services.",
    "Günlük görevler": "Daily quests",
    "Düşman imhası, boss savaşı, oyun süresi ve dalga ilerlemesi hedefleri. Görev başına bir kez altın/kristal ödülü; günlük sıfırlama yerel tarihe göre çalışır.": "Objectives for enemy eliminations, boss fights, playtime, and wave progress. Each quest grants gold/crystal rewards once; daily reset follows the local date.",
    "1.3.0 başarımlar, istatistikler, komutan rozetleri ve kargo dronu refleks görevi bu sürümde yer almaya devam eder.": "Version 1.3.0 achievements, statistics, commander badges, and the cargo-drone reflex challenge remain available in this release.",
    "Görevler ve ses istemci tarafındadır. Bu dal canlıya dağıtılmadı; mobil/masaüstü manuel testleri ve CI tamamlanmadan yayımlanmış sayılmaz.": "Quests and audio run client-side. This branch is not live; it should not be considered released until mobile/desktop manual tests and CI are complete.",
    "Savaş ses efektlerini kapat": "Turn battle sound effects off",
    "Savaş ses efektlerini aç": "Turn battle sound effects on",
    "BİLİNMEYEN HEDEF": "UNKNOWN TARGET",
    "TEHDİT ALGILANDI  /  ÖNCELİKLİ HEDEF": "THREAT DETECTED / PRIORITY TARGET",
    "Ağır zırh tespit edildi. Yakın menzilli darbelerine dikkat et.": "Heavy armor detected. Watch out for its close-range strikes.",
    "Topçusu": "Artillery",
    "Uzun menzilli topçu. Ateş baskısını kır ve kuleyi koru.": "Long-range artillery. Break its firing pressure and protect the tower.",
    "Vektörü": "Vector",
    "Yüksek hız ve ani atak. Saldırı penceresini iyi yakala.": "High speed and sudden attacks. Time your attack window carefully.",
    "Kriyo saldırıları algılandı. Donma etkisi ateş ritmini kesebilir.": "Cryo attacks detected. The freeze effect can interrupt your firing rhythm.",
    "Çok yönlü saldırı paterni. Kritik anlarda savunmayı koru.": "Versatile attack pattern. Protect your defense during critical moments.",
    "Ağır hedef yaklaşıyor. Kuleyi koru.": "Heavy target approaching. Protect the tower.",
    "TEHDİT ETKİSİZ HALE GETİRİLDİ": "THREAT NEUTRALIZED",
    "BOSS İMHA EDİLDİ": "BOSS ELIMINATED",
    "Ağır hedef": "Heavy target",
    "etkisiz. Savunma hattı nefes alıyor.": "neutralized. The defense line can breathe again.",
    "KRİSTAL": "CRYSTAL",
    "BÖLGE GÜVENDE  /  DALGA TAMAMLANDI": "AREA SECURE / WAVE COMPLETE",
    "TEMİZLENDİ": "CLEARED",
    "Savunma hattı ayakta. Sonraki temas için sistemler hazırlanıyor.": "The defense line stands. Systems are preparing for the next contact.",
    "KIRMIZI ALARM  /  KRİTİK DALGA": "RED ALERT / CRITICAL WAVE",
    "SAVUNMA PROTOKOLÜ  /  BOSS DALGASI": "DEFENSE PROTOCOL / BOSS WAVE",
    "YÜKSEK YOĞUNLUK  /  SÜRÜ DALGASI": "HIGH DENSITY / SWARM WAVE",
    "SAVUNMA HATTI  /  TEMAS BEKLENİYOR": "DEFENSE LINE / AWAITING CONTACT",
    "Tehdit seviyesi kritik. Bütün savunma sistemleri hazır olsun.": "Threat level critical. All defense systems, stand by.",
    "Ağır hedef sinyali bekleniyor. Pozisyonunu koru.": "Heavy target signal expected. Hold your position.",
    "Birden fazla temas algılandı. Alan kontrolünü bırakma.": "Multiple contacts detected. Maintain area control.",
    "Yeni düşman sinyalleri tespit edildi.": "New enemy signals detected.",
    "TEHDİT: KRİTİK": "THREAT: CRITICAL",
    "BOSS SİNYALİ": "BOSS SIGNAL",
    "SÜRÜ HAREKETİ": "SWARM MOVEMENT",
    "JavaScript hatası:": "JavaScript error:",
    "• Satır": "• Line",
    "Bilinmeyen Promise hatası": "Unknown promise error",
    "İşlem tamamlanamadı:": "Operation failed:",
    "Yakalanmamış Promise hatası": "Unhandled promise error",
    "Ana Menü": "Main Menu",
    "Görevleri görüntüle, tamamladığın görevlerin altın ve kristal ödüllerini topla.": "View your quests and claim gold and crystal rewards.",
    "Günlük görevleri kapat": "Close daily quests",
    "Oyun başka bir sekmede açık": "The game is open in another tab",
    "Oynamak için diğer oyun sekmesini kapatıp bu sayfayı yenile.": "Close the other game tab and refresh this page to play.",
    "Görevleri görüntüle, tamamladığın görevlerin altın ve kristal ödüllerini topla.": "View your quests and claim gold and crystal rewards.",
    "Günlük görev ödülü alındı!": "Daily quest reward claimed!",
    "Günlük görevler bu cihazda saklanır ve istemci tarafında hesaplanır. Ödüller rekabetçi veya gerçek para değeri taşıyan ödüller değildir.": "Daily quests are stored on this device and calculated client-side. Rewards have no competitive or real-money value."
};

// English translations for database-driven content (skins, items, upgrades and inspectors).
const GAME_CONTENT_TRANSLATIONS = {

    "Plazma Kulesi": "Plasma Tower",
    "DGDVRN (Altın Kaplama)": "DGDVRN (Gold-Plated)",
    "Kozmik Kara Delik": "Cosmic Black Hole",
    "Nane Kulesi": "Mint Tower",
    "Ateş Kulesi": "Fire Tower",
    "Balonlu Sakız": "Bubble Gum",
    "Siber Samuray": "Cyber Samurai",
    "Kardan Adam Kulesi": "Snowman Tower",
    "Yıldız Kruvazörü": "Star Cruiser",
    "Kızıl Ejderha": "Crimson Dragon",
    "Süpersonik Uçak": "Supersonic Jet",
    "Ormanlar Kralı Aslan": "King of the Jungle Lion",
    "Bengal Kaplanı": "Bengal Tiger",
    "Kraliyet Koltuğu": "Royal Throne",
    "Siber Meka": "Cyber Mech",
    "Ateş İblisi": "Fire Demon",
    "Yarış Arabası": "Racing Car",
    "Çılgın Maymun": "Crazy Monkey",
    "Kadim Ağaç": "Ancient Tree",
    "Uyku Emojisi": "Sleepy Emoji",
    "Bölge 51 Uzaylısı": "Area 51 Alien",
    "Gökdoğan Kuşu": "Peregrine Falcon",
    "Oyuncu Sandalyesi": "Gaming Chair",
    "Taktik Masası": "Tactical Table",
    "Sıcak Pizza": "Hot Pizza",
    "Altın Porselen": "Golden Porcelain",
    "Siber Taktik Dronu": "Cyber Tactical Drone",
    "Origami Turna": "Origami Crane",
    "Kuantum Prizma": "Quantum Prism",
    "Hayalet Ruh Küresi": "Ghost Orb",
    "Gölge Shuriken": "Shadow Shuriken",
    "Kızıl Kum Sarkacı": "Crimson Sand Pendulum",
    "Tiyatro Maskeleri": "Theater Masks",
    "Valkür Kanatları": "Valkyrie Wings",
    "Tutulma Hilali": "Eclipse Crescent",
    "Bozkurt Ruhu (Alfa)": "Grey Wolf Spirit (Alpha)",
    "Trajedi & Komedi Maskesi": "Tragedy & Comedy Mask",
    "Sisifos'un Ebedi Kayası": "Sisyphus' Eternal Boulder",
    "Kader Daktilosu": "Fate Typewriter",
    "Kanlı Kum Saati": "Crimson Hourglass",
    "Kızıl Yaylı Gölge Okçu": "Crimson Shadow Archer",
    "Hiçlik Çukuru İpi": "Void Pit Rope",
    "Yırtık Gelecek Mektubu": "Torn Letter from the Future",
    "İz Sürücü Adımları": "Tracker's Footsteps",
    "Kırık Yay Parçası": "Broken Bow Fragment",
    "Bakır Ganimet": "Copper Loot",
    "Demir Çivi": "Iron Nail",
    "Hafif Tüy": "Light Feather",
    "Minik Safir": "Tiny Sapphire",
    "Sağlam Meşe": "Sturdy Oak",
    "Paslı Dişli": "Rusty Gear",
    "Ucu Sivri Ok": "Sharp Arrow",
    "Kristal Parçası": "Crystal Shard",
    "Deri Kabza": "Leather Grip",
    "Bozkurt Dişi": "Grey Wolf Fang",
    "Optik Radar Merceği": "Optical Radar Lens",
    "Gümüş Sadak": "Silver Quiver",
    "Tüccar Yüzüğü": "Merchant's Ring",
    "Titanyum Levha": "Titanium Plate",
    "Rüzgar Tılsımı": "Wind Charm",
    "Yakut Göz": "Ruby Eye",
    "Enerji Hücresi": "Energy Cell",
    "Sıfır Noktası Modülü": "Zero-Point Module",
    "Termal Lazer Dürbünü": "Thermal Laser Scope",
    "Gölge Avcısı Yayı": "Shadow Hunter Bow",
    "Ejderha Pul Zırhı": "Dragon Scale Armor",
    "Zaman Kumları": "Sands of Time",
    "Vampir Dişi": "Vampire Fang",
    "Kararsız Plazma Çekirdeği": "Unstable Plasma Core",
    "Muramasa Plazma Kılıcı": "Muramasa Plasma Blade",
    "Aegis Yansıtıcı Kalkan": "Aegis Reflective Shield",
    "Kuantum Mıknatısı": "Quantum Magnet",
    "Valkür Kanadı": "Valkyrie Wing",
    "Ebedi Yaşam Kalbi": "Heart of Eternal Life",
    "Tanrısal Hükümdar Tacı": "Divine Sovereign Crown",
    "Ölümsüzlük Kadehi": "Chalice of Immortality",
    "Hiper-Türbin Motoru": "Hyper-Turbine Engine",
    "Kozmik Tekillik Çekirdeği": "Cosmic Singularity Core",
    "Sonsuzluk Efsanevi Yayı": "Legendary Bow of Infinity",
    "Kurt Kaan'ın Ebedi Totemi": "Kurt Kaan's Eternal Totem",
    "Plazma Hasarı": "Plasma Damage",
    "Atış Hızı": "Fire Rate",
    "Radar Menzili": "Radar Range",
    "Kritik Şansı": "Critical Chance",
    "Kritik Çarpanı": "Critical Multiplier",
    "Çoklu Atış": "Multishot",
    "Sekme (Zincir)": "Chain Bounce",
    "Şok Dalgası": "Shockwave",
    "Titanyum Gövde": "Titanium Hull",
    "Nano Onarım": "Nano Repair",
    "Reaktif Zırh": "Reactive Armor",
    "Plazma Kalkanı": "Plasma Shield",
    "Can Çalma": "Lifesteal",
    "Dikenli Zırh": "Thorn Armor",
    "Ganimet Çarpanı": "Loot Multiplier",
    "Dalga İkramiyesi": "Wave Bonus",
    "Kristal Sondajı": "Crystal Drilling",
    "Kuantum Bankası": "Quantum Bank",
    "Antik Çekirdek": "Ancient Core",
    "Altın Simyası": "Gold Alchemy",
    "Senkronize Yörünge": "Synchronized Orbit",
    "Mühendislik Verimi": "Engineering Efficiency",
    "Zaman Sıçraması": "Time Leap",
    "Standart siber savunma kulesi.": "Standard cyber-defense tower.",
    "Özel üretim saf altın kaplamalı efsanevi kule!": "A legendary tower finished in custom pure gold plating!",
    "Uzay-zamanı büken, etrafında olay ufku dönen efsanevi kara delik kulesi!": "A legendary black-hole tower that bends spacetime, with an event horizon orbiting it!",
    "Buzlu nane yaprakları ve ferahlatıcı zümrüt kristaliyle düşmanları kesen efsanevi kule!": "A legendary tower that slices enemies with icy mint leaves and a refreshing emerald crystal!",
    "Volkanik magma çekirdeği ve dönen alev halkalarıyla her şeyi kül eden efsanevi kule!": "A legendary tower that turns everything to ash with a volcanic magma core and spinning rings of fire!",
    "Şişip patlayan tatlı pembe balonlu sakız otomatı kulesi.": "A sweet pink bubble-gum machine tower that inflates and pops.",
    "Çift katana namlulu, kızıl kabuto miğferli ölümsüz Shogun kulesi.": "An immortal Shogun tower with twin katana barrels and a crimson kabuto helmet.",
    "Havuç burunlu efsanevi Kardan Adam kulesi.": "A legendary snowman tower with a carrot nose.",
    "Galaktik uzay kruvazörü kule görünümü.": "A galactic space-cruiser tower skin.",
    "Kanatlı ve boynuzlu ateş püskürten ejderha.": "A winged, horned dragon that breathes fire.",
    "Ses duvarını aşan çift türbinli F-22 avcı uçağı kulesi.": "An F-22 fighter-jet tower with twin turbines that breaks the sound barrier.",
    "Kükreyen altın yeleli aslan kulesi.": "A lion tower with a roaring golden mane.",
    "Siyah çizgili keskin pençeli kaplan kulesi.": "A tiger tower with black stripes and razor-sharp claws.",
    "Mor kadife ve altın varaklı kraliyet koltuğu.": "A royal throne upholstered in purple velvet and gold leaf.",
    "Kırmızı lazer vizörlü ağır çelik meka.": "A heavy steel mech with a red laser visor.",
    "Lav çekirdekli ve boynuzlu ateş iblisi.": "A horned fire demon with a lava core.",
    "Çift şeritli kırmızı spor yarış arabası.": "A red sports racing car with twin stripes.",
    "Muz namlulu plazma fırlatan maymun.": "A monkey that fires plasma from a banana-shaped barrel.",
    "Kök salmış yapraklı doğa koruyucusu.": "A leafy nature guardian with deep roots.",
    "Zzz efektli uyurken bile tek atan kule.": "A tower that one-shots enemies even while sleeping, with a Zzz effect.",
    "UFO tabanlı yeşil uzaylı kulesi.": "A green alien tower built on a UFO base.",
    "Açık kanatlı çevik gökdoğan kulesi.": "An agile peregrine-falcon tower with outstretched wings.",
    "RGB aydınlatmalı kırmızı-siyah oyuncu koltuğu.": "A red-and-black gaming chair with RGB lighting.",
    "Üzerinde radar haritası olan meşe masa.": "An oak table with a radar map on top.",
    "Sucuklu ve erimiş peynirli İtalyan pizzası.": "An Italian pizza topped with sausage and melted cheese.",
    "Girdaplı porselen mizahi kule skini.": "A humorous tower skin made of swirling porcelain.",
    "Göz yormayan, zarif kanatlı standart taktik yoldaş dronu.": "A standard tactical companion drone with elegant wings and a gentle look.",
    "Minimalist katlanmış kağıt turna kuşu yoldaş görünümü.": "A minimalist companion skin inspired by a folded paper crane.",
    "Yumuşak neon hatlı, sakin dönen geometrik enerji kristali.": "A geometric energy crystal with soft neon edges that rotates calmly.",
    "Dingin mavi-mor ruh halkasıyla süzülen mistik küre.": "A mystical orb drifting with a serene blue-violet spirit ring.",
    "Yörüngede sessizce süzülen mat çelik ninja yıldızı.": "A matte-steel ninja star silently gliding in orbit.",
    "Zamanı büken mini kızıl kum saati uyduları.": "Miniature crimson hourglass satellites that bend time.",
    "Trajedi ve Komedi sanatını yansıtan zarif ikili maske.": "An elegant pair of masks representing Tragedy and Comedy.",
    "Altın halesi ve zarif tüylü kanatlarıyla koruyucu melek uydusu.": "A guardian-angel satellite with a golden halo and graceful feathered wings.",
    "Karanlık güneş tutulması ve altın hilal yörünge uydusu.": "An orbital satellite themed around a dark solar eclipse and golden crescent.",
    "Gök mavisi ve altın hilal izi bırakan efsanevi Bozkurt totemi.": "A legendary Grey Wolf totem leaving sky-blue and golden crescent trails.",
    "Taban hasarı artırır. Her 10 ve 25 Sv. ekstra çarpan verir.": "Increases base damage. Grants extra multipliers every 10 and 25 levels.",
    "Her Sv. +0.055/sn atış hızı (Maks 50 Sv: 3.60/sn).": "Adds +0.055 shots/sec per level (max level 50: 3.60 shots/sec).",
    "Her Sv. +4 px nişancı menzili (Maks 40 Sv: 286 px).": "Adds +4 px attack range per level (max level 40: 286 px).",
    "Her seviye +%1.5 kritik şansı (Maks 48 Sv: %75).": "Adds +1.5% critical chance per level (max level 48: 75%).",
    "Her Sv. +0.08x ve 15 Sv.de +0.15x kritik hasar (Maks 100 Sv).": "Adds +0.08x critical damage per level and +0.15x at level 15 (max level 100).",
    "Aynı anda vurulan hedef sayısı (Maks 5 Sv: +5 Hedef).": "Number of targets hit at once (max level 5: +5 targets).",
    "Merminin yakındaki düşmana sekmesi (%60 hasar, Maks 5 Sv).": "Projectiles bounce to nearby enemies (60% damage, max level 5).",
    "Vurulan düşmanları geri iter (Maks 3 Sv).": "Knocks hit enemies backward (max level 3).",
    "Maksimum canı artırır. Her 10 ve 25 Sv. ekstra çarpan.": "Increases maximum health. Grants extra multipliers every 10 and 25 levels.",
    "Saniyede otomatik can yenileme (10 ve 25 Sv. çarpanlı).": "Automatically regenerates health every second (multipliers at levels 10 and 25).",
    "Düşman hasarını doğrudan emer (Maks %75 soğurma).": "Directly absorbs enemy damage (up to 75% absorption).",
    "Saniyede %5 otomatik yenilenen enerji kalkanı.": "An energy shield that automatically regenerates by 5% per second.",
    "Her Sv. +%0.35 can çalma (Maks 20 Sv: %7.0).": "Adds +0.35% lifesteal per level (max level 20: 7.0%).",
    "Saldırana hasarı geri yansıtır (Her Sv. +%3, Maks %75).": "Reflects damage back at attackers (+3% per level, max 75%).",
    "Her Sv. +%6 altın kazancı (Her 10 Sv. ekstra çarpan).": "Adds +6% gold earnings per level (extra multiplier every 10 levels).",
    "Dalga geçildiğinde ekstra altın ödülü verir.": "Grants bonus gold when a wave is cleared.",
    "Her Sv. +%0.45 şans ve +%8 kristal çarpanı (Maks 30 Sv).": "Adds +0.45% drop chance and +8% crystal multiplier per level (max level 30).",
    "Dalga sonu kasa faizi: Her Sv. +%0.4 (Maks 15 Sv: %6.0).": "End-of-wave bank interest: +0.4% per level (max level 15: 6.0%).",
    "İki yüzlü sahne tılsımı: Tüm kule hasarını +%100 (x2.0) katlar!": "A two-faced stage charm: doubles all tower damage (+100%, x2.0)!",
    "Durmaksızın zirveye taşınan kaya: Maksimum canı +%75 artırır.": "A boulder endlessly pushed uphill: increases maximum health by 75%.",
    "Geleceği yazan yeşil daktilo: Kritik hasar çarpanını +0.70x artırır.": "A green typewriter that writes the future: increases the critical damage multiplier by +0.70x.",
    "Kızıl kumları çatlaklardan sızan saat: Atış hızını +0.25/sn artırır.": "An hourglass leaking crimson sand through its cracks: increases fire rate by +0.25/sec.",
    "Uzun kızıl yaylı avcı ruhu: Tüm kule hasarını +%38 artırır.": "A hunter spirit with a long crimson bow: increases all tower damage by 38%.",
    "Karanlık delikten çıkış halatı: Can çalma oranını +%1.8 artırır.": "A rope out of a dark pit: increases lifesteal by 1.8%.",
    "Gizemli ayak izleri: Kule radar menzilini +25 piksel artırır.": "Mysterious footprints: increases tower radar range by 25 pixels.",
    "Tüm kule hasarını +%7 artırır.": "Increases all tower damage by 7%.",
    "Altın kazancını +%8 artırır.": "Increases gold earnings by 8%.",
    "Zırh değerini +%8 artırır.": "Increases armor by 8%.",
    "Atış hızını +0.05/sn artırır.": "Increases fire rate by +0.05/sec.",
    "Kritik şansını +%2.5 artırır.": "Increases critical chance by 2.5%.",
    "Maksimum canı +%8 artırır.": "Increases maximum health by 8%.",
    "Can yenilemesini +%8 artırır.": "Increases health regeneration by 8%.",
    "Kritik çarpanını +0.12x artırır.": "Increases the critical multiplier by +0.12x.",
    "Kristal düşme şansını +%1.0 artırır.": "Increases crystal drop chance by 1.0%.",
    "Menzili +10 piksel artırır.": "Increases range by 10 pixels.",
    "Kritik şansını +%3 artırır.": "Increases critical chance by 3%.",
    "Menzili +14 piksel artırır.": "Increases range by 14 pixels.",
    "Tüm kule hasarını +%16 artırır.": "Increases all tower damage by 16%.",
    "Altın kazancını +%18 artırır.": "Increases gold earnings by 18%.",
    "Zırh değerini +%16 artırır.": "Increases armor by 16%.",
    "Atış hızını +0.12/sn artırır.": "Increases fire rate by +0.12/sec.",
    "Kritik şansını +%5 artırır.": "Increases critical chance by 5%.",
    "Plazma kalkanını +%18 artırır.": "Increases plasma shield by 18%.",
    "Can yenilemesini +%18 artırır.": "Increases health regeneration by 18%.",
    "Kritik çarpanını +0.28x artırır.": "Increases the critical multiplier by +0.28x.",
    "Tüm kule hasarını +%32 artırır.": "Increases all tower damage by 32%.",
    "Maksimum canı +%35 artırır.": "Increases maximum health by 35%.",
    "Atış hızını +0.22/sn artırır.": "Increases fire rate by +0.22/sec.",
    "Can çalma oranını +%1.2 artırır.": "Increases lifesteal by 1.2%.",
    "Kritik çarpanını +0.50x artırır.": "Increases the critical multiplier by +0.50x.",
    "Tüm kule hasarını +%36 artırır.": "Increases all tower damage by 36%.",
    "Plazma kalkanını +%35 artırır.": "Increases plasma shield by 35%.",
    "Kristal düşme şansını +%2.0 artırır.": "Increases crystal drop chance by 2.0%.",
    "Tüm kule hasarını +%65 artırır.": "Increases all tower damage by 65%.",
    "Maksimum kule canını +%65 artırır.": "Increases maximum tower health by 65%.",
    "Altın kazancını +%55 artırır.": "Increases gold earnings by 55%.",
    "Can çalma oranını +%2.5 artırır.": "Increases lifesteal by 2.5%.",
    "Atış hızını +0.38/sn artırır.": "Increases fire rate by +0.38/sec.",
    "Tüm kule hasarını +%90 (x1.9) çarpanla katlar!": "Multiplies all tower damage by x1.9 (+90%)!",
    "Ekstra +1 Çoklu Atış hedefi sağlar!": "Grants +1 additional Multishot target!",
    "Tüm kule hasarını +%115 (x2.15) çarpanla katlar!": "Multiplies all tower damage by x2.15 (+115%)!",
    "AKTİF": "ACTIVE",
    "SAHİP": "OWNED",
    "KİLİTLİ": "LOCKED",
    "TAKILI": "EQUIPPED",
    "Çıkar": "Unequip",
    "Boş Slot": "Empty Slot",
    "Detaylar": "Details",
    "Nadirlik: En Yüksek": "Rarity: Highest First",
    "Nadirlik: En Düşük": "Rarity: Lowest First",
    "KUŞANILDI": "EQUIPPED",
    "ENVANTERDE": "IN INVENTORY",
    "EFSANEVİ": "LEGENDARY",
    "MİTİK": "MYTHIC",
    "EPİK": "EPIC",
    "SÜPER NADİR": "SUPER RARE",
    "NADİR": "RARE",
    "Eşya": "Item",
    "Açıklama yok.": "No description."
,

    "Plazma Kulesi": "Plasma Tower",
    "Siber Çekirdek": "Cyber Core",
    "Kuzey Işıkları Sezonu": "Northern Lights Season",
    "Cengiz Hakanlığı": "Cengiz Khanate",
    "Buzul Gezegeni (Kar)": "Glacial Planet (Snow)",
    "Kızıl Çöl & Kaktüs": "Crimson Desert & Cactus",
    "Derin Uzay Nebulası": "Deep Space Nebula",
    "Buubglegum Rüyası": "Bubblegum Dream",
    "Dalgalanan kutup ışıkları, yıldız tozu ve özgün sentetik ambient müzik.": "Flowing auroras, stardust, and original synthetic ambient music.",
    "15. Dalgada açılır. Destansı kılıçlar, kızıl korlar ve hakanlık mührü.": "Unlocks at wave 15. Epic swords, crimson embers, and a khanate seal.",
    "30. Dalgada açılır. Çam ağaçları, kuzey ışıkları ve kristal kar fırtınası.": "Unlocks at wave 30. Pine trees, auroras, and a crystalline snowstorm.",
    "45. Dalgada açılır. Dev kaktüsler, kum tepeleri ve çöl güneşi.": "Unlocks at wave 45. Giant cacti, sand dunes, and the desert sun.",
    "60. Dalgada açılır. Renkli nebulalar, halkalı gezegenler ve kayan yıldızlar.": "Unlocks at wave 60. Colorful nebulae, ringed planets, and shooting stars.",
    "100. Dalgada açılır. Mavi-pembe kelebekler ve uçuşan sakız balonları!": "Unlocks at wave 100. Blue-pink butterflies and floating bubble-gum balloons!",
    "Asil bozkurt ruhu taşıyan, uluyarak plazma pençesi fırlatan Efsanevi Kurt Kaan kulesi!": "The legendary Kurt Kaan tower channels a noble grey-wolf spirit and fires plasma claws with a howl!",
    "Altın güneş halesi ve siber imparatorluk çekirdeğiyle parlayan efsanevi Sunkas kulesi!": "The legendary Sunkas tower shines with a golden solar halo and a cyber-imperial core!",
    "Yüksek voltajlı Tesla bobinleri ve şok yıldırımları saçan efsanevi elektro-şok kulesi!": "A legendary electro-shock tower with high-voltage Tesla coils and crackling lightning!",
    "Durmaksızın zirveye taşınan kaya: Maksimum canı +%75 artırır.": "A boulder endlessly pushed uphill: increases maximum health by 75%.",
    "Geleceği yazan yeşil daktilo: Kritik hasar çarpanını +0.70x artırır.": "A green typewriter that writes the future: increases the critical damage multiplier by +0.70x.",
    "Kızıl kumları çatlaklardan sızan saat: Atış hızını +0.25/sn artırır.": "An hourglass leaking crimson sand through its cracks: increases fire rate by +0.25/sec.",
    "Uzun kızıl yaylı avcı ruhu: Tüm kule hasarını +%38 artırır.": "A hunter spirit with a long crimson bow: increases all tower damage by 38%.",
    "Karanlık delikten çıkış halatı: Can çalma oranını +%1.8 artırır.": "A rope out of a dark pit: increases lifesteal by 1.8%.",
    "Üzerinde \"Gelecek\" yazan kadim parşömen: Altın kazancını +%30 artırır.": "An ancient scroll marked “Future”: increases gold earnings by 30%.",
    "Lazer Dronu": "Laser Drone",
    "Buzul Küresi": "Glacier Orb",
    "Füze Botu": "Missile Bot",
    "Tamir Dronu": "Repair Drone",
    "Plazma Uydusu": "Plasma Satellite",
    "Seri plazma lazeri ateşler (5★ olduğunda kritik vurabilir).": "Fires rapid plasma lasers (can deal critical hits at 5★).",
    "Buz etkisiyle düşmanları yavaşlatır.": "Slows enemies with a freezing effect.",
    "Düşmanlara füze fırlatır.": "Launches missiles at enemies.",
    "Kuleyi onararak hayatta kalmasına yardım eder.": "Repairs the tower to help it survive.",
    "Yörüngeden plazma desteği sağlar.": "Provides plasma support from orbit.",
    "Tüm kule ve yoldaş hasarını kalıcı olarak katlar (+%20/Sv).": "Permanently increases all tower and companion damage (+20% per level).",
    "Tüm altın kazancını kalıcı olarak artırır (+%20/Sv).": "Permanently increases all gold earnings (+20% per level).",
    "Yıldızlı yoldaşların tüm hasarını katlar (+%25/Sv).": "Increases all damage dealt by star-ranked companions (+25% per level).",
    "Yükseltme altın maliyetini kalıcı düşürür (-%2/Sv, Maks -%50).": "Permanently reduces upgrade gold costs (-2% per level, max -50%).",
    "Prestij sonrası ileri dalgadan ve başlangıç altınıyla başlatır.": "After prestige, start at a later wave with starting gold.",
    "Hasar": "Damage",
    "Çarpan Hasarı": "Damage Multiplier",
    "Can": "Health",
    "Kritik Şans": "Critical Chance",
    "Kritik Hasar": "Critical Damage",
    "Saldırı Hızı": "Fire Rate",
    "Altın": "Gold",
    "Menzil": "Range",
    "Zırh": "Armor",
    "Can Yenileme": "Health Regeneration",
    "Kristal": "Crystal",
    "Kalkan": "Shield",
    "Özel": "Special",
    "Nadir": "Rare",
    "Süper Nadir": "Super Rare",
    "Epik": "Epic",
    "Mitik": "Mythic",
    "Efsanevi": "Legendary",
    "Seviye:": "Level:",
    "Mevcut:": "Current:",
    "Sınır:": "Limit:",
    "Maliyet:": "Cost:",
    "1★ Aç": "Unlock 1★",
    "Yükselt": "Upgrade",
    "Aç": "Unlock",
    "SEÇ": "SELECT"
,

    "Klasik siber savunma atmosferi.": "A classic cyber-defense atmosphere.",
    "Buz gibi su dalgalı şişe kulesi.": "A tower skin shaped like a bottle of ice-cold water with rippling waves.",
    "Alan yavaşlatma ve dondurucu şok dalgası yayar.": "Emits an area slow effect and a freezing shockwave.",
    "Yüksek patlayıcılı alan (AoE) füzesi fırlatır.": "Launches high-explosive area-of-effect (AoE) missiles.",
    "Kule Canını ve Plazma Kalkanını yüzdelik olarak onarır.": "Restores a percentage of the tower's health and plasma shield.",
    "Çoklu hedefe zincirleme yıldırım ve düşman MaksHP yüzdesi hasarı verir.": "Chains lightning across multiple targets and deals damage based on a percentage of enemy max HP.",
    "Cyber Core": "Cyber Core",
    "Siber Çekirdek": "Cyber Core"
,

    "Sunkas Kulesi": "Sunkas Tower",
    "Teyzir Kulesi": "Teyzir Tower",
    "Su Şişesi": "Water Bottle",
    "Füze Bataryası": "Missile Battery",
    "Onarım Mekaniği": "Repair Mechanic",
    "EŞYA": "ITEM",
    "KOZMETİK": "COSMETIC"

};

function localizeGameContent(value) {
    if (typeof value !== 'string') return value;
    if (['es','de'].includes(getGameLanguage()) && window.GameLocale) return GameLocale.translate(value);
    if (getGameLanguage() !== 'en') return value;
    if (Object.prototype.hasOwnProperty.call(GAME_CONTENT_TRANSLATIONS, value)) return GAME_CONTENT_TRANSLATIONS[value];
    return value.replace(/\\bSv\\./g, 'Lv.').replace(/\\bMaks\\b/g, 'Max');
}


const gameTextOriginals = new WeakMap();
const gameAttributeOriginals = new WeakMap();
let gameLanguageObserver = null;

function translateGameNode(node, language) {
    if (window.GameLocale) { GameLocale.translateNode(node, language); return; }
    if (!node) return;
    if (node.nodeType === Node.TEXT_NODE) {
        if (!gameTextOriginals.has(node)) gameTextOriginals.set(node, node.nodeValue);
        const original = gameTextOriginals.get(node);
        const trimmed = original.trim();
        if (!trimmed) return;
        const translated = language === 'en' ? localizeGameMessage(trimmed) : original;
        if (language === 'en' || translated !== undefined) {
            const leading = original.match(/^\s*/)?.[0] || '';
            const trailing = original.match(/\s*$/)?.[0] || '';
            const next = language === 'en' ? leading + translated + trailing : original;
            if (node.nodeValue !== next) node.nodeValue = next;
        }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(node.tagName)) return;
        for (const attr of ['placeholder', 'title', 'aria-label']) {
            if (node.hasAttribute(attr)) {
                let originals = gameAttributeOriginals.get(node);
                if (!originals) { originals = {}; gameAttributeOriginals.set(node, originals); }
                if (!(attr in originals)) originals[attr] = node.getAttribute(attr);
                const original = originals[attr];
                if (language === 'en') node.setAttribute(attr, localizeGameMessage(original));
                else if (language === 'tr') node.setAttribute(attr, original);
            }
        }
        for (const child of node.childNodes) translateGameNode(child, language);
    }
}

function applyGameLanguage(language) {
    const selected = ['tr','en','es','de'].includes(language) ? language : 'tr';
    document.documentElement.lang = selected;
    document.title = {tr:'Kule Savunma: Sonsuz Döngü',en:'Tower Defense: Endless Loop',es:'Defensa de torres: Bucle infinito',de:'Turmverteidigung: Endlosschleife'}[selected];
    if (gameLanguageObserver) gameLanguageObserver.disconnect();
    translateGameNode(document.body, selected);
    const eventsLabel = document.querySelector('#mode-menu-events .mode-menu-tool-label');
    if (eventsLabel) eventsLabel.textContent = {tr:'Etkinlikler',en:'Events',de:'Events',es:'Eventos'}[selected];
    const shopLabel = document.querySelector('#mode-menu-shop .mode-menu-tool-label');
    if (shopLabel) shopLabel.textContent = {tr:'Mağaza',en:'Shop',de:'Shop',es:'Tienda'}[selected];
    refreshEndlessMenu(selected);
    const selector = document.getElementById('language-select');
    if (selector) selector.value = selected;
    if (gameLanguageObserver) gameLanguageObserver.disconnect();
    gameLanguageObserver = new MutationObserver(mutations => {
        const current = localStorage.getItem('towerDefenseLanguage') || 'tr';
        for (const mutation of mutations) {
            if (mutation.type === 'childList') {
                for (const node of mutation.addedNodes) translateGameNode(node, current);
            } else if (mutation.type === 'characterData') {
                translateGameNode(mutation.target, current);
            }
        }
    });
    gameLanguageObserver.observe(document.body, { childList: true, subtree: true });
}

const GAME_DYNAMIC_TRANSLATIONS = {
    'Kule Skini Kuşanıldı': 'Tower skin equipped',
    'Yoldaş Skini Kuşanıldı': 'Companion skin equipped',
    'Cihaz modu:': 'Device mode:',
    'olarak ayarlandı.': ' set.',
    'yörüngeye yerleşti!': ' entered orbit!',
    'seviyesine yükseldi!': ' upgraded!',
    'Evrim için en az Dalga': 'Reach at least Wave',
    'olmalısın.': ' to evolve.',
    'Evrimleşildi!': 'Prestige complete!',
    'Ruh Taşı kazanıldı.': 'Soul Stones earned.',
    'Çubuk kayarken': 'While the slider moves',
    'sarı': 'yellow',
    'mavi': 'blue',
    'bölgede kilitle:': 'zone, lock at:',
    'bölgede:': 'zone:',
    'Çark zaten dönüyor!': 'The wheel is already spinning!',
    'Top dönüyor, bol şans!': 'The ball is spinning. Good luck!',
    'Rulet Kazancı:': 'Roulette winnings:',
    'KAYBETTİN!': 'YOU LOST!',
    'ŞİMDİ KİLİTLE!': 'LOCK NOW!',
    'KUSURSUZ KİLİT!': 'PERFECT LOCK!',
    'STABİL KİLİT!': 'STABLE LOCK!',
    'FREKANS KAÇTI!': 'FREQUENCY MISSED!',
    'Kombo Serisi:': 'Combo Streak:',
    'Tüm Eşyalar Açıldı!': 'All items unlocked!',
    'Açılan Eşya:': 'Items opened:',
    'Açılan Kule Skini:': 'Tower skins unlocked:',
    'Açılan Yoldaş Skini:': 'Companion skins unlocked:',
    'Koleksiyon Tamamlandı!': 'Collection Complete!',
    'Kopya ödüllerden': 'Duplicate rewards: ',
    'Kristal iade edildi!': ' Crystals refunded!',
    'Bu eşya artık mevcut değil.': 'This item is no longer available.',
    'Bu eşyaya sahip değilsin veya eşya geçersiz.': 'You do not own this item or it is invalid.',
    'Eşya çıkarıldı.': 'Item unequipped.',
    'En fazla 3 farklı eşya kuşanabilirsin!': 'You can equip up to 3 different items!',
    'Eşya kuşanıldı!': 'Item equipped!',
    'Boş Slot': 'Empty Slot',
    'Henüz eşyan yok. Kutular sekmesinden sandık aç!': 'No items yet. Open a crate from the Crates tab!',
    'Bu filtrelerle eşya bulunamadı.': 'No items match these filters.',
    'Oyun tamamen sıfırlandı.': 'Game reset completely.',
    'En Yüksek Dalga:': 'Highest Wave:',
    'Sıralama Aktif': 'Leaderboard active',
    'Hesabım': 'My Account',
    'Sıralamaya adınla girmek için hesap bağla!': 'Link an account to appear on the leaderboard!',
    'Google ile giriş başarılı,': 'Google sign-in successful,',
    'Google giriş hatası:': 'Google sign-in error:',
    'Tekrar dene.': 'Try again.',
    'Hoş geldin': 'Welcome',
    'hesabı oluşturuldu!': 'account created!',
    'Giriş Hatası:': 'Sign-in error:',
    'Bilgileri kontrol et.': 'Check your details.',
    'Liderlik tablosunda görünecek yeni komutan adını gir:': 'Enter your new commander name for the leaderboard:',
    'Komutan adı en az 3 karakter olmalı.': 'Commander name must be at least 3 characters.',
    'Bu kullanıcı adı zaten alınmış. Başka bir ad seç.': 'That username is already taken. Choose another.',
    'Önce bir hesapla giriş yapmalısın.': 'You must sign in first.',
    'Hesaptan çıkış yapıldı.': 'Signed out.',
    'Önce giriş yapmalısın!': 'You must sign in first!',
    'Son Bulut Kaydı:': 'Last cloud save:',
    'İlerlemen başarıyla buluta kaydedildi!': 'Your progress was saved to the cloud!',
    'Bulut kaydı yüklendi!': 'Cloud save loaded!',
    'Bulutta henüz kayıtlı veri bulunamadı.': 'No cloud save found yet.',
    'Buluttan veri çekilemedi.': 'Could not load data from the cloud.',
    'Elit Muhafız': 'Elite Guardian',
    'Öncü': 'Vanguard',
    'İmha Ustası': 'Master Slayer',
    'Boss Kâşifi': 'Boss Scout',
    'TAMAMLANDI ✓': 'COMPLETED ✓',
    'Günlük hedef tamamlandı:': 'Daily objective completed:',
    'altın,': 'gold,',
    'kristal!': 'crystals!',
    'Sezon müziği kapatıldı.': 'Season music turned off.',
    'Bu tarayıcıda Web Audio desteklenmiyor.': 'Web Audio is not supported in this browser.',
    'Kuzey Işıkları ambient müziği açıldı.': 'Northern Lights ambient music enabled.',
    'Müzik Açık': 'Music On',
    'Paneli Gizle': 'Hide Panel',
    'Yükseltmeleri Aç': 'Show Upgrades',
    'TEHDİT ALGILANDI  /  ÖNCELİKLİ HEDEF': 'THREAT DETECTED / PRIORITY TARGET',
    'Ağır zırh tespit edildi. Yakın menzilli darbelerine dikkat et.': 'Heavy armor detected. Watch out for close-range strikes.',
    'Uzun menzilli topçu. Ateş baskısını kır ve kuleyi koru.': 'Long-range artillery. Break its firing pressure and protect the tower.',
    'Yüksek hız ve ani atak. Saldırı penceresini iyi yakala.': 'High speed and sudden attacks. Time your attack window carefully.',
    'Kriyo saldırıları algılandı. Donma etkisi ateş ritmini kesebilir.': 'Cryo attacks detected. Freezing effects can interrupt your firing rhythm.',
    'Çok yönlü saldırı paterni. Kritik anlarda savunmayı koru.': 'Multi-directional attack pattern. Protect your defenses at critical moments.',
    'Ağır hedef yaklaşıyor. Kuleyi koru.': 'Heavy target approaching. Protect the tower.',
    'TEHDİT ETKİSİZ HALE GETİRİLDİ': 'THREAT NEUTRALIZED',
    'BOSS İMHA EDİLDİ': 'BOSS DESTROYED',
    'BÖLGE GÜVENDE  /  DALGA TAMAMLANDI': 'AREA SECURE / WAVE COMPLETE',
    'Savunma hattı ayakta. Sonraki temas için sistemler hazırlanıyor.': 'Defense line holding. Systems preparing for the next contact.',
    'KIRMIZI ALARM  /  KRİTİK DALGA': 'RED ALERT / CRITICAL WAVE',
    'SAVUNMA PROTOKOLÜ  /  BOSS DALGASI': 'DEFENSE PROTOCOL / BOSS WAVE',
    'YÜKSEK YOĞUNLUK  /  SÜRÜ DALGASI': 'HIGH DENSITY / SWARM WAVE',
    'SAVUNMA HATTI  /  TEMAS BEKLENİYOR': 'DEFENSE LINE / AWAITING CONTACT',
    'Tehdit seviyesi kritik. Bütün savunma sistemleri hazır olsun.': 'Threat level critical. All defense systems stand by.',
    'Ağır hedef sinyali bekleniyor. Pozisyonunu koru.': 'Heavy target signal expected. Hold your position.',
    'Birden fazla temas algılandı. Alan kontrolünü hazırla.': 'Multiple contacts detected. Prepare area control.',
    'Temas bekleniyor.': 'Awaiting contact.',
    'DALGA ': 'WAVE ',
    'Dalga ': 'Wave ',
    ' dalga ': ' wave ',
    'Altın:': 'Gold:',
    'Kristal:': 'Crystals:',
    'Ruh Taşı': 'Soul Stones',
    'Seviye:': 'Level:',
    'Hasar:': 'Damage:',
    'Can:': 'Health:',
    'Kalkan:': 'Shield:',
    'Zırh:': 'Armor:',
    'Menzil:': 'Range:',
    'İstatistikler': 'Statistics',
    'Başarımlar': 'Achievements'
};

function localizeGameMessage(message) {
    if (typeof message !== 'string') return message;
    if (['es','de'].includes(getGameLanguage()) && window.GameLocale) return GameLocale.translate(message);
    if (getGameLanguage() !== 'en') return message;
    if (GAME_TRANSLATIONS[message]) return GAME_TRANSLATIONS[message];
    if (GAME_CONTENT_TRANSLATIONS[message]) return GAME_CONTENT_TRANSLATIONS[message];
    let result = message;
    for (const [from, to] of Object.entries(GAME_CONTENT_TRANSLATIONS).sort((a, b) => b[0].length - a[0].length)) {
        if (from && result.includes(from)) result = result.split(from).join(to);
    }
    for (const [from, to] of Object.entries(GAME_DYNAMIC_TRANSLATIONS).sort((a, b) => b[0].length - a[0].length)) {
        if (from && result.includes(from)) result = result.split(from).join(to);
    }
    return result.replace(/\\bSv\\./g, 'Lv.').replace(/\\bMaks\\b/g, 'Max');
}

function setGameLanguage(language) {
    const selected = ['tr','en','es','de'].includes(language) ? language : 'tr';
    try { localStorage.setItem('towerDefenseLanguage', selected); } catch (_) {}
    applyGameLanguage(selected);
    if (typeof applyStoryUiLanguage === 'function') applyStoryUiLanguage();
    if (typeof buildInventoryUI === 'function') buildInventoryUI();
    if (typeof buildUpgradesUI === 'function') buildUpgradesUI();
    if (typeof buildCompanionsUI === 'function') buildCompanionsUI();
    if (typeof buildPrestigeUI === 'function') buildPrestigeUI();
    if (typeof openThemeModal === 'function' && !document.getElementById('theme-modal')?.classList.contains('hidden')) openThemeModal();
}

document.addEventListener('DOMContentLoaded', () => {
    let savedLanguage = 'tr';
    try { savedLanguage = localStorage.getItem('towerDefenseLanguage') || 'tr'; } catch (_) {}
    applyGameLanguage(savedLanguage);
});
