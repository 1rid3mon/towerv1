# v0.21: avoid a full-surface compositing step for ordinary elite sprites

A/B diagnostics on the same v0.20 extracted APK scene separately disabled
shadows and Canvas filters. On Chromium at an iPad landscape viewport with
40 enemies and 38 projectiles, removing decorative filters recovered frame
cadence; removing shadows alone did not. The paired test on two actual
packaged builds, same viewport and same settings, confirmed the change.
Chromium frame-interval p95 went from 66.7–66.8 ms to 16.7–16.8 ms on
Cengiz/Aurora. The same paired WebKit runs were 58–70 ms before and
57–67 ms after: overlapping timings, not a confirmed improvement.
These are hosted, headless browser timings, not physical FPS.

v0.21 removes the extra brightness/saturation pass on regular elite
sprites. Their metallic sprite art, existing gold ring/markers, health
bar, hit response and mechanics are intact. Boss phase filters are not
changed, nor are warning graphics, projectile paths, unlocks or saves.

To run the same fixture against the previous and candidate APKs: extract
`assets/web` from both, then run
`FRAME_VIEWS=ipad-landscape FRAME_CASES=crowded node security-lab/apk-frame-playtest.cjs <assets/web>`
for each on the same quiet host. Set `BROWSER_ENGINE=webkit` for WebKit.
Check the gold ring and real sprite rendering with `elite-matte-browser.cjs`.
