# Hangar ve görev panosu
Gerçek oyun ekranlarından, çevrimdışı Android QA web içeriğiyle ve geçici profilde alındı. Fiziksel cihaz değildir.

| Ekran | Önce | Sonra |
|---|---|---|
| Kule hangarı, 390×780 | [önce](hangar-before-390.webp) | [sonra](hangar-after-390.webp) |
| Haftalık görev, 568×320 | [önce](missions-before-568.webp) | [sonra](missions-after-568.webp) |
| Takılı yoldaş görünümü, 390×780 | — | [sonra](companion-390.webp) |

- Takılı görünüm ilk sıraya taşınır. Diğer sahip oldukların ve keşfedilecekler ayrı; kilitli Pass görünümü satın alma/takma butonu gibi davranmaz. Inline görünüm notu artık eski yüzen kutuyu açmaz. Yoldaş durumu, savaş gücü, kristal ve sahiplik koşulları ayrı kaldı. Var olan görsel varlıklar yeniden çizilmedi.
- Görev panosunda seçili dönem için gerçekten alınabilir ödül sayısı, alınmış sayısından ayrıldı. Her grupta alınabilirler önde, alınanlar sonda. Günlük altın/kristal ve haftalık XP bir kez alınıp yeniden başlatınca korunur.
- Başarımlar ana menüde **Diğer bölümler → Başarımlar**. Mevcut 37 başarım/6 kategori, odak, gerçek sayaçlar ve dört dil doğrulandı; yeni başarım veya ödül eklenmedi.
- Yerel: 6/6 Hangar ve gerçek yoldaş görünümü seçimi, 8/8 görev ve 8/8 başarım (Chromium/WebKit); 3/3 mevcut 38 kule silueti (Chromium). İlgili test dosyaları: station-paper-browser.cjs, daily-operations-browser.cjs, achievement-categories-browser.cjs, matte-towers-offline-browser.cjs.
