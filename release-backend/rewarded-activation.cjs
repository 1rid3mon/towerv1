'use strict';

// Server-only policy, with no public route, provider, client timer, or fake reward.
// runTransaction must serialize reads and atomic writes, including conflicts for
// getBattle/getActivation. A trusted battle engine owns those clocks and the
// ranked flag; the deposit ledger is written only by the verified grant path.
const DURATION_MS = 30_000;
const PERK = 'tower_fire_rate';
const validId = (x, max = 128) => typeof x === 'string' && x.length <= max && /^[A-Za-z0-9_-]+$/.test(x);
const validTime = x => Number.isSafeInteger(x) && x >= 0;
const denied = code => ({ ok: false, code, multiplier: 1 });

function createRewardedActivation({ readIdentity, runTransaction }) {
  if (typeof readIdentity !== 'function' || typeof runTransaction !== 'function') {
    throw new TypeError('invalid rewarded activation configuration');
  }

  function battleAllowed(battle, uid) {
    return battle?.uid === uid && battle.ranked === false && validTime(battle.activeMs) &&
      (battle.phase === 'running' || battle.phase === 'paused');
  }
  function matchesGrant(grant, uid) {
    return grant?.uid === uid && grant.id === PERK && grant.multiplier === 2 &&
      grant.activeBattleMs === DURATION_MS && grant.ranked === false;
  }
  function stateAt(record, battle, battleId) {
    if (!record || record.uid !== battle.uid || record.battleId !== battleId || !validId(record.grantId, 256) ||
        !validTime(record.startActiveMs) || record.startActiveMs > battle.activeMs) return null;
    const remainingActiveMs = Math.max(0, DURATION_MS - (battle.activeMs - record.startActiveMs));
    return { ok: true, multiplier: battle.phase === 'running' && remainingActiveMs > 0 ? 2 : 1, remainingActiveMs };
  }

  async function claim(credential, battleId, grantId) {
    if (!validId(battleId) || !validId(grantId, 256)) return denied('bad-request');
    const identity = credential == null ? null : await readIdentity(credential);
    if (!validId(identity?.uid)) return denied('unauthenticated');
    const uid = identity.uid;
    return runTransaction(async tx => {
      const battle = await tx.getBattle(battleId);
      if (!battleAllowed(battle, uid)) return denied('battle-unavailable');
      const grant = await tx.getGrant(grantId);
      if (!matchesGrant(grant, uid)) return denied('grant-unavailable');
      const consumption = await tx.getConsumption(grantId);
      const current = await tx.getActivation(battleId);
      const snapshot = stateAt(current, battle, battleId);
      if (current && !snapshot) return denied('invalid-activation');
      if (consumption) {
        if (consumption.uid !== uid || consumption.battleId !== battleId) return denied('grant-unavailable');
        return current?.grantId === grantId
          ? { ...snapshot, duplicate: true }
          : { ok: true, duplicate: true, multiplier: 1, remainingActiveMs: 0 };
      }
      if (battle.phase !== 'running') return denied('battle-inactive');
      if (snapshot?.remainingActiveMs > 0) return denied('already-active');
      const record = { uid, battleId, grantId, startActiveMs: battle.activeMs };
      await tx.createConsumption(grantId, { uid, battleId });
      await tx.setActivation(battleId, record);
      return { ...stateAt(record, battle, battleId), duplicate: false };
    });
  }

  // Call only from the trusted engine, in the same transaction as reading the
  // authoritative battle clock/phase for a combat step. Never grant a perk to a
  // browser based on a status/claim response or a stale snapshot.
  async function readBattlePerk(tx, battleId, uid) {
    if (!validId(battleId) || !validId(uid)) return denied('bad-request');
    const battle = await tx.getBattle(battleId);
    if (!battleAllowed(battle, uid)) return denied('battle-unavailable');
    const record = await tx.getActivation(battleId);
    if (!record) return { ok: true, multiplier: 1, remainingActiveMs: 0 };
    const snapshot = stateAt(record, battle, battleId);
    if (!snapshot) return denied('invalid-activation');
    const consumed = await tx.getConsumption(record.grantId);
    if (consumed?.uid !== uid || consumed?.battleId !== battleId ||
        !matchesGrant(await tx.getGrant(record.grantId), uid)) return denied('invalid-activation');
    return snapshot;
  }

  return Object.freeze({ claim, readBattlePerk });
}
module.exports = { createRewardedActivation };
