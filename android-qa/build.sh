#!/usr/bin/env bash
set -euo pipefail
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
node stage-web.cjs "$tmp/assets/web"
"$tools/aapt2" compile --dir res -o "$tmp/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest AndroidManifest.xml -A "$tmp/assets" -o "$tmp/unsigned.apk" "$tmp/resources.zip"
javac --release 8 -classpath "$platform" -d "$tmp/classes" $(find src -name '*.java' -print)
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
mv "$tmp/Lost-Signal-QA.apk" "$out/Lost-Signal-QA.apk"
echo "$out/Lost-Signal-QA.apk"
