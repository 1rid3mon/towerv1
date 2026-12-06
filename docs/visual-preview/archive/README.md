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

## Eşya kararı
- [Takmadan önce mevcut donanımla karşılaştırma](detail-equip-390.webp) · [Takılı eşyayı çıkarmadan önce sonuç](detail-remove-390.webp).
- Vuruş ve destek istatistikleri gerçek oyun hesaplamasından gelir. Sadece takılı katkısı kalkar; sahiplik bonusu ve envanter aynı. Çıkar → tekrar tak sonrası aktif kimlik ve menzil test edildi. Eylemden sonra klavye odağı aynı kontrolü izler.
- Uçtan uca komut: `node security-lab/archive-item-detail-browser.cjs "$STAGE"` (aynı komut `BROWSER_ENGINE=webkit` ile çalışır). 568×320, 390×780, 1180×820. Android CI aynı provayı APK'nın içinden çıkan varlıklarla yürütür.

## Boyalı eşya güncellemesi
- Üç Uçlu Darbe, gerçek eşya ekranı: [önce](paint-before-390.webp) · [sonra](paint-after-390.webp).
- [844×390 gerçek Arşiv, yeni ikonlardan örnekler](painted-catalogue-844.webp). Görüntü geçici profilin mevcut Arşiv filtresinden. Açıklama: 25/60 boyalı; kalan 35 eski. Bu turda hasar odaklı beş eksik ikon ile beş savunma ikonu eklendi.
- İki aday küçük ölçekte benzer kontur verdiği için elendi. 60 eşyanın gerçek tarayıcı varlıkları 32px'de, aynı eşiklerle kontrol edildi (Chromium/WebKit 6/6). Yeni rastgele ödül yok; aynı 60 eşya, fiyat, kayıt ve nadirlik kaldı.
- Aynı ekranı yeniden almak için: `node docs/visual-preview/archive/painted-evidence.cjs "$STAGE" /tmp/ls-archive-paint`.

### İkinci boyalı tur: savunma, menzil ve hız
- Son Frekans, aynı gerçek eşya ekranında [önce](frequency-before-390.webp) · [sonra](frequency-after-390.webp). Ham beyaz seramik ve kırık kablonun silueti küçük ölçekte de korunuyor.
- [844×390 gerçek Arşiv](range-defense-speed-844.webp). Rezonans Yayı sol detayda; Kısa Mekik, Kireç Plakası ve Çift Mercek sağ listede.
- 17 ek özgün bitmap: 6 savunma, 5 menzil, 6 hız. Toplam 42/60; eksikler 1 savunma, 8 menzil, 9 hız. Önceki çizimler yerinde, tam katalog revizyonu henüz bitmedi. Tüm kimlikler, kayıtlar, ekonomi ve nadirlikler aynı.
- Bu kadrajı yeniden almak için `ARCHIVE_ART_IDS=6,7,9,12,14,15,21,23,24,25,26,29,30,36,37,46,55 ARCHIVE_ART_DETAIL=15 node docs/visual-preview/archive/painted-evidence.cjs "$STAGE" /tmp/ls-archive-wave2`. Aynı test profili önce/sonra kullanılır.

### Koleksiyonun tamamı boyalı
- Son 18 ikonla 60/60 ekipman normal oyun yolunda özgün raster yükler. 8 hasar, 18 savunma, 17 menzil, 17 hız. Her eşyanın görüntüsü farklı; yalnızca rengi çevrilmiş kopya yok. Diğer arşiv kategorileri veya yeni sandık animasyonu bu değişikliğe dahil değil.
- [Nova Çiçeği, önce](nova-before-390.webp) · [sonra](nova-after-390.webp) · [844×390 normal yatay arayüz](all-painted-catalogue-844.webp). Aynı test profili, fiziksel cihaz değil.
- Görsel doğrulama 32px'de tüm 60 eşyayı aynı opaklık/açıklık ve eşleştirilmiş kontur eşiğinde ölçer; raster dosyaları 192×192 saydam WebP. 52 numaranın kutu benzeri ilk taslağı reddedildi ve kancalı farklı siluet kullanıldı.

### Dar yatayda filtre yazısının tamamı

[568×320 WebKit önce/sonra](compact-filters-before-after.webp). “Tümü · 60”
ve “Nadirlik: Tümü” artık kesilmiyor. İşletim sisteminin yerel seçim kutusu
korunur; genişlik ve ok ayrı düzenlenir. Dört dilde aynı ekran boyutunda test
edildi; bu fiziksel iPad denemesi değildir.
