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

## Rehearse Android App Bundle packaging (no Play account required)

Use a trusted [official bundletool](https://github.com/google/bundletool/releases/tag/1.18.1)
all-in-one JAR, then set its path explicitly. The builder does not download
tools or sign the bundle. The normal signed QA APK is still built as before.

```sh
BUNDLETOOL_JAR=/absolute/path/bundletool-all-1.18.1.jar bash android-qa/build.sh
```

The additional `Lost-Signal-QA-unsigned.aab` must pass `bundletool validate`.
It uses the exact same compiled game code and offline assets as the QA APK,
retains the QA application ID, and declares no Internet permission. This
checks the Android App Bundle format only; it is **not** signed, installable
directly, or intended to be uploaded to Play. Never enroll the QA application
ID or upload the QA key.

## What still gates Play Console

- Install on a real Android phone and a large screen: test airplane mode,
  landscape, system back, Android force-stop/relaunch, saved progress, and later
  Play's signed install/upgrade. Browser acceptance is not a native device test.
- Choose the production application ID and create a separate release-signed
  Android App Bundle with [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756). Neither QA artifact is that release.
- Validate an independent Firebase staging app and supported Android sign-in;
  test migration, account switching and deletion before connecting production.
  See the repository's Firebase release checklist.
- Publish the real privacy policy and complete Play's Data safety and content
  declarations for the exact build being submitted, even if offline. If the
  build supports account creation, also provide in-app and working public
  account/data deletion paths. See [Play app content requirements](https://support.google.com/googleplay/android-developer/answer/9859455).
- Confirm testing eligibility in Play Console. For personal Play developer
  accounts created after 13 November 2023, applying for production access
  requires [twelve continuously opted-in closed testers for at least fourteen days](https://support.google.com/googleplay/android-developer/answer/14151465).

## v0.17 release-candidate boundary

- Offline QA lets testers preview Season 1. Its 200-day release clock is
  unconfigured in the distributed build; do not promise a countdown until a
  real launch date is published. The offline package cannot sell Premium. When
  an online release is scoped, use a separately tested authoritative clock,
  platform purchase validation and account-scoped entitlements.
- The public Story button opens a radio-log teaser. The existing campaign and
  saved progress are retained, with regression coverage independent of the teaser.
- Shortest useful hardware smoke test: install over the previous QA APK, check
  saved wave and acquired skins, continue in airplane mode, play a sector-final
  boss and inspect the receipt, then force-stop and reopen. Verify touch and
  Android back on the Story preview and Archive.
- The fastest store candidate would be a deliberately offline build with sign-in
  and purchase surfaces excluded, after hardware testing, package ID and signing
  setup, and a truthful store listing and privacy declarations. Online saves and
  paid Pass remain a separate release path. Do not rename or upload the QA APK
  as a production bundle.

## Verify a safe upgrade, not a fresh install

1. On a disposable QA install, record four markers: wave, an owned skin,
   equipped Archive gear, and crate count. Exit normally and force-stop and
   reopen the old build; check the markers before starting the upgrade.
2. Check that package ID and signing certificate match and version code rises.
   Install the newer APK over the old one (or use [ADB](https://developer.android.com/tools/adb)
   with `adb install -r PATH_TO_APK`). If installation is refused, do not
   uninstall or clear data; that invalidates the upgrade check and erases saves.
3. Open in airplane mode, check the four markers again, play through a boss,
   force-stop, then reopen and confirm the new progress. Check touch and Back.
4. Repeat on representative Android phone/tablet hardware. Verify the web
   build separately in real iPad Safari; the APK is Android only.

The QA package, browser origin, and future Play app are separate storage
containers. An update within QA does not demonstrate save transfer between
those containers. Test a Play-signed upgrade in internal testing separately.

## Compare the exact three offline artifacts

After building the offline AAB and staging/extracting the web ZIP:

```sh
python3 android-qa/compare-offline-bundles.py path.apk path.aab web.zip
# In a separate shell, serve the extracted release ZIP:
python3 -m http.server 19374 --bind 127.0.0.1 --directory /path/to/extracted-zip
# Run the real guest journey against the static HTTP server:
QA_HTTP_ORIGIN=http://127.0.0.1:19374 FIRST_WAVE_JOURNEY=1 FIRST_WAVE_WIDTH=568 \
  node security-lab/first-crate-browser.cjs /path/to/extracted-zip /path/to/screenshots
```

The archive check compares paths and contents, not Android behavior. Browser
touch emulation, even through a real local HTTP server, cannot replace an
APK install/upgrade on physical Android or a real iPad Safari run.

### Ayrı Kör Röle cihaz provası

`QA_RELAY_ONLY=1 bash android-qa/build.sh /path/to/relay-device-qa` doğrudan Kör Röle’ye açılan, APK-only bir cihaz provasını üretir. `BUNDLETOOL_JAR` bu modda ayarlanmaz. Paket kimliği `dev.lostsignal.towerv1.relayqa`: normal QA uygulamasını güncellemez, hesabı yoktur, ödül veya canlı kayıt yazmaz ve ağ izni istemez. Gömülü katın ödül/kayıt akışı ayrı web önizlemesiyle test edilir. Kaynak kod, araçlar ve SDK için yukarıdaki offline QA koşulları geçerlidir.

### Röle QA: telefondan kısa kare ölçümü

İlk ekranda **Kare ölçümünü aç · 20 sn → Sahaya in**. Normal oyna, sonuçta altta çıkan satırı ekran görüntüsüyle kaydet. Program yalnız aktif savaşın görünür WebView kare aralıklarını örnekler; arka planda ve çıkış teyidi açıkken geçen süre ölçülmez. Sonuçtaki kare/sn ve P95 ağ veya donanım sayacı değil, gözlenen WebView kadansıdır. İsteğe bağlıyken etkin; ölçüm ve veriler cihazdan çıkmaz. Uzun kare sayısı ≥100 ms aralıktır, kısa örnek sonuçta ayrıca belirtilir. Bu ölçüm, ana oyunda 30+ düşman veya iPad performans kabulünün yerine geçmez.
