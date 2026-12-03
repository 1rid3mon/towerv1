"use strict";

const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");

const projectId = "demo-towerv1-release";
const authHost = "127.0.0.1:9098";
const firestoreHost = "127.0.0.1:8087";

// Fail closed before constructing any Firebase client. Never derive the project,
// Auth URL or Firestore host from deployment config, .firebaserc or user input.
function assertLocalEmulators() {
  assert.equal(process.env.GCLOUD_PROJECT, projectId);
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, authHost);
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, firestoreHost);
}

test("test-only Auth session owns separate Story and Endless saves across clients", { timeout: 45000 }, async () => {
  assertLocalEmulators();

  const { deleteApp, initializeApp } = require("firebase/app");
  const { connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider,
    getAuth, reauthenticateWithCredential, signInWithEmailAndPassword, signOut, updateProfile } = require("firebase/auth");
  const { connectFirestoreEmulator, deleteDoc, doc, getDocFromServer, getFirestore, setDoc } = require("firebase/firestore");
  const seed = randomUUID();
  function device(name) {
    const app = initializeApp({ projectId, apiKey: "demo-only-api-key", authDomain: "example.invalid" }, name + seed);
    const auth = getAuth(app);
    connectAuthEmulator(auth, "http://" + authHost, { disableWarnings: true });
    const store = getFirestore(app);
    connectFirestoreEmulator(store, "127.0.0.1", 8087);
    return { app, auth, store };
  }

  const first = device("first");
  const second = device("second");
  const name = "release-" + seed.slice(0, 8);
  const email = name + "@kulesavunma.local";
  const password = seed + "-emulator-only";
  try {
    const { user } = await createUserWithEmailAndPassword(first.auth, email, password);
    await updateProfile(user, { displayName: name });
    const uid = user.uid;

    const now = Date.now();
    // Representative test-only payload; the app's signature and save-merge
    // checks are exercised separately by the client regression suite.
    const endless = { username: name, saveData: JSON.stringify({ wave: 4, highestWave: 4, gold: 55 }), highestWave: 4, updatedAt: now };
    const story = {
      introSeen: true, chapter: 1, voiceChoice: "human", pulseTutorialComplete: true,
      companionForm: "basic", repairChoiceCount: 0, routeChoice: null, powerChoice: null,
      callSignChoice: null, stabilityChoice: null, updatedAt: now
    };
    for (let i = 1; i <= 27; i++) story["mission" + i + "Complete"] = i === 1;
    await setDoc(doc(first.store, "usernameRegistry", name), { uid, username: name, updatedAt: now });
    await setDoc(doc(first.store, "users", uid), endless);
    await setDoc(doc(first.store, "storyProgress", uid), story);
    await signOut(first.auth);
    assert.equal(first.auth.currentUser, null);
    assert.equal(second.auth.currentUser, null);
    for (const collection of ["users", "storyProgress"]) {
      await assert.rejects(getDocFromServer(doc(second.store, collection, uid)), { code: "permission-denied" });
    }

    const login = await signInWithEmailAndPassword(second.auth, email, password);
    assert.equal(login.user.uid, uid);
    assert.equal(login.user.displayName, name);
    const endlessRef = doc(second.store, "users", uid);
    const storyRef = doc(second.store, "storyProgress", uid);
    const usernameRef = doc(second.store, "usernameRegistry", name);
    assert.deepEqual((await getDocFromServer(endlessRef)).data(), endless);
    assert.deepEqual((await getDocFromServer(storyRef)).data(), story);

    await setDoc(storyRef, { mission2Complete: true, updatedAt: now + 1 }, { merge: true });
    assert.deepEqual((await getDocFromServer(endlessRef)).data(), endless, "Story must not overwrite Endless");
    await setDoc(endlessRef, { highestWave: 5, updatedAt: now + 2 }, { merge: true });
    assert.equal((await getDocFromServer(storyRef)).data().mission2Complete, true, "Endless must not overwrite Story");

    // Ordinary owner lifecycle in the two emulators, not assurance of atomic
    // app account deletion or live-project retention/Google provider behavior.
    await reauthenticateWithCredential(login.user, EmailAuthProvider.credential(email, password));
    for (const ref of [storyRef, endlessRef, usernameRef]) {
      await deleteDoc(ref);
      assert.equal((await getDocFromServer(ref)).exists(), false);
    }
    await deleteUser(login.user);
    assert.equal(second.auth.currentUser, null);
  } finally {
    await Promise.all([deleteApp(first.app), deleteApp(second.app)]);
  }
});
