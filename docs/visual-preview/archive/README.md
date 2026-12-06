# Eşya kataloğu — telefon ve tablet
Görüntüler Android QA için hazırlanan çevrimdışı web paketinin gerçek Arşiv ekranından, geçici test kaydıyla alındı. Fiziksel cihaz testi değildir.

| Görünüm | Kanıt |
|---|---|
| 390×780, önce | [4 tam kart ve iki sıra alt işlem](before-390.webp) |
| 390×780, sonra | [6 tam kart ve tek sıra alt işlem](after-390.webp) |
| 844×390, yatay | [Liste ve detay ayrı, üç tam kart](after-844.webp) |
| 360×760, takılı eşya ve kopyalar | [Seviye, stok, takılı durumu ve birleşebilir bilgisi](stock-360.webp) |

- Dar telefonda iki filtre yan yana; tekli/onlu sandık ve oranlar tek alt sırada. Toplu birleştirme mevcut işleviyle koleksiyonun sonunda, tekli Fuse eşya detayında. Seçmek harcamaz, takmaz veya birleştirmez. Yeni eşyada işlev ve değer, elde olanda seviye/kopya/takılı bilgisi görünür. Hazır göstergesi mevcut modelden gelir. Sekiz eski nadirlik kimliği ve ekonomi aynı.
- Bunlar nihai eşya çizimleri değil: 60 kaydın 15'i boyalı raster, 45'i eski çizimler. Kopya bilgisi mevcut modelin stok sayısıdır. Yeni seviye bazlı, manuel 10/8/6/4/2 Fuse bu turda uygulanmadı.
- Slime Idle videoları 0:49, 0:57, 1:08, 1:17 çevresindeki envanter örnekleriyle yeniden incelendi: seçilen/takılı ayrımı ve kısa bilgi hiyerarşisi. Görsel/varlık kopyalanmadı.

```sh
STAGE="$(mktemp -d)/web"
node android-qa/stage-web.cjs "$STAGE"
ARCHIVE_PREVIEW=/tmp/ls-archive node security-lab/archive-mobile-pane.browser.cjs "$STAGE"
BROWSER_ENGINE=webkit ARCHIVE_PREVIEW=/tmp/ls-archive-wk node security-lab/archive-mobile-pane.browser.cjs "$STAGE"
```

Test boyutları: 360×760, 390×780, 844×390 ve 1180×820. TR ana matris; 390×780 ve 844×390'da EN/DE/ES etiketler ve yatay taşma. Filtre, stok değişikliğiyle hazır işareti, kayıt değişmeden göz atma, küçük ekranda detay geri dönüşü, odak ve kaydırma doğrulanır.
