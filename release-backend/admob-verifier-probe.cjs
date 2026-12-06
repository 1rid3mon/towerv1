'use strict';

// One-off AdMob console verification. Intentionally cannot grant rewards,
// create player records, reach production storage, or accept older callbacks.
const { timingSafeEqual } = require('node:crypto');
function createVerificationProbe({ verifyCallback, challenge, unit, expiresAt, now = Date.now, onVerified = () => {} }) {
    if (typeof verifyCallback !== 'function' || !/^[A-Za-z0-9_-]{32}$/.test(challenge || '') ||
        !/^\d{10}$/.test(unit || '') || !Number.isSafeInteger(expiresAt)) {
        throw new TypeError('invalid verification-only setup');
    }
    const token = Buffer.from(challenge,'ascii');
    return async (req,res) => {
        const send = (status, extra = {}) => {
            res.writeHead(status, {
                'Cache-Control':'no-store',
                'Content-Type':'text/plain; charset=utf-8',
                'X-Content-Type-Options':'nosniff',
                'X-Robots-Tag':'noindex, nofollow',
                'X-Lost-Signal-Mode':'verification-only',
                ...extra,
            });
            res.end(status === 200 ? 'OK' : '');
        };
        if (req.method !== 'GET') return send(405,{Allow:'GET'});
        const time = now();
        if (time >= expiresAt) return send(410);
        const url = typeof req.url === 'string' ? req.url : '';
        const i = url.indexOf('?');
        const raw = i >= 0 ? url.slice(i+1) : '';
        if (!raw || raw.length > 4096) return send(400);
        try {
            const verified = await verifyCallback(raw);
            if (!verified || typeof verified.ticket !== 'string' || verified.ticket.length !== token.length ||
                !/^[A-Za-z0-9_-]{32}$/.test(verified.ticket) ||
                !timingSafeEqual(token,Buffer.from(verified.ticket,'ascii')) || verified.adUnit !== unit ||
                verified.rewardItem !== 'tower_speed' || verified.rewardAmount !== 1 ||
                !Number.isSafeInteger(verified.occurredAt) || Math.abs(verified.occurredAt - time) > 600_000) return send(400);
            onVerified(); // status only, never the callback or identities
            return send(200);
        } catch {
            return send(503, {'Retry-After':'10'});
        }
    };
}

module.exports = { createVerificationProbe };
