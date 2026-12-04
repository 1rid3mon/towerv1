# Archive Foundry (offline QA candidate)

- The Archive gains 28 items, for 60 total. This does not add 28 Sector Equipment items; that equipment remains a separate system.
- Existing IDs, names, rarity tiers, copy thresholds, stats and equipped records are retained. New IDs are `weapon_32`–`weapon_59`. Save entries remain device-local and owner-scoped. An older game build may not understand entries for new IDs, so do not downgrade a test installation with new items.
- Costs are unchanged: 100 Signal Crystals for one call, 900 for ten, a previously earned Pass crate for a free single call. Tier odds are unchanged. The larger per-tier pool means a specific item is less likely than before. No real-money spending is introduced.
- New items are alternatives, not a full new passive damage ladder. Range, fire rate and hull attachments only work on the fitted item; an attachment trades some fitted damage for utility. Three damage-focused designs have no attachment. Stat previews and battle use the same calculation.
- Archive filters show owned items and the main role, and a crate result always takes you to the exact item even if a different filter was selected.
- The existing main-release candidate is unchanged. The Foundry branch is an offline visual and balance check, not a store build or a production deployment.

## First-session check (v0.20)

A disposable v0.19 guest session started with 25 war gold and 150 Signal
Crystals. A real touch purchased Damage for 18, and the first paid-in-game
crate cost 100 Signal Crystals and did not auto-equip. Using only the visible
upgrade and speed controls, the run defeated the first Titan and reached
wave 6. It was a scripted player-style smoke test at 3× after the first crate,
not a 15-minute human retention test and not a physical phone benchmark.

The crate was affordable from the start, but the rail gave no clue and the
primary button said “Çağır.” An in-place hint now appears on the current
Archive entrance when the first crate is actually affordable; it goes away
once equipment is owned. The primary action names the crate, and the result
describes the direct Equip button when it is available. There is no free
extra crate, auto-purchase, tutorial overlay, or change to the combat curve.

## Post-release polish (preview only)

- The Archive still contains 60 parts: 8 fitted-damage, 17 range, 17 fire-rate
  and 18 hull parts. Inspected all 60 in the running Archive and compared the
  32 px grayscale silhouettes and surface contrast. Kurşun Göz and Halka
  Dengeci were repainted as different worn-metal parts rather than two more
  hollow rings. The small raster art ships with the game; neither adds an
  external request. Names, IDs, rates, stats and existing saves are unchanged.
- A narrow portrait phone opens the part list, not the first part's detail.
  Tap a part to inspect it; **Back to equipment** restores the list position and
  focus. Landscape and tablet keep the two-pane layout. A crate can still jump
  directly to its exact result. Equipped status is a word, not a color alone.
- The battle wave readout keeps its numerical progress and separate boss cue.
  The ordinary progress meter uses the same muted pigment in both layouts.
