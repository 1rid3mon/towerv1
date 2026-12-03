# Lost Signal season pass

## Calendar and release gate

- The Pass in the offline QA bundle is explicitly **unpublished**. Both UTC timestamps, `releaseAt` and `secondReleaseAt` in `data/meta-config.js`, are unset. “Sezon 1” shows an undated preview and allows players to build and claim preview XP. Launching Season 1 keeps that XP and does not replay prior rewards.
- When explicitly published, Season 1 runs 200 complete UTC days from its release timestamp. A published season shows its end date and days remaining; “Son günler” appears only during its last seven days. Season 2 runs 90 days, may open later rather than immediately, and has separate content and access. Later seasons are expected to run 90 days, but require new curated catalogs and explicit published start dates. This build does not cycle previous cosmetics or manufacture a Season 3.
- Between published seasons the Pass earns no XP. At closure the existing account-scoped transaction banks unclaimed earned rewards once; overflow stays in the account's Pass carry until space becomes available. Only the closed season's XP, claim watermarks and Premium entitlement reset. Owned cosmetics, selected looks, upgrades, equipment, gold, wave records, earned crates and active boosts persist. A local clock moved backwards after closure cannot reopen the closed track. Offline QA has no authoritative time or payments. Before a production store launch, configure the calendar deliberately and verify entitlements and trusted time on the server; this change neither publishes dates nor changes Firebase.
- Existing active 30-day entries keep XP, watermarks and existing Premium in the Season 1 preview. Earned unclaimed prior rewards and cosmetics are retained. v1/v2 conversions use the original parts rates; new Free milestones below a migrated watermark are stocked exactly once.

## Progress and rewards

- Each season has 100 tiers at 18 XP per tier. Real completed Endless waves award 10 XP during an open track. Neither an advertisement nor payment is required for the Free track.
- Free has exactly 33 reward tiers, with a cosmetic at 30. Full Free track: 121 parts, 155 crystals, five crates and three five-minute 2× gold boosts. Premium rewards every tier and has 166 parts, 225 crystals, four crates and three boosts, plus three matching cosmetic sets at 30, 60 and 100. Cosmetics can be equipped separately or together and do not alter stats.
- Season 1: Bakır Röle (Free), Kül Hattı, Ayaz İstasyonu and Yitik Ufuk. Season 2: Seramik Röle (Free), Tuz Havzası, Kör Yarık and Kırık Meridyen, with new hand-authored Canvas paint and shapes.
- Parts upgrade already-owned Sector Equipment. Crates use the Archive equipment pool and do not cost crystals. Activating a boost in battle doubles Endless enemy bounties and Wave Bonus upgrade payout for five minutes without stacking; this timer persists across reloads. Story, crystal awards and other gold sources are unchanged.
- No checkout, spending or ad options were added.
