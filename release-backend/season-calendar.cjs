'use strict';

// Server-only publication gate. Never pass a client timestamp into this calendar.
const DAY = 86_400_000;
const MAX_DATE = 8_640_000_000_000_000;
const LAST_DAYS = 7;
const KNOWN = Object.freeze([
  ['01', 200, 'lost_signal_season_01_premium'],
  ['02', 90, 'lost_signal_season_02_premium']
]);

function createSeasonCalendar(publications, clock = Date.now) {
  if (!publications || typeof publications !== 'object' || Array.isArray(publications)
      || typeof clock !== 'function'
      || Object.keys(publications).some(id => !KNOWN.some(([knownId]) => id === knownId))) {
    throw new TypeError('trusted publication dates are required');
  }
  const scheduled = [];
  for (const [id, days, premiumProductId] of KNOWN) {
    const startsAt = Object.hasOwn(publications, id) ? publications[id] : null;
    if (startsAt == null) continue;
    if (!Number.isSafeInteger(startsAt) || startsAt <= 0 || startsAt + days * DAY > MAX_DATE) {
      throw new RangeError('publication must use UTC epoch milliseconds');
    }
    const previous = scheduled.at(-1);
    if (id !== '01' && (!previous || previous.endsAt > startsAt)) {
      throw new RangeError('seasons must follow previous publication without overlap');
    }
    scheduled.push(Object.freeze({ id, startsAt, endsAt: startsAt + days * DAY, premiumProductId }));
  }
  return Object.freeze({
    current() {
      const now = clock();
      if (!Number.isSafeInteger(now) || now <= 0 || now > MAX_DATE) throw new RangeError('server clock invalid');
      if (!scheduled.length) return Object.freeze({ state: 'preview', canOfferPremium: false });
      const open = scheduled.find(season => season.startsAt <= now && now < season.endsAt);
      if (open) {
        return Object.freeze({
          state: 'active', id: open.id, startsAt: open.startsAt, endsAt: open.endsAt,
          daysLeft: Math.ceil((open.endsAt - now) / DAY),
          finalDays: open.endsAt - now <= LAST_DAYS * DAY,
          premiumProductId: open.premiumProductId,
          canOfferPremium: open.id === '01' // Only Season 1 has an implemented product contract.
        });
      }
      const last = [...scheduled].reverse().find(season => season.endsAt <= now);
      const next = scheduled.find(season => now < season.startsAt);
      if (next && last) {
        return Object.freeze({ state: 'between', closedSeasonId: last.id, nextStartAt: next.startsAt, canOfferPremium: false });
      }
      if (next) return Object.freeze({ state: 'upcoming', startsAt: next.startsAt, canOfferPremium: false });
      return Object.freeze({ state: 'ended', closedSeasonId: last.id, canOfferPremium: false });
    }
  });
}

module.exports = { createSeasonCalendar, DAY };
