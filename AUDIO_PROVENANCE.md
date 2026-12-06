# Lost Signal: Foley sources

The effects in `command-sounds.js` are edits of physical metal recordings, not
model-generated audio or oscillator tones.

**Author:** Black Lodge Games, LLC. **Work:** [27 Metal Audio Samples (SFX)](https://opengameart.org/content/27-metal-audio-samples-sfx).
**License:** [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
The author’s page describes recording pieces of metal being bent, struck and
wobbled; the ZIP contains the author's waiver. Source archive SHA-256:
`479e85403898c2ff2d1e2d6a130b8cfb4ae00fbd8cbcaf440917450f996f5232`.

| Internal clip | Original WAV (all end in `_44k_32bit_stereo.wav`) | Excerpt |
| --- | --- | ---: |
| snap | dull_metal_collision_09 | 0.012–0.080 s |
| hit | dull_metal_collision_03 | 0.018–0.132 s |
| plate | dull_metal_collision_01 | 0.027–0.187 s |
| hull | dull_metal_collision_07 | 0.014–0.284 s |
| drag | metal_grit_01 | 0.064–0.339 s |
| latch | rapid_clangs_01 | 0.141–0.286 s |
| rumble | wobble_09 | 0.035–0.370 s |

Edited to mono, high/low-pass filtered, faded and resampled to 16 kHz.
The clips are companded and embedded locally to avoid extra requests or a
first-play network/decode delay. Timing, playback rate, and level differ by
cue. The unedited source archive is not redistributed with the game.

The `forge` confirmation mixes the same recorded `drag`, `latch` and `plate` excerpts at separate timings (0, 0.119 and 0.176 s); separate 290 ms cue, routed through the opt-in console mixer. No synth layer, network request, or replay on animation skip.

## Endless Titan, 6 December 2026

The CC0 label and the author's description of those physical recordings were
rechecked on the source page. The two new cues reuse the existing embedded
samples; no additional pack, oscillator layer or music is added.

| Cue | Excerpts (onset in seconds × playback rate) | Max dry output |
| --- | --- | ---: |
| Titan rock windup | drag at 0 × 1.11, latch at .126 × 1.37 | .110 |
| Titan rock impact | hull at 0 × 1.16, plate at .023 × 1.37, hit at .092 × 1.32 | .193 |

The windup is emitted once on entry to the attack state, not on each frame.
A landed rock uses the heavy cue instead of the generic tower hit, including
when a shield absorbs it. Neither cue is necessary for play: the visual tell
and caption remain. Playback respects the battle mute, needs a gesture, and
makes temporary space in the mix without affecting gameplay timing.

## Endless material feedback

Armored impacts use the recorded `hit` and `plate` excerpts; guard impacts
use `plate` and `latch`. Their dry peaks are 0.106 and 0.128, respectively.
They share the existing combat mute, gesture requirement and voice ceiling.
The guarded cue is reserved for real mitigation or shield absorption; the
Titan rock and critical cues keep their own priority and are never layered
with the guarded cue at the same hit.

Normal takedowns use one short 118 ms debris/metal-release cue from
`drag` and `snap`, peak .074. It replaces the otherwise stacked lethal
impact on ordinary enemies, shares the combat mute and never plays on a
boss defeat. Identical source archive and CC0 license above.

### Mix headroom

Battle warnings and rewards briefly lower already-playing ordinary textures
to 0.24 of their own level (about −12.4 dB), then restore them within 210 ms.
The boss cue is not lowered by that ramp. Console and radio remain independent.
Tests verify the Web Audio gain automation and the dry material peaks, not
perceived volume on a physical phone. The mix adds no recording or synth layer.
