# Archive Foundry (offline QA candidate)

- The Archive gains 28 items, for 60 total. This does not add 28 Sector Equipment items; that equipment remains a separate system.
- Existing IDs, names, rarity tiers, copy thresholds, stats and equipped records are retained. New IDs are `weapon_32`–`weapon_59`. Save entries remain device-local and owner-scoped. An older game build may not understand entries for new IDs, so do not downgrade a test installation with new items.
- Costs are unchanged: 100 Signal Crystals for one call, 900 for ten, a previously earned Pass crate for a free single call. Tier odds are unchanged. The larger per-tier pool means a specific item is less likely than before. No real-money spending is introduced.
- New items are alternatives, not a full new passive damage ladder. Range, fire rate and hull attachments only work on the fitted item; an attachment trades some fitted damage for utility. Three damage-focused designs have no attachment. Stat previews and battle use the same calculation.
- Archive filters show owned items and the main role, and a crate result always takes you to the exact item even if a different filter was selected.
- The existing main-release candidate is unchanged. The Foundry branch is an offline visual and balance check, not a store build or a production deployment.
