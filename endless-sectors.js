/* Sector identity is derived from existing wave progression. */
(function (root) {
    'use strict';
    const regions = [
        ['Kör Kum', 'tank_boss', 'Zırhlı Titan Behemoth'],
        ['Kırık Röle', 'ranged_boss', 'Hiperiyon Topçusu'],
        ['Tuz Yarası', 'speed_boss', 'Kızıl Fırtına Vektörü'],
        ['Cam Ay', 'frost_boss', 'Kutup Hükümdarı Kryos'],
        ['Yitik Ufuk', 'leviathan', 'Kozmik Leviathan']
    ];
    const localNames = {
        en: ['Blind Sands','Broken Relay','Salt Scar','Glass Moon','Lost Horizon'],
        de: ['Blindsand','Gebrochenes Relais','Salznarbe','Glasmond','Verlorener Horizont'],
        es: ['Arenas Ciegas','Relé Roto','Cicatriz de Sal','Luna de Vidrio','Horizonte Perdido']
    };
    function label(region, lang) {
        if (!region) return '';
        return localNames[lang]?.[(region.sector - 1) % regions.length] || region.name;
    }
    function describe(value) {
        const wave = Math.max(1, Math.floor(Number(value) || 1));
        const sector = Math.floor((wave - 1) / 10) + 1;
        const stage = (wave - 1) % 10 + 1;
        const region = regions[(sector - 1) % regions.length];
        return { sector, stage, name: region[0], boss: region[1], bossName: region[2],
            bossWave: stage === 5 || stage === 10,
            remaining: stage <= 5 ? 5 - stage : 10 - stage };
    }
    // Targets include the current boss until it is defeated. Distance counts future waves.
    function bossGoal(value, skipCurrent = false) {
        const numeric = Number(value);
        const current = Number.isFinite(numeric) ? Math.max(1, Math.floor(numeric)) : 1;
        const remaining = (5 - current % 5) % 5 || (skipCurrent ? 5 : 0);
        const wave = current + remaining;
        const boss = describe(wave);
        return {wave, remaining, kind: boss.stage === 10 ? 'sector' : 'mid', bossName:boss.bossName};
    }
    function bossPressure(wave) {
        const { sector, stage, bossWave } = describe(wave);
        if (!bossWave || sector <= 20) return null;
        const ramp = Math.min(1, (sector - 21) / 9);
        return stage === 10
            ? { hp: 1.65 + 1.65 * ramp, damage: 1.15 + 0.4 * ramp }
            : { hp: 1.3 + 0.7 * ramp, damage: 1.05 + 0.2 * ramp };
    }
    function bossDuel(game, value = game?.wave) {
        if (!game || !Number.isFinite(value) || value < 5 || value % 5 !== 0) return false;
        // First-sector wave five can be a practice wave after winning its boss.
        return !(value === 5 && game.highestWave > 5 && game.highestWave <= 10 && !game.stats?.prestiges);
    }
    // Ease the first two swarm encounters without touching health, damage, loot,
    // boss checkpoints, challenge runs after prestige, or the Story simulator.
    function spawnPacing(wave, firstSector = false, kills = 0) {
        if (wave % 3 !== 0) return { cap: 1, interval: 1 };
        if (firstSector && wave === 3) return { cap: 1.27, interval: .81, simultaneousFrost: 1, totalFrost: 2 };
        if (firstSector && wave === 6) {
            // Make the first post-duel pack readable, then ramp after a few kills.
            // One active frost unit still teaches a counter without repeated lockdown.
            const opening = kills < 8;
            return { cap: opening ? 1.06 : 1.32, interval: opening ? 1.06 : .83,
                simultaneousFrost: 1, totalFrost: 2 };
        }
        return { cap: 1.8, interval: .5 };
    }
    // In established sectors, break up accidental triple packs of the same heavy
    // role. Keep initial onboarding and the ordinary random mix intact.
    function diversifySpawnRoll(wave, roll, active) {
        if (wave <= 10 || !active || active.length < 2) return roll;
        const last = active[active.length - 1]?.type;
        if (last !== active[active.length - 2]?.type) return roll;
        if (last === 'tank' && roll < .14) return .81;
        if (last === 'teleporter' && roll >= .44 && roll < .60) return .37;
        if (last === 'ranged' && roll >= .60 && roll < .78) return .81;
        return roll;
    }
    root.EndlessSectors = Object.freeze({ describe, label, bossGoal, bossPressure, bossDuel, spawnPacing, diversifySpawnRoll });
    if (typeof module !== 'undefined') module.exports = root.EndlessSectors;
})(typeof window !== 'undefined' ? window : globalThis);
