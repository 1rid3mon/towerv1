# Dense battle paint check

This check enters Endless with a disposable local guest and keeps the battle paused while it renders a fixed stress scene: 40 damaged enemies, 38 projectiles, 8 rings and 50 particles. It renders 55 frames after warm-up and forces a one-pixel readback on each frame to include queued Canvas work. These are synthetic desktop Chromium measurements at mobile/tablet dimensions, **not physical phone FPS**, and the synchronous readback adds cost. Time varies with host load; the number of drawing commands is a more reproducible comparison. No saves, cloud data or game simulation rules are changed.

| CSS viewport | Theme | Median baseline → candidate | p95 baseline → candidate |
| :--- | :--- | :--- | :--- |
| 568 × 320 | Cengiz | 14.8 → 15.3 ms | 16.8 → 21.2 ms |
| 568 × 320 | Aurora | 11.5 → 10.2 ms | 12.6 → 14.6 ms |
| 844 × 390 | Cengiz | 16.5 → 12.9 ms | 31.6 → 23.3 ms |
| 844 × 390 | Aurora | 22.3 → 12.0 ms | 30.6 → 16.7 ms |
| 1032 × 758 | Cengiz | 25.5 → 20.7 ms | 35.3 → 29.5 ms |
| 1032 × 758 | Aurora | 27.6 → 24.8 ms | 33.7 → 33.5 ms |

The earlier cache-only run also varied, especially at the smallest viewport. Do not infer a universal 60 FPS claim. At 844 × 390, the Cengiz benchmark deterministically issued 157 fewer fill rectangles and 159 fewer path strokes per frame. The same artwork is composited from a single bounded, transparent-free backing surface, invalidated by resize or relevant backdrop/position changes. The test compares the cached and direct backdrop pixels across theme switches and dimensions. Crowded Aurora/butterfly scenes remove costly ambient blur only; all combat cues, HUD, hit effects and functional markers are untouched.

From the repository root, with Playwright installed in `security-lab` (or available under `NODE_PATH`):

```sh
# Optional: the exact parent render.js for an A/B comparison, outside the repository.
git show 8a3f7c0:render.js > /tmp/tower-before-render.js
TOWER_BASELINE_RENDER=/tmp/tower-before-render.js node security-lab/fps-playtest.cjs
```

Set `CHROMIUM_PATH` for a managed Chromium binary and optionally `DECK_TAILWIND_PATH` to a local copy of the existing Tailwind browser script. The performance check is diagnostic, not a timing-sensitive CI gate.

## Live frame pacing and mobile touch rerun (6 December)

Live requestAnimationFrame samples from a staged offline guest at **844×390, DPR 2**. Each row has two independent 75-callback runs. The simulation and renderer were live, enemies moved, shots were fired, and no defeat overlays entered the sample. These are **headless host timings, not physical Android/iPad FPS**.

| Scene | Chromium rAF p95, ms | WebKit rAF p95, ms | WebKit samples >25 ms |
| :--- | :--- | :--- | :--- |
| Ordinary (7 enemies) | 16.7 / 16.8 | 47 / 34 | 6 / 12 |
| Cengiz dense (32 enemies) | 16.8 / 16.8 | 27 / 62 | 5 / 37 |
| Kryos duel | 16.8 / 16.7 | 19 / 38 | 1 / 17 |

WebKit was also sampled sequentially in the same 32-enemy fixture, two 90-callback runs each: normal p95 **47 / 40 ms**, compared with **20 / 18 ms** when the benchmark suppressed only the canvas renderer. The simulation continued (32 median enemies and real shots), with update p95 **3 / 3 ms** normally and **3 / 2 ms** without render. The no-render diagnostic is not gameplay or a proposed setting; it narrows the problem to submitting/rasterizing/compositing the live render rather than identifying a specific expensive draw call. At DPR 1, the same live render was still variable (39 / 72 ms p95); lower pixel density alone did not solve the stall. The normal/diagnostic comparison is order-sensitive and does not establish a guaranteed speedup. No art, effect, balance or save change was made to manufacture a pass.

```sh
# Stage into a fresh path; install Playwright's Chromium and WebKit for your host.
node android-qa/stage-web.cjs "/tmp/ls-qa-unique/web"
for engine in chromium webkit; do
  BROWSER_ENGINE=$engine FRAME_WIDTH=844 FRAME_SAMPLES=75 FRAME_ROUNDS=2 \
    node security-lab/live-frame-pacing.cjs /tmp/ls-qa-unique/web
done

for mode in normal simulation-only; do
  BROWSER_ENGINE=webkit FRAME_DPR=2 FRAME_DIAGNOSTIC=$mode FRAME_WIDTH=844 \
    FRAME_SAMPLES=90 FRAME_ROUNDS=2 FRAME_LIVE_SCENES=dense \
    node security-lab/live-frame-pacing.cjs /tmp/ls-qa-unique/web
done

# Real Playwright taps against emulated touch viewports. Optional screenshot directory.
BROWSER_ENGINE=chromium node security-lab/touch-viewport-matrix.cjs /tmp/ls-qa-unique/web /tmp/ls-proof
BROWSER_ENGINE=webkit node security-lab/touch-viewport-matrix.cjs /tmp/ls-qa-unique/web /tmp/ls-proof
```

The touch sweep covers Settings and ten meta routes (Events, Season, Shop, Archive, Supply, Relics, Streak, AFK Camp, Return, Radio), physical-size CSS viewport bounds, horizontal overflow, tappable close, and returning to a visible canvas. It uses real browser taps for main-menu entry, Settings, panel closure and gameplay entry; deeper route dispatch is programmatic. The sweep passed Chromium and WebKit at all four sizes: 568×320, 390×780, 1180×820 and 1024×1366. Follow-up for the narrow landscape Archive additionally measures the actual four localized default labels of each filter against the text area, including the full “60” count; native select input and the 44 px minimum hit target are preserved. These are layout and navigation checks, not exhaustive control or menu acceptance. Physical Android/iPad, device notch safe areas and real-device FPS remain open.
