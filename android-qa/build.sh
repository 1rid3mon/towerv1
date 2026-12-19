#!/usr/bin/env bash
set -euo pipefail
# Resolve the opt-in tool before changing directories; never download or sign an AAB here.
if [[ -n "${BUNDLETOOL_JAR:-}" ]]; then
    BUNDLETOOL_JAR="$(realpath -- "$BUNDLETOOL_JAR")"
    [[ -f "$BUNDLETOOL_JAR" && -r "$BUNDLETOOL_JAR" ]] || {
        echo 'BUNDLETOOL_JAR must name a readable bundletool-all jar.' >&2; exit 1;
    }
fi
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
[[ -n "$sdk" ]] || { echo 'Set ANDROID_SDK_ROOT (platform android-36 and build-tools 36.0.0).' >&2; exit 1; }
platform="$sdk/platforms/android-36/android.jar"
tools="${ANDROID_BUILD_TOOLS:-$sdk/build-tools/36.0.0}"
out="${1:-$PWD/out}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
tmp="$(mktemp -d "$out/tmp.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{assets,classes,dex}
manifest=AndroidManifest.xml
output=Lost-Signal-QA.apk
java_src=src
if [[ "${QA_RELAY_ONLY:-0}" == 1 ]]; then
    # Separate app id and save sandbox; never replace the ordinary QA APK.
    if [[ -n "${BUNDLETOOL_JAR:-}" ]]; then
        echo 'Relay device preview is APK-only and not a Play build.' >&2; exit 1
    fi
    manifest="$tmp/AndroidManifest.xml"
    output=Lost-Signal-Role-QA.apk
    sed -e 's/package="dev.lostsignal.towerv1.qa"/package="dev.lostsignal.towerv1.relayqa"/' \
        -e 's/android:name=".MainActivity"/android:name="dev.lostsignal.towerv1.qa.MainActivity"/' \
        -e 's/android:versionCode="24"/android:versionCode="25"/' \
        -e 's/android:versionName="0.24.0-qa"/android:versionName="0.25.0-relay-qa"/' \
        -e 's/android:label="Lost Signal QA"/android:label="Lost Signal Röle QA"/' AndroidManifest.xml > "$manifest"
    java_src="$tmp/source"
    mkdir -p "$java_src"
    sed 's@/index.html";@/relay-pilot.html";@' src/dev/lostsignal/towerv1/qa/MainActivity.java > "$java_src/MainActivity.java"
fi
node stage-web.cjs "$tmp/assets/web"
if [[ "${QA_RELAY_ONLY:-0}" == 1 ]]; then
    cp relay-device-metrics.cjs "$tmp/assets/web/qa/relay-device-metrics.js"
    sed -i 's@</body>@<script src="qa/relay-device-metrics.js"></script></body>@' "$tmp/assets/web/relay-pilot.html"
fi
"$tools/aapt2" compile --dir res -o "$tmp/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest "$manifest" -A "$tmp/assets" -o "$tmp/unsigned.apk" "$tmp/resources.zip"
javac --release 8 -classpath "$platform" -d "$tmp/classes" $(find "$java_src" -name '*.java' -print)
jar cf "$tmp/code.jar" -C "$tmp/classes" .
"$tools/d8" --min-api 26 --lib "$platform" --output "$tmp/dex" "$tmp/code.jar"
(cd "$tmp/dex" && zip -q "$tmp/unsigned.apk" classes.dex)
"$tools/zipalign" -f -P 16 4 "$tmp/unsigned.apk" "$tmp/aligned.apk"
# This key is exclusively for offline QA and must not be reused for a store release.
if [[ ! -f "$out/qa-signing.p12" ]]; then
    (umask 077; keytool -genkeypair -noprompt -keystore "$out/qa-signing.p12" -storetype PKCS12 \
        -storepass android -alias lostsignal-qa -keyalg RSA -keysize 2048 -validity 3650 \
        -dname 'CN=Lost Signal Offline QA')
fi
"$tools/apksigner" sign --ks "$out/qa-signing.p12" --ks-pass pass:android --ks-key-alias lostsignal-qa \
    --out "$tmp/Lost-Signal-QA.apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose "$tmp/Lost-Signal-QA.apk"
"$tools/zipalign" -c -P 16 4 "$tmp/Lost-Signal-QA.apk"
if [[ -n "${BUNDLETOOL_JAR:-}" ]]; then
    # Reuse the exact compiled code and assets from the offline QA APK.
    # This intentionally retains the QA manifest/package ID and is NOT a production build.
    "$tools/aapt2" link --proto-format -I "$platform" --manifest AndroidManifest.xml \
        -A "$tmp/assets" -o "$tmp/base-proto.apk" "$tmp/resources.zip"
    mkdir -p "$tmp/module"/{manifest,dex}
    unzip -q "$tmp/base-proto.apk" -d "$tmp/module"
    mv "$tmp/module/AndroidManifest.xml" "$tmp/module/manifest/"
    cp "$tmp/dex/classes.dex" "$tmp/module/dex/"
    (cd "$tmp/module" && zip -qr "$tmp/base.zip" .)
    java -jar "$BUNDLETOOL_JAR" build-bundle --modules="$tmp/base.zip" \
        --output="$tmp/Lost-Signal-QA-unsigned.aab"
    java -jar "$BUNDLETOOL_JAR" validate --bundle="$tmp/Lost-Signal-QA-unsigned.aab"
    mv "$tmp/Lost-Signal-QA-unsigned.aab" "$out/Lost-Signal-QA-unsigned.aab"
    echo "$out/Lost-Signal-QA-unsigned.aab"
fi
mv "$tmp/Lost-Signal-QA.apk" "$out/$output"
echo "$out/$output"
