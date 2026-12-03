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
