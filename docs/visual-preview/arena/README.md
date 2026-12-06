# Kör Kum · boyalı savaş alanı

- [Yatay 568×320 önce/sonra](568-before-after.webp). Üst eski zemin, alt oyunun gerçekten yüklediği kum ve metal.
- [Yatay 844×390, 40 düşman](844-forty.webp) ve [dikey 390×780, 40 düşman](390-forty.webp). Her ikisi aynı tarayıcı denetimi için durdurulmuş yapay yük denemesi, gerçek bir dalga süresi ölçümü değil.

Özgün `assets/station/arena/kor-kum-relay-apron.webp` (1279×720, 50.748 B) yalnız ilk bölgenin varsayılan Sonsuz Mod alanında görünür. Kamera ve isabet geometrisi değişmez. Açık merkez ve kenar yıkıntıları kule/düşman siluetini korur; dekoratif kılavuz çizgileri kaldırılır fakat gerçek menzil, mermi ve uyarılar korunur. Dikeyde merkezdeki güvenli alan kırpılır, yıkıntı kenarları daha az görünür. Sonraki bölgeler, özel temalar ve Story kendi önceki görünümünü korur.

Tek kaynak isteği, mevcut tek sınırlandırılmış canvas önbelleği; görsel yoksa eski arena işlevini sürdürür. En dar yatayda isteğe bağlı Günlük Akın kısayolu “Akın” olur; 44 px dokunma alanı ve tam erişilebilir adı korunur.

## Doğrulama
- Chromium + WebKit × 568×320, 844×390, 390×780, 1180×820: **8/8**. İlk açılışta gereksiz dosya yok, bir yükleme, tema/dalga döngüsünde yeniden istek yok, tuval opak, kule/menzil koordinatı değişmiyor, yükseltme gerçek dokunmayla açılıyor.
- Eksik görselde eski arena **4/4** Chromium. Mevcut dokunma **10/10** ve sis/telsiz kontrolleri **6/6** Chromium/WebKit; fiziksel Android veya iPad değildir.
- Donmuş 40 düşman sahnesinde, 45 adet çizim ve tek piksel okuma örneği: 844×390 Chromium p95 **7,6 ms**, WebKit **17 ms**. Bu saf tarayıcı/çizim ölçümü; cihaz kare hızı veya önceki sürüme göre hızlanma iddiası değildir.
- Yeniden üretmek için QA web'ini `node android-qa/stage-web.cjs /tmp/lost-signal-arena` ile paketleyin. Playwright ile `BROWSER_ENGINE=chromium node security-lab/opening-arena-browser.cjs /tmp/lost-signal-arena /tmp/arena-proof`; `webkit` de desteklenir. Eksik varlık dalı için `ARENA_DENY=1`.
