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

## Season ambient

The optional Northern Lights ambient is an original, hand-specified Web Audio
patch (three defined tones and one slow amplitude modulator), not a model output.
No external soundtrack is downloaded or redistributed. Music is independent of
battle, radio and console cues. Tab hide, page departure and AFK screen standby
stop and release its audio context; playback only restarts on an explicit click.
A short fade softens the start. The 22 recorded cue mixes above were retained.
