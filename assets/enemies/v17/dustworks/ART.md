# Dustworks / Kör Kum

Original generated raster assets commissioned in this revision, not extracted from
another game. Four alpha cutouts were packed to 160px WebP from one painted game
sprite sheet: copper scout, heavy cream shield carrier, blue-grey drone and ochre
sand drill. The default turret receiver is a separate generated alpha asset.
The build scripts don't require a generation service or the large input sheets.

Direction: warm worn sand, matte ceramics, silhouettes first, worn asymmetric
paint, no neon or baked ground shadow. Facing angle, targeting, behavior, collision
radius, hit response and saves remain controlled by the game. A local
`?enemyArt=baseline` reference uses the prior sprite/receiver treatment with
identical controls and gameplay. This query is not persisted.

Compare as the same scene at 568×320 and 844×390 on the staged offline build:
`node security-lab/endless-dustworks-art.cjs /path/to/staged/web /path/to/evidence`.
This is a fixed scene fixture using the actual Endless renderer, not a natural
wave or physical-device playthrough. The task is partial: the rest of the
enemies, other tower skins and bespoke movement animation are not replaced here.

The scout's separately painted second gait frame is used only after the actor
actually travels half its stride. It resets to the neutral frame when stopped,
misses large viewport shifts, and disables the extra frame in reduced motion.
No extra server dependencies or gameplay events.

Shield, drone and sand drill now each have two extra original painted frames:
travel and strike. The shield plants and braces, the drone changes its wing
configuration and exposes its weapon slot, and the drill opens its tracks and
extends the tool. Each 160px WebP was packed from an original generated reference-
matched sheet, preserving the body center and contact height. Strike frames read
the existing combat countdown (anticipation and short recoil); no mechanics or
enemy attack timings changed. Four regular designs have travel frames and three
have strike frames; other standard designs still use their painted single poses.

The Endless Armored Titan uses two registered raster poses (rest and raised
claw). The raised claw follows the existing boulder windup only and never
changes strike timing, damage, hitbox, rewards or progression. The character
and pose were aligned in a 192px transparent visual canvas. The boulder and
close-range tells use two distinct labels and shapes.
