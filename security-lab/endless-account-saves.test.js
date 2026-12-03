const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const src = readFileSync(join(__dirname, '..', 'ui.js'), 'utf8');
const chunk = (start, end) => {
  const i = src.indexOf(start), j = src.indexOf(end, i + start.length);
  assert.ok(i >= 0 && j > i, start);
  return src.slice(i, j);
};
const SAVE_KEY = 'test-endless';
const user = uid => ({ uid, username: 'Commander' + uid, isCloud: true });
const fixture = (wave, lastSaveTime = 100) => ({ wave, highestWave: wave, gold: wave * 2, lastSaveTime, _sig: 'valid' });
const snapshot = value => ({ exists: value != null, data: () => ({ saveData: JSON.stringify(value) }) });
const deferred = () => {
  let resolve;
  const pending = new Promise(r => { resolve = r; });
  return { resolve, pending };
};
function harness(guest = fixture(30)) {
  const storage = new Map([[SAVE_KEY, JSON.stringify(guest)]]);
  const docs = new Map();
  const callbacks = new Map();
  const reads = [];
  const writes = [];
  let nextTimer = 0;
  const context = vm.createContext({
    SAVE_KEY, SIGNED_MARK_KEY: 'test-signed',
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, String(value)),
      removeItem: key => storage.delete(key)
    },
    window: { _generateSaveSignature: () => 'valid', _verifySaveSignature: value => value?._sig === 'valid' },
    document: { body: { dataset: {} } },
    GameModeRuntime: { isStoryActive: () => false, isIsolatedStoryRuntime: () => false },
    game: fixture(1, 0), tower: {}, enemies: [], projectiles: [], particles: [], floatingTexts: [],
    lightningBeams: [], rings: [], cargoDrones: [], spawnTimer: 0, playTimeAccum: 0, waveFrostSpawns: 0,
    cargoSpawnTimer: 0, isDefeated: false, defeatTimer: 0,
    getDefaultState: () => fixture(1, 0),
    isCompatibleSaveShape: value => Number.isInteger(value?.wave) && value.wave > 0,
    applyParsedGameData: value => { context.game = { ...value }; },
    setDeviceMode() {}, applyBodyClasses() {}, buildUpgradesUI() {}, buildInventoryUI() {}, updateHoldWaveButton() {},
    updateHUD() {}, pushScoreToLeaderboard() {}, showToast() {}, setElText() {},
    getTowerMaxHp: () => 100, getTowerMaxShield: () => 0, console: { error() {}, warn() {} },
    setTimeout: fn => { callbacks.set(++nextTimer, fn); return nextTimer; },
    clearTimeout: id => callbacks.delete(id),
    fakeAuth: { currentUser: null },
    fakeDb: {
      runTransaction: async work => work({
        get: async ref => snapshot(await docs.get(ref.uid)),
        set: (ref, payload) => {
          const saved = JSON.parse(payload.saveData);
          docs.set(ref.uid, saved);
          writes.push({ uid: ref.uid, wave: saved.wave });
        }
      }),
      collection: kind => {
        assert.equal(kind, 'users');
        return { doc: uid => ({
          uid,
          get: async options => { assert.equal(options.source, 'server'); reads.push(uid); const entry = await docs.get(uid); return snapshot(entry); }
        }) };
      }
    },
  });
  vm.runInContext([
    chunk('let endlessSaveSession =', '// 🔐 HESAP'),
    chunk('const LOCAL_ACCOUNTS_KEY', 'function initAuthAndCloudSystem()'),
    chunk('function scheduleCloudSave()', 'function getCommanderBadge'),
    `isFirebaseReady = true;
    fbAuth = fakeAuth; fbDb = fakeDb;
    globalThis.select = (next) => { fakeAuth.currentUser = next; selectEndlessSaveUser(next); currentUser = next; };
    globalThis.snapshotAccount = () => endlessSaveSession;
    loadGame();`
  ].join('\n'), context);
  return { context, storage, docs, callbacks, writes, reads };
}
const ownKey = uid => SAVE_KEY + '_owner_' + encodeURIComponent('cloud:' + uid);

test('guest, cloud A, cloud B and re-login each see only their own Endless progress', async () => {
  const { context: c, storage, docs, writes } = harness();
  docs.set('A', fixture(18));
  assert.equal(c.game.wave, 30);
  c.select(user('A'));
  assert.equal(c.game.wave, 1, 'legacy/guest wave cannot become A’s account progress');
  await c.forceCloudPull(true);
  assert.equal(c.game.wave, 18);
  c.game.wave = c.game.highestWave = 19;
  c.saveGame();
  c.select(user('B'));
  assert.equal(c.game.wave, 1);
  await c.forceCloudPull(true);
  assert.equal(c.game.wave, 1, 'no account B cloud state does not load A’s wave');
  await c.forceCloudPush(true);
  assert.equal(writes.some(row => row.uid === 'B' && row.wave !== 1), false);
  c.select(null);
  assert.equal(c.game.wave, 30);
  c.select(user('A'));
  assert.equal(c.game.wave, 19, 'A cache was retained through both switches');
  assert.equal(JSON.parse(storage.get(SAVE_KEY)).wave, 30);
  assert.equal(JSON.parse(storage.get(ownKey('A'))).wave, 19);
});

test('a delayed account A pull cannot adopt into B, or even into a new session of A', async () => {
  const { context: c, docs, storage } = harness();
  const pending = deferred();
  docs.set('A', pending.pending);
  c.select(user('A'));
  const oldPull = c.forceCloudPull(true);
  c.select(user('B'));
  c.game.wave = c.game.highestWave = 7;
  c.saveGame();
  c.select(user('A'));
  pending.resolve(fixture(55));
  await oldPull;
  assert.notEqual(c.game.wave, 55);
  assert.equal(JSON.parse(storage.get(ownKey('B'))).wave, 7);
  assert.equal(c.snapshotAccount().cloudReady, false);
  await c.forceCloudPull(true);
  assert.equal(c.game.wave, 55);
});

test('cleared debounce callback, even if already queued, will not reassign a write', async () => {
  const { context: c, docs, callbacks, writes, reads } = harness();
  docs.set('A', fixture(12));
  c.select(user('A'));
  await c.forceCloudPull(true);
  c.saveGame();
  const queued = [...callbacks.values()][0];
  assert.equal(typeof queued, 'function');
  c.select(user('B'));
  assert.equal(callbacks.size, 0);
  await queued();
  assert.deepEqual(writes, []);
  assert.deepEqual(reads, ['A']);
});

test('an invalid pre-existing cloud save is not overwritten by manual or automatic save', async () => {
  const { context: c, docs, callbacks, writes } = harness();
  docs.set('A', { ...fixture(20), _sig: 'invalid' });
  c.select(user('A'));
  await c.forceCloudPush(false);
  c.saveGame();
  await [...callbacks.values()][0]();
  assert.equal(c.snapshotAccount().cloudReady, false);
  assert.deepEqual(writes, []);
});

test('first verified cloud restores over a fresh account even if a startup save has a newer timestamp', async () => {
  const { context: c, docs, storage, writes } = harness();
  docs.set('A', fixture(1, 10));
  c.select(user('A'));
  c.game.gold = 234;
  c.saveGame();
  await c.forceCloudPull(true);
  assert.equal(c.game.gold, 2);
  assert.equal(JSON.parse(storage.get(ownKey('A') + '_before_first_cloud_restore')).gold, 234);
  assert.equal(JSON.parse(storage.get(ownKey('A'))).lastSaveTime, 10);
  assert.deepEqual(writes, [], 'pull should not cause an echo write');
});

test('child Story simulation never saves over either guest or account state', async () => {
  const { context: c, docs, callbacks, storage } = harness();
  docs.set('A', fixture(38));
  c.select(user('A'));
  await c.forceCloudPull(true);
  const before = storage.get(ownKey('A'));
  c.GameModeRuntime.isIsolatedStoryRuntime = () => true;
  c.game.wave = c.game.highestWave = 2;
  c.saveGame();
  assert.equal(storage.get(ownKey('A')), before);
  assert.equal(callbacks.size, 0);
});


test('a changed remote snapshot cannot be overwritten and manual restore backs up the local copy', async () => {
  const { context: c, docs, storage, writes } = harness();
  docs.set('A', fixture(18));
  c.select(user('A'));
  await c.forceCloudPull(true);
  c.game.wave = c.game.highestWave = 19;
  c.saveGame();
  docs.set('A', fixture(20,300));
  await c.forceCloudPush(true);
  await c.forceCloudPush(false);
  assert.deepEqual(writes,[]);
  assert.equal(docs.get('A').wave,20);
  assert.equal(JSON.parse(storage.get(ownKey('A'))).wave,19);
  assert.equal(c.snapshotAccount().cloudConflict,true);
  await c.forceCloudPull(false);
  assert.equal(c.game.wave,20);
  assert.equal(JSON.parse(storage.get(ownKey('A')+'_before_manual_cloud_restore')).wave,19);
  c.game.wave=c.game.highestWave=21;
  await c.forceCloudPush(true);
  assert.deepEqual(writes,[{uid:'A',wave:21}]);
});

test('successive pushes advance the observed cloud checkpoint in the same session', async () => {
  const {context:c,docs,writes}=harness();
  c.select(user('A'));
  await c.forceCloudPush(true);
  c.game.wave=c.game.highestWave=2;
  await c.forceCloudPush(true);
  assert.deepEqual(writes.map(x=>x.wave),[1,2]);
  assert.equal(docs.get('A').wave,2);
});
