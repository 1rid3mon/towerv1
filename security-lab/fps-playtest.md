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

### Physical-device handoff

No physical Android/iPad was reachable from this run. Do not mark real-device acceptance complete from the headless tests. On the intended handset and iPad:

1. Use the exact build/commit to be shipped. Record OS/browser or WebView version, model, effective refresh rate, power-saving state, viewport, effects level and build hash. Close overlays and let the battle stabilize.
2. In each orientation and device, replay 30–60 seconds twice in the same three scenes: an ordinary active wave, 30+ live enemies, and a solo boss from windup to resolution. Collect frame intervals and a short recording; report median, p95 and counts above 25 ms and 50 ms. Note thermal throttling or a viewport rotation separately instead of mixing them with steady-state frames.
3. On Android, verify a device is actually present with `adb devices -l`. For an installed app, reset its graphics counters immediately before the test (`adb shell dumpsys gfxinfo PACKAGE reset`), then capture frame timestamps (`adb shell dumpsys gfxinfo PACKAGE framestats`). Replace `PACKAGE` with the installed APK's actual package name; do not interpret frames from a different app or an emulator as device evidence. If the package does not emit useful WebView timings, also collect the web frame-rate timeline using an appropriately debuggable test build.
4. On iPad, collect Safari/Web Inspector's frame or rendering timeline from a connected development Mac while the battle plays onscreen. Rotate during combat and open/close Archive, Settings/AFK, Supply, Relics, and Season. Check text, touch hit targets, safe areas and whether entering/exiting causes game-state resets. Repeat with reduced motion.
5. Save raw outputs and state which points passed and which remain open. A smooth headless recording or empty `adb` listing cannot substitute for this.

### Candidate decision: cache the static vignette (rejected)

Compared the staged renderer with a local test-only renderer that cached the static edge gradient in a transparent canvas, with the exact same draw placement, dimensions, opacity stops and effects. Same 844×390/DPR 2 Cengiz scene and a 32-enemy median. Ran baseline → candidate → candidate → baseline within each browser so the candidate was not always last. WebKit collected 100 callbacks per run, Chromium 80:

| Engine | Baseline rAF p95 | Candidate rAF p95 | Baseline >25 ms | Candidate >25 ms |
| :--- | :--- | :--- | :--- | :--- |
| WebKit | 49 / 41 ms | 60 / 41 ms | 65 / 24 | 53 / 15 |
| Chromium | 16.8 / 16.8 ms | 16.8 / 16.8 ms | 3 / 3 | 0 / 3 |

WebKit JS renderer p95 was 4/4 ms baseline vs. 4/3 ms candidate. The measured tail did not improve consistently and the extra surface would cost memory. The candidate was **not shipped**. The experiment does not establish a phone FPS result or identify a single fix. To compare any future candidate without patching the staged build, pass `FRAME_COMPARE_RENDER=/absolute/path/to/candidate-render.js`; only the test's local renderer request is replaced, with two samples of each ordered around each other. Normal runs still load the staged renderer and never modify game state or production assets.

### Rotation regression: backing canvas vs. responsive HUD

On the old build, rotating a paused 568×320 phone fixture to 320×568 settled the CSS canvas container at **320×487**, but kept the rendered backing canvas at **320×516** in both engines. The browser emitted a window resize before the portrait HUD changed height. The canvas dimension observer now listens to the canvas container as well, reusing the existing canvas re-centering and no-change guard. It does not modify the simulation, art, save data, or touch inputs.

The regression checks matching backing/CSS dimensions through landscape → portrait → landscape, centered tower with retained HP, preserved relative enemy/projectile coordinates and projectile lifetime, unchanged wave/balance, and a resumed projectile tick. Run at phone/tablet aspect ratios:
```sh
for engine in chromium webkit; do
  BROWSER_ENGINE=$engine TOUCH_VIEWPORT=568x320,1180x820 TOUCH_ROTATION=1 \
    node security-lab/touch-viewport-matrix.cjs /tmp/ls-qa-unique/web
done
```

### RT8 long dense-touch sweep (f5a1b49 offline delivery)

Run `node security-lab/dense-touch-qa.cjs /path/to/extracted/assets/web /path/to/proof` with `BROWSER_ENGINE=chromium` and then `BROWSER_ENGINE=webkit`. This validates the **extracted APK web payload**, including the run's exact engine/render SHA-256, without claiming a native WebView/device test. Two phone-sized viewports (568×320 and 844×390, DPR 2) enter live Cengiz wave 101 with 48 genuinely spawned/moving enemies and extra durability for the disposable test tower. A real Settings tap opens the pause, a touch toggles reduced motion, and rotating in portrait preserves all relative combat units and projectiles exactly to sub-pixel precision before closing Settings and resuming. Rotate back live and continue until at least 515 actual rendered frames contain 32 or more live enemies. A browser instrumentation shim identifies enemy WebP sources through matte-cache canvases. The checked timer must consume exactly the simulated time; visual pacing may neither change the simulation scale nor allow a step above 100 ms. Final reload verifies a newly signed wave save and the changed preference.

Rendered frame gaps in this instrumentation have extra browser overhead and omit pause boundaries and ≥250 ms gaps; use them only as diagnostic context, not as an FPS claim or a direct comparison to the old 32-enemy run. The stress fixture's artificially high tower health is not a balance test. Android/iPad hardware and native Android WebView remain separate checks.

| Engine / viewport | Painted frames with ≥32 live actors | Min. actors | Painted enemy WebPs | Diagnostic paint gap p95 |
| :--- | ---: | ---: | ---: | ---: |
| Chromium 568×320 | 525 | 48 | 30 | 25.1 ms |
| Chromium 844×390 | 524 | 48 | 26 | 27.3 ms |
| WebKit 568×320 | 518 | 48 | 28 | 45 ms |
| WebKit 844×390 | 517 | 48 | 29 | 55 ms |

All four cases passed. Shots peaked at 7–8, cooldown error was below 1 ns in simulation seconds, and no runtime crash, defeat, or external request occurred. WebKit frame gaps are still larger in this host fixture; no rendering patch or device-level performance improvement is claimed.
