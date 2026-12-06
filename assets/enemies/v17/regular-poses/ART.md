# Regular enemy pose extension

Eleven original, reference-matched raster frames, generated as two isolated pose
sheets from the game's existing neutral artwork, then packed as transparent
160×160 WebP. The nearby existing illustrations are reference inputs, not
third-party sprites. No runtime generator or original sheet is required.

- Scout: jaw barrels open for its existing strike; retain its existing gait frame.
- Circuit: asymmetric planted forelegs; one claw opens on attack.
- Raider: a drawn staggered gait and two forward scythes on attack.
- Amber: armored petals separate in travel and clasp in its strike stance.
- Scorpion: one sickle rises in travel; both extend in attack.
- Cactus: alternating leg placement, then a low attack with claws forward.

The pose context reads only distance traveled and real attack countdown; no
movement, damage, targeting, drop or save changes. Each alternate frame keeps the
same matte outline treatment as its neutral bitmap to avoid a silhouette flash.
Baseline and reduced-motion views keep their respective normal art.

The standard enemy set currently has 21 distinct painted bodies; nine use both
authored move and strike alternates. The remaining twelve have single authored
body poses and procedural presentation, not full authored animation coverage.

Run the touch-size staged renderer verification at 568×320 and 844×390:
`node security-lab/enemy-dustworks-motion-browser.cjs /path/to/staged/web /path/to/evidence`.
The fixture drives known movement distance and attack timer values in the actual
renderer; it is not recorded natural gameplay or physical-device evidence.

### Sonsuz Mod kadrosunun tamamlanması
Redrunner, Ice, Glacier, Snowghost; Violet, Prism, Void, Nebula;
Pulse, Bubble, Butterfly ve Candy için hareket ve saldırı pozları da eklendi.
Yeni çizimler yalnız bu projenin mevcut gövdelerine referansla üretildi:
konum ve boya tonu korundu, ayrı eklem/kanat/zırh konumu çizildi.
160×160 saydam WebP; her çift küçük savaş boyutunda kontrol edildi.
[Geç stüdyo grubu](LATE-STUDIO-POSES.md) için özel poz notları ayrı.
