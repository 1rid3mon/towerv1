// ==========================================
// BÖLÜM: RENDER, SKİN, ÖZEL DÜŞMAN/BOSS ÇİZİMLERİ VE MOBİL OPTİMİZASYON
// ==========================================

function renderItemIconHTML(item, sizeClass = 'w-9 h-9 sm:w-11 sm:h-11') {
    if (!item) return '';
    const art = item.customArt || item.id;
    let svgContent = '';

    switch (art) {
        case 'void_rope':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <ellipse cx="32" cy="54" rx="22" ry="6.5" fill="#090d16" stroke="#0f172a" stroke-width="2"/>
                <ellipse cx="32" cy="54" rx="18" ry="4.5" fill="none" stroke="#ffffff" stroke-width="1.5"/>
                <line x1="33" y1="2" x2="33" y2="48" stroke="#9a5b32" stroke-width="3.2" stroke-dasharray="3,1"/>
                <path d="M22 24 L32 18 L38 28 L34 40 L25 36 Z" fill="#0f172a"/>
                <circle cx="25" cy="15" r="5.5" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
                <path d="M20 13 Q24 8 29 12" fill="#0f172a"/>
                <circle cx="33" cy="10" r="2.6" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>
                <circle cx="33" cy="23" r="2.6" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>
            </svg>`;
            break;
        case 'footsteps':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <g transform="rotate(-25 32 32)">
                    <ellipse cx="24" cy="48" rx="4.5" ry="7" fill="#334155"/>
                    <ellipse cx="34" cy="40" rx="4.5" ry="7" fill="#334155"/>
                    <ellipse cx="24" cy="28" rx="4.5" ry="7" fill="#7c4a2d"/>
                    <ellipse cx="34" cy="20" rx="4.5" ry="7" fill="#7c4a2d"/>
                    <ellipse cx="25" cy="9" rx="4" ry="6" fill="#334155"/>
                </g>
            </svg>`;
            break;
        case 'future_letter':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <rect x="12" y="10" width="38" height="44" transform="rotate(-8 31 32)" fill="#bfa06d" stroke="#1e293b" stroke-width="1.3"/>
                <path d="M14 12 L50 12 L52 52 L34 52 L32 35 L29 52 L13 52 Z" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
                <path d="M21 21 Q27 16 32 21 T43 20" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
                <line x1="19" y1="29" x2="45" y2="29" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4,2"/>
                <line x1="19" y1="35" x2="44" y2="35" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3,2"/>
                <line x1="19" y1="41" x2="42" y2="41" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5,2"/>
                <circle cx="24" cy="33" r="2.2" fill="#64748b" opacity="0.6"/>
            </svg>`;
            break;
        case 'typewriter':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <polygon points="6,36 48,20 58,42 22,58" fill="#e2e8f0" stroke="#1e293b" stroke-width="1.5"/>
                <rect x="23" y="12" width="18" height="16" transform="rotate(-15 32 20)" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>
                <rect x="18" y="25" width="28" height="20" rx="4" transform="rotate(-15 32 35)" fill="#286656" stroke="#0f172a" stroke-width="1.6"/>
                <circle cx="26" cy="36" r="1.5" fill="#ffffff"/><circle cx="31" cy="35" r="1.5" fill="#ffffff"/><circle cx="36" cy="34" r="1.5" fill="#ffffff"/>
                <circle cx="28" cy="40" r="1.5" fill="#ffffff"/><circle cx="33" cy="39" r="1.5" fill="#ffffff"/><circle cx="38" cy="38" r="1.5" fill="#ffffff"/>
            </svg>`;
            break;
        case 'archer':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <path d="M22 6 C10 22 10 42 22 56" fill="none" stroke="#881313" stroke-width="3" stroke-linecap="round"/>
                <line x1="12" y1="28" x2="36" y2="28" stroke="#0f172a" stroke-width="1.5"/>
                <circle cx="36" cy="24" r="4.5" fill="#0f172a"/>
                <path d="M28 28 L44 27 L40 42 L32 42 Z" fill="#0f172a"/>
                <line x1="26" y1="44" x2="46" y2="33" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
                <line x1="35" y1="42" x2="35" y2="58" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
            </svg>`;
            break;
        case 'crimson_hourglass':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <ellipse cx="32" cy="10" rx="17" ry="4" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.8"/>
                <ellipse cx="32" cy="54" rx="17" ry="4" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.8"/>
                <line x1="17" y1="12" x2="17" y2="52" stroke="#334155" stroke-width="2"/>
                <line x1="47" y1="12" x2="47" y2="52" stroke="#334155" stroke-width="2"/>
                <path d="M19 13 C19 26 30 30 32 32 C34 30 45 26 45 13 Z" fill="none" stroke="#0f172a" stroke-width="1.6"/>
                <path d="M21 19 C22 26 30 29 32 32 C34 29 42 26 43 19 Z" fill="#650614"/>
                <path d="M19 51 C19 38 30 34 32 32 C34 34 45 38 45 51 Z" fill="none" stroke="#0f172a" stroke-width="1.6"/>
                <line x1="32" y1="32" x2="32" y2="48" stroke="#650614" stroke-width="1.6" stroke-dasharray="2,1"/>
                <path d="M20 51 Q26 47 32 51 Q38 47 44 51 Z" fill="#650614"/>
            </svg>`;
            break;
        case 'sisyphus':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <line x1="8" y1="36" x2="56" y2="58" stroke="#334155" stroke-width="1.8" stroke-dasharray="4,2"/>
                <circle cx="26" cy="26" r="15" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
                <path d="M15 22 L35 30 M18 35 L33 15 M20 14 L36 26" stroke="#1e293b" stroke-width="1.2"/>
                <circle cx="43" cy="31" r="3" fill="#0f172a"/>
                <path d="M36 32 L43 35 L39 44 L46 51" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
            </svg>`;
            break;
        case 'masks':
            svgContent = `<svg viewBox="0 0 64 64" class="w-full h-full">
                <rect width="64" height="64" rx="12" fill="#f8fafc"/>
                <path d="M12 16 Q24 12 34 16 Q35 36 23 48 Q12 36 12 16 Z" fill="#ffffff" stroke="#0f172a" stroke-width="2.4"/>
                <path d="M17 25 Q20 22 22 25 M26 25 Q29 22 31 25" stroke="#0f172a" stroke-width="2" fill="none"/>
                <path d="M19 39 Q23 33 28 39" stroke="#0f172a" stroke-width="2.4" fill="none"/>
                <path d="M29 14 Q42 12 53 18 Q52 40 38 52 Q26 38 29 14 Z" fill="#ffffff" stroke="#0f172a" stroke-width="2.6"/>
                <path d="M34 26 Q37 22 40 26 M43 27 Q46 23 49 27" stroke="#0f172a" stroke-width="2.2" fill="none"/>
                <path d="M33 34 Q40 45 47 36 Z" fill="#0f172a"/>
            </svg>`;
            break;
        default: {
            const palette = {
                legendary: { bg: '#422006', border: '#facc15', fg: '#fde047' },
                mythic: { bg: '#500724', border: '#f472b6', fg: '#fbcfe8' },
                epic: { bg: '#3b0764', border: '#c084fc', fg: '#e9d5ff' },
                super_rare: { bg: '#083344', border: '#22d3ee', fg: '#cffafe' },
                rare: { bg: '#172554', border: '#60a5fa', fg: '#dbeafe' }
            }[item.rarity] || { bg: '#1e293b', border: '#60a5fa', fg: '#ffffff' };

            return `<div class="${sizeClass} rounded-xl flex items-center justify-center shrink-0 relative overflow-hidden shadow-inner" style="background: radial-gradient(circle at 30% 30%, ${palette.border}33, ${palette.bg}); border: 1.5px solid ${palette.border};">
                <i class="${item.icon} text-sm sm:text-lg drop-shadow" style="color: ${palette.fg}"></i>
            </div>`;
        }
    }

    return `<div class="${sizeClass} rounded-xl overflow-hidden shrink-0 border-2 border-white/20 shadow-md bg-white flex items-center justify-center">${svgContent}</div>`;
}

function drawCustomTowerSkin(c, skinId, angle, recoil, barrelCount, nowTime) {
    if (typeof TowerLostSignalTowers === 'undefined') return;
    TowerLostSignalTowers.draw(c, skinId, nowTime);
    TowerLostSignalTowers.drawTurret(c, skinId, angle, recoil, barrelCount);
    TowerLostSignalTowers.drawAccent(c, skinId, angle, nowTime);
}

function drawCustomCompanionSkin(c, skinId, compKey, star, angle, nowTime) {
    const colorMap = {
        laserDrone: '#fda4af',
        frostOrb: '#7dd3fc',
        missileBot: '#fdba74',
        repairDrone: '#6ee7b7',
        plasmaSatellite: '#d8b4fe'
    };
    const accent = colorMap[compKey] || '#38bdf8';
    const scale = 0.88 + star * 0.05;

    c.save();
    c.scale(scale, scale);

    if (star >= 4) {
        c.save();
        c.strokeStyle = star === 5 ? 'rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.25)';
        c.lineWidth = 1.2;
        c.setLineDash([4, 4]);
        c.rotate(nowTime * 0.002);
        c.beginPath(); c.arc(0, 0, 12.5, 0, Math.PI * 2); c.stroke();
        c.restore();
    }

    switch (skinId) {
        case 'origami_crane': {
            c.rotate(angle + Math.PI / 2);
            c.fillStyle = '#f8fafc'; c.strokeStyle = accent; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(0, -2); c.lineTo(-12, -5); c.lineTo(-4, 4); c.closePath(); c.fill(); c.stroke();
            c.beginPath(); c.moveTo(0, -2); c.lineTo(12, -5); c.lineTo(4, 4); c.closePath(); c.fill(); c.stroke();
            c.beginPath(); c.moveTo(0, -10); c.lineTo(3.5, 2); c.lineTo(0, 9); c.lineTo(-3.5, 2); c.closePath(); c.fill(); c.stroke();
            break;
        }
        case 'cyber_prism': {
            c.rotate(nowTime * 0.0025);
            c.fillStyle = '#0f172a'; c.strokeStyle = accent; c.lineWidth = 1.8;
            c.beginPath();
            c.moveTo(0, -10); c.lineTo(9, 0); c.lineTo(0, 10); c.lineTo(-9, 0);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = accent;
            c.beginPath(); c.arc(0, 0, 3.2, 0, Math.PI * 2); c.fill();
            break;
        }
        case 'ghost_wisp': {
            const pulse = Math.sin(nowTime * 0.005) * 1.2;
            c.fillStyle = 'rgba(192, 132, 252, 0.22)';
            c.beginPath(); c.arc(0, 0, 10 + pulse, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#e0e7ff'; c.strokeStyle = accent; c.lineWidth = 1.5;
            c.beginPath(); c.arc(0, -1, 6.5, Math.PI, 0);
            c.lineTo(6.5, 6); c.lineTo(3, 3.5); c.lineTo(0, 6.5); c.lineTo(-3, 3.5); c.lineTo(-6.5, 6);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#0f172a';
            c.beginPath(); c.arc(-2.2, -1, 1.2, 0, Math.PI * 2); c.arc(2.2, -1, 1.2, 0, Math.PI * 2); c.fill();
            break;
        }
        case 'shadow_kunai': {
            c.rotate(nowTime * 0.006);
            c.fillStyle = '#1e293b'; c.strokeStyle = accent; c.lineWidth = 1.4;
            for (let i = 0; i < 4; i++) {
                c.rotate(Math.PI / 2);
                c.beginPath(); c.moveTo(0, -2); c.lineTo(3, -10); c.lineTo(0, -7); c.lineTo(-3, -10); c.closePath(); c.fill(); c.stroke();
            }
            c.fillStyle = '#f8fafc';
            c.beginPath(); c.arc(0, 0, 2.5, 0, Math.PI * 2); c.fill();
            break;
        }
        case 'crimson_sand': {
            c.rotate(angle * 0.25);
            c.fillStyle = '#1e293b'; c.strokeStyle = '#cbd5e1'; c.lineWidth = 1.4;
            c.beginPath();
            c.moveTo(-6, -8); c.lineTo(6, -8); c.lineTo(1, 0); c.lineTo(6, 8); c.lineTo(-6, 8); c.lineTo(-1, 0);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#dc2626';
            c.beginPath(); c.moveTo(-4, -5); c.lineTo(4, -5); c.lineTo(0, 0); c.closePath(); c.fill();
            c.beginPath(); c.moveTo(-4, 7); c.lineTo(4, 7); c.lineTo(0, 3); c.closePath(); c.fill();
            break;
        }
        case 'drama_mask': {
            c.fillStyle = '#ffffff'; c.strokeStyle = '#0f172a'; c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(-6, -7); c.quadraticCurveTo(0, -9, 6, -7);
            c.quadraticCurveTo(7, 3, 0, 9);
            c.quadraticCurveTo(-7, 3, -6, -7);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#0f172a';
            c.beginPath(); c.arc(-2.3, -2, 1.2, 0, Math.PI * 2); c.arc(2.3, -2, 1.2, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(0, 2, 3, 0, Math.PI); c.stroke();
            break;
        }
        case 'valkyrie_halo': {
            c.rotate(angle + Math.PI / 2);
            c.fillStyle = '#f8fafc'; c.strokeStyle = '#fbbf24'; c.lineWidth = 1.3;
            c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(-11, -6, -9, 5); c.quadraticCurveTo(-5, 4, -2, 2); c.closePath(); c.fill(); c.stroke();
            c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(11, -6, 9, 5); c.quadraticCurveTo(5, 4, 2, 2); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = accent; c.beginPath(); c.arc(0, 0, 4.2, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#fef08a'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -6, 3.2, 0, Math.PI * 2); c.stroke();
            break;
        }
        case 'eclipse_crescent': {
            c.rotate(angle);
            c.fillStyle = '#fbbf24';
            c.beginPath(); c.arc(0, 0, 8.5, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#0f172a';
            c.beginPath(); c.arc(3, -1, 7, 0, Math.PI * 2); c.fill();
            c.fillStyle = accent;
            c.beginPath(); c.arc(4, 0, 2.2, 0, Math.PI * 2); c.fill();
            break;
        }
        case 'kurt_spirit': {
            c.rotate(angle + Math.PI / 2);
            c.fillStyle = '#1e293b'; c.strokeStyle = '#38bdf8'; c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(0, -10); c.lineTo(6, -2); c.lineTo(7, -8); c.lineTo(8, 3); c.lineTo(0, 8);
            c.lineTo(-8, 3); c.lineTo(-7, -8); c.lineTo(-6, -2);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#facc15';
            c.beginPath(); c.arc(-2.5, -1, 1.3, 0, Math.PI * 2); c.arc(2.5, -1, 1.3, 0, Math.PI * 2); c.fill();
            break;
        }
        case 'default_tech':
        default: {
            c.rotate(angle + Math.PI / 2);
            c.fillStyle = '#1e293b'; c.strokeStyle = accent; c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(0, -9); c.lineTo(9, 3); c.lineTo(4, 5); c.lineTo(0, 2); c.lineTo(-4, 5); c.lineTo(-9, 3);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = accent;
            c.beginPath(); c.arc(0, -1, 3, 0, Math.PI * 2); c.fill();
            break;
        }
    }
    c.restore();
}

function adjustColorBrightness(col, amt) {
    let usePound = false;
    if (col[0] === "#") { col = col.slice(1); usePound = true; }
    let num = parseInt(col, 16);
    let r = (num >> 16) + amt; if (r > 255) r = 255; else if (r < 0) r = 0;
    let b = ((num >> 8) & 0x00FF) + amt; if (b > 255) b = 255; else if (b < 0) b = 0;
    let g = (num & 0x0000FF) + amt; if (g > 255) g = 255; else if (g < 0) g = 0;
    return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
}

// =======================================================
// ÖZEL DÜŞMAN VE BOSS GÖRSEL ÇİZİM MOTORU
// =======================================================
// Shared hand-ink pass: a few restrained seams and edge catches tie every enemy family together.
function drawEnemyInkAccents(c, kind, r, faceAngle, isHit) {
    if (isHit || r < 5) return;

    let seam = 'rgba(15, 23, 42, 0.46)';
    let edge = 'rgba(255, 255, 255, 0.34)';
    if (kind === 'frost' || kind === 'frost_boss') {
        seam = 'rgba(8, 47, 73, 0.62)';
        edge = 'rgba(224, 242, 254, 0.72)';
    } else if (kind === 'tank' || kind === 'tank_boss') {
        seam = 'rgba(15, 23, 42, 0.66)';
        edge = 'rgba(226, 232, 240, 0.58)';
    } else if (kind === 'leviathan' || kind === 'boss') {
        seam = 'rgba(30, 10, 55, 0.68)';
        edge = 'rgba(216, 180, 254, 0.52)';
    } else if (kind === 'speed_boss' || kind === 'runner') {
        seam = 'rgba(76, 5, 25, 0.58)';
        edge = 'rgba(255, 228, 230, 0.54)';
    } else if (kind === 'ranged' || kind === 'ranged_boss') {
        seam = 'rgba(8, 47, 73, 0.60)';
        edge = 'rgba(186, 230, 253, 0.58)';
    } else if (kind === 'teleporter') {
        seam = 'rgba(120, 53, 15, 0.58)';
        edge = 'rgba(254, 240, 138, 0.60)';
    } else if (kind === 'green') {
        seam = 'rgba(20, 83, 45, 0.58)';
        edge = 'rgba(220, 252, 231, 0.60)';
    }

    c.save();
    c.rotate(faceAngle);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = Math.max(0.8, r * 0.035);
    c.strokeStyle = seam;
    c.beginPath();
    c.moveTo(-r * 0.48, -r * 0.20);
    c.lineTo(-r * 0.30, -r * 0.08);
    c.lineTo(-r * 0.36, r * 0.08);
    c.moveTo(-r * 0.18, r * 0.34);
    c.lineTo(-r * 0.05, r * 0.25);
    c.stroke();

    c.strokeStyle = edge;
    c.lineWidth = Math.max(0.7, r * 0.025);
    c.beginPath();
    c.moveTo(-r * 0.54, -r * 0.42);
    c.lineTo(-r * 0.40, -r * 0.48);
    c.moveTo(r * 0.18, -r * 0.58);
    c.lineTo(r * 0.30, -r * 0.52);
    c.stroke();

    // Bosses get one extra old scar, not a bigger glow or a busier particle effect.
    if (kind === 'tank_boss' || kind === 'ranged_boss' || kind === 'speed_boss' ||
        kind === 'frost_boss' || kind === 'leviathan' || kind === 'boss') {
        c.strokeStyle = seam;
        c.lineWidth = Math.max(1, r * 0.045);
        c.beginPath();
        c.moveTo(-r * 0.30, -r * 0.05);
        c.lineTo(-r * 0.12, r * 0.02);
        c.lineTo(-r * 0.20, r * 0.18);
        c.stroke();
    }
    c.restore();
}

// V2.8: species-first creature anatomy. Each family gets a different body plan,
// uneven weight, embedded material marks and a readable face; all paths are original Canvas art.
function drawCreaturePersonalityPass(c, e, kind, r, faceAngle, nowTime, isHit) {
    if (r < 5) return;
    const phase = Number.isFinite(e.animPhase) ? e.animPhase : 0;
    const wobble = Math.sin(nowTime * 0.004 + phase);
    const hurt = !!isHit;
    const ink = hurt ? '#ffffff' : '#101827';
    const body = hurt ? '#ffffff' : (e.color || '#64748b');
    const trim = hurt ? '#ffffff' : (e.secColor || '#cbd5e1');
    const line = Math.max(0.7, r * 0.045);
    c.save();
    c.translate(0, 0);
    c.rotate(faceAngle);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = line;

    // Species are intentionally NOT made from the same radial badge.
    if (kind === 'green' || kind === 'default' || kind === 'default_cyber' || kind === 'normal') {
        // Lopsided crawler: one oversized shoulder, one dragging feeler and crooked feet.
        c.fillStyle = hurt ? '#fff' : '#14532d';
        c.strokeStyle = hurt ? '#fff' : '#052e16';
        c.beginPath();
        c.moveTo(-r*.45,-r*.34); c.quadraticCurveTo(-r*.90,-r*.83,-r*1.02,-r*.42);
        c.quadraticCurveTo(-r*.98,-r*.18,-r*.62,-r*.12); c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(-r*.40,r*.34); c.quadraticCurveTo(-r*.82,r*.73,-r*.92,r*.48);
        c.lineTo(-r*.58,r*.17); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = hurt ? '#fff' : '#15803d'; c.lineWidth = Math.max(1,r*.065);
        c.beginPath();
        c.moveTo(-r*.34,-r*.43); c.quadraticCurveTo(-r*.57,-r*.78,-r*.73,-r*.71);
        c.moveTo(-r*.18,r*.47); c.quadraticCurveTo(-r*.35,r*.83,-r*.60,r*.76);
        c.moveTo(-r*.62,-r*.03); c.quadraticCurveTo(-r*.85,r*.10,-r*.73,r*.25);
        c.stroke();
        // Bumpy skin patches and a split, off-centre grin.
        c.fillStyle = hurt ? '#fff' : '#4d7c0f';
        c.beginPath();
        c.ellipse(-r*.25,-r*.38,r*.17,r*.10,-.42,0,Math.PI*2);
        c.ellipse(-r*.38,r*.22,r*.11,r*.16,.28,0,Math.PI*2);
        c.ellipse(r*.02,r*.43,r*.22,r*.09,-.2,0,Math.PI*2); c.fill();
        c.strokeStyle = hurt ? '#fff' : '#052e16'; c.lineWidth = Math.max(1,r*.055);
        c.beginPath(); c.moveTo(r*.42,-r*.02); c.quadraticCurveTo(r*.72,r*.02,r*.58,r*.20);
        c.lineTo(r*.43,r*.16); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#fef08a';
        c.beginPath(); c.ellipse(r*.37,-r*.23,r*.13,r*.17,-.28,0,Math.PI*2); c.fill();
        c.fillStyle = '#172554'; c.beginPath(); c.arc(r*.41,-r*.24,Math.max(.8,r*.055),0,Math.PI*2); c.fill();
        c.fillStyle = hurt ? '#fff' : '#bbf7d0';
        c.beginPath(); c.moveTo(r*.45,r*.08); c.lineTo(r*.54,r*.15); c.lineTo(r*.47,r*.21); c.closePath(); c.fill();
    } else if (kind.includes('tank')) {
        // Low, forward-heavy bruiser: layered shoulder, broken tread and a scarred faceplate.
        c.fillStyle = hurt ? '#fff' : '#0f172a'; c.strokeStyle = hurt ? '#fff' : '#64748b';
        c.beginPath();
        c.moveTo(-r*.58,-r*.58); c.lineTo(-r*.05,-r*.70); c.lineTo(r*.34,-r*.52);
        c.lineTo(r*.55,-r*.20); c.lineTo(r*.50,r*.36); c.lineTo(r*.12,r*.63);
        c.lineTo(-r*.48,r*.51); c.lineTo(-r*.72,r*.14); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#475569'; c.strokeStyle = hurt ? '#fff' : '#cbd5e1';
        c.beginPath();
        c.moveTo(-r*.44,-r*.56); c.lineTo(-r*.04,-r*.82); c.lineTo(r*.31,-r*.60);
        c.lineTo(r*.20,-r*.29); c.lineTo(-r*.30,-r*.22); c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(-r*.36,r*.10); c.lineTo(-r*.08,r*.02); c.lineTo(r*.06,r*.42);
        c.lineTo(-r*.30,r*.48); c.closePath(); c.fill(); c.stroke();
        // Exposed bolts and uneven tread teeth.
        c.fillStyle = hurt ? '#fff' : '#94a3b8';
        for (let i=0;i<3;i++) {
            const bx=-r*.40+i*r*.22;
            c.beginPath(); c.arc(bx,-r*.61,Math.max(.8,r*.045),0,Math.PI*2); c.fill();
        }
        c.fillStyle = hurt ? '#fff' : '#1e293b';
        c.beginPath();
        c.moveTo(-r*.54,-r*.76); c.lineTo(-r*.40,-r*.96); c.lineTo(-r*.25,-r*.72);
        c.moveTo(-r*.55,r*.58); c.lineTo(-r*.39,r*.82); c.lineTo(-r*.21,r*.58);
        c.closePath(); c.fill();
        c.strokeStyle = hurt ? '#fff' : '#f97316'; c.lineWidth = Math.max(1,r*.07);
        c.beginPath(); c.moveTo(r*.05,-r*.16); c.lineTo(-r*.12,-r*.02); c.lineTo(r*.00,r*.16);
        c.moveTo(r*.27,-r*.32); c.lineTo(r*.18,-r*.17); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#fb923c';
        c.beginPath(); c.ellipse(r*.34,r*.04,r*.09,r*.17,.15,0,Math.PI*2); c.fill();
    } else if (kind.includes('frost')) {
        // Uneven glacier organism: thick ice mantle, one long horn, one snapped crystal.
        c.fillStyle = hurt ? '#fff' : '#075985'; c.strokeStyle = hurt ? '#fff' : '#cffafe';
        c.beginPath();
        c.moveTo(-r*.58,-r*.28); c.lineTo(-r*.45,-r*.58); c.lineTo(-r*.08,-r*.65);
        c.lineTo(r*.20,-r*.45); c.lineTo(r*.48,-r*.18); c.lineTo(r*.38,r*.27);
        c.lineTo(r*.08,r*.58); c.lineTo(-r*.35,r*.47); c.lineTo(-r*.65,r*.16); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#67e8f9';
        c.beginPath();
        c.moveTo(-r*.36,-r*.48); c.lineTo(-r*.73,-r*1.12); c.lineTo(-r*.17,-r*.68); c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(r*.16,-r*.43); c.lineTo(r*.50,-r*.91); c.lineTo(r*.39,-r*.35); c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(-r*.22,r*.48); c.lineTo(-r*.54,r*.91); c.lineTo(r*.02,r*.60); c.closePath(); c.fill(); c.stroke();
        // Fractures branch instead of forming a decorative symmetric star.
        c.strokeStyle = hurt ? '#fff' : '#164e63'; c.lineWidth = Math.max(1,r*.055);
        c.beginPath();
        c.moveTo(-r*.52,-r*.05); c.lineTo(-r*.19,r*.02); c.lineTo(-r*.05,r*.25);
        c.lineTo(r*.17,r*.31); c.moveTo(-r*.19,r*.02); c.lineTo(-r*.24,r*.22);
        c.moveTo(r*.18,-r*.37); c.lineTo(r*.08,-r*.17); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#ecfeff';
        c.beginPath(); c.ellipse(r*.29,-r*.04,r*.12,r*.20,-.22,0,Math.PI*2); c.fill();
        c.fillStyle = '#164e63'; c.beginPath(); c.arc(r*.32,-r*.06,Math.max(.8,r*.05),0,Math.PI*2); c.fill();
    } else if (kind.includes('speed') || kind === 'runner') {
        // Predator dart: needle snout, swept-back fins and a visibly split tail.
        c.fillStyle = hurt ? '#fff' : '#881337'; c.strokeStyle = hurt ? '#fff' : '#fecdd3';
        c.beginPath();
        c.moveTo(r*.92,0); c.lineTo(r*.28,-r*.20); c.lineTo(-r*.16,-r*.54);
        c.lineTo(-r*.70,-r*.88); c.lineTo(-r*.52,-r*.34); c.lineTo(-r*.78,-r*.12);
        c.lineTo(-r*.50,r*.02); c.lineTo(-r*.72,r*.48); c.lineTo(-r*.30,r*.40);
        c.lineTo(r*.22,r*.18); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#be123c';
        c.beginPath();
        c.moveTo(-r*.18,-r*.28); c.lineTo(-r*1.12,-r*.76); c.lineTo(-r*.76,-r*.18); c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(-r*.25,r*.18); c.lineTo(-r*.94,r*.72); c.lineTo(-r*.63,r*.12); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#fb923c';
        c.beginPath(); c.moveTo(-r*.54,-r*.12); c.lineTo(-r*(.95+Math.abs(wobble)*.18),0); c.lineTo(-r*.52,r*.10); c.closePath(); c.fill();
        c.strokeStyle = hurt ? '#fff' : '#4c0519'; c.lineWidth = Math.max(1,r*.055);
        c.beginPath(); c.moveTo(-r*.38,-r*.26); c.lineTo(-r*.12,-r*.12); c.lineTo(-r*.31,r*.04);
        c.moveTo(r*.12,-r*.12); c.lineTo(r*.40,-r*.05); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#fef08a';
        c.beginPath(); c.ellipse(r*.39,-r*.10,r*.12,r*.07,-.1,0,Math.PI*2); c.fill();
    } else if (kind.includes('ranged')) {
        // Hunched stalker: hooded head, long crooked barrel-limb and an asymmetric sensor.
        c.fillStyle = hurt ? '#fff' : '#0c4a6e'; c.strokeStyle = hurt ? '#fff' : '#7dd3fc';
        c.beginPath();
        c.moveTo(r*.55,-r*.15); c.lineTo(r*.28,-r*.46); c.lineTo(-r*.12,-r*.60);
        c.lineTo(-r*.50,-r*.35); c.lineTo(-r*.62,r*.10); c.lineTo(-r*.24,r*.48);
        c.lineTo(r*.18,r*.44); c.lineTo(r*.38,r*.20); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#082f49';
        c.beginPath();
        c.moveTo(r*.12,-r*.24); c.lineTo(r*1.30,-r*.34); c.lineTo(r*1.46,-r*.20);
        c.lineTo(r*1.38,r*.02); c.lineTo(r*.25,r*.12); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = hurt ? '#fff' : '#38bdf8'; c.lineWidth = Math.max(1,r*.055);
        c.beginPath(); c.moveTo(r*.88,-r*.25); c.lineTo(r*1.25,-r*.24);
        c.moveTo(-r*.28,r*.22); c.lineTo(-r*.08,r*.04); c.lineTo(r*.02,r*.20); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#f43f5e';
        c.beginPath(); c.ellipse(r*.25,-r*.10,r*.12,r*.17,.22,0,Math.PI*2); c.fill();
        c.fillStyle = hurt ? '#fff' : '#e0f2fe';
        c.beginPath(); c.arc(r*.28,-r*.12,Math.max(.8,r*.045),0,Math.PI*2); c.fill();
        c.strokeStyle = hurt ? '#fff' : '#155e75'; c.lineWidth = Math.max(1,r*.06);
        c.beginPath(); c.moveTo(-r*.48,-r*.28); c.quadraticCurveTo(-r*.84,-r*.66,-r*.92,-r*.39);
        c.moveTo(-r*.38,r*.38); c.lineTo(-r*.58,r*.65); c.stroke();
    } else if (kind === 'teleporter') {
        // Unstable phase-creature: broken orbit, detached-looking shards and a skewed inner pupil.
        c.save(); c.rotate(-phase*.15 + wobble*.06);
        c.strokeStyle = hurt ? '#fff' : 'rgba(253,224,71,.9)'; c.lineWidth = Math.max(1,r*.06);
        c.beginPath(); c.arc(0,0,r*.92,-2.45,-.55); c.stroke();
        c.beginPath(); c.arc(0,0,r*.92,.38,2.25); c.stroke();
        c.restore();
        c.fillStyle = hurt ? '#fff' : '#92400e'; c.strokeStyle = hurt ? '#fff' : '#fef08a';
        c.beginPath();
        c.moveTo(-r*.42,-r*.30); c.lineTo(-r*.76,-r*.72); c.lineTo(-r*.25,-r*.55);
        c.lineTo(r*.10,-r*.76); c.lineTo(r*.24,-r*.37); c.lineTo(r*.56,-r*.25);
        c.lineTo(r*.43,r*.17); c.lineTo(r*.10,r*.48); c.lineTo(-r*.30,r*.42);
        c.lineTo(-r*.63,r*.14); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#fef3c7';
        c.beginPath(); c.ellipse(r*.12,-r*.04,r*.31,r*.24,-.3,0,Math.PI*2); c.fill();
        c.fillStyle = hurt ? '#fff' : '#7c2d12';
        c.beginPath(); c.ellipse(r*.20,-r*.02,r*.13,r*.19,.35,0,Math.PI*2); c.fill();
        c.strokeStyle = hurt ? '#fff' : '#78350f'; c.lineWidth = Math.max(1,r*.055);
        c.beginPath(); c.moveTo(-r*.48,-r*.04); c.lineTo(-r*.18,r*.12); c.lineTo(-r*.32,r*.30);
        c.moveTo(r*.24,r*.25); c.lineTo(r*.43,r*.35); c.stroke();
    } else {
        // Boss/unknown family: a broken crown ridge and deeply set, off-axis eye.
        c.fillStyle = hurt ? '#fff' : '#3b0764'; c.strokeStyle = hurt ? '#fff' : '#d8b4fe';
        c.beginPath();
        c.moveTo(-r*.55,-r*.22); c.lineTo(-r*.62,-r*.62); c.lineTo(-r*.22,-r*.43);
        c.lineTo(r*.02,-r*.72); c.lineTo(r*.22,-r*.36); c.lineTo(r*.58,-r*.40);
        c.lineTo(r*.44,-r*.03); c.lineTo(r*.58,r*.30); c.lineTo(r*.08,r*.55);
        c.lineTo(-r*.35,r*.43); c.lineTo(-r*.64,r*.12); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = hurt ? '#fff' : '#a78bfa'; c.lineWidth = Math.max(1,r*.055);
        c.beginPath(); c.moveTo(-r*.43,-r*.10); c.lineTo(-r*.17,r*.02); c.lineTo(-r*.26,r*.22);
        c.moveTo(r*.04,-r*.42); c.lineTo(r*.16,-r*.18); c.stroke();
        c.fillStyle = hurt ? '#fff' : '#facc15';
        c.beginPath(); c.ellipse(r*.28,-r*.08,r*.13,r*.18,-.25,0,Math.PI*2); c.fill();
        c.fillStyle = '#1f2937'; c.beginPath(); c.arc(r*.31,-r*.10,Math.max(.8,r*.05),0,Math.PI*2); c.fill();
    }

    // A small, species-coloured underside and one off-centre highlight give depth without a glow layer.
    if (!hurt) {
        c.strokeStyle = 'rgba(2, 6, 23, 0.62)';
        c.lineWidth = Math.max(.8,r*.035);
        c.beginPath(); c.moveTo(-r*.20,r*.36); c.quadraticCurveTo(r*.02,r*.48,r*.20,r*.34); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.42)';
        c.lineWidth = Math.max(.6,r*.025);
        c.beginPath(); c.moveTo(-r*.30,-r*.39); c.lineTo(-r*.14,-r*.44); c.stroke();
    }
    c.restore();
}
// Local, short-lived feedback on both painted sprites and fallback bodies.
function drawDuelBoulder(ctx, shot, now, reduced) {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    if (!reduced) {
        // A short directional wake keeps the heavier projectile distinct from bolts.
        const angle = Math.atan2(shot.vy, shot.vx);
        ctx.save();
        ctx.rotate(angle);
        const wake = ctx.createLinearGradient(-33, 0, 4, 0);
        wake.addColorStop(0, 'rgba(218,103,45,0)');
        wake.addColorStop(1, 'rgba(255,192,109,.80)');
        ctx.beginPath(); ctx.moveTo(-33, 0); ctx.quadraticCurveTo(-11,-7, 2,-6);
        ctx.lineTo(2,6); ctx.quadraticCurveTo(-11,7,-33,0); ctx.fillStyle=wake; ctx.fill();
        ctx.restore();
        ctx.rotate(now * .008);
    }
    ctx.beginPath();
    ctx.moveTo(-10,-2); ctx.lineTo(-5,-10); ctx.lineTo(4,-9); ctx.lineTo(10,-3);
    ctx.lineTo(8,7); ctx.lineTo(0,10); ctx.lineTo(-8,6); ctx.closePath();
    ctx.fillStyle='#694339'; ctx.fill();
    ctx.strokeStyle='#ffe2b4'; ctx.lineWidth=1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5,-10); ctx.lineTo(4,-9); ctx.lineTo(2,-2); ctx.lineTo(-2,-2);
    ctx.closePath(); ctx.fillStyle='#c58d69'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-5,-10); ctx.lineTo(-2,-2); ctx.lineTo(8,7);
    ctx.moveTo(-2,-2); ctx.lineTo(-8,6); ctx.strokeStyle='#c89368'; ctx.stroke();
    ctx.restore();
}

function drawBossPresenceMark(ctx, boss, time, reduced) {
    const radius = Math.max(boss.radius + 12, boss.radius * 1.60);
    const pulse = reduced ? 1 : 0.5 + 0.5 * Math.sin(time * .0018 + (boss.animPhase || 0));
    const r = radius + (reduced ? 0 : pulse * 1.1), diagonal = r * .7071;
    const length = Math.max(4, Math.min(8, r * .13));
    const pigment = boss.subType === 'frost_boss' ? '#aebdc1'
        : boss.subType === 'leviathan' ? '#b8a8b9' : '#c1aa84';
    ctx.save();
    try {
        ctx.beginPath();
        for (const [x, y] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
            ctx.moveTo(x * (diagonal-length), y * diagonal);
            ctx.lineTo(x * diagonal, y * diagonal);
            ctx.lineTo(x * diagonal, y * (diagonal-length*.8));
        }
        // A dark underprint maintains contrast on ice without a luminous outline.
        ctx.lineJoin = 'bevel';
        ctx.globalAlpha = .74;
        ctx.strokeStyle = '#24211e'; ctx.lineWidth = 3;
        ctx.stroke();
        ctx.globalAlpha = .47 + pulse * .12;
        ctx.strokeStyle = pigment; ctx.lineWidth = 1.25;
        ctx.stroke();
    } finally { ctx.restore(); }
}

function drawDuelBoulderWarning(ctx, boss, tx, ty, reduced) {
    const progress = Math.min(1, Math.max(0, 1 - boss.duelRockWindup / .7));
    const aim = Math.atan2(ty - boss.y, tx - boss.x);
    const move = reduced ? 0 : 13 * (1 - progress);
    const radius = 29 + move;
    const distance = Math.hypot(tx - boss.x,ty - boss.y);
    ctx.save();
    // Keep the line behind the outer reticle and clear of both silhouettes.
    if (distance > boss.radius + radius + 6) {
        ctx.setLineDash([5,5]);
        const length = distance - radius;
        const from = boss.radius + 4;
        ctx.beginPath();
        ctx.moveTo(boss.x + Math.cos(aim)*from, boss.y + Math.sin(aim)*from);
        ctx.lineTo(boss.x + Math.cos(aim)*length, boss.y + Math.sin(aim)*length);
        ctx.strokeStyle='#ffd29b'; ctx.lineWidth=1.7; ctx.stroke();
        ctx.setLineDash([]);
    }
    // Stable bracket marks in reduced motion; progress still reads on the HUD.
    for (const arc of [-Math.PI/2, 0, Math.PI/2, Math.PI]) {
        ctx.beginPath(); ctx.arc(tx,ty,radius,arc-.27,arc+.27);
        ctx.lineWidth=5; ctx.strokeStyle='#31171a'; ctx.stroke();
        ctx.lineWidth=2.3; ctx.strokeStyle='#ffdcaa'; ctx.stroke();
    }
    if (!reduced && progress > .04) {
        ctx.beginPath(); ctx.arc(tx,ty,radius-4,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);
        ctx.lineWidth=1.5; ctx.strokeStyle='#f29b5b'; ctx.stroke();
    }
    ctx.restore();
}

function drawBattleImpact(ctx, enemy, tx, ty, intensity) {
    const life = Math.min(1, Math.max(0, enemy.hitFlash || 0));
    const boss = enemy.type === 'boss';
    const critical = enemy.impactCritical === true;
    const plates = enemy.subType === 'tank_boss' || enemy.type === 'tank' || enemy.isElite;
    const frost = enemy.subType === 'frost_boss';
    const progress = 1 - life;
    const contact = enemy.radius * .86;
    const lite = intensity === 'low';
    ctx.save();
    ctx.rotate(Math.atan2(ty - enemy.y, tx - enemy.x));
    ctx.globalAlpha = life * (critical ? .88 : .74);
    ctx.lineCap = 'round';
    ctx.lineWidth = critical ? 2.2 : boss || plates ? 1.8 : 1.35;
    if (enemy.impactGuarded) {
        // Only when the Titan's active armor actually reduced damage.
        ctx.strokeStyle = '#b1d2c5';
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius + 2 + progress * 3, -.57, .57);
        if (!lite) {
            const near = enemy.radius + 1;
            ctx.moveTo(near, -2); ctx.lineTo(near + 4, 0); ctx.lineTo(near, 2);
        }
        ctx.stroke();
    }
    const colors = frost ? ['#d6ece9', '#8caaaa'] : plates ? ['#efddbb', '#be9068', '#845e4d'] :
        boss ? ['#f2d8ae', '#bf846f'] : ['#e5ded1', '#a5a7a0'];
    const count = lite ? (critical ? 3 : 1) : (critical ? 5 : boss ? 4 : plates ? 3 : 2);
    // Face-local fragments and glancing streaks rather than full-target rings.
    for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) * .5) * (critical ? .27 : .34);
        const dx = Math.cos(spread), dy = Math.sin(spread);
        const reach = contact + progress * (6 + i * 1.4);
        const x = dx * reach, y = dy * reach;
        const tone = critical && i === 0 ? '#fff0bd' : colors[i % colors.length];
        ctx.beginPath();
        if (plates || frost) {
            const size = (critical ? 4.8 : boss ? 4.1 : 3.2) * (.6 + life * .4);
            ctx.fillStyle = tone;
            ctx.moveTo(x - size, y - size * .25); ctx.lineTo(x + size, y - size * .62);
            ctx.lineTo(x + size * .45, y + size * .55); ctx.closePath(); ctx.fill();
        } else {
            const length = (critical ? 8 : boss ? 6 : 3.5) * (.6 + life * .4);
            ctx.strokeStyle = tone;
            ctx.moveTo(x, y); ctx.lineTo(x + dx * length, y + dy * length); ctx.stroke();
        }
    }
    ctx.restore();
}
function drawCustomEnemy(c, e, tx, ty, nowTime) {
    const r = e.radius;
    const isHit = e.hitFlash > 0;
    const faceAngle = Math.atan2(ty - e.y, tx - e.x);
    const kind = e.subType || (e.type === 'boss' ? 'leviathan' : (e.isTeleporter ? 'teleporter' : (e.isRanged ? 'ranged' : e.type)));

    c.shadowColor = 'rgba(0, 0, 0, 0.45)';
    c.shadowBlur = e.type === 'boss' ? 10 : 5;
    c.shadowOffsetY = 2;

    switch (kind) {
        case 'tank_boss': {
            c.save();
            c.rotate(nowTime * 0.0012);
            c.fillStyle = isHit ? '#ffffff' : '#78350f';
            c.strokeStyle = '#facc15';
            c.lineWidth = 2.2;
            c.beginPath();
            for (let i = 0; i < 24; i++) {
                const a = (i * Math.PI) / 12;
                const rad = i % 2 === 0 ? r * 1.12 : r * 0.88;
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();
            c.restore();

            c.save();
            c.rotate(faceAngle);
            c.fillStyle = isHit ? '#ffffff' : '#1e293b';
            c.strokeStyle = '#f59e0b';
            c.lineWidth = 2.5;
            c.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4 + Math.PI / 8;
                const px = Math.cos(a) * (r * 0.82), py = Math.sin(a) * (r * 0.82);
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = isHit ? '#ffffff' : '#b45309';
            c.strokeStyle = '#fef08a';
            c.lineWidth = 1.6;
            c.fillRect(-r * 0.35, -r * 0.85, r * 0.65, r * 0.32);
            c.strokeRect(-r * 0.35, -r * 0.85, r * 0.65, r * 0.32);
            c.fillRect(-r * 0.35, r * 0.53, r * 0.65, r * 0.32);
            c.strokeRect(-r * 0.35, r * 0.53, r * 0.65, r * 0.32);

            c.fillStyle = '#facc15';
            c.beginPath();
            c.moveTo(r * 0.98, 0);
            c.lineTo(r * 0.55, -r * 0.58);
            c.lineTo(r * 0.38, -r * 0.35);
            c.lineTo(r * 0.38, r * 0.35);
            c.lineTo(r * 0.55, r * 0.58);
            c.closePath(); c.fill(); c.stroke();

            const corePulse = r * 0.32 + Math.sin(nowTime * 0.008) * 2.5;
            c.fillStyle = '#f97316';
            c.beginPath(); c.arc(0, 0, corePulse, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fef08a';
            c.beginPath(); c.arc(0, 0, corePulse * 0.5, 0, Math.PI * 2); c.fill();

            // Offset armor seams and rivets: original canvas marks, not a texture.
            c.strokeStyle = isHit ? 'rgba(255, 255, 255, 0.85)' : 'rgba(69, 26, 3, 0.88)';
            c.lineWidth = Math.max(1, r * 0.045);
            c.beginPath();
            c.moveTo(-r * 0.62, -r * 0.30);
            c.lineTo(-r * 0.40, -r * 0.12);
            c.lineTo(-r * 0.58, r * 0.18);
            c.moveTo(r * 0.22, -r * 0.62);
            c.lineTo(r * 0.44, -r * 0.46);
            c.lineTo(r * 0.36, -r * 0.30);
            c.stroke();
            c.fillStyle = isHit ? '#ffffff' : '#fef3c7';
            c.beginPath();
            c.arc(-r * 0.48, -r * 0.40, Math.max(1, r * 0.055), 0, Math.PI * 2);
            c.arc(r * 0.52, r * 0.40, Math.max(1, r * 0.055), 0, Math.PI * 2);
            c.fill();
            c.restore();
            break;
        }
        case 'ranged_boss': {
            c.save();
            c.rotate(faceAngle);

            c.save();
            c.strokeStyle = 'rgba(244, 63, 94, 0.35)';
            c.lineWidth = 1.4;
            c.setLineDash([6, 6]);
            c.beginPath(); c.moveTo(r * 0.8, 0); c.lineTo(r * 3.8, 0); c.stroke();
            c.restore();

            c.fillStyle = isHit ? '#ffffff' : '#334155';
            c.strokeStyle = '#f472b6';
            c.lineWidth = 2;
            c.fillRect(r * 0.15, -r * 0.56, r * 1.15, r * 0.26);
            c.strokeRect(r * 0.15, -r * 0.56, r * 1.15, r * 0.26);
            c.fillRect(r * 0.15, r * 0.30, r * 1.15, r * 0.26);
            c.strokeRect(r * 0.15, r * 0.30, r * 1.15, r * 0.26);

            c.fillStyle = '#38bdf8';
            c.beginPath();
            c.arc(r * 1.3, -r * 0.43, r * 0.14, 0, Math.PI * 2);
            c.arc(r * 1.3, r * 0.43, r * 0.14, 0, Math.PI * 2);
            c.fill();

            c.fillStyle = isHit ? '#ffffff' : '#500724';
            c.strokeStyle = '#fbcfe8';
            c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(r * 0.65, 0);
            c.lineTo(-r * 0.15, -r * 1.08);
            c.lineTo(-r * 0.90, -r * 0.72);
            c.lineTo(-r * 0.60, 0);
            c.lineTo(-r * 0.90, r * 0.72);
            c.lineTo(-r * 0.15, r * 1.08);
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#ec4899';
            c.beginPath(); c.arc(-r * 0.05, 0, r * 0.42, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = '#fef08a';
            c.beginPath(); c.arc(r * 0.08, 0, r * 0.18, 0, Math.PI * 2); c.fill();
            c.restore();
            break;
        }
        case 'speed_boss': {
            c.save();
            c.rotate(faceAngle);

            const flameLen = r * (0.65 + Math.sin(nowTime * 0.04) * 0.28);
            c.fillStyle = '#f97316';
            c.beginPath();
            c.moveTo(-r * 0.65, -r * 0.35); c.lineTo(-r * 0.65 - flameLen, -r * 0.22); c.lineTo(-r * 0.65, -r * 0.08);
            c.moveTo(-r * 0.65, r * 0.08); c.lineTo(-r * 0.65 - flameLen, r * 0.22); c.lineTo(-r * 0.65, r * 0.35);
            c.closePath(); c.fill();

            c.fillStyle = isHit ? '#ffffff' : '#7f1d1d';
            c.strokeStyle = '#fca5a5';
            c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(r * 1.30, 0);
            c.lineTo(r * 0.20, -r * 0.42);
            c.lineTo(-r * 0.35, -r * 1.18);
            c.lineTo(-r * 0.95, -r * 0.85);
            c.lineTo(-r * 0.50, -r * 0.25);
            c.lineTo(-r * 0.80, 0);
            c.lineTo(-r * 0.50, r * 0.25);
            c.lineTo(-r * 0.95, r * 0.85);
            c.lineTo(-r * 0.35, r * 1.18);
            c.lineTo(r * 0.20, r * 0.42);
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#ef4444';
            c.beginPath();
            c.moveTo(r * 0.9, 0); c.lineTo(-r * 0.3, -r * 0.35); c.lineTo(-r * 0.15, 0); c.lineTo(-r * 0.3, r * 0.35);
            c.closePath(); c.fill();

            c.fillStyle = '#fef08a';
            c.beginPath();
            c.arc(r * 0.35, -r * 0.14, 2.5, 0, Math.PI * 2);
            c.arc(r * 0.35, r * 0.14, 2.5, 0, Math.PI * 2);
            c.fill();
            c.restore();
            break;
        }
        case 'frost_boss': {
            c.fillStyle = 'rgba(56, 189, 248, 0.18)';
            c.beginPath(); c.arc(0, 0, r * 1.25 + Math.sin(nowTime * 0.006) * 3, 0, Math.PI * 2); c.fill();

            c.save();
            c.rotate(nowTime * 0.0018);
            c.fillStyle = isHit ? '#ffffff' : '#0284c7';
            c.strokeStyle = '#e0f2fe';
            c.lineWidth = 2;
            c.beginPath();
            for (let i = 0; i < 16; i++) {
                const a = (i * Math.PI) / 8;
                const rad = i % 2 === 0 ? r * 1.15 : r * 0.55;
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();
            c.restore();

            c.save();
            c.rotate(-nowTime * 0.0025);
            c.fillStyle = isHit ? '#ffffff' : '#38bdf8';
            c.strokeStyle = '#ffffff';
            c.lineWidth = 1.8;
            c.beginPath();
            for (let i = 0; i < 12; i++) {
                const a = (i * Math.PI) / 6;
                const rad = i % 2 === 0 ? r * 0.78 : r * 0.38;
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();
            c.restore();

            c.fillStyle = '#f0f9ff';
            c.beginPath(); c.arc(0, 0, r * 0.30, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#0369a1';
            c.beginPath();
            c.arc(-4, -2, 2.2, 0, Math.PI * 2);
            c.arc(4, -2, 2.2, 0, Math.PI * 2);
            c.fill();

            // A darker, off-centre ice seam gives the boss a carved, old-glacier feel.
            c.strokeStyle = 'rgba(7, 89, 133, 0.82)';
            c.lineWidth = Math.max(1, r * 0.045);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-r * 0.48, -r * 0.18);
            c.lineTo(-r * 0.22, -r * 0.05);
            c.lineTo(-r * 0.30, r * 0.22);
            c.lineTo(-r * 0.08, r * 0.36);
            c.moveTo(r * 0.34, -r * 0.52);
            c.lineTo(r * 0.22, -r * 0.34);
            c.stroke();
            c.fillStyle = '#67e8f9';
            c.beginPath();
            c.moveTo(-r * 0.18, -r * 0.12);
            c.lineTo(r * 0.02, -r * 0.02);
            c.lineTo(-r * 0.08, r * 0.12);
            c.closePath();
            c.fill();
            break;
        }
        case 'leviathan':
        case 'boss': {
            c.save();
            c.rotate(-nowTime * 0.002);
            c.fillStyle = isHit ? '#ffffff' : '#3b0764';
            c.strokeStyle = '#d8b4fe';
            c.lineWidth = 2.2;
            c.beginPath();
            for (let i = 0; i < 16; i++) {
                const a = (i * Math.PI) / 8;
                const rad = i % 2 === 0 ? r * 1.10 : r * 0.72;
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();
            c.restore();

            c.save();
            c.rotate(faceAngle);
            c.fillStyle = isHit ? '#ffffff' : '#581c87';
            c.strokeStyle = '#f0abfc';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(r * 1.15, -r * 0.28);
            c.lineTo(r * 0.55, -r * 0.12);
            c.lineTo(r * 0.55, r * 0.12);
            c.lineTo(r * 1.15, r * 0.28);
            c.lineTo(r * 0.45, r * 0.72);
            c.lineTo(-r * 0.75, r * 0.60);
            c.lineTo(-r * 0.90, 0);
            c.lineTo(-r * 0.75, -r * 0.60);
            c.lineTo(r * 0.45, -r * 0.72);
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#facc15';
            c.beginPath();
            c.arc(r * 0.28, -r * 0.26, 3.2, 0, Math.PI * 2);
            c.arc(r * 0.28, r * 0.26, 3.2, 0, Math.PI * 2);
            c.arc(r * 0.42, 0, 4.0, 0, Math.PI * 2);
            c.fill();

            // Two worn plates and a single scar break up the boss's otherwise smooth face.
            c.fillStyle = '#4c1d95';
            c.strokeStyle = 'rgba(216, 180, 254, 0.65)';
            c.lineWidth = Math.max(1, r * 0.035);
            c.beginPath();
            c.moveTo(-r * 0.62, -r * 0.43);
            c.lineTo(-r * 0.24, -r * 0.56);
            c.lineTo(-r * 0.08, -r * 0.34);
            c.lineTo(-r * 0.34, -r * 0.18);
            c.closePath();
            c.fill(); c.stroke();
            c.beginPath();
            c.moveTo(-r * 0.60, r * 0.38);
            c.lineTo(-r * 0.30, r * 0.22);
            c.lineTo(-r * 0.12, r * 0.43);
            c.lineTo(-r * 0.38, r * 0.55);
            c.closePath();
            c.fill(); c.stroke();

            c.strokeStyle = 'rgba(30, 10, 55, 0.85)';
            c.lineWidth = Math.max(1, r * 0.04);
            c.beginPath();
            c.moveTo(-r * 0.08, -r * 0.12);
            c.lineTo(r * 0.02, r * 0.02);
            c.lineTo(-r * 0.02, r * 0.18);
            c.stroke();

            // Offset crown etching gives this boss a distinct silhouette without a copied texture.
            c.strokeStyle = 'rgba(233, 213, 255, 0.72)';
            c.lineWidth = Math.max(0.8, r * 0.028);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-r * 0.54, -r * 0.66);
            c.lineTo(-r * 0.34, -r * 0.78);
            c.lineTo(-r * 0.18, -r * 0.62);
            c.moveTo(r * 0.48, r * 0.62);
            c.lineTo(r * 0.62, r * 0.46);
            c.stroke();
            c.restore();
            break;
        }
        case 'tank': {
            c.save();
            c.rotate(faceAngle);
            c.fillStyle = isHit ? '#ffffff' : '#334155';
            c.strokeStyle = '#e2e8f0';
            c.lineWidth = 2;
            c.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4 + Math.PI / 8;
                const px = Math.cos(a) * r, py = Math.sin(a) * r;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#94a3b8';
            c.strokeStyle = '#f8fafc';
            c.lineWidth = 1.5;
            c.beginPath();
            c.roundRect(r * 0.35, -r * 0.75, r * 0.45, r * 1.5, 3);
            c.fill(); c.stroke();

            c.fillStyle = '#f97316';
            c.fillRect(-r * 0.15, -r * 0.38, r * 0.28, r * 0.76);

            // Small bolts and an offset armor seam make the heavy unit read as assembled metal.
            c.strokeStyle = 'rgba(15, 23, 42, 0.8)';
            c.lineWidth = Math.max(1, r * 0.045);
            c.beginPath();
            c.moveTo(-r * 0.48, 0);
            c.lineTo(-r * 0.16, 0);
            c.moveTo(r * 0.02, -r * 0.48);
            c.lineTo(r * 0.02, r * 0.48);
            c.stroke();
            c.fillStyle = '#f8fafc';
            c.beginPath();
            c.arc(-r * 0.45, -r * 0.45, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
            c.arc(-r * 0.45, r * 0.45, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
            c.arc(r * 0.52, -r * 0.45, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
            c.arc(r * 0.52, r * 0.45, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
            c.fill();
            c.fillStyle = 'rgba(148, 163, 184, 0.8)';
            c.fillRect(-r * 0.55, -r * 0.10, r * 0.16, r * 0.20);

            // v1.1.0 heavy silhouette: side treads and overlapping shoulder plates.
            c.fillStyle = '#0f172a';
            c.strokeStyle = '#94a3b8';
            c.lineWidth = Math.max(1, r * 0.055);
            c.beginPath();
            c.roundRect(-r * 0.55, -r * 0.98, r * 0.78, r * 0.22, r * 0.08);
            c.roundRect(-r * 0.55, r * 0.76, r * 0.78, r * 0.22, r * 0.08);
            c.fill(); c.stroke();
            c.fillStyle = '#64748b';
            for (let bolt = 0; bolt < 3; bolt++) {
                const bx = -r * 0.42 + bolt * r * 0.25;
                c.beginPath(); c.arc(bx, -r * 0.87, Math.max(0.8, r * 0.045), 0, Math.PI * 2); c.fill();
                c.beginPath(); c.arc(bx, r * 0.87, Math.max(0.8, r * 0.045), 0, Math.PI * 2); c.fill();
            }
            c.restore();
            break;
        }
        case 'frost': {
            c.save();
            c.rotate(e.rot);
            c.fillStyle = isHit ? '#ffffff' : '#0891b2';
            c.strokeStyle = '#cffafe';
            c.lineWidth = 1.8;
            c.beginPath();
            for (let i = 0; i < 12; i++) {
                const a = (i * Math.PI) / 6;
                const rad = i % 2 === 0 ? r * 1.15 : r * 0.48;
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#e0f2fe';
            c.beginPath(); c.arc(0, 0, r * 0.35, 0, Math.PI * 2); c.fill();

            // Natural fracture lines: a few uneven cuts, not a perfect decorative pattern.
            c.strokeStyle = 'rgba(8, 47, 73, 0.72)';
            c.lineWidth = Math.max(1, r * 0.055);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-r * 0.62, -r * 0.12);
            c.lineTo(-r * 0.25, -r * 0.04);
            c.lineTo(-r * 0.12, r * 0.20);
            c.moveTo(r * 0.18, -r * 0.62);
            c.lineTo(r * 0.08, -r * 0.32);
            c.lineTo(r * 0.27, -r * 0.16);
            c.moveTo(r * 0.50, r * 0.38);
            c.lineTo(r * 0.28, r * 0.26);
            c.stroke();

            c.strokeStyle = 'rgba(255, 255, 255, 0.78)';
            c.lineWidth = Math.max(0.8, r * 0.035);
            c.beginPath();
            c.moveTo(-r * 0.72, -r * 0.34);
            c.lineTo(-r * 0.48, -r * 0.53);
            c.lineTo(-r * 0.32, -r * 0.48);
            c.moveTo(r * 0.36, r * 0.55);
            c.lineTo(r * 0.55, r * 0.43);
            c.stroke();

            // v1.1.0: three tall crystal shards make frost units readable at a glance.
            c.fillStyle = isHit ? '#ffffff' : '#67e8f9';
            c.strokeStyle = '#ecfeff';
            c.lineWidth = Math.max(0.8, r * 0.045);
            c.beginPath();
            c.moveTo(-r * 0.38, -r * 0.66); c.lineTo(-r * 0.58, -r * 1.28); c.lineTo(-r * 0.12, -r * 0.78);
            c.moveTo(r * 0.24, -r * 0.70); c.lineTo(r * 0.48, -r * 1.16); c.lineTo(r * 0.52, -r * 0.54);
            c.moveTo(-r * 0.20, r * 0.72); c.lineTo(-r * 0.52, r * 1.18); c.lineTo(r * 0.02, r * 0.78);
            c.closePath(); c.fill(); c.stroke();
            c.strokeStyle = 'rgba(255,255,255,0.8)';
            c.lineWidth = Math.max(0.7, r * 0.035);
            c.beginPath();
            c.moveTo(-r * 0.45, -r * 1.08); c.lineTo(-r * 0.30, -r * 0.88);
            c.moveTo(r * 0.42, -r * 1.00); c.lineTo(r * 0.40, -r * 0.76);
            c.stroke();
            c.restore();
            break;
        }
        case 'runner': {
            c.save();
            c.rotate(faceAngle);
            const jet = r * (0.55 + Math.sin(nowTime * 0.04) * 0.25);
            c.fillStyle = '#fb923c';
            c.beginPath();
            c.moveTo(-r * 0.6, -r * 0.28); c.lineTo(-r * 0.6 - jet, 0); c.lineTo(-r * 0.6, r * 0.28);
            c.closePath(); c.fill();

            c.fillStyle = isHit ? '#ffffff' : '#e11d48';
            c.strokeStyle = '#fda4af';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(r * 1.25, 0);
            c.lineTo(-r * 0.65, -r * 0.90);
            c.lineTo(-r * 0.30, 0);
            c.lineTo(-r * 0.65, r * 0.90);
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#fef08a';
            c.beginPath(); c.arc(r * 0.25, 0, r * 0.22, 0, Math.PI * 2); c.fill();

            // Hand-cut speed grooves: dark, offset marks rather than a copied texture.
            c.strokeStyle = 'rgba(136, 19, 55, 0.82)';
            c.lineWidth = Math.max(0.7, r * 0.065);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-r * 0.42, -r * 0.43);
            c.lineTo(-r * 0.12, -r * 0.22);
            c.moveTo(-r * 0.42, r * 0.43);
            c.lineTo(-r * 0.12, r * 0.22);
            c.moveTo(r * 0.18, -r * 0.38);
            c.lineTo(r * 0.48, -r * 0.18);
            c.stroke();

            c.strokeStyle = 'rgba(255, 228, 230, 0.78)';
            c.lineWidth = Math.max(0.6, r * 0.045);
            c.beginPath();
            c.moveTo(r * 0.68, 0);
            c.lineTo(r * 0.38, -r * 0.13);
            c.moveTo(r * 0.38, r * 0.13);
            c.lineTo(r * 0.68, 0);
            c.stroke();

            // v1.1.0 speed profile: swept-back fins and a split tail stabilizer.
            c.fillStyle = isHit ? '#ffffff' : '#9f1239';
            c.strokeStyle = '#fecdd3';
            c.lineWidth = Math.max(0.8, r * 0.045);
            c.beginPath();
            c.moveTo(-r * 0.28, -r * 0.42);
            c.lineTo(-r * 1.05, -r * 1.02);
            c.lineTo(-r * 0.78, -r * 0.34);
            c.lineTo(-r * 0.48, -r * 0.12);
            c.closePath();
            c.moveTo(-r * 0.28, r * 0.42);
            c.lineTo(-r * 1.05, r * 1.02);
            c.lineTo(-r * 0.78, r * 0.34);
            c.lineTo(-r * 0.48, r * 0.12);
            c.closePath();
            c.fill(); c.stroke();
            c.strokeStyle = '#fff1f2';
            c.lineWidth = Math.max(0.7, r * 0.035);
            c.beginPath();
            c.moveTo(-r * 0.48, -r * 0.48); c.lineTo(-r * 0.82, -r * 0.78);
            c.moveTo(-r * 0.48, r * 0.48); c.lineTo(-r * 0.82, r * 0.78);
            c.stroke();
            c.restore();
            break;
        }
        case 'teleporter': {
            c.save();
            c.rotate(e.rot);
            c.fillStyle = isHit ? '#ffffff' : '#ca8a04';
            c.strokeStyle = '#fef08a';
            c.lineWidth = 1.6;
            c.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4;
                const rad = i % 2 === 0 ? r * 1.18 : r * 0.42;
                const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath(); c.fill(); c.stroke();
            c.restore();

            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(0, 0, r * 0.42, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#7c2d12';
            c.beginPath();
            c.arc(Math.cos(faceAngle) * 1.5, Math.sin(faceAngle) * 1.5, r * 0.20, 0, Math.PI * 2);
            c.fill();

            // Broken, offset phase marks keep the teleporter readable without a glow texture.
            c.strokeStyle = 'rgba(120, 53, 15, 0.78)';
            c.lineWidth = Math.max(0.7, r * 0.065);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-r * 0.72, -r * 0.12);
            c.lineTo(-r * 0.42, -r * 0.30);
            c.lineTo(-r * 0.22, -r * 0.12);
            c.moveTo(r * 0.24, r * 0.28);
            c.lineTo(r * 0.48, r * 0.12);
            c.lineTo(r * 0.70, r * 0.22);
            c.stroke();

            c.strokeStyle = 'rgba(255, 251, 235, 0.82)';
            c.lineWidth = Math.max(0.6, r * 0.045);
            c.beginPath();
            c.moveTo(-r * 0.16, -r * 0.70);
            c.lineTo(r * 0.08, -r * 0.54);
            c.moveTo(-r * 0.04, r * 0.60);
            c.lineTo(r * 0.18, r * 0.48);
            c.stroke();
            break;
        }
        case 'ranged': {
            c.save();
            c.rotate(faceAngle);
            c.fillStyle = '#1e293b';
            c.strokeStyle = '#38bdf8';
            c.lineWidth = 1.5;
            c.fillRect(r * 0.2, -2.2, r * 1.05, 4.4);
            c.strokeRect(r * 0.2, -2.2, r * 1.05, 4.4);

            c.fillStyle = isHit ? '#ffffff' : '#0284c7';
            c.strokeStyle = '#bae6fd';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(r * 0.55, 0);
            c.lineTo(-r * 0.45, -r * 0.95);
            c.lineTo(-r * 0.85, -r * 0.55);
            c.lineTo(-r * 0.50, 0);
            c.lineTo(-r * 0.85, r * 0.55);
            c.lineTo(-r * 0.45, r * 0.95);
            c.closePath(); c.fill(); c.stroke();

            c.fillStyle = '#f43f5e';
            c.beginPath(); c.arc(0, 0, r * 0.28, 0, Math.PI * 2); c.fill();

            // A few worn sensor plates make the ranged unit read as a deliberate marksman.
            c.strokeStyle = 'rgba(7, 89, 133, 0.82)';
            c.lineWidth = Math.max(0.8, r * 0.07);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-r * 0.46, -r * 0.48);
            c.lineTo(-r * 0.12, -r * 0.28);
            c.lineTo(r * 0.08, -r * 0.40);
            c.moveTo(-r * 0.46, r * 0.48);
            c.lineTo(-r * 0.12, r * 0.28);
            c.lineTo(r * 0.08, r * 0.40);
            c.stroke();

            c.strokeStyle = 'rgba(224, 242, 254, 0.78)';
            c.lineWidth = Math.max(0.7, r * 0.045);
            c.beginPath();
            c.moveTo(r * 0.54, -r * 0.24);
            c.lineTo(r * 0.78, -r * 0.24);
            c.moveTo(r * 0.66, -r * 0.36);
            c.lineTo(r * 0.66, -r * 0.12);
            c.stroke();

            c.fillStyle = isHit ? '#ffffff' : '#fda4af';
            c.beginPath();
            c.arc(r * 0.12, 0, Math.max(1.1, r * 0.10), 0, Math.PI * 2);
            c.fill();

            // v1.1.0 ranged profile: compact shoulder modules, vents and a reinforced barrel.
            c.fillStyle = isHit ? '#ffffff' : '#0f172a';
            c.strokeStyle = '#38bdf8';
            c.lineWidth = Math.max(0.8, r * 0.045);
            c.beginPath();
            c.roundRect(-r * 0.62, -r * 0.82, r * 0.48, r * 0.34, r * 0.06);
            c.roundRect(-r * 0.62, r * 0.48, r * 0.48, r * 0.34, r * 0.06);
            c.fill(); c.stroke();
            c.fillStyle = '#7dd3fc';
            c.fillRect(-r * 0.54, -r * 0.72, r * 0.28, r * 0.06);
            c.fillRect(-r * 0.54, r * 0.62, r * 0.28, r * 0.06);
            c.fillStyle = '#334155';
            c.strokeStyle = '#bae6fd';
            c.lineWidth = Math.max(0.8, r * 0.04);
            c.beginPath();
            c.roundRect(r * 0.58, -r * 0.10, r * 0.72, r * 0.20, r * 0.05);
            c.fill(); c.stroke();
            c.fillStyle = '#e0f2fe';
            c.fillRect(r * 1.12, -r * 0.045, r * 0.12, r * 0.09);
            c.restore();
            break;
        }
        case 'green':
        default: {
            c.save();
            c.rotate(faceAngle);
            const bite = Math.sin(e.animPhase || nowTime * 0.01) * 1.8;

            c.strokeStyle = '#bbf7d0';
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(r * 0.5, -r * 0.35); c.lineTo(r * 1.15, -r * 0.15 - bite);
            c.moveTo(r * 0.5, r * 0.35); c.lineTo(r * 1.15, r * 0.15 + bite);
            c.stroke();

            c.strokeStyle = '#15803d';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(0, -r * 0.6); c.lineTo(-r * 0.2, -r * 1.05);
            c.moveTo(-r * 0.4, -r * 0.5); c.lineTo(-r * 0.65, -r * 0.95);
            c.moveTo(0, r * 0.6); c.lineTo(-r * 0.2, r * 1.05);
            c.moveTo(-r * 0.4, r * 0.5); c.lineTo(-r * 0.65, r * 0.95);
            c.stroke();

            c.fillStyle = isHit ? '#ffffff' : (e.color || '#16a34a');
            c.strokeStyle = e.secColor || '#86efac';
            c.lineWidth = 1.6;
            c.beginPath();
            c.ellipse(0, 0, r * 0.92, r * 0.72, 0, 0, Math.PI * 2);
            c.fill(); c.stroke();

            c.strokeStyle = 'rgba(15, 23, 42, 0.45)';
            c.beginPath();
            c.arc(-r * 0.2, 0, r * 0.45, -Math.PI * 0.4, Math.PI * 0.4);
            c.stroke();

            // Hand-drawn surface markings give the common creature a less generic silhouette.
            c.fillStyle = 'rgba(20, 83, 45, 0.34)';
            c.beginPath();
            c.ellipse(-r * 0.30, -r * 0.22, r * 0.17, r * 0.10, -0.35, 0, Math.PI * 2);
            c.ellipse(-r * 0.12, r * 0.29, r * 0.12, r * 0.08, 0.45, 0, Math.PI * 2);
            c.ellipse(-r * 0.58, r * 0.03, r * 0.10, r * 0.15, -0.2, 0, Math.PI * 2);
            c.fill();

            c.fillStyle = 'rgba(220, 252, 231, 0.22)';
            c.beginPath();
            c.ellipse(r * 0.08, r * 0.36, r * 0.34, r * 0.16, 0.1, 0, Math.PI * 2);
            c.fill();

            // Tiny feet and a crooked mouth add a little character without image assets.
            c.fillStyle = '#166534';
            c.beginPath();
            c.ellipse(-r * 0.34, r * 0.62, r * 0.18, r * 0.09, -0.15, 0, Math.PI * 2);
            c.ellipse(-r * 0.34, -r * 0.62, r * 0.18, r * 0.09, 0.15, 0, Math.PI * 2);
            c.fill();

            c.strokeStyle = '#14532d';
            c.lineWidth = Math.max(1, r * 0.055);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(r * 0.52, -r * 0.03);
            c.quadraticCurveTo(r * 0.70, r * 0.12, r * 0.58, r * 0.20);
            c.stroke();

            c.fillStyle = '#fef08a';
            c.beginPath();
            c.arc(r * 0.42, -r * 0.25, Math.max(1.8, r * 0.11), 0, Math.PI * 2);
            c.arc(r * 0.42, r * 0.25, Math.max(1.8, r * 0.11), 0, Math.PI * 2);
            c.fill();
            c.fillStyle = '#1f2937';
            c.beginPath();
            c.arc(r * 0.46, -r * 0.25, Math.max(0.8, r * 0.045), 0, Math.PI * 2);
            c.arc(r * 0.46, r * 0.25, Math.max(0.8, r * 0.045), 0, Math.PI * 2);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.9)';
            c.beginPath();
            c.arc(r * 0.44, -r * 0.29, Math.max(0.6, r * 0.025), 0, Math.PI * 2);
            c.arc(r * 0.44, r * 0.21, Math.max(0.6, r * 0.025), 0, Math.PI * 2);
            c.fill();
            c.restore();
            break;
        }
    }

    drawCreaturePersonalityPass(c, e, kind, r, faceAngle, nowTime, isHit);
    drawEnemyInkAccents(c, kind, r, faceAngle, isHit);

    // v1.1.0: elite enemies get their own silhouette and layered armor, not just a ring.
    if (e.isElite) {
        const pulse = 1 + Math.sin(nowTime * 0.009 + (e.animPhase || 0)) * 0.045;
        c.save();
        c.rotate(nowTime * 0.00075 + (e.animPhase || 0) * 0.35);

        // Six uneven armor fins create a jagged, readable silhouette.
        c.fillStyle = isHit ? '#ffffff' : '#92400e';
        c.strokeStyle = isHit ? '#ffffff' : '#fbbf24';
        c.lineWidth = Math.max(1.2, r * 0.075);
        c.beginPath();
        for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            const rad = i % 2 === 0 ? r * 1.34 : r * 1.08;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill(); c.stroke();

        // Segmented plates and rivets suggest a creature encased in forged metal.
        c.fillStyle = isHit ? '#ffffff' : '#d97706';
        c.strokeStyle = '#fde68a';
        c.lineWidth = Math.max(0.8, r * 0.04);
        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3;
            c.save();
            c.rotate(a);
            c.beginPath();
            c.moveTo(r * 0.60, -r * 0.18);
            c.lineTo(r * 0.98, -r * 0.28);
            c.lineTo(r * 1.08, 0);
            c.lineTo(r * 0.98, r * 0.28);
            c.lineTo(r * 0.60, r * 0.18);
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#fff7ed';
            c.beginPath(); c.arc(r * 0.88, 0, Math.max(0.8, r * 0.045), 0, Math.PI * 2); c.fill();
            c.restore();
            c.fillStyle = isHit ? '#ffffff' : '#d97706';
        }

        c.restore();

        // A compact energy core stays visible even on small mobile screens.
        c.save();
        c.rotate(faceAngle);
        const coreR = Math.max(2.2, r * 0.24 * pulse);
        c.shadowColor = '#f59e0b';
        c.shadowBlur = Math.min(9, r * 0.35);
        c.fillStyle = isHit ? '#ffffff' : '#451a03';
        c.strokeStyle = '#fef3c7';
        c.lineWidth = Math.max(1, r * 0.06);
        c.beginPath();
        c.moveTo(r * 0.12, -coreR * 1.45);
        c.lineTo(r * 0.62, 0);
        c.lineTo(r * 0.12, coreR * 1.45);
        c.lineTo(-r * 0.22, 0);
        c.closePath(); c.fill(); c.stroke();

        c.shadowBlur = 0;
        c.fillStyle = isHit ? '#ffffff' : '#fde047';
        c.beginPath();
        c.ellipse(r * 0.16, 0, Math.max(1.2, coreR * 0.42), Math.max(1.2, coreR * 0.72), 0, 0, Math.PI * 2);
        c.fill();

        // Tiny brow ridges sharpen the face without hiding each enemy's original features.
        c.strokeStyle = '#451a03';
        c.lineWidth = Math.max(1, r * 0.07);
        c.beginPath();
        c.moveTo(r * 0.08, -r * 0.34); c.lineTo(r * 0.48, -r * 0.23);
        c.moveTo(r * 0.08, r * 0.34); c.lineTo(r * 0.48, r * 0.23);
        c.stroke();
        c.restore();
    }
}

// =======================================================
// KARGO / GANİMET DRONU (QTE UYDUSU) GÖRSEL ÇİZİMİ
// =======================================================
function drawCargoDrone(c, d, nowTime) {
    c.save();
    c.translate(d.x, d.y);

    const pulse = Math.sin(d.pulsePhase || nowTime * 0.006) * 3;

    c.beginPath();
    c.arc(0, 0, d.radius + 7 + pulse, 0, Math.PI * 2);
    c.strokeStyle = d.color;
    c.lineWidth = 1.6;
    c.setLineDash([5, 4]);
    c.stroke();
    c.setLineDash([]);

    const glow = c.createRadialGradient(0, 0, 4, 0, 0, d.radius + 10);
    glow.addColorStop(0, d.secColor || '#ffffff');
    glow.addColorStop(0.5, d.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.35;
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, d.radius + 10, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;

    c.save();
    c.rotate(d.rot || 0);

    c.fillStyle = '#1e293b';
    c.strokeStyle = d.secColor || '#ffffff';
    c.lineWidth = 1.6;
    c.fillRect(-d.radius - 5, -5, 9, 10);
    c.strokeRect(-d.radius - 5, -5, 9, 10);
    c.fillRect(d.radius - 4, -5, 9, 10);
    c.strokeRect(d.radius - 4, -5, 9, 10);

    c.fillStyle = '#0f172a';
    c.strokeStyle = d.color;
    c.lineWidth = 2.2;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * (d.radius * 0.78);
        const py = Math.sin(a) * (d.radius * 0.78);
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = d.color;
    c.beginPath();
    c.arc(0, 0, d.radius * 0.42, 0, Math.PI * 2);
    c.fill();
    c.restore();

    c.font = "bold 11px 'Rajdhani', sans-serif";
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const iconTxt = d.rewardType === 'overdrive' ? '⚡' : (d.rewardType === 'crystal' ? '💎' : '🪙');
    c.fillText(iconTxt, 0, 0);

    const cue=typeof cargoCue==='function'?cargoCue(d):{name:'',hint:d.qteActive?'TEKRAR DOKUN!':d.qteAttempted?'TOPLA':'DOKUN',bonus:'+%50'};
    const cueText=d.qteActive?cue.hint+' · '+cue.bonus:cue.name+' · '+cue.hint;
    c.font = "600 11px 'Inter', sans-serif";
    const width=Math.ceil(c.measureText(cueText).width)+12;
    const lift=d.radius+33;
    const labelY=d.y-lift<52?d.radius+14:-lift;
    const labelX=Math.min(Math.max(d.x,width/2+4),Math.max(width/2+4,c.canvas.width-width/2-4))-d.x;
    c.fillStyle='rgba(12,24,36,.94)';
    c.fillRect(labelX-width/2,labelY,width,17);
    c.strokeStyle=d.qteActive?'#9cd25b':d.color;
    c.lineWidth=1;c.strokeRect(labelX-width/2,labelY,width,17);
    c.fillStyle=d.qteActive?'#e6f8c9':'#e6edf4';
    c.fillText(cueText,labelX,labelY+8.5);

    if (d.qteActive && d.qteTimer > 0) {
        const progress = Math.max(0, Math.min(1, d.qteTimer / 1.25));
        c.beginPath();
        c.arc(0, 0, d.radius + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        c.strokeStyle = '#a3e635';
        c.lineWidth = 3;
        c.setLineDash([]);
        c.stroke();
        c.font = "bold 10px 'Rajdhani', sans-serif";
        c.fillStyle = '#d9f99d';
        c.fillText(d.qteTimer.toFixed(1) + 's', 0, labelY>0 ? -d.radius - 15 : d.radius + 20);
    }

    c.restore();
}

// Single bounded backing surface for the static backdrop of the active theme.
const arenaBackdropCache = { surface: null, key: '' };
function openingTerrain(theme) {
    if (theme !== 'aurora' || typeof GameModeRuntime === 'undefined' ||
        GameModeRuntime.isStoryActive() || GameModeRuntime.isIsolatedStoryRuntime() ||
        typeof document === 'undefined' || document.body?.dataset?.gameMode !== 'endless' ||
        !document.getElementById('mode-main-menu')?.classList.contains('menu-hidden') ||
        !(game.wave >= 1 && game.wave <= 10)) return null;
    return window.EndlessSectorScenery?.openingTerrain() || null;
}
function paintOpeningTerrain(c, image, width, height) {
    // Cover about the playfield center, never about UI/drawer or tower movement coordinates.
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    c.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    c.fillStyle = 'rgba(13,20,22,0.17)';
    c.fillRect(0, 0, width, height);
}

function paintArenaBase(c, theme, width, height, tx, ty, maxDim, terrain) {
    if (terrain) { paintOpeningTerrain(c, terrain, width, height); return; }
    if (theme === 'aurora') {
        const grad = c.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#272b28'); grad.addColorStop(0.48, '#1d2424'); grad.addColorStop(1, '#161b1c');
        c.fillStyle = grad; c.fillRect(0, 0, width, height);

        const glow = c.createRadialGradient(width * 0.52, height * 0.12, 5, width * 0.52, height * 0.12, maxDim * 0.72);
        glow.addColorStop(0, 'rgba(165, 158, 129, 0.12)'); glow.addColorStop(0.55, 'rgba(128, 137, 125, 0.045)'); glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = glow; c.fillRect(0, 0, width, height);
    } else {
        // Copper foundry geometry does not depend on wave, time, or selected cosmetics.
        const grad = c.createRadialGradient(tx, ty, 20, tx, ty, maxDim * .72);
        grad.addColorStop(0, '#241e25'); grad.addColorStop(.48, '#1c141b'); grad.addColorStop(1, '#080e15');
        c.fillStyle = grad; c.fillRect(0, 0, width, height);
        window.EndlessSectorScenery?.foundry(c, width, height, tx, ty);
    }
}
function drawArenaBase(c, theme, width, height, tx, ty, maxDim, terrain = null) {
    // Don't keep a large secondary backing store on unusually large canvases.
    if (width * height > 2_250_000 || typeof document === 'undefined' || typeof document.createElement !== 'function') {
        paintArenaBase(c, theme, width, height, tx, ty, maxDim, terrain);
        return;
    }
    const cache = arenaBackdropCache;
    const key = theme === 'aurora' ? `aurora:${width}:${height}:${Boolean(terrain)}`
        : `cengiz:${width}:${height}:${tx}:${ty}:${Boolean(window.EndlessSectorScenery)}`;
    const surface = cache.surface || (cache.surface = document.createElement('canvas'));
    if (cache.key !== key) {
        surface.width = width; surface.height = height;
        const back = surface.getContext('2d', { alpha:false });
        if (!back) { paintArenaBase(c, theme, width, height, tx, ty, maxDim, terrain); return; }
        paintArenaBase(back, theme, width, height, tx, ty, maxDim, terrain);
        cache.key = key;
    }
    c.drawImage(surface, 0, 0);
}

// Far-field normal enemies keep moving and fighting; omit only paint that cannot
// reach the screen. The generous margin covers scaled sprites, local FX and shake.
function isEnemyVisualFarOutsideCanvas(enemy, width, height) {
    if (enemy.type === 'boss' || enemy.isElite || enemy.duelRockWindup > 0) return false;
    const padding = Math.max(180, enemy.radius * 6 + 48);
    return enemy.x < -padding || enemy.y < -padding ||
        enemy.x > width + padding || enemy.y > height + padding;
}

const enemyHealthInk = new WeakMap();
function healthBarInk(ctx, height, zone) {
    let palette = enemyHealthInk.get(ctx);
    if (!palette) { palette = new Map(); enemyHealthInk.set(ctx, palette); }
    const key = height * 3 + zone;
    if (!palette.has(key)) {
        const gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, ['#86efac', '#fbbf24', '#fb7185'][zone]);
        gradient.addColorStop(1, ['#15803d', '#b45309', '#be123c'][zone]);
        palette.set(key, gradient);
    }
    return palette.get(key);
}

// Decorative sand shares one path. Boss warnings and collision work stay separate.
function paintSandDrift(c, grains, width, height, { crowded = false, reduced = false } = {}) {
    if (!grains.length || width <= 0 || height <= 0) return;
    const step = crowded || reduced ? 2 : 1;
    c.strokeStyle = 'rgba(253, 230, 138, 0.22)';
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 0; i < grains.length; i++) {
        const grain = grains[i];
        if (!reduced) grain.x = (grain.x + grain.spd) % width;
        if (i % step !== 0) continue;
        const x = grain.x % width, y = grain.y % height;
        c.moveTo(x, y); c.lineTo(x + grain.len, y + 1.5);
    }
    c.stroke();
}
function renderGame() {
    if (!canvas || !ctx) return;

    if (canvas.width <= 0 || canvas.height <= 0) {
        const parent = canvas.parentElement;
        canvas.width = (parent && parent.clientWidth > 0) ? parent.clientWidth : window.innerWidth;
        canvas.height = (parent && parent.clientHeight > 0) ? parent.clientHeight : window.innerHeight;
        if (typeof tower !== 'undefined' && tower) {
            tower.x = canvas.width / 2;
            tower.y = canvas.height / 2;
        }
    }

    const tx = (typeof tower !== 'undefined' && Number.isFinite(tower.x) && tower.x > 0) ? tower.x : canvas.width / 2;
    const ty = (typeof tower !== 'undefined' && Number.isFinite(tower.y) && tower.y > 0) ? tower.y : canvas.height / 2;
    const maxDim = Math.max(canvas.width, canvas.height, 100);

    const theme = activeOwnedTheme();
    const nowThemeTime = performance.now();
    const frameFx = window.Fx?.settings?.();
    // Screen-wide blur competes with active combat on crowded boards.
    // Only decoration loses its blur; hit cues and boss warning passes are separate.
    const decorativeGlow = !frameFx?.reduced && frameFx?.effectiveIntensity !== 'low' &&
        enemies.length < 24 && projectiles.length < 42;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    window.Fx?.applyShake(ctx);

    if (!window._themeEnvData) {
        window._themeEnvData = {
            butterflies: Array.from({ length: 18 }, () => ({
                x: Math.random() * 1800, y: Math.random() * 1200,
                vx: (Math.random() - 0.5) * 0.9, vy: -0.4 - Math.random() * 0.7,
                size: 7 + Math.random() * 6,
                isPink: Math.random() < 0.55,
                phase: Math.random() * Math.PI * 2
            })),
            bubbles: Array.from({ length: 22 }, () => ({
                x: Math.random() * 1800, y: Math.random() * 1200,
                r: 5 + Math.random() * 14, vy: 0.3 + Math.random() * 0.6,
                isPink: Math.random() < 0.5
            })),
            embers: Array.from({ length: 35 }, () => ({
                x: Math.random() * 1800, y: Math.random() * 1200,
                r: 1.2 + Math.random() * 2.5, vx: 0.4 + Math.random() * 0.8, vy: -0.5 - Math.random() * 0.9,
                alpha: 0.4 + Math.random() * 0.6
            })),
            sandGrains: Array.from({ length: 45 }, () => ({
                x: Math.random() * 1800, y: Math.random() * 1200,
                len: 8 + Math.random() * 16, spd: 2.5 + Math.random() * 3.5, alpha: 0.15 + Math.random() * 0.25
            }))
        };
    }
    const env = window._themeEnvData;

    const terrain = openingTerrain(theme);
    if (terrain) {
        drawArenaBase(ctx, theme, canvas.width, canvas.height, tx, ty, maxDim, terrain);
    } else if (window.TowerPremiumThemes?.draw(ctx, theme, canvas.width, canvas.height)) {
        // Premium paint is a cosmetic only; combat remains in the shared passes below.
    } else if (theme === 'aurora') {
        drawArenaBase(ctx, theme, canvas.width, canvas.height, tx, ty, maxDim);

        for (let band = 0; band < 2; band++) {
            ctx.beginPath();
            const baseY = canvas.height * (0.12 + band * 0.075);
            ctx.moveTo(0, baseY);
            for (let x = 0; x <= canvas.width + 12; x += 12) {
                const waveY = baseY + Math.sin(x * (0.004 + band * 0.0004) + nowThemeTime * (0.00045 + band * 0.00008) + band * 1.7) * (18 + band * 5)
                    + Math.sin(x * 0.009 - nowThemeTime * 0.0003) * 7;
                ctx.lineTo(x, waveY);
            }
            ctx.strokeStyle = ['rgba(177,167,139,0.105)','rgba(143,152,141,0.075)'][band];
            ctx.lineWidth = 5 - band * 2;
            ctx.stroke();
        }
        ctx.shadowBlur = 0;

        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(nowThemeTime * 0.00008);
        ctx.strokeStyle = 'rgba(164, 163, 145, 0.09)';
        ctx.lineWidth = 1.4;
        for (let ring = 0; ring < 5; ring++) {
            ctx.beginPath();
            ctx.ellipse(0, 0, 90 + ring * 42, 34 + ring * 18, ring * 0.18, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();

        for (let i = 0; i < bgStars.length; i++) {
            const star = bgStars[i];
            const sx = star.x % canvas.width, sy = star.y % canvas.height;
            const twinkle = 0.35 + 0.65 * Math.sin(nowThemeTime * 0.0015 + i * 1.7) ** 2;
            ctx.globalAlpha = star.alpha * twinkle;
            ctx.fillStyle = i % 4 === 0 ? '#a5a89e' : '#c2c2b7';
            ctx.beginPath(); ctx.arc(sx, sy, star.size * 1.1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
    } else if (theme === 'cengiz') {
        drawArenaBase(ctx, theme, canvas.width, canvas.height, tx, ty, maxDim);

    } else if (theme === 'snow') {
        const grad = ctx.createRadialGradient(tx, ty, 30, tx, ty, maxDim * 0.8);
        grad.addColorStop(0, '#1e3a5f'); grad.addColorStop(0.55, '#132842'); grad.addColorStop(1, '#0b1727');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let i = 0; i < 2; i++) {
            const auroraGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height * 0.45);
            auroraGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
            auroraGrad.addColorStop(0.35, i === 0 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(52, 211, 153, 0.12)');
            auroraGrad.addColorStop(0.7, 'rgba(168, 85, 247, 0.12)');
            auroraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = auroraGrad;
            ctx.beginPath();
            const yBase = 65 + i * 55;
            ctx.moveTo(0, yBase);
            for (let x = 0; x <= canvas.width; x += 60) {
                const y = yBase + Math.sin(x * 0.006 + nowThemeTime * 0.0012 + i * 2) * 28;
                ctx.lineTo(x, y);
            }
            ctx.lineTo(canvas.width, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        }

        ctx.save(); ctx.translate(tx, ty); ctx.rotate(nowThemeTime * 0.00015);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.12)'; ctx.lineWidth = 1.8;
        for (let i = 0; i < 6; i++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 180);
            ctx.moveTo(0, 110); ctx.lineTo(-22, 88); ctx.moveTo(0, 110); ctx.lineTo(22, 88);
            ctx.moveTo(0, 150); ctx.lineTo(-18, 130); ctx.moveTo(0, 150); ctx.lineTo(18, 130);
            ctx.stroke();
        }
        ctx.restore();

        const trees = [
            [canvas.width * 0.10, canvas.height * 0.28, 1.0],
            [canvas.width * 0.16, canvas.height * 0.34, 0.75],
            [canvas.width * 0.88, canvas.height * 0.26, 1.05],
            [canvas.width * 0.12, canvas.height * 0.78, 0.9],
            [canvas.width * 0.86, canvas.height * 0.76, 0.95],
            [canvas.width * 0.91, canvas.height * 0.82, 0.7]
        ];
        for (const [px, py, sc] of trees) {
            ctx.save(); ctx.translate(px, py); ctx.scale(sc, sc);
            ctx.fillStyle = 'rgba(224, 242, 254, 0.15)';
            ctx.beginPath(); ctx.ellipse(0, 18, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#475569'; ctx.fillRect(-3.5, 6, 7, 12);
            const layers = [[0, -26, 15], [0, -14, 20], [0, -2, 25]];
            for (const [lx, ly, w] of layers) {
                ctx.fillStyle = '#0f3d3e'; ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx - w, ly + 8); ctx.lineTo(lx + w, ly + 8); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#e0f2fe';
                ctx.beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx - w * 0.55, ly - 3); ctx.lineTo(lx + w * 0.55, ly - 3); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
        }

        for (const sf of snowFlakes) {
            ctx.fillStyle = `rgba(241, 245, 249, ${sf.alpha})`;
            ctx.beginPath(); ctx.arc(sf.x, sf.y, sf.r * 1.2, 0, Math.PI * 2); ctx.fill();
        }

    } else if (theme === 'desert') {
        const grad = ctx.createRadialGradient(tx, ty, 30, tx, ty, maxDim * 0.85);
        grad.addColorStop(0, '#5c3418'); grad.addColorStop(0.55, '#3d210e'); grad.addColorStop(1, '#211106');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        const sunX = canvas.width * 0.85, sunY = canvas.height * 0.18;
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 75);
        sunGrad.addColorStop(0, 'rgba(223, 184, 123, 0.37)');
        sunGrad.addColorStop(0.4, 'rgba(207, 146, 82, 0.15)');
        sunGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = sunGrad; ctx.beginPath(); ctx.arc(sunX, sunY, 75, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, canvas.height * 0.72);
        ctx.quadraticCurveTo(canvas.width * 0.28, canvas.height * 0.62, canvas.width * 0.55, canvas.height * 0.74);
        ctx.quadraticCurveTo(canvas.width * 0.82, canvas.height * 0.84, canvas.width, canvas.height * 0.68);
        ctx.lineTo(canvas.width, canvas.height); ctx.lineTo(0, canvas.height); ctx.closePath(); ctx.fill();

        const cacti = [
            [canvas.width * 0.12, canvas.height * 0.30, 1.05],
            [canvas.width * 0.86, canvas.height * 0.36, 0.90],
            [canvas.width * 0.15, canvas.height * 0.76, 1.15],
            [canvas.width * 0.82, canvas.height * 0.78, 1.0],
            [canvas.width * 0.26, canvas.height * 0.18, 0.72],
            [canvas.width * 0.73, canvas.height * 0.85, 0.78]
        ];
        for (const [cx, cy, sc] of cacti) {
            ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.beginPath(); ctx.ellipse(0, 22, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
            // Dry, asymmetrical plants sit behind the enemy silhouettes.
            ctx.fillStyle = '#55583a';
            ctx.beginPath();ctx.moveTo(-5,21);ctx.lineTo(-8,4);
            ctx.quadraticCurveTo(-22,3,-20,-14);ctx.quadraticCurveTo(-18,-20,-14,-15);
            ctx.quadraticCurveTo(-15,-2,-8,-3);ctx.lineTo(-8,-18);
            ctx.quadraticCurveTo(-7,-29,1,-27);ctx.quadraticCurveTo(8,-26,7,-17);
            ctx.lineTo(6,4);ctx.quadraticCurveTo(14,2,13,-8);
            ctx.quadraticCurveTo(15,-15,19,-10);ctx.quadraticCurveTo(22,8,5,11);
            ctx.lineTo(5,21);ctx.quadraticCurveTo(0,24,-5,21);ctx.fill();
            ctx.fillStyle='#3d452f';
            ctx.beginPath();ctx.moveTo(1,-24);ctx.quadraticCurveTo(7,-22,5,-11);
            ctx.lineTo(3,21);ctx.lineTo(-1,22);ctx.quadraticCurveTo(1,5,1,-24);ctx.fill();
            ctx.strokeStyle='#858061';ctx.lineWidth=.9;ctx.lineCap='round';
            ctx.beginPath();ctx.moveTo(-4,-19);ctx.lineTo(-3,15);
            ctx.moveTo(-17,-12);ctx.quadraticCurveTo(-18,-3,-12,-1);
            ctx.moveTo(16,-7);ctx.quadraticCurveTo(17,1,11,5);ctx.stroke();
            ctx.restore();
        }

        paintSandDrift(ctx, env.sandGrains, canvas.width, canvas.height, {
            crowded: enemies.length >= 24 || projectiles.length >= 42, reduced: frameFx?.reduced === true
        });

    } else if (theme === 'space') {
        const grad = ctx.createRadialGradient(tx, ty, 20, tx, ty, maxDim * 0.85);
        grad.addColorStop(0, '#292636'); grad.addColorStop(0.5, '#1d1b2a'); grad.addColorStop(1, '#100e17');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        const nebulaSpots = [
            [canvas.width * 0.25, canvas.height * 0.30, 220, 'rgba(122, 107, 152, .14)'],
            [canvas.width * 0.75, canvas.height * 0.68, 250, 'rgba(151, 105, 123, .12)'],
            [canvas.width * 0.68, canvas.height * 0.25, 190, 'rgba(83, 117, 128, .12)'],
            [tx, ty, 180, 'rgba(103, 100, 135, .11)']
        ];
        for (const [nx, ny, nr, col] of nebulaSpots) {
            const nGrad = ctx.createRadialGradient(nx, ny, 10, nx, ny, nr);
            nGrad.addColorStop(0, col);
            nGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = nGrad;
            ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
        }

        const px = canvas.width * .15, py = canvas.height * .22;
        ctx.save(); ctx.translate(px, py); ctx.rotate(-.35);
        // Draw the far side before the planet so it reads as an orbit, not a UI marker.
        ctx.strokeStyle='rgba(156, 144, 137, .42)';ctx.lineWidth=2.7;
        ctx.beginPath();ctx.ellipse(0,0,54,13,0,Math.PI,Math.PI*2);ctx.stroke();
        const pGrad=ctx.createRadialGradient(-10,-9,4,0,0,28);
        pGrad.addColorStop(0,'#a2928c');pGrad.addColorStop(.6,'#62596a');pGrad.addColorStop(1,'#302839');
        ctx.fillStyle=pGrad;ctx.beginPath();ctx.arc(0,0,28,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='rgba(189, 172, 145, .57)';
        ctx.beginPath();ctx.ellipse(0,0,54,13,0,0,Math.PI);ctx.stroke();
        ctx.restore();

        for (let i = 0; i < bgStars.length; i++) {
            const st = bgStars[i];
            const sx = st.x % canvas.width, sy = st.y % canvas.height;
            if ((sx-px)**2 + (sy-py)**2 < 32**2) continue;
            const twinkle = 0.5 + 0.5 * Math.sin(nowThemeTime * 0.003 + i);
            ctx.fillStyle = i % 3 === 0 ? '#b2a0b8' : (i % 3 === 1 ? '#aac0bc' : '#d0c7b8');
            ctx.globalAlpha = st.alpha * twinkle * .78;
            ctx.beginPath(); ctx.arc(sx, sy, st.size * 1.2, 0, Math.PI * 2); ctx.fill();
            if (i % 9 === 0) {
                ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(sx - 3, sy); ctx.lineTo(sx + 3, sy);
                ctx.moveTo(sx, sy - 3); ctx.lineTo(sx, sy + 3); ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;

    } else if (theme === 'bubblegum') {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, '#3b0a2e');
        grad.addColorStop(0.5, '#1e1b4b');
        grad.addColorStop(1, '#082f49');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);

        const pinkGlow = ctx.createRadialGradient(canvas.width * 0.25, canvas.height * 0.3, 10, canvas.width * 0.25, canvas.height * 0.3, 280);
        pinkGlow.addColorStop(0, 'rgba(244, 114, 182, 0.22)'); pinkGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = pinkGlow; ctx.fillRect(0, 0, canvas.width, canvas.height);

        const blueGlow = ctx.createRadialGradient(canvas.width * 0.75, canvas.height * 0.7, 10, canvas.width * 0.75, canvas.height * 0.7, 280);
        blueGlow.addColorStop(0, 'rgba(56, 189, 248, 0.22)'); blueGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = blueGlow; ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let r = 85; r < 460; r += 95) {
            ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2);
            ctx.strokeStyle = r % 2 === 0 ? 'rgba(244, 114, 182, 0.10)' : 'rgba(56, 189, 248, 0.10)';
            ctx.lineWidth = 2; ctx.stroke();
        }

        for (const b of env.bubbles) {
            b.y = (b.y - b.vy + canvas.height) % canvas.height;
            const bx = b.x % canvas.width;
            ctx.save();
            ctx.strokeStyle = b.isPink ? 'rgba(249, 168, 212, 0.45)' : 'rgba(125, 211, 252, 0.45)';
            ctx.fillStyle = b.isPink ? 'rgba(236, 72, 153, 0.10)' : 'rgba(14, 165, 233, 0.10)';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(bx, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.beginPath(); ctx.arc(bx - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.22, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        for (const bf of env.butterflies) {
            bf.x = (bf.x + bf.vx + Math.sin(nowThemeTime * 0.002 + bf.phase) * 0.6 + canvas.width) % canvas.width;
            bf.y = (bf.y + bf.vy + canvas.height) % canvas.height;
            const wingFlap = 0.35 + 0.65 * Math.abs(Math.sin(nowThemeTime * 0.008 + bf.phase));
            const s = bf.size;

            ctx.save();
            ctx.translate(bf.x, bf.y);
            ctx.rotate(Math.sin(nowThemeTime * 0.003 + bf.phase) * 0.25);

            const mainCol = bf.isPink ? '#f472b6' : '#38bdf8';
            const secCol = bf.isPink ? '#38bdf8' : '#f472b6';
            ctx.shadowColor = mainCol; ctx.shadowBlur = decorativeGlow ? 8 : 0;

            ctx.save(); ctx.scale(wingFlap, 1);
            ctx.fillStyle = mainCol; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.bezierCurveTo(-s * 1.4, -s * 1.2, -s * 1.5, s * 0.2, 0, s * 0.2);
            ctx.moveTo(0, 0); ctx.bezierCurveTo(s * 1.4, -s * 1.2, s * 1.5, s * 0.2, 0, s * 0.2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = secCol;
            ctx.beginPath();
            ctx.moveTo(0, s * 0.1); ctx.bezierCurveTo(-s * 1.1, s * 0.3, -s * 0.9, s * 1.2, 0, s * 0.7);
            ctx.moveTo(0, s * 0.1); ctx.bezierCurveTo(s * 1.1, s * 0.3, s * 0.9, s * 1.2, 0, s * 0.7);
            ctx.fill(); ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#fdf2f8';
            ctx.fillRect(-1, -s * 0.4, 2, s * 1.1);
            ctx.restore();
        }
        ctx.shadowBlur = 0;

    } else {
        const grad = ctx.createRadialGradient(tx, ty, 30, tx, ty, maxDim * 0.8);
        grad.addColorStop(0, '#222436'); grad.addColorStop(0.6, '#191b29'); grad.addColorStop(1, '#131420');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.04)'; ctx.lineWidth = 1;
        for (let r = 90; r < 550; r += 90) { ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.stroke(); }
        for (const st of bgStars) {
            const sx = st.x % canvas.width, sy = st.y % canvas.height;
            ctx.fillStyle = `rgba(203, 213, 225, ${st.alpha * 0.55})`;
            ctx.beginPath(); ctx.arc(sx, sy, st.size, 0, Math.PI * 2); ctx.fill();
        }
    }

    if (!terrain && window.LostSignalLivingSpace) window.LostSignalLivingSpace.draw(ctx, canvas.width, canvas.height, theme, game.wave, nowThemeTime);
    if (!terrain && window.LostSignalThemeAtmosphere) window.LostSignalThemeAtmosphere.draw(ctx, canvas.width, canvas.height, theme, game.wave, nowThemeTime);
    if (!terrain && typeof GameModeRuntime !== 'undefined' && !GameModeRuntime.isStoryActive()) {
        window.EndlessSectorScenery?.draw(ctx, canvas.width, canvas.height, game.wave, theme);
    }
    // V2.4 visual polish: a restrained tactical frame and vignette unify all themes.
    // Pure rendering pass: no game state, timing, economy, or combat values are modified.
    {
        const edgeShade = ctx.createRadialGradient(tx, ty, maxDim * 0.12, tx, ty, maxDim * 0.78);
        edgeShade.addColorStop(0, 'rgba(2, 6, 23, 0)');
        edgeShade.addColorStop(0.68, 'rgba(2, 6, 23, 0.08)');
        edgeShade.addColorStop(1, 'rgba(2, 6, 23, 0.38)');
        ctx.fillStyle = edgeShade;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const frameColor = theme === 'frost' ? 'rgba(125, 211, 252, 0.24)'
            : theme === 'space' ? 'rgba(196, 181, 253, 0.22)'
            : theme === 'bubblegum' ? 'rgba(249, 168, 212, 0.20)'
            : theme === 'forest' ? 'rgba(134, 239, 172, 0.18)'
            : 'rgba(125, 211, 252, 0.20)';
        const inset = Math.max(12, Math.min(24, maxDim * 0.025));
        const mark = Math.max(9, Math.min(17, maxDim * 0.018));
        ctx.save();
        ctx.strokeStyle = frameColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Four corner brackets only: keep the center and enemy silhouettes unobstructed.
        ctx.moveTo(inset, inset + mark); ctx.lineTo(inset, inset); ctx.lineTo(inset + mark, inset);
        ctx.moveTo(canvas.width - inset - mark, inset); ctx.lineTo(canvas.width - inset, inset); ctx.lineTo(canvas.width - inset, inset + mark);
        ctx.moveTo(inset, canvas.height - inset - mark); ctx.lineTo(inset, canvas.height - inset); ctx.lineTo(inset + mark, canvas.height - inset);
        ctx.moveTo(canvas.width - inset - mark, canvas.height - inset); ctx.lineTo(canvas.width - inset, canvas.height - inset); ctx.lineTo(canvas.width - inset, canvas.height - inset - mark);
        if (!terrain) ctx.stroke();
        ctx.restore();
    }

    if (game.settings.showRange) {
        const r = typeof effectiveCombatRange === 'function' ? effectiveCombatRange() : getTowerRange();
        ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(219, 201, 160, 0.39)';
        ctx.lineWidth = 1.25; ctx.setLineDash([5, 7]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(208, 187, 145, 0.018)'; ctx.fill();
    }

    const duelReduced = Boolean(frameFx?.reduced);
    for (const p of projectiles) {
        if (p.duelBoulder) { drawDuelBoulder(ctx,p,nowThemeTime,duelReduced); continue; }
        // Stage 1.6: draw precisely one projectile body. Missing/unready art
        // retains the complete frost, history and old pellet renderer below.
        if (window.TowerCombatArtV17 && window.TowerCombatArtV17.drawProjectile(ctx, p)) continue;
        // Frost boss bolts carry a crystalline shard silhouette and icy wake.
        if (p.fromEnemy && p.isBossFrost) {
            ctx.save();
            const angle = Math.atan2(p.vy, p.vx);
            ctx.translate(p.x, p.y);
            ctx.rotate(angle);
            ctx.globalAlpha = 0.48;
            ctx.strokeStyle = '#bae6fd';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-19, 0); ctx.lineTo(-5, 0);
            ctx.moveTo(-13, -4); ctx.lineTo(-7, 0); ctx.lineTo(-13, 4);
            ctx.stroke();
            ctx.globalAlpha = 0.95;
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.moveTo(8, 0); ctx.lineTo(1, -5); ctx.lineTo(-4, 0); ctx.lineTo(1, 5);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.restore();
        }
        if (p.history && p.history.length > 1) {
            ctx.save(); ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            for (let i = 0; i < p.history.length; i++) ctx.lineTo(p.history[i].x, p.history[i].y);
            ctx.strokeStyle = p.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.lineWidth = p.radius * 1.5;
            ctx.globalAlpha = 0.4;
            ctx.stroke(); ctx.restore();
        }
        ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fillStyle = p.color;
        if (decorativeGlow) { ctx.shadowColor = p.color; ctx.shadowBlur = 8; }
        ctx.fill(); ctx.restore();
    }

    for (const r of rings) {
        if (r.bossArrival && frameFx?.reduced) continue;
        ctx.save();
        const life = Math.max(0, Math.min(1, r.life));
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, r.bossArrival ? .24 : 0, Math.PI * (r.bossArrival ? 1.75 : 2));
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = life * (r.bossArrival ? .78 : 1);
        ctx.lineWidth = 1 + life * (r.bossArrival ? 1 : 3);
        ctx.shadowColor = r.color;
        ctx.shadowBlur = decorativeGlow && !r.bossArrival ? 10 : 0;
        ctx.stroke();
        ctx.restore();
    }

    // Story Mission 10 pulse is a render-only effect: it remains visible while the
    // encounter is paused and never touches combat, rewards, or persistent game state.
    const storyRenderSession = typeof GameModeRuntime !== 'undefined' ? GameModeRuntime.storySession : null;
    const storyPulse = storyRenderSession;
    if (storyPulse && storyPulse.active && (storyPulse.mission === 10 || storyPulse.mission >= 25) && Number.isFinite(storyPulse.pulseVisualAt)) {
        const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const age = Math.max(0, (now - storyPulse.pulseVisualAt) / 1000);
        if (age < 0.95 && typeof tower !== 'undefined' && tower) {
            const reducedMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const progress = reducedMotion ? 0.35 : age / 0.95;
            ctx.save();
            ctx.globalAlpha = reducedMotion ? 0.42 : (1 - progress) * 0.72;
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 2.5;
            ctx.shadowColor = '#22d3ee';
            ctx.shadowBlur = reducedMotion ? 4 : 14;
            ctx.beginPath();
            ctx.arc(tower.x, tower.y, reducedMotion ? 42 : 12 + progress * 108, 0, Math.PI * 2);
            ctx.stroke();
            if (!reducedMotion) {
                ctx.globalAlpha = (1 - progress) * 0.34;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(tower.x, tower.y, 7 + progress * 78, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    const activeCompSkin = activeOwnedCompanionSkin();
    const nowCompTime = performance.now();

    // Story-only companion: a powerless maintenance unit, visually separate from owned combat companions.
    // It never enters game.companions, so it cannot grant attacks, rewards, or persist into Endless Mode.
    if (storyRenderSession && storyRenderSession.active) {
        const phase = nowCompTime * 0.0015;
        const cx = tx + Math.cos(phase) * 48;
        const cy = ty - 34 + Math.sin(phase * 1.35) * 5;
        const temporaryFlicker = storyRenderSession.mission === 6 && storyRenderSession.completed && storyRenderSession.repairs >= 3;
        const linked = !!storyRenderSession.companionSynced || storyRenderSession.mission >= 10 || (temporaryFlicker && Math.sin(nowCompTime * 0.05) > 0.25);
        ctx.save();
        const evolved = ['purple','tower'].includes(storyRenderSession.finaleForm);
        if (evolved) ctx.filter = 'hue-rotate(65deg)';
        ctx.strokeStyle = linked ? 'rgba(103,232,249,0.42)' : 'rgba(148,163,184,0.24)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(tx + 14, ty - 9); ctx.quadraticCurveTo(tx + 32, ty - 34, cx - 10, cy + 2); ctx.stroke();
        ctx.translate(cx, cy);
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, linked ? 'rgba(103,232,249,0.22)' : 'rgba(148,163,184,0.13)');
        glow.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = linked ? 'rgba(103,232,249,0.9)' : 'rgba(148,163,184,0.75)';
        ctx.fillStyle = linked ? '#172554' : '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-12, storyRenderSession.finaleForm === 'tower' ? -22 : -9, 24, storyRenderSession.finaleForm === 'tower' ? 31 : 18, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = linked ? '#67e8f9' : '#94a3b8';
        ctx.beginPath(); ctx.arc(-4, -1, 2, 0, Math.PI * 2); ctx.arc(4, -1, 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = linked ? '#67e8f9' : '#64748b';
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -15); ctx.stroke();
        ctx.fillStyle = linked ? '#a5f3fc' : '#64748b';
        ctx.beginPath(); ctx.arc(0, -16, 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.65)';
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-17, 3); ctx.moveTo(12, 0); ctx.lineTo(17, 3); ctx.stroke();
        if (storyRenderSession.phase === 'pulseTest') {
            const pulsePhase = (nowCompTime * 0.055) % 64;
            ctx.globalAlpha = Math.max(0, 0.48 * (1 - pulsePhase / 64));
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 18 + pulsePhase, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
        ctx.restore();
    }

    const scout = window.FieldSurvey;
    if (scout) {
        const visit = scout.visitKind(game.wave) && !storyRenderSession?.active && !isDefeated &&
            document.body.dataset.gameMode === 'endless' &&
            document.getElementById('mode-main-menu')?.classList.contains('menu-hidden');
        scout.syncVisit(game.wave, game.stats?.playTimeSeconds, !!visit, !isPaused && !document.hidden, visit ? document.documentElement.lang : '');
    }

    for (const [key, st] of Object.entries(game.companions)) {
        if (!st.unlocked || !st.x) continue;
        const star = Math.min(5, Math.max(1, st.level || 1));
        ctx.save();
        ctx.translate(st.x, st.y);
        // Companion gameplay footprint is unchanged. Scale all on-field skins to 48% of the previous 65% size,
        // including Echo, collectibles and the legacy fallback; UI previews stay readable.
        ctx.scale(0.312, 0.312);
        // Shared LOST SIGNAL chassis for the default ally family; owned custom skins remain intact.
        const unifiedAlly = window.TowerUnifiedCharactersV17 &&
            window.TowerUnifiedCharactersV17.drawCompanion(ctx, activeCompSkin, key, star, st.angle || 0, nowCompTime);
        // Stage 1.4: the other eight owned costume silhouettes share the same
        // LOST SIGNAL steel/ink art family. Unknown IDs safely use legacy art.
        const collectibleAlly = !unifiedAlly && window.TowerCompanionSkinsV17 &&
            window.TowerCompanionSkinsV17.drawCompanion(ctx, activeCompSkin, key, star, st.angle || 0, nowCompTime);
        if (!unifiedAlly && !collectibleAlly)
            drawCustomCompanionSkin(ctx, activeCompSkin, key, star, st.angle || 0, nowCompTime);
        ctx.restore();
    }

    for (const b of lightningBeams) {
        if (window.TowerCombatArtV17 && window.TowerCombatArtV17.drawBeam(ctx, b)) continue;
        ctx.save(); ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
        ctx.strokeStyle = b.color; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    }

    ctx.save(); ctx.translate(tx, ty);
    // V2.4 reactor underglow: low-intensity light and segmented telemetry ring beneath the tower skin.
    // The effect is cosmetic and deliberately remains visible without enabling the range overlay.
    {
        const pulse = 0.5 + 0.5 * Math.sin(nowCompTime * 0.0022);
        const coreGlow = ctx.createRadialGradient(0, 0, 5, 0, 0, 48);
        coreGlow.addColorStop(0, 'rgba(56, 189, 248, ' + (0.10 + pulse * 0.045).toFixed(3) + ')');
        coreGlow.addColorStop(0.55, 'rgba(37, 99, 235, 0.055)');
        coreGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = coreGlow;
        ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.rotate(-nowCompTime * 0.00012);
        ctx.strokeStyle = 'rgba(125, 211, 252, ' + (0.20 + pulse * 0.08).toFixed(3) + ')';
        ctx.lineWidth = 1.1;
        for (let segment = 0; segment < 12; segment++) {
            const angle = segment * Math.PI / 6;
            const inner = segment % 3 === 0 ? 35 : 38;
            const outer = segment % 3 === 0 ? 43 : 41;
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
            ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
            ctx.stroke();
        }
        ctx.restore();
    }

    if (tower.shield > 0) {
        ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(156, 190, 179, 0.60)'; ctx.lineWidth = 1.4; ctx.setLineDash([10, 5]);
        ctx.fillStyle = 'rgba(156, 190, 179, 0.055)'; ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    }

    const shieldStrike = Math.min(1, ((tower.shieldStrikeUntil || 0) - performance.now()) / 165);
    if (!frameFx?.reduced && shieldStrike > 0) {
        const angle = tower.shieldStrikeAngle;
        ctx.save();
        ctx.globalAlpha = shieldStrike * .76;
        ctx.strokeStyle = '#bed6c6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        if (Number.isFinite(angle)) ctx.arc(0, 0, 34, angle - .55, angle + .55);
        else {
            ctx.arc(0, 0, 34, .27, .76);
            ctx.moveTo(Math.cos(3.41) * 34, Math.sin(3.41) * 34);
            ctx.arc(0, 0, 34, 3.41, 3.90);
        }
        ctx.stroke();
        ctx.restore();
    }

    if (tower.overdriveTimer && tower.overdriveTimer > 0) {
        ctx.save();
        ctx.rotate(nowCompTime * 0.005);
        const odRad = 29 + Math.sin(nowCompTime * 0.015) * 2;
        ctx.beginPath();
        ctx.arc(0, 0, odRad, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    const skinId=typeof activeOwnedTowerSkin==='function'?activeOwnedTowerSkin():game.activeSkin||'default_cyber';
    const barrelCount = Math.min(7, Math.max(1, getEffectiveMultishot()));
    drawCustomTowerSkin(ctx, skinId, tower.angle, tower.recoil, barrelCount, nowCompTime);

    if (tower.freezeTimer && tower.freezeTimer > 0) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.38)';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const rad = i % 2 === 0 ? 27 : 21;
            const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (tower.freezeImmunityTimer && tower.freezeImmunityTimer > 0) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 3]);
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
    } else if (tower.frostSlowTimer && tower.frostSlowTimer > 0) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
    }
    ctx.restore();

    if (typeof cargoDrones !== 'undefined' && cargoDrones.length > 0 &&
        !(typeof isEndlessBossDuel === 'function' && isEndlessBossDuel())) {
        for (const d of cargoDrones) {
            drawCargoDrone(ctx, d, nowCompTime);
        }
    }

    if (window.LostSignalAtmosphereV5) window.LostSignalAtmosphereV5.drawAtmosphere(ctx, canvas, Number(game.wave)||1, nowCompTime);
    const impactFx = frameFx;
    const impactIntensity = impactFx?.effectiveIntensity ?? 'medium';
    let impactBudget = impactFx?.reduced ? 0 : impactIntensity === 'low' ? 4 : impactIntensity === 'high' ? 14 : 9;
    let bossImpactReserved = impactBudget > 0;
    const enemyMotionLow = window.TowerEnemyMotionV17?.lowForFrame(frameFx?.reduced);
    const soloBossHud = isEndlessBossDuel();
    if (!GameModeRuntime.isStoryActive()) window.TowerEnemySpritesV17?.drawBossWreck?.(ctx, nowCompTime);
    for (const e of enemies) {
        if (isEnemyVisualFarOutsideCanvas(e, canvas.width, canvas.height)) continue;
        const liveThreat = soloBossHud ? endlessBossThreatCue(e) : '';
        if (e.duelRockWindup > 0) drawDuelBoulderWarning(ctx,e,tx,ty,duelReduced);
        ctx.save();
        ctx.translate(e.x, e.y);

        if (e.slowTimer > 0) {
            ctx.beginPath(); ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
        }

        // v1.1.0 elite telegraph: restrained rotating gold ring and three markers.
        if (e.isElite) {
            const pulse = 1 + Math.sin(nowCompTime * 0.006 + (e.animPhase || 0)) * 0.08;
            ctx.save();
            ctx.rotate(nowCompTime * 0.0009 + (e.animPhase || 0));
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(0, 0, (e.radius + 5) * pulse, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef3c7';
            for (let marker = 0; marker < 3; marker++) {
                const a = marker * Math.PI * 2 / 3;
                const mx = Math.cos(a) * (e.radius + 7) * pulse;
                const my = Math.sin(a) * (e.radius + 7) * pulse;
                ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI / 4);
                ctx.fillRect(-2.2, -2.2, 4.4, 4.4); ctx.restore();
            }
            ctx.restore();
        }

        // In a duel the arena and HUD read the same live attack clock.
        const legacyFan = !soloBossHud && e.type === 'boss' &&
            (e.subType === 'ranged_boss' || e.subType === 'leviathan') &&
            e.attackCooldown > 0 && e.attackCooldown <= .48;
        if (legacyFan || liveThreat === 'volley' || liveThreat === 'cannon' || liveThreat === 'frost') {
            const aim = Math.atan2(ty - e.y, tx - e.x);
            const frost = liveThreat === 'frost';
            const warnLen = Math.min(150, Math.hypot(tx - e.x, ty - e.y));
            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = legacyFan ? (e.color || '#f0abfc') : frost ? '#a5e6ff' : '#ffcf96';
            ctx.globalAlpha = legacyFan ? .22 + (1 - e.attackCooldown / .48) * .42 : .62;
            ctx.lineWidth = frost ? 2 : 1.5;
            if (frost) ctx.setLineDash([3, 4]);
            const baseAngles = frost ? [0] : [-.17, 0, .17];
            const angles = soloBossHud ? window.TowerCombatDirectorV12?.volley(e,baseAngles) ?? baseAngles : baseAngles;
            for (const offset of angles) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(aim + offset) * warnLen, Math.sin(aim + offset) * warnLen);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Red Vector dash wind-up: warn the player before the boss closes distance.
        if (liveThreat === 'dash' || (!soloBossHud && e.type === 'boss' && e.subType === 'speed_boss' &&
            e.dashCooldown > 0 && e.dashCooldown <= .6 &&
            Math.hypot(tower.x - e.x, tower.y - e.y) > 75)) {
            const dashProgress = duelReduced ? .55 : 1 - (soloBossHud ? e.duelDashWindup / .58 : e.dashCooldown / .6);
            const dashAngle = Math.atan2(ty - e.y, tx - e.x);
            const dashLength = Math.min(100, Math.hypot(tx - e.x, ty - e.y));
            ctx.save();
            ctx.globalAlpha = 0.25 + dashProgress * 0.55;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5 + dashProgress * 2;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(dashAngle) * dashLength, Math.sin(dashAngle) * dashLength);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(0, 0, e.radius + 7 + dashProgress * 5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Armored Titan wind-up: a ground warning ring marks its next heavy strike.
        if (liveThreat === 'contact' || (!soloBossHud && typeof titanThreatCue === 'function' && titanThreatCue(e) === 'contact')) {
            const progress = duelReduced ? .5 : 1 - e.attackCooldown / 0.55;
            ctx.save();
            ctx.globalAlpha = 0.25 + progress * 0.55;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2 + progress * 1.5;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(tower.x - e.x, tower.y - e.y, 25 + progress * 24, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }

        // Boss presence is a matte ground mark, not another attack warning.
        if (e.type === 'boss') drawBossPresenceMark(ctx, e, nowCompTime, duelReduced);

        if (e.type === 'boss' && e.v12Combat && e.v12Combat.phase > 1) {
            ctx.save();ctx.font = "bold 10px 'Rajdhani', sans-serif";
            ctx.textAlign='center';ctx.textBaseline='bottom';
            ctx.fillStyle=e.v12Combat.phase===3?'#e5b36b':'#5db8c8';
            ctx.strokeStyle='rgba(5,10,17,.85)';ctx.lineWidth=3;
            const label='BOSS / FAZ '+e.v12Combat.phase;
            ctx.strokeText(label,0,-e.radius-29);ctx.fillText(label,0,-e.radius-29);ctx.restore();
        }
        // Use the new textured body first. Old painted Canvas families remain
        // the fallback; health bars, warnings and projectiles are separate.
        const texturedEnemyDrawn = window.TowerEnemySpritesV17?.renderPreferred(ctx, e, tx, ty, nowCompTime, enemyMotionLow);
        const bossFamilyDrawn = !texturedEnemyDrawn && window.TowerBossFamiliesV17 &&
            window.TowerBossFamiliesV17.drawEnemy(ctx, e, tx, ty, nowCompTime);
        const unifiedEnemyDrawn = !bossFamilyDrawn && !texturedEnemyDrawn && window.TowerUnifiedCharactersV17 &&
            window.TowerUnifiedCharactersV17.drawEnemy(ctx, e, tx, ty, nowCompTime);
        const unifiedFamilyDrawn = !bossFamilyDrawn && !texturedEnemyDrawn && !unifiedEnemyDrawn && window.TowerUnifiedEnemyFamiliesV17 &&
            window.TowerUnifiedEnemyFamiliesV17.drawEnemy(ctx, e, tx, ty, nowCompTime);
        const v17SpriteDrawn = bossFamilyDrawn || texturedEnemyDrawn || unifiedEnemyDrawn || unifiedFamilyDrawn ||
            (typeof TowerEnemySpritesV17 !== "undefined" && TowerEnemySpritesV17.render(ctx, e, tx, ty, nowCompTime, enemyMotionLow));
        if (!v17SpriteDrawn) {
            drawCustomEnemy(ctx, e, tx, ty, nowCompTime);
            if (typeof TowerEnemyVisualV4 !== "undefined") TowerEnemyVisualV4.draw(ctx, e, nowCompTime, "normal");
            if (typeof TowerLostSignalArt !== "undefined") TowerLostSignalArt.drawEnemyDetails(ctx, e, nowCompTime);
        }

        const bossImpact = bossImpactReserved && e.type === 'boss';
        if ((impactBudget > 0 || bossImpact) && e.hitFlash > 0) {
            drawBattleImpact(ctx, e, tx, ty, impactIntensity);
            if (bossImpact) bossImpactReserved = false;
            else impactBudget--;
        }

        if (e.hp < e.maxHp || e.type === 'boss' || e.isElite) {
            const isBoss = e.type === 'boss';
            const barW = Math.max(isBoss ? 44 : 24, e.radius * (isBoss ? 2.65 : 2.1));
            const pct = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 0;
            const barY = -e.radius - (isBoss ? 15 : 12);
            const barH = isBoss ? 7 : (e.isElite ? 5 : 4);
            const barX = -barW / 2;
            const healthZone = pct <= 0.25 ? 2 : pct <= 0.55 ? 1 : 0;

            // Dark plate + subtle outline improve readability on bright themes.
            ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
            ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
            ctx.strokeStyle = isBoss ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.24)';
            ctx.lineWidth = 0.7;
            ctx.strokeRect(barX - 1, barY - 1, barW + 2, barH + 2);

            // Empty track and live health fill.
            ctx.fillStyle = 'rgba(71, 85, 105, 0.72)';
            ctx.fillRect(barX, barY, barW, barH);
            if (pct > 0) {
                if (isBoss) {
                    // The previous two endpoints used the same boss-specific color.
                    ctx.fillStyle = e.color || '#c084fc';
                    ctx.fillRect(barX, barY, barW * pct, barH);
                } else {
                    // Translate the shared four/five-pixel palette into place.
                    // The previous gradient was vertical, so x does not affect it.
                    ctx.translate(0, barY);
                    ctx.fillStyle = healthBarInk(ctx, barH, healthZone);
                    ctx.fillRect(barX, 0, barW * pct, barH);
                    ctx.translate(0, -barY);
                }
            }

            // Boss bars use small phase-like ticks as decoration only; HP math is unchanged.
            if (isBoss) {
                ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
                ctx.lineWidth = 1;
                for (let tick = 1; tick < 8; tick++) {
                    const x = barX + barW * tick / 8;
                    ctx.beginPath(); ctx.moveTo(x, barY); ctx.lineTo(x, barY + barH); ctx.stroke();
                }
            }

            // The fixed duel HUD already names the boss; keep its silhouette unobstructed.
            if (((isBoss && !soloBossHud) || e.isElite) && e.name) {
                ctx.font = isBoss ? "bold 10.5px 'Rajdhani', sans-serif" : "bold 8.5px 'Rajdhani', sans-serif";
                ctx.textAlign = 'center';
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
                ctx.strokeText(e.name, 0, barY - 5);
                ctx.fillStyle = e.isElite && !isBoss ? '#fcd34d' : '#fef08a';
                ctx.fillText(e.name, 0, barY - 5);
            }
        }
        ctx.restore();
    }

    window.Fx?.beginFrame();
    window.Fx?.drawVisuals(ctx);
    window.Fx?.drawHalos(ctx);
    window.Fx?.drawChain(ctx, tower);
    if (window.TowerCombatV12) window.TowerCombatV12.render(ctx, Math.min(0.05, Math.max(0, (typeof dt !== 'undefined' ? dt : 1 / 60))));
    const lowMaterialFx = frameFx?.effectiveIntensity === 'low';
    for (const pt of particles) {
        if (window.Fx && !window.Fx.takeBudget()) break;
        ctx.save();
        ctx.beginPath();
        if (pt.material === 'titanArmor' && !lowMaterialFx) {
            ctx.translate(pt.x, pt.y);
            ctx.rotate(Math.atan2(pt.vy, pt.vx) + pt.life * 4);
            const r = pt.radius;
            ctx.moveTo(-r, -r * .35); ctx.lineTo(r * .75, -r * .58);
            ctx.lineTo(r, r * .24); ctx.lineTo(-r * .28, r * .65); ctx.closePath();
            ctx.globalAlpha = Math.min(1, pt.alpha) * .9;
            ctx.fillStyle = r > 2.75 ? '#dec39c' : '#8c624c';
        } else {
            ctx.globalAlpha = pt.alpha * (pt.matte ? .56 : 1);
            ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
            ctx.fillStyle = pt.color;
        }
        ctx.fill();
        ctx.restore();
    }
    for (const ft of floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = `bold ${ft.size}px 'Rajdhani', sans-serif`;
        ctx.fillStyle = ft.color;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }
    ctx.restore();
}

// =======================================================
// OTOMATİK MOBİL OPTİMİZASYON (DİREKT GENİŞ PANEL & HUD)
// =======================================================
(function initMobileOptimizer() {
    function injectMobileStylesAndFixes() {
        if (document.getElementById('mobile-auto-optimizer-style')) return;

        const style = document.createElement('style');
        style.id = 'mobile-auto-optimizer-style';
        style.textContent = `
            @media (max-width: 768px) {
                .mobile-hud-compact {
                    transform: scale(0.80) !important;
                    padding: 4px 8px !important;
                    opacity: 0.92;
                }

                .mobile-upgrade-scrollable {
                    max-height: 65dvh !important;
                    overflow-y: auto !important;
                    overflow-x: hidden !important;
                    -webkit-overflow-scrolling: touch !important;
                    touch-action: pan-y !important;
                    overscroll-behavior: contain !important;
                    padding-bottom: calc(env(safe-area-inset-bottom, 16px) + 56px) !important;
                    transition: max-height 0.22s ease, opacity 0.18s ease !important;
                }

                .mobile-upgrade-scrollable.mobile-panel-collapsed {
                    max-height: 0px !important;
                    padding-top: 0 !important;
                    padding-bottom: 0 !important;
                    opacity: 0 !important;
                    pointer-events: none !important;
                }

                #mobilePanelToggleBtn {
                    position: fixed;
                    right: 12px;
                    bottom: calc(env(safe-area-inset-bottom, 8px) + 10px);
                    z-index: 9999;
                    background: rgba(15, 23, 42, 0.94);
                    border: 1.5px solid #38bdf8;
                    color: #e0f2fe;
                    font-family: 'Rajdhani', sans-serif;
                    font-weight: 700;
                    font-size: 12.5px;
                    padding: 7px 13px;
                    border-radius: 999px;
                    box-shadow: 0 4px 14px rgba(0,0,0,0.65);
                    backdrop-filter: blur(6px);
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    cursor: pointer;
                }
            }

            @media (min-width: 769px) {
                #mobilePanelToggleBtn {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(style);
        scanAndTagMobileElements();
    }

    function scanAndTagMobileElements() {
        if (window.innerWidth > 768) return;

        const allDivs = Array.from(document.querySelectorAll('div, section, aside'));

        for (const el of allDivs) {
            if (el.querySelector('canvas')) continue;
            const rect = el.getBoundingClientRect();
            const text = (el.innerText || '').toLowerCase();
            if (rect.top >= 0 && rect.top < 140 && rect.height > 40 && rect.height < 160 && rect.width < window.innerWidth * 0.85) {
                if (text.includes('can') || text.includes('dalga') || text.includes('aktif düşman')) {
                    el.classList.add('mobile-hud-compact');
                }
            }
        }

        let upgradeContainer = document.querySelector('#upgradePanel, #upgrades, #upgradeList, [id*="upgrade" i]');
        if (!upgradeContainer) {
            const candidates = allDivs.filter(el => {
                if (el.querySelector('canvas')) return false;
                const rect = el.getBoundingClientRect();
                const btnCount = el.querySelectorAll('button').length;
                return rect.height >= 60 && btnCount >= 3 && (el.innerText || '').includes('Sv.');
            });
            if (candidates.length > 0) {
                upgradeContainer = candidates.sort((a, b) => a.querySelectorAll('button').length - b.querySelectorAll('button').length)[0];
            }
        }

        if (upgradeContainer && !upgradeContainer.classList.contains('mobile-upgrade-scrollable')) {
            upgradeContainer.classList.add('mobile-upgrade-scrollable');
        }

        if (!document.getElementById('mobilePanelToggleBtn')) {
            const btn = document.createElement('button');
            btn.id = 'mobilePanelToggleBtn';
            btn.type = 'button';
            btn.setAttribute('aria-controls','upgrade-drawer');
            const hasDrawer = !!document.getElementById('upgrade-drawer');
            const expanded = hasDrawer ? Boolean(typeof isDrawerOpen !== 'undefined' && isDrawerOpen) : true;
            btn.setAttribute('aria-expanded',String(expanded));
            let isCollapsed = !expanded;
            btn.textContent = expanded ? '🔽 Paneli Gizle' : '🔼 Yükseltmeleri Aç';

            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof toggleUpgradeDrawer === 'function' && document.getElementById('upgrade-drawer')) {
                    toggleUpgradeDrawer();
                    return;
                }
                scanAndTagMobileElements();
                const panel = document.querySelector('.mobile-upgrade-scrollable');
                if (!panel) return;

                isCollapsed = !isCollapsed;
                btn.setAttribute('aria-expanded',String(!isCollapsed));
                if (isCollapsed) {
                    panel.classList.add('mobile-panel-collapsed');
                    btn.innerHTML = '🔼 Yükseltmeleri Aç';
                } else {
                    panel.classList.remove('mobile-panel-collapsed');
                    btn.innerHTML = '🔽 Paneli Gizle';
                }
            });

            document.body.appendChild(btn);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectMobileStylesAndFixes);
    } else {
        injectMobileStylesAndFixes();
    }

    let _resizeTimer = null;
    window.addEventListener('resize', () => {
        if (typeof resizeCanvas === 'function') resizeCanvas();
        // Mobilde adres çubuğu açılıp kapanırken saniyede onlarca resize gelir; ağır taramayı beklet
        clearTimeout(_resizeTimer);
        _resizeTimer = setTimeout(scanAndTagMobileElements, 250);
    });
    document.addEventListener('fullscreenchange', () => {
        setTimeout(() => {
            if (typeof resizeCanvas === 'function') resizeCanvas();
        }, 150);
    });
 //   setInterval(scanAndTagMobileElements, 1200);
})();
