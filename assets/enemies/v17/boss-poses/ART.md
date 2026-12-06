# Endless boss pose production

These four alpha WebP files are original, style-matched Lost Signal game sprites. The source image-generation reference was the repository's existing Lost Signal Hiperiyon and Kryos base art, not assets from a third-party game. Each hand-aligned 256×256 tile retains transparency and matched top-down/downward orientation.

* Hiperiyon: antenna and armor identity retained; crouched, braced charge opens the copper feed, while the recoil silhouette splays the leg actuators.
* Kryos: slate and mineral identity retained; the charge opens the outer fins and the release folds them inward to expose the bright mineral core.

The body pose follows the live Endless telegraph and actual shot, never deciding what attacks spawn or when. It occupies the original sprite transform; no aim, hitbox, damage, economy or save changes. The sprites return to the original body after the short release. Titan's existing boulder charge frame is unchanged.

The continuation adds distinct entry, hit and wreck renders for Hiperiyon and Kryos, and authored entry, charge, discharge, hit, and wreck coverage for Titan, the Red Vector (Phantom), and Leviathan. Titan keeps the published Dustworks windup. The Red Vector bends a different limb on attack than when staggered; Leviathan changes the alignment of its shell and tentacles. The source references were the five in-repository silhouettes. Sprite-sheet cells were checked separately, fitted within a transparent 256px square, and exported to WebP. The art lanes are loaded on the boss approach; the main asset cache is unaffected by the dedicated pose budget.
