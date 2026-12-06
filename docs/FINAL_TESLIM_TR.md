# Lost Signal — teslim ve devralma kontrolü

Bu paket GitHub taslağı #162 içindir; canlı sitede aynı kaynak yoktur.
Web sürümü ilk hedef. QA Android APK çevrimdışı, ayrı kayıt alanı ve imzaya sahip.
İmzasız QA AAB biçim doğrulamasıdır, mağazaya yükleme paketi değildir.

| İstenen teslim | Kanıt / sınır |
|---|---|
| 1. Oynanabilir sürüm | Kaynak SHA'ya bağlı çevrimdışı web ZIP ve Android QA APK. Android'de fiziksel kurulum yapılmadı. |
| 2. Ana menü önce/sonra | docs/visual-preview/arrival/menu-568-before-after.webp |
| 3. Savaş önce/sonra | docs/visual-preview/arena/568-before-after.webp; yeni boss kaydı ayrı. |
| 4. Envanter önce/sonra | docs/visual-preview/archive/README.md ve compact-filters-before-after.webp |
| 5. Fuse videosu | Ortak ve efsanevi birleştirme, sentetik kayıtla gerçek arayüz. |
| 6. Tekli ve 10’lu Sandık | Sessiz Chromium kaydı; açma ve ödüller oyun akışından. |
| 7. Relik koleksiyon/geliştirme | Sessiz Chromium kaydı; haklar önceden hazırlanmış yerel kayıtla sunuluyor. |
| 8. Zindan baştan sona | Kör Röle ertelendi. Eski prototip kabul videosu yerine geçmez. |
| 9. Boss oynanışı | 55,93 sn, Dalga 19→20→21 doğal gerçek zaman, başlangıcı QA yükseltilmiş misafir kayıt. Ödül sayaçları artıyor; ayrı tam ekran ödül kartı yok. |
| 10. Sezon | Daha önce teslim edilen önizleme; gerçek satışı veya sezon saatini başlatmaz. |
| 11. Mağaza/reklam | Önizleme var; 65 sunucu yerel senaryosu. Gerçek AdMob/Play akışı yok. |
| 12. FPS | security-lab/fps-playtest.md. Chromium/WebKit başsız; fiziksel FPS değil. |
| 13. Kayıt güvenliği | docs/REVISION_TRACKER_TR.tsv, PROJECT_HANDOVER.md, FIREBASE_STAGING_RUNBOOK.md. Yerel emülatör yalnız sentetik hesaplar. |
| 14–15. Tam ve açık işler | 96 satırın tamamı docs/REVISION_TRACKER_TR.tsv içinde. Kör Röle ayrı filtrelenir. |
| 16. Kaynak, commit ve PR | Dal dot/lost-signal-24h, PR #162. Kullandığın ZIP'teki BASLAT-TR.txt ve final mesajındaki SHA'yı karşılaştır. |
| 17. Yayın engelleri | Gerçek Android/iPad testi, Firebase staging, gerçek AdMob/Billing testleri, geçerli yayın kurgusu, onay. |

## Hiç doğrulanmış gibi sunulmaması gerekenler
- **Fiziksel cihaz:** Yatay Chromium/WebKit telefon/tablet ölçüleri kabul testidir, cihaz testi değil.
- **WebKit akıcılığı:** Yoğun savaşta dalgalanma var. Çizim devre dışıyken daha stabil ancak tek bir optimize edilecek işlev saptanmadı.
- **Satın alma:** İzinli ürün/teklif ve doğrulanmış hesapla eşleşme, tekrar ve iade reddi yerelde çalışıyor. Gerçek satın alma, doğrulanmış kalıcı depo, iptal bildirimi ve iade sonrası hak iptali açık. Ham token loglanmamalı.
- **Reklam:** ECDSA sağlayıcı bildirimi biçimi yerelde doğrulandı, gerçek anahtar yenileme, test reklamı, uygulama UI/etkinleştirme ve kalıcı işlem açık. Reklam ağında hiçbir işlem açılmadı.
- **Yayın:** Yetkili hesaplar ve sana ait ayrı imza/uygulama kimliği gerekli. Gerçek reklam, ödeme ve yayın için ayrıca onay gerekir.
- **Operasyon saati:** Planlanan alarm/tur sayısı ile doğrulanmış çalışmayı karıştırma. Ölçülmemiş aktif süre yazma.

## İlk paket prototipi için teknik kanıt (55d6cd5)
- QA APK: SDK 36, QA kimliği `dev.lostsignal.towerv1.qa`, v2/v3 geçerli;
  AAB imzasız ve yalnız ayrı QA kimliği, `bundletool validate` başarılı.
  İkisinde İnternet izni veya ticari sunucu doğrulayıcıları yok.
- APK'dan çıkan web varlıkları ayrı ZIP'te localhost'ta Arşiv ve Sonsuz
  Mod ile açıldı; JS/ağ hatası yok. Ticari özellikler bağlı değil.
- 521 yerel Node testi (Firestore emülatör kuralları dahil), ayrı iki
  Auth testi, 65 yerel sağlayıcı/ödül testi geçti. Firebase CLI test alt
  süreçleri başarılı kapandı; emülatör kapatma sonrası genel uyarı verdi.
- Kanıt kaydını yeniden oluşturma: `security-lab/record-endless-preview.cjs`
  başsız Chromium ile sahici oyun döngüsünü yerel test başlangıcından alır.
  Ölçüm ve çizim karşılaştırmaları için `security-lab/fps-playtest.md`.

## Bir sonraki fiziksel QA turu
1. Gerçek Android telefon ve iPad'de aynı 5 dakikalık misafir turu: ana menü → Sonsuz Mod → bir yükseltme → Arşiv → sandık → geri → boss.
2. APK üzerinde ayrı QA verisi kullan; eski QA kaydını korumak için yeni sürümü
   üstüne kurma provasından önce yedeğini al. Tarayıcı kaydı bu APK'ya taşınmaz.
3. Yoğun savaşta bir dakika aynı temada, 30+ aktörle oynat. Cihaz, OS,
   sahne/tema ve ısınma süresiyle birlikte frame-time p95 ve takılmaları kaydet;
   p95 tek başına ortalama FPS değildir. Sürüm değişimlerini aynı cihazda karşılaştır.
4. Başarısız adımı yeniden üret, rastgele yeni üretim ayarı ekleme. Güncel
   [iş tablosu](REVISION_TRACKER_TR.tsv) ve [devir kılavuzu](../PROJECT_HANDOVER.md)
   fiziksel kabul ve ticari servis açılmadan önce güncellenir.

## Eş içerikli paketin çevrimdışı prova sonucu
- `bb008e6` oyun kaynaklarından üretilen web ZIP, imzalı QA APK ve imzasız QA
  AAB'de **461 web dosyası bayt düzeyinde aynı**. `android-qa/compare-offline-bundles.py`
  karşılaştırmayı tekrarlar. QA imzası ve sunucu tarafı ticari kod paketlerde yok.
- ZIP gerçekten açılıp loopback HTTP sunucusunda çalıştırıldı. Chromium ve
  WebKit'te 568×320 yeni misafir yolculuğu 8/8: yükseltme ve tek sandık,
  oyuncunun eşyayı takması, Dalga 1'in doğal bitmesi ve +3 ödül, yeniden
  açılışta kaydın korunması. Dört boyutta toplam sekiz düzen denemesi.
  Dış istek ve JavaScript hatası gözlenmedi. Fiziksel cihaz testi değil.
- Ticari alan çekirdekleri oyun varlıklarına dahil edilmedi: yerelde 80
  test (60 satın alma/iade, 20 reklam/aktivasyon), geliştirme paketi 555
  Node testi. Google Play/AdMob bağlanmadı. [Gizlilik/Veri Güvenliği
  taslağı](PLAY_GIZLILIK_TASLAGI_TR.md) sadece çevrimdışı aday için.

### Döndürme düzeltmesi
- Tarayıcıda yataydan dikeye dönüşte 320×487 arayüz alanına sığması gereken
  savaş tuvali 320×516 kalabiliyordu. Kapsayıcı yeniden boyutlandığında
  tuval şimdi tekrar ölçülüyor; mevcut yeniden merkezleme ve koruma
  devrede. Önceki paket yerine düzeltmeyi içeren güncel kaynak etiketli
  paketi kullanın. Tarayıcı testi fiziksel cihaz kabulü değildir.

### Mağaza ve cihaz kabulü ekleri
- [Türkçe/İngilizce mağaza metni ve çekim planı](PLAY_MAGAZA_TASLAGI_TR_EN.md).
  İki dilde toplam sekiz 1920×1080 gerçek oyun karesi ayrı taslak pakette.
  İngilizce Arşiv'de gezinme, cüzdan ve sandık olasılığı etiketleri düzeltildi.
  Eşya adları özgün; oyunun tamamını çeviri kabulü yapılmış saymayın.
- [Fiziksel cihaz kabul kartı](CIHAZ_KABUL_KARTI_TR.md) Android/iPad üzerinde
  doğrulanacak sekiz kısa adımı listeler. Gerçek cihaz test sonucu bekliyor.

### Arka plandan dönüş
- Tarayıcı bir sayfayı geri dönüş için bellekte tuttuğunda, önceki sürüm
  sayfanın kendi oyun kilidini kaybedip dönüşte yanlışlıkla başka sekme
  uyarısı gösterebiliyordu. Aynı kayıt güvenliyse kilit ve zamanlayıcılar
  yeniden alınıyor; başka sekme yeni kayıt yaptıysa eski sekme yazmadan
  yenileme istiyor. Savaş kapalı kalınan süreyi sonradan bir anda oynatmıyor.
- Chromium/WebKit iki telefon ölçüsünde kontrollü sayfa yaşam döngüsü
  olayları ve gerçek iki tarayıcı sekmesiyle 4/4; Ayarlar/AFK 6/6. Bu
  bir Android/iPad fiziksel arka plan testi değildir.

### Android iş akışında bulunan kule önizleme düzeltmesi
- Önceki GitHub Android çalıştırması, 38 kule görünümünden birinin küçük
  önizleme kenarına taşması nedeniyle kırmızıydı. Önizlemeler artık yalnızca
  boyut sınırına göre ölçekleniyor; savaş alanındaki kule ölçeği ve oyun
  mantığı değişmedi. İki boyalı kulenin parlaklığı mat tona dengelendi.
- Aynı test, beklentileri gevşetilmeden Chromium ve WebKit'te üçer boyutta
  6/6 geçti. Son düzeltmenin yeni GitHub çalıştırması ayrı doğrulanmalıdır.
