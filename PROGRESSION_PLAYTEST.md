# Lost Signal progression pass

The official [Legend of Slime listing](https://apps.apple.com/us/app/legend-of-slime-idle-rpg/id1618701110) emphasizes collecting gear and companions alongside progress while away. The useful model to borrow is the payoff loop, not timed pressure or blocking ads: see a goal → earn something that solves it → recognize the upgrade → test it against the next encounter.

## This build
- Archive: 32 weapons total. Separate sector / station equipment catalogue: 24 items. These are different pools; the first number is what opens from Archive crates. Tier rates and prices stay the same; within a tier there are now four options instead of two. Already collected IDs stay intact.
- Compare damage per hit with current tower stats, and show the equipped attachment explicitly. The extra range, fire rate or tower HP applies only while fitted. Unequipping keeps the collection bonus. Crates do not auto-equip, merge, buy or spend additional resources.
- Kum Feneri: first sector unlocks long-range boss scans, third sector unlocks boss tactics, using existing sector records. This scout does not attack or share the combat pet slot. Combat companion recruitment still begins after the wave-40 boss.
- AFK Camp uses the existing capped offline supply system. It does not advance battle, queue automatic crate purchases, or add ads. Parts go to the station kit; players can return to the same wave.

## Next playtests
1. From a fresh save, get a first crate, equip it and play waves 1–10 without combat companions. Compare range / cadence / hull builds using identical rarity and starting gold. Track deaths at each wave, time to the first and second crate, and whether the wave-7 fog makes the range trade-off legible.
2. Replay two circles after sector 1: choose one upgrade after offline supplies, then resume. A reward should offer a usable decision, not turn the gameplay loop into collecting notifications.
3. Check that all items remain recognizable at phone width. Consider an identifiable craftable goal if a player does not roll an item that addresses the current wall. Keep availability visible and avoid making progress contingent on a purchase or being online at a fixed time.

### Fresh-save baseline for this pass

Six deterministic in-browser simulations of the first ten minutes, with two enemy seeds and three same-tier picks (damage-only, +6% hull or +6% range). They used a real first crate, the equipped item from that crate, earned combat gold for basic upgrades and the real second purchase. They did not seed waves, currency, pets or boss damage. A second crate became affordable on entering wave 7 after roughly 6–7 simulated minutes in all six runs. The builds reached waves 8–9 and had 12–15 defeats each, so the late part of the first sector still needs tuning. These are scripted guest runs, not player telemetry.

The range bug found in this pass: regular ranged enemies in Signal Fog used nominal tower range to choose where to stop. Some could fire forever just outside the tower's actual, shortened range. Ranged enemies now respect a return-fire distance in that fog, and the range circle uses the combat calculation. The −18% fog effect itself is unchanged. A separate regression ensures Endless does not progress while hidden; its absent time belongs to AFK supplies instead.

### Two-wave boss recovery and wave 6

- A boss defeat sends the tower exactly two waves back; it keeps upgrades, gold, gear and the furthest wave. The player can farm there and voluntarily resume. The two waves lead to the same solo boss. Another defeat in preparation restarts that preparation wave without a defeat payout. Legacy already-retreated saves retain their current position. Recovery resets the enemy quota to match the actual wave.
- Tested damage + range, damage + cadence and damage + hull with three random seeds each for ten simulated minutes, using earned gold, no companions, and no crate drops or cargo taps. In the exploratory pre-rematch-rule runs, 1/9 reached wave 7 with the old wave-6 opening and 4/9 with the gentler candidate. Timing before the boss varied across browser runs, so this is directional evidence, not player telemetry or proof of the exact win-rate effect.
- Keep the boss's health and damage intact. On a first Titan victory, heal to at least 70% before the next wave and leave a short window to upgrade. Wave 6 eases the opening pack for the first eight kills and has at most two frost spawns. No tuning to later sectors or prestige runs.
- For boss preparation only, enemy kills now pay 55% of regular gold, up from the ordinary 35% manual-farm rate. Crystal odds, boss rewards and normal combat payouts are unchanged. The preparation timer stays off completely; visiting the Workshop or opening an Archive crate does not advance either preparation wave.

### Enemy role audit
- Endless already has six base combat roles (standard, runner, teleporter, sentry, frost and tank) plus elite/boss behavior; its 21 named regular variants are primarily visual identities, not 21 new rule sets.
- Ranged standoff now respects the same effective range shown on the tower at every Endless wave, not only Signal Fog. Frost hits keep their damage but can no longer extend the ordinary slow indefinitely: a normal slow lasts at most 1.6 seconds, followed by a full second when incoming ordinary frost cannot reapply it. Ordinary frost clears on entering a solo boss, whose own frost remains unchanged. Story behavior is unchanged.
- Next candidate, not shipped: a rare repair unit after the core enemy roles are familiar. A clearly marked, one-use heal would add a priority target; delay adding it until the player can actually choose a counter and a group-composition test shows it doesn't make long stalls.

### v0.15 quality pass
- Nine authored SVG originals in `assets/station/workshop-visuals/source/` are exported as compact transparent WebP; none uses generated raster art. Three map to existing enemy roles, two to the outside edges of Kör Kum, and four to Archive/supply/AFK. The existing Gemini relay-and-canyon painting, confirmed against the original artwork, is reused as explicitly requested for the Pass only. The new weapon silhouettes are authored separately in StationArt.
- Seven equipment items gained bounded equipped-only utility choices. Short AFK time carries into the next eligible visit without adding loot caps or advancing waves. Plasma's percentage-health bonus is capped relative to its beam against reinforced bosses only. Hiperiyon's third/second volley, telegraphed Vector charge, and fewer same-role packs add encounter variety without stacking extra damage.
- In isolated test fixtures, waves 30, 40, 100, 205, 210, 500 and 2,000 spawned one finite boss, paid once and advanced correctly. These aren't uninterrupted human runs or claims that every possible build and wave is balanced.
- Renderer stress tests compare draw time, not physical Android FPS. Audio and reduced-motion changes do not pause the underlying simulation.

### v0.16 save and reward integrity
- An ordinary replay of the first Titan checkpoint does not increment station boss victory goals. The real boss does; sector gear remains once per sector. Ordinary wave rewards stay available.
- Prestige no longer carries over boss preparation, defeat counters, the previous wave's kill quota or combat status effects. A Time Jump start uses the correct target and the reset economy, while preserving record and existing collection.
- Reload corrects a stale quota from the saved wave index and retains legitimate in-wave kills. Tested the wave 210 → wave 208 preparation save, then a legitimate Time Jump reset from that save, in disposable offline touch sessions.
