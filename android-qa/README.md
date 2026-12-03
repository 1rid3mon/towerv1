# LOST SIGNAL · Offline Android QA

This build is for sideload testing, **not** a store bundle. It has a separate
package ID, a QA signing key, and no Internet permission. The original browser
version remains online and unchanged by the packager. The game, fonts, CSS,
icons and art are bundled; fresh QA progress persists in the Android app's
local WebView, not in an existing browser save. Cloud sign-in, cloud saves and
the public leaderboard are deliberately unavailable. No ads or tracking SDKs
are added.

## Build

Use Node 22, JDK 21, `zip`, Android SDK platform 36 and build-tools 36.0.0.
Set `ANDROID_SDK_ROOT` (or `ANDROID_HOME`). Then run:

```sh
npm --prefix android-qa ci --ignore-scripts
bash android-qa/build.sh
```

The APK and **private** QA-only key go to the ignored `android-qa/out/`
directory. Keep the key private and reuse that directory locally if future
QA installations must upgrade the existing APK and preserve its saves. Do not
copy this key into source control or use it for Play. CI uses a disposable key
to check compilation and the exact packaged assets.

## What still gates Play Console

- Install on a real Android phone and a large screen: test airplane mode,
  landscape, system back, Android force-stop/relaunch, saved progress, and later
  Play's signed install/upgrade. Browser acceptance is not a native device test.
- Choose the production application ID and create a separate release-signed
  Android App Bundle with managed signing (this QA APK is not that artifact).
- Validate an independent Firebase staging app and supported Android sign-in;
  test migration, account switching and deletion before connecting production.
  See the repository's Firebase release checklist.
- Publish a real privacy page and deletion request page, complete Play's Data
  safety/content declarations, and confirm testing eligibility in Play Console.
  For eligible newer personal accounts, production access requires a closed
  test with twelve opted-in testers for fourteen consecutive days.
