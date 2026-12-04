(function (root, factory) {
    'use strict';
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./data/fx-config.js'));
        return;
    }
    const api = factory(root.LostSignalFxConfig);
    let initial;
    try { initial = JSON.parse(root.localStorage.getItem('lostSignal:fx')); } catch {}
    const syncStationMotion = value => {
        if (root.document?.documentElement) root.document.documentElement.dataset.stationMotionReduced = String(value?.reducedMotion === true);
    };
    const media = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    root.Fx = api.createDirector({
        initial,
        systemReduced: () => media?.matches === true,
        save: value => {
            syncStationMotion(value);
            try { root.localStorage.setItem('lostSignal:fx', JSON.stringify(value)); } catch {}
        },
        onDowngrade: () => root.MetaUI?.notify(root.MetaStrings.fxAutoLow)
    });
    syncStationMotion(root.Fx.settings());
    root.document?.addEventListener('pointerdown', () => root.Fx.unlockHaptics(), { once: true });
    root.document?.addEventListener('keydown', () => root.Fx.unlockHaptics(), { once: true });
    root.document?.addEventListener('pointermove', event => {
        // Passive and hit-tested: never captures a gesture intended for battle controls.
        const canvas = event.target;
        if (!event.buttons || canvas?.tagName !== 'CANVAS') return;
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        root.Fx.pickAt((event.clientX - bounds.left) * canvas.width / bounds.width,
            (event.clientY - bounds.top) * canvas.height / bounds.height);
    }, { passive: true });
    root.document?.addEventListener('visibilitychange', () => {
        if (root.document.hidden) root.Fx.clearVisuals();
    });
})(globalThis, function (config) {
    'use strict';

    function sanitize(settings) {
        return {
            intensity: ['auto', 'low', 'medium', 'high'].includes(settings?.intensity)
                ? settings.intensity : 'auto',
            reducedMotion: settings?.reducedMotion === true,
            vibration: settings?.vibration !== false
        };
    }

    function createDirector({ initial, systemReduced = () => false, save = () => {}, onDowngrade = () => {}, clock = () => performance.now(), vibrate = pattern => globalThis.navigator?.vibrate?.(pattern) } = {}) {
        let preferences = sanitize(initial);
        let automaticLow = false;
        let slowSince = null;
        let lastSample = null;
        const handlers = new Map();

        const drops = new Set();
        let dropPool;
        const halos = Array.from({ length: 12 }, () => ({ age: 1, x: 0, y: 0 }));
        let haloCursor = 0, drawn = 0, updateCost = 0;
        let drawStart = 0;
        const killTimes = new Float64Array(5);
        killTimes.fill(-Infinity);
        let killCursor = 0, chainUntil = 0, lastChain = -Infinity;
        function recordKill() {
            const now = clock();
            killTimes[killCursor++ % 5] = now;
            if (now - killTimes[killCursor % 5] <= 2000 && now - lastChain >= 2000) {
                lastChain = now; chainUntil = now + 600;
                emit('chain', { count: 5 });
            }
        }
        function drawChain(ctx, target) {
            if (clock() >= chainUntil || !globalThis.MetaStrings?.chain) return;
            ctx.save(); ctx.font = '600 12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#071824'; ctx.fillRect(target.x - 52, target.y - 68, 104, 24);
            ctx.strokeStyle = '#70dce6'; ctx.lineWidth = 1; ctx.strokeRect(target.x - 52, target.y - 68, 104, 24);
            ctx.fillStyle = '#b8f5f4'; ctx.fillText(globalThis.MetaStrings.chain + ' ×5', target.x, target.y - 52);
            ctx.restore();
        }
        function beginFrame() { drawn = 0; drawStart = clock(); }
        function takeBudget() {
            const current = settings();
            if (current.reduced || drawn >= config.particleLimits[current.effectiveIntensity] || clock() - drawStart > config.frameBudgetMs) return false;
            drawn++; return true;
        }
        function diagnostics() { return { drops: drops.size, drawn, updateCostMs: updateCost, frameBudgetMs: config.frameBudgetMs }; }
        const pending = { gold: 0, crystal: 0 };
        let seed = 72541, unlocked = false, lastVibration = -Infinity;
        let lastImpact = -Infinity, lastBoss = -Infinity, lastCollectCue = -Infinity;
        const bossAccent = { started: -Infinity, x: 0, y: 0 };
        // Presentation randomness must never consume the gameplay random stream.
        const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        function unlockHaptics() { unlocked = true; }
        function haptic(pattern) {
            const now = clock();
            if (!unlocked || !preferences.vibration || now - lastVibration < 80) return false;
            lastVibration = now;
            try { return vibrate(pattern) === true; } catch { return false; }
        }
        function clearVisuals() {
            for (const drop of drops) dropPool.release(drop);
            drops.clear(); pending.gold = pending.crystal = 0;
            bossAccent.started = -Infinity;
            for (const halo of halos) halo.age = 1;
            chainUntil = 0; killTimes.fill(-Infinity); killCursor = 0;
        }
        function displayValue(kind, actual) {
            const current = settings();
            if (current.reduced || current.effectiveIntensity === 'low') return actual;
            const visible=actual - (pending[kind] || 0);
            return visible>1e-9?visible:0;
        }
        function reward(kind, value, x, y, boss) {
            const current = settings();
            if (!Number.isFinite(value) || value <= 0 || current.reduced || current.effectiveIntensity === 'low') return;
            // Small groups read as salvage; the real credited amount is unchanged.
            const count = boss ? Math.min(3, Math.ceil(value)) : 1;
            for (let i = 0; i < count; i++) {
                const amount = value / count;
                let merged;
                if (drops.size >= 16) for (const d of drops) if (d.kind === kind) { merged = d; break; }
                if (merged) { merged.value += amount; merged.size = 1.2; pending[kind] += amount; continue; }
                const drop = dropPool.acquire();
                if (!drop) continue; // At budget: show credited value immediately.
                const angle = boss ? i / count * Math.PI * 2 : random() * Math.PI * 2;
                const distance = 13 + random() * 10;
                Object.assign(drop, { kind, value: amount, x, y, ox: x, oy: y,
                    dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance,
                    age: 0, speed: 120, size: 1 });
                drops.add(drop); pending[kind] += amount;
            }
        }
        function impact(boss, payload) {
            const now = clock();
            if (boss) {
                if (now - lastBoss < 450) return;
                lastBoss = now;
                haptic([20, 40, 30]);
                const current = settings();
                if (current.reduced || current.effectiveIntensity === 'low') return;
                if (!Number.isFinite(payload?.x) || !Number.isFinite(payload?.y)) return;
                bossAccent.started = now;
                bossAccent.x = payload.x; bossAccent.y = payload.y;
            } else if (now - lastImpact >= 320) {
                lastImpact = now;
                haptic(8);
            }
        }
        // Presentation intensity must not change damage, cooldowns, or a player's
        // real time on the current wave; retain this API for existing loops.
        function simulationScale() { return 1; }
        function updateVisuals(dt, target) {
            const started = clock();
            const current = settings();
            if (current.reduced || current.effectiveIntensity === 'low') { clearVisuals(); return; }
            const seconds = Math.min(.1, Math.max(0, dt));
            for (const halo of halos) halo.age += seconds;
            let arrived = 0, crystalArrived = false;
            for (const d of drops) {
                d.age += seconds;
                if (d.age < .22) {
                    const ease = 1 - Math.pow(1 - d.age / .22, 3);
                    d.x = d.ox + d.dx * ease; d.y = d.oy + d.dy * ease;
                } else if (d.age < .57) {
                    d.x = d.ox + d.dx; d.y = d.oy + d.dy + Math.sin(d.age * 8) * 2;
                } else {
                    const dx = target.x - d.x, dy = target.y - d.y, distance = Math.hypot(dx, dy);
                    d.speed = Math.min(900, d.speed + 1400 * seconds);
                    const travel = d.speed * seconds;
                    if (distance <= Math.max(14, travel)) {
                        const {kind,value} = d;
                        pending[kind] = Math.max(0, pending[kind] - value);
                        drops.delete(d); dropPool.release(d);
                        arrived++; crystalArrived ||= kind === 'crystal';
                        emit('collected', { kind, value });
                    } else {
                        const curve = Math.sin(Math.min(1, (d.age - .57) / .5) * Math.PI) * .12;
                        d.x += (dx - dy * curve) / distance * travel;
                        d.y += (dy + dx * curve) / distance * travel;
                    }
                }
            }
            if (arrived) {
                // One arrival ripple and sound receipt for this batch, not every bit.
                const halo = halos[haloCursor++ % halos.length];
                halo.x = target.x; halo.y = target.y; halo.age = 0;
                halo.crystal = crystalArrived;
                const now = clock();
                if (now - lastCollectCue >= config.collectReceiptGapMs) {
                    lastCollectCue = now;
                    globalThis.TowerCommandSounds?.play(crystalArrived ? 'crystal' : 'collect');
                }
            }
            if (!drops.size) pending.gold = pending.crystal = 0;
            updateCost = Math.max(0, clock() - started);
        }
        function pickAt(x, y) {
            let picked = 0;
            for (const d of drops) {
                if (d.age < .57 && Math.hypot(d.x - x, d.y - y) <= 18) { d.age = .57; picked++; }
            }
            return picked;
        }
        function drawBossAccent(ctx) {
            const age = (clock() - bossAccent.started) / config.bossAccentMs;
            if (!(age >= 0 && age < 1) || !takeBudget()) return;
            const radius = 14 + 45 * (1 - (1 - age) ** 3);
            ctx.save();ctx.translate(bossAccent.x,bossAccent.y);
            ctx.globalAlpha = .62 * (1 - age) ** 2;ctx.strokeStyle = '#d3af76';ctx.lineWidth = 2 - age;
            ctx.beginPath();ctx.arc(0,0,radius,Math.PI*.13,Math.PI*.86);ctx.stroke();
            ctx.beginPath();ctx.arc(0,0,radius,Math.PI*1.13,Math.PI*1.86);ctx.stroke();
            ctx.restore();
        }
        function drawVisuals(ctx) {
            if (settings().reduced) return;
            drawBossAccent(ctx);
            for (const d of drops) {
                if (!takeBudget()) break;
                const size = (d.kind === 'gold' ? 3.5 : 5) * d.size * Math.min(1, d.age / .12);
                ctx.save(); ctx.translate(d.x, d.y);
                ctx.fillStyle = d.kind === 'gold' ? '#c8944e' : '#83aaa6';
                ctx.strokeStyle = d.kind === 'gold' ? '#e3bf80' : '#b6ccc4'; ctx.lineWidth = 1;
                ctx.beginPath();
                if (d.kind === 'gold') ctx.arc(0, 0, size, 0, Math.PI * 2);
                else { ctx.moveTo(0, -size); ctx.lineTo(size * .8, 0); ctx.lineTo(0, size); ctx.lineTo(-size * .8, 0); ctx.closePath(); }
                ctx.fill(); ctx.stroke(); ctx.restore();
            }
        }
        function drawHalos(ctx) {
            if (settings().reduced) return;
            for (const halo of halos) {
                if (halo.age >= .12 || !takeBudget()) continue;
                const progress = halo.age / .12;
                ctx.save(); ctx.globalAlpha = (1 - progress) * .48;
                ctx.strokeStyle = halo.crystal ? '#9cbab3' : '#d2ae78'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(halo.x, halo.y, 12 + progress * 16, 0, Math.PI * 2);
                ctx.stroke(); ctx.restore();
            }
        }
        function applyShake(ctx) {
            const current = settings();
            if (current.reduced || current.effectiveIntensity === 'low') return;
            const elapsed = clock() - bossAccent.started;
            if (!(elapsed >= 0 && elapsed < config.bossShakeMs)) return;
            const decay = (1 - elapsed / config.bossShakeMs) ** 2;
            const size = (current.effectiveIntensity === 'high' ? 2.4 : 1.5) * decay;
            ctx.translate(Math.sin(elapsed * .085) * size, Math.sin(elapsed * .117) * size * .65);
        }

        function settings() {
            return {
                ...preferences,
                reduced: preferences.reducedMotion || systemReduced(),
                effectiveIntensity: preferences.intensity === 'auto'
                    ? (automaticLow ? 'low' : 'medium') : preferences.intensity
            };
        }

        function configure(patch) {
            preferences = sanitize({ ...preferences, ...patch });
            automaticLow = false;
            resetSampling();
            if (settings().reduced || settings().effectiveIntensity === 'low') clearVisuals();
            save({ ...preferences });
            return settings();
        }

        function resetSampling() {
            slowSince = null;
            lastSample = null;
        }

        function observeFrame(now, cost) {
            if (preferences.intensity !== 'auto' || automaticLow ||
                !Number.isFinite(now) || !Number.isFinite(cost) || cost <= config.slowFrameMs) {
                resetSampling();
                return;
            }
            if (lastSample === null || now <= lastSample || now - lastSample > config.maxSampleGapMs) slowSince = now;
            lastSample = now;
            if (now - slowSince >= config.slowWindowMs) {
                automaticLow = true;
                clearVisuals();
                resetSampling();
                onDowngrade();
            }
        }

        function on(event, handler) {
            if (!handlers.has(event)) handlers.set(event, new Set());
            const listeners = handlers.get(event);
            listeners.add(handler);
            return () => listeners.delete(handler);
        }

        function emit(event, payload) {
            const listeners = handlers.get(event);
            if (!listeners?.size) return;
            const current = settings();
            for (const listener of listeners) {
                try { listener(payload, current); }
                catch (error) { globalThis.console?.warn?.('Lost Signal FX callback failed:', event, error); }
            }
        }

        function createPool(kind) {
            const limits = kind === 'drop' ? config.dropLimits : config.particleLimits;
            const free = Array.from({ length: limits.high }, () => ({}));
            const used = new Set();
            return Object.freeze({
                acquire() {
                    const { effectiveIntensity, reduced } = settings();
                    if (reduced || used.size >= limits[effectiveIntensity]) return null;
                    const entry = free.pop();
                    used.add(entry);
                    return entry;
                },
                release(entry) {
                    if (used.delete(entry)) free.push(entry);
                },
                get size() { return used.size; }
            });
        }

        dropPool = createPool('drop');
        on('enemyKill', payload => {
            recordKill();
            if (!payload.receiptOnly) {
                reward('gold', payload.gold, payload.x, payload.y, payload.boss);
                reward('crystal', payload.crystals || 0, payload.x, payload.y, payload.boss);
            }
            if (payload.boss) impact(true, payload);
        });
        on('critical', () => impact(false));
        return Object.freeze({ unlockHaptics, haptic, clearVisuals, displayValue, simulationScale,
            updateVisuals, drawVisuals, drawHalos, drawChain, applyShake, pickAt, beginFrame, takeBudget, diagnostics, get dropCount() { return drops.size; }, settings, configure, resetSampling, observeFrame, on, emit, createPool,
            frameBudgetMs: config.frameBudgetMs });
    }

    return Object.freeze({ createDirector, sanitize });
});
