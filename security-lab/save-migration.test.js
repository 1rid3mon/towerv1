const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const uiSource = fs.readFileSync(path.join(__dirname, '..', 'ui.js'), 'utf8');
const start = uiSource.indexOf('let endlessSaveSession =');
const end = uiSource.indexOf('\n// =======================================================\n// 🔐 HESAP', start);
assert.ok(start >= 0 && end > start, 'actual loadGame function must exist');
const loadGameSource = uiSource.slice(start, end);

function harness(initialRaw, initialMarker = null, verify = () => true, failSetKey = null) {
  const store = new Map();
  if (initialRaw !== null) store.set('CoreTowerDefense_Save_v11', initialRaw);
  if (initialMarker !== null) store.set('CoreTowerDefense_signedOnce', initialMarker);
  const localStorage = {
    getItem: key => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => {
      if (key === failSetKey || (typeof failSetKey === 'function' && failSetKey(key))) throw new Error('simulated storage quota/write failure');
      store.set(key, String(value));
    }
  };
  const sandbox = {
    SAVE_KEY: 'CoreTowerDefense_Save_v11',
    SIGNED_MARK_KEY: 'CoreTowerDefense_signedOnce',
    localStorage,
    GameModeRuntime: { isStoryActive: () => false, isIsolatedStoryRuntime: () => false },
    document: { body: { dataset: {} } },
    window: {
      _verifySaveSignature: parsed => verify(parsed, localStorage),
      _generateSaveSignature: parsed => parsed._sigVersion === 2 ? 'v2-test-signature' : ''
    },
    isCompatibleSaveShape: parsed => !!parsed && typeof parsed === 'object' && !Array.isArray(parsed),
    applyParsedGameData: parsed => { sandbox.game = { ...parsed }; },
    game: {},
    scheduleCloudSave: () => { sandbox.cloudQueued = (sandbox.cloudQueued || 0) + 1; },
    console: { warn() {} }
  };
  vm.runInNewContext(loadGameSource, sandbox);
  sandbox.loadGame();
  return { store, sandbox };
}

test('unsigned legacy local save is backed up byte-for-byte before one-time V2 migration', () => {
  const legacyRaw = JSON.stringify({ gold: 125, crystals: 7, wave: 9, highestWave: 12 });
  const { store, sandbox } = harness(legacyRaw, null, (parsed, storage) => !parsed._sig && !storage.getItem('CoreTowerDefense_signedOnce'));

  assert.equal(store.get('CoreTowerDefense_Save_v11_legacy_migration_backup'), legacyRaw);
  const migrated = JSON.parse(store.get('CoreTowerDefense_Save_v11'));
  assert.equal(migrated._sigVersion, 2);
  assert.equal(migrated._sig, 'v2-test-signature');
  assert.equal(store.get('CoreTowerDefense_signedOnce'), '1');
  assert.equal(sandbox.game.gold, 125);
  assert.equal(sandbox.game.highestWave, 12);
});

test('already signed V1 save remains byte-for-byte unchanged by the local migration path', () => {
  const v1Raw = JSON.stringify({ gold: 125, crystals: 7, wave: 9, highestWave: 12, _sig: 'legacy-v1-signature' });
  const { store } = harness(v1Raw, null, parsed => parsed._sig === 'legacy-v1-signature');
  assert.equal(store.get('CoreTowerDefense_Save_v11'), v1Raw);
  assert.equal(store.has('CoreTowerDefense_Save_v11_legacy_migration_backup'), false);
  assert.equal(store.has('CoreTowerDefense_signedOnce'), false);
});

test('rejected local save is not migrated or overwritten', () => {
  const invalidRaw = JSON.stringify({ gold: 125, _sig: 'invalid' });
  const { store } = harness(invalidRaw, '1', () => false);
  assert.equal(store.get('CoreTowerDefense_Save_v11'), invalidRaw);
  assert.equal(store.get('CoreTowerDefense_Save_v11_rejected_backup'), invalidRaw);
  assert.equal(store.has('CoreTowerDefense_Save_v11_legacy_migration_backup'), false);
});


test('backup write failure leaves the original unsigned save untouched', () => {
  const legacyRaw = JSON.stringify({ gold: 222, crystals: 9, wave: 4, highestWave: 4 });
  const { store, sandbox } = harness(
    legacyRaw,
    null,
    parsed => !parsed._sig,
    'CoreTowerDefense_Save_v11_legacy_migration_backup'
  );

  assert.equal(store.get('CoreTowerDefense_Save_v11'), legacyRaw);
  assert.equal(store.has('CoreTowerDefense_Save_v11_legacy_migration_backup'), false);
  assert.equal(store.has('CoreTowerDefense_signedOnce'), false);
  assert.equal(sandbox.game.gold, 222, 'the in-memory load should still work');
});

test('primary save write failure keeps the exact recovery backup and original save', () => {
  const legacyRaw = JSON.stringify({ gold: 333, crystals: 11, wave: 6, highestWave: 8 });
  const { store, sandbox } = harness(
    legacyRaw,
    null,
    parsed => !parsed._sig,
    'CoreTowerDefense_Save_v11'
  );

  assert.equal(store.get('CoreTowerDefense_Save_v11'), legacyRaw);
  assert.equal(store.get('CoreTowerDefense_Save_v11_legacy_migration_backup'), legacyRaw);
  assert.equal(store.has('CoreTowerDefense_signedOnce'), false);
  assert.equal(sandbox.game.highestWave, 8, 'the in-memory load should still work');
});


test('unreadable JSON bytes are backed up before the next save replaces them', () => {
  const raw = '{ "gold": 120, "wave":';
  const key = 'CoreTowerDefense_Save_v11';
  const {store,sandbox} = harness(raw);
  assert.equal(store.get(key),raw);
  assert.equal(store.get(key+'_rejected_backup'),raw);
  sandbox.game.gold=20;
  sandbox.saveGame();
  assert.equal(JSON.parse(store.get(key)).gold,20);
  assert.equal(store.get(key+'_rejected_backup'),raw);
});

test('failed backup prevents later automatic overwrite and cloud queue until recovery succeeds', () => {
  const raw='{ unclosed legacy entry', key='CoreTowerDefense_Save_v11';
  let quota=true;
  const {store,sandbox}=harness(raw,null,()=>true,k=>quota&&k===key+'_rejected_backup');
  sandbox.game.gold=20;
  sandbox.saveGame();
  assert.equal(store.get(key),raw);
  assert.equal(sandbox.cloudQueued,undefined);
  quota=false;
  sandbox.saveGame();
  assert.equal(store.get(key+'_rejected_backup'),raw);
  assert.equal(JSON.parse(store.get(key)).gold,20);
  assert.equal(sandbox.cloudQueued,1);
});

test('legacy source also survives later automatic saving when migration backup is full',()=>{
  const key='CoreTowerDefense_Save_v11', raw='{"gold":82,"wave":4}';
  const {store,sandbox}=harness(raw,null,()=>true,key+'_legacy_migration_backup');
  sandbox.game.gold=90;
  sandbox.saveGame();
  assert.equal(store.get(key),raw);
  assert.equal(sandbox.cloudQueued,undefined);
});
