'use strict';

// Isolated, server-only policy. A trusted provider adapter must verify and
// normalize its signed callback before returning any event to this core.
const { randomBytes } = require('node:crypto');
const validId = (x, max = 128) => typeof x === 'string' && x.length <= max && /^[A-Za-z0-9_-]+$/.test(x);
const validTime = x => Number.isSafeInteger(x) && x >= 0;
const PERK = Object.freeze({ id: 'tower_fire_rate', multiplier: 2, activeBattleMs: 30_000, ranked: false });
const TICKET_MS = 15 * 60_000;
const FUTURE_TOLERANCE_MS = 30_000;
const denied = code => ({ ok: false, code });

function createRewardedAuthority({ adUnit, rewardItem, rewardAmount, readIdentity, verifyCallback, runTransaction, now = Date.now }) {
  if (!validId(adUnit, 256) || !validId(rewardItem) || !Number.isSafeInteger(rewardAmount) || rewardAmount < 1
      || [readIdentity, verifyCallback, runTransaction, now].some(fn => typeof fn !== 'function')) {
    throw new TypeError('invalid rewarded authority configuration');
  }

  async function issue(credential) {
    const identity = credential == null ? null : await readIdentity(credential);
    if (!validId(identity?.uid)) return denied('unauthenticated');
    const issuedAt = now();
    if (!validTime(issuedAt + TICKET_MS) || !validTime(issuedAt)) return denied('invalid-clock');
    // Only this opaque value is placed in the provider's custom data field.
    const ticket = randomBytes(24).toString('base64url');
    const expiresAt = issuedAt + TICKET_MS;
    return runTransaction(async tx => {
      await tx.createTicket(ticket, { uid: identity.uid, issuedAt, expiresAt, usedBy: null });
      return { ok: true, ticket, expiresAt };
    });
  }

  async function grant(rawCallback) {
    const event = await verifyCallback(rawCallback);
    if (!event || !validId(event.transactionId, 256) || typeof event.ticket !== 'string'
        || !/^[A-Za-z0-9_-]{32}$/.test(event.ticket) || !validTime(event.occurredAt)) {
      return denied('unverified');
    }
    if (event.adUnit !== adUnit || event.rewardItem !== rewardItem || event.rewardAmount !== rewardAmount) {
      return denied('unexpected-reward');
    }
    const receivedAt = now();
    if (!validTime(receivedAt) || event.occurredAt - receivedAt > FUTURE_TOLERANCE_MS) return denied('invalid-time');
    return runTransaction(async tx => {
      const receipt = await tx.getReceipt(event.transactionId);
      if (receipt) return receipt.ticket === event.ticket
        ? { ok: true, duplicate: true }
        : denied('receipt-conflict');
      const ticket = await tx.getTicket(event.ticket);
      if (!ticket || ticket.usedBy || receivedAt >= ticket.expiresAt
          || event.occurredAt < ticket.issuedAt || event.occurredAt >= ticket.expiresAt) {
        return denied('ticket-unavailable');
      }
      // Store implementations must commit all three writes once, or none.
      await tx.markUsed(event.ticket, event.transactionId);
      await tx.createReceipt(event.transactionId, { ticket: event.ticket });
      await tx.createGrant(event.transactionId, { uid: ticket.uid, ...PERK });
      return { ok: true, duplicate: false };
    });
  }

  return Object.freeze({ issue, grant });
}

module.exports = { createRewardedAuthority };
