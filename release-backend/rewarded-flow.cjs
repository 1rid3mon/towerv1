'use strict';

// Isolated frontend test harness, intentionally not a production client.
// The injected server is the only authority. This object never credits items,
// sets combat speed, performs a network request, or displays an actual ad.
// The persisted attempt is a recovery hint, never proof of a verified reward.
const validId = (value, limit = 128) => typeof value === 'string' && value.length <= limit && /^[A-Za-z0-9_-]+$/.test(value);

function createRewardedFlow({ server, provider, storage, isOnline = () => true }) {
  if (typeof server?.issue !== 'function' || typeof server?.lookup !== 'function' ||
      typeof server?.activate !== 'function' || typeof provider?.load !== 'function' ||
      typeof storage?.get !== 'function' || typeof storage?.set !== 'function' ||
      typeof storage?.clear !== 'function' || typeof isOnline !== 'function') {
    throw new TypeError('invalid rewarded flow configuration');
  }
  const persisted = storage.get();
  let attemptId = validId(persisted) ? persisted : null;
  let grantId = null;
  let status = attemptId ? 'pending' : 'idle';
  let busy = false;
  const snapshot = () => Object.freeze({ status, busy, canStart: !busy && !attemptId, canActivate: !busy && status === 'verified' && !!grantId });

  function finish(next) {
    storage.clear();
    attemptId = null;
    grantId = null;
    status = next;
  }

  function error(next) {
    status = next;
    return snapshot();
  }

  async function refresh() {
    if (busy || !attemptId) return snapshot();
    if (!isOnline()) return error('offline');
    busy = true;
    try {
      const result = await server.lookup(attemptId);
      // Reject cross-attempt or malformed responses. An SDK's callback is
      // deliberately not used here; pending means no server grant was found.
      if (result?.attemptId !== attemptId) status = 'pending';
      else if (result.state === 'verified' && validId(result.grantId, 256)) {
        grantId = result.grantId;
        status = 'verified';
      } else if (result.state === 'expired' || result.state === 'consumed' || result.state === 'unavailable') {
        finish(result.state);
      } else status = 'pending';
    } catch {
      status = 'pending';
    } finally { busy = false; }
    return snapshot();
  }

  async function start() {
    if (busy || attemptId) return snapshot();
    if (!isOnline()) return error('offline');
    busy = true;
    let submittedToDisplay = false;
    try {
      status = 'loading';
      // Provider.load has no reward authority and may fail without a ticket.
      const display = await provider.load();
      if (!display || typeof display.show !== 'function') status = 'load-unavailable';
      else {
        const issued = await server.issue();
        if (!validId(issued?.attemptId) || !validId(issued?.ticket, 256)) status = 'unavailable';
        else {
          // Persist only the opaque attempt, before showing anything. If the
          // display promise rejects or the app closes, a later refresh can
          // reconcile the real signed server callback without showing again.
          attemptId = issued.attemptId;
          storage.set(attemptId);
          status = 'showing';
          submittedToDisplay = true;
          const hint = await display.show({ ticket: issued.ticket });
          status = hint === 'dismissed' ? 'dismissed' : 'pending';
        }
      }
    } catch {
      status = submittedToDisplay ? 'pending' : 'load-unavailable';
    } finally { busy = false; }
    return snapshot();
  }

  async function activate(battleId) {
    if (busy || status !== 'verified' || !grantId || !attemptId || !validId(battleId)) return snapshot();
    if (!isOnline()) return error('offline');
    busy = true;
    try {
      const result = await server.activate({ attemptId, grantId, battleId });
      if (result?.ok === true && result.attemptId === attemptId) finish('consumed');
      else if (result?.attemptId === attemptId && (result.code === 'grant-unavailable' || result.code === 'expired')) finish('unavailable');
      // Keep verified status for an ineligible/paused battle; the server did
      // not consume it, and no local benefit is applied.
    } catch {
      // Ambiguous activation (e.g. response lost) must reconcile before retry.
      status = 'pending';
    } finally { busy = false; }
    return snapshot();
  }

  return Object.freeze({ snapshot, refresh, start, activate });
}

module.exports = { createRewardedFlow };
