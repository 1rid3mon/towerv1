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
