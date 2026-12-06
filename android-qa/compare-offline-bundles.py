"""Compare staged web asset bytes shipped in QA APK, AAB and standalone ZIP."""
import argparse
import hashlib
import posixpath
import stat
import zipfile

WEB_EGRESS_ASSETS = {"release-backend", "private-key", "qa-signing.p12"}
MANUAL = "BASLAT-TR.txt"


def asset_hashes(file, prefix, excluded=()):
    assets = {}
    with zipfile.ZipFile(file) as archive:
        for info in archive.infolist():
            raw = info.filename
            if raw.startswith("/") or posixpath.normpath(raw).startswith("../") or "\\" in raw                     or ".." in raw.split("/") or stat.S_ISLNK(info.external_attr >> 16):
                raise ValueError(f"Unsafe archive member in {file}")
            if any(chunk in WEB_EGRESS_ASSETS or chunk.endswith(".p12") for chunk in raw.lower().split("/")):
                raise ValueError(f"Non-game data in {file}")
            if not raw.startswith(prefix) or info.is_dir():
                continue
            name = raw[len(prefix):]
            if name in excluded:
                continue
            if name in assets:
                raise ValueError(f"Repeated member: {name}")
            assets[name] = hashlib.sha256(archive.read(info)).digest()
    return assets


def main():
    p = argparse.ArgumentParser()
    p.add_argument("apk")
    p.add_argument("aab")
    p.add_argument("web")
    a = p.parse_args()
    apk = asset_hashes(a.apk, "assets/web/")
    aab = asset_hashes(a.aab, "base/assets/web/")
    web = asset_hashes(a.web, "", (MANUAL,))
    if not apk or "index.html" not in apk or "qa/offline.js" not in apk:
        raise ValueError("No staged offline web build")
    for label, variant in (("AAB", aab), ("web ZIP", web)):
        differences = sorted(name for name in set(apk) | set(variant) if apk.get(name) != variant.get(name))
        if differences:
            raise ValueError(f"{label} differs from APK: {differences[:12]}")
    print(f"{len(apk)} identical SHA-256 web assets across APK, AAB and web ZIP; no signing material")


if __name__ == "__main__":
    main()
