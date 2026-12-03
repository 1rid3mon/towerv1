'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createSeasonCalendar, DAY } = require('./season-calendar.cjs');
const start = Date.UTC(2027, 1, 10, 12);
const next = start + 214 * DAY;

test('unpublished calendar never exposes a purchase or countdown', () => {
  const calendar = createSeasonCalendar({}, () => start + 500 * DAY);
  assert.deepEqual(calendar.current(), { state: 'preview', canOfferPremium: false });
});
test('Season 1 opens on UTC start and closes exactly after 200 days', () => {
  let now = start - 1;
  const calendar = createSeasonCalendar({ '01': start }, () => now);
  assert.deepEqual(calendar.current(), { state: 'upcoming', startsAt: start, canOfferPremium: false });
  now = start;
  assert.deepEqual(calendar.current(), { state: 'active', id: '01', startsAt: start, endsAt: start + 200 * DAY,
    daysLeft: 200, finalDays: false, premiumProductId: 'lost_signal_season_01_premium', canOfferPremium: true });
  now = start + 193 * DAY - 1;
  assert.equal(calendar.current().finalDays, false);
  now++;
  assert.equal(calendar.current().finalDays, true);
  assert.equal(calendar.current().daysLeft, 7);
  now = start + 200 * DAY;
  assert.deepEqual(calendar.current(), { state: 'ended', closedSeasonId: '01', canOfferPremium: false });
});
test('configured Season 2 is separate, starts after the break and ends 90 days later', () => {
  let now = next - 1;
  const calendar = createSeasonCalendar({ '01': start, '02': next }, () => now);
  assert.deepEqual(calendar.current(), { state: 'between', closedSeasonId: '01', nextStartAt: next, canOfferPremium: false });
  now = next;
  assert.deepEqual(calendar.current(), { state: 'active', id: '02', startsAt: next, endsAt: next + 90 * DAY,
    daysLeft: 90, finalDays: false, premiumProductId: 'lost_signal_season_02_premium', canOfferPremium: false });
  now = next + 365 * DAY;
  assert.deepEqual(calendar.current(), { state: 'ended', closedSeasonId: '02', canOfferPremium: false });
});
test('the next season can start exactly at the previous close', () => {
  const now = start + 200 * DAY;
  assert.equal(createSeasonCalendar({ '01': start, '02': now }, () => now).current().id, '02');
});
test('invalid times, overlap, missing predecessors and fabricated seasons fail closed', () => {
  assert.throws(() => createSeasonCalendar({ '01': '2027-02-10' }), /UTC/);
  assert.throws(() => createSeasonCalendar({ '01': start, '02': start }), /overlap/);
  assert.throws(() => createSeasonCalendar({ '02': start }), /previous/);
  assert.throws(() => createSeasonCalendar({ '03': start }), /trusted/);
  assert.throws(() => createSeasonCalendar({ '01': start }, () => NaN).current(), /clock/);
});
