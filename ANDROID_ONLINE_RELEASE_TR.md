# Lost Signal: Android yayın ve gelir planı

**Durum:** Çevrimdışı QA paketi, Google Play üretim uygulaması değildir. Buradaki fiyatlar mağazaya girilecek Türkiye liste fiyatlarıdır; satış, reklam, sezon başlangıcı ve sıralama yayını bu dosyayla etkinleşmez.

## Oyuncu verisi ve hile sınırı

| Veri | Bugünkü davranış | Android yayını için hedef |
|---|---|---|
| Hikâye ve kişisel Sonsuz Mod | Misafir ve Android QA: cihazda. Giriş yapılmış web: hesap yedeği. | Yerelde anında devam; isteğe bağlı Google girişiyle Firebase yedeği. Cihazlar çakışırsa daha yeni veri sessizce ezilmez. |
| Arşiv, İstasyon, Sezon XP ve ilgili para birimleri | Giriş yapılmış web dahil cihazda. | Yerel kopya + hesaba bağlı sürümlü bulut yedeği. Eski kayıt ithali satın alma kanıtı veya sıralama sonucu değildir. |
| Premium, banner kaldırma, reklamdan gelen hesap ödülü | Gerçek ödeme/reklam yok. | Sunucu doğrulamasıyla yazılan hesap kaydı yetkili; uygulama yalnız okur. Cihaz önbelleği çevrimdışı gösterim içindir, yeni hak oluşturamaz. |
| Küresel sıralama | Web’de oyuncu kaynaklı değerler, rekabet için güvenilir değil. | Doğrulanmış, ayrı meydan okuma sıralaması; çevrimdışı ilerleme veya geçici reklam/Pass avantajı skora girmez. |

Cihaz verisi uygulamanın özel alanında kalır. Yerel bütünlük kontrolleri bozulmayı ve yanlış birleştirmeleri yakalamak içindir, tek başına hile önleme değildir. Firebase Auth kimin işlem yaptığını, [App Check / Play Integrity](https://firebase.google.com/docs/app-check/android/play-integrity-provider) isteğin geçerli uygulamadan geldiğini doğrulamaya yardımcı olur; ikisi de tek başına skor, para veya satın alma ispatı değildir. Paylaşılan veri yazma yetkisi yalnız sunucuda olmalı. Mevcut web hesap ve kayıt yolu güvenli geçiş tamamlanmadan kapatılmamalı.

## Sezon, ürünler ve reklam

- **Premium Pass Sezon 1: 69,99 TL**, tek seferlik Google Play ürünü. Oyun fiyatı Google Play’den alır; fiyat veya para birimini kodda dayatmaz. 100 kademe, Free’de 33 ödül; Premium’un asıl ayırt edicisi 30/60/100’deki temalı kozmetik set. Elde edilen görünümler kalır, sonraki sezon yalnız Pass ilerlemesi ve yeni sezona ait Premium erişimi yeniden başlar. Ücretli yol veya reklam ücretsiz oyunu mecburen yavaşlatmaz.
- **Alt bannerı kaldır: 29,99 TL**, tek seferlik, hesaptan geri yüklenebilir kalıcı hak. Yalnız alt bannerı kaldırır. İsteğe bağlı ödüllü reklamları kaldırmaz; satın alma metni bunu açıkça söyler. Otomatik yenileme yok.
- İlk sezonun kaynak kodunda 200 günlük yayın politikası var; henüz yayın tarihi yok. Sonraki yayınlanan sezonların hedef süresi 90 gün. Sunucu UTC saatine göre açılış/kapanış yapılır; bitiş tarihi belirli değilse yapay geri sayım gösterilmez. Mağaza satışına sezon içeriği, kapanış ve ödül saklama akışı teyit edilmeden başlanmaz.
- Hazırlık dalındaki sunucu takvimi (`release-backend/season-calendar.cjs`) yayın tarihleri yoksa satışa izin vermez. Üretim takvimine henüz bağlı değildir. Bu kontrol yeni alışverişi açmak içindir; daha önce verilmiş satın alma haklarının geri yüklenmesini engellemez.
- **Banner:** Yalnız yeterli yüksekliği olan sakin menüde, alt güvenli alan içinde ve düğmelerden ayrılmış kendi şeridinde. Savaş, boss, hızlı etkileşim, ayar, ödeme veya klavye açıkken yok. Reklam görüntülenemiyorsa alan kapanır. İlk deneme Google test reklamlarıyla; [yerleşim rehberi](https://support.google.com/admob/answer/6128877?hl=en).
- **Ödüllü reklam:** Oyuncu açıkça seçerse 30 saniye aktif savaş süresince 2× saldırı hızı. Duraklatma/menüde süre işlemez; reklam görüntüleyememe ya da iptal sonucunda normal oyun sürer. Ödül her doğrulanmış işlem için bir kez verilir; [AdMob sunucu doğrulaması](https://developers.google.com/admob/android/ssv). Skora dahil edilmez ve boss rövanşını kendiliğinden başlatmaz.
- Aylık ilk satış senaryosu: 20 Pass + 10 banner kaldırma = 1.699,70 TL brüt. Bu hedef tahmindir; mağaza kesintisi, vergi, iade ve masraf sonrasında elde kalan tutar Play Console’da doğrulanır. Reklam geliri varsayıma katılmaz; canlı gösterim ve gerçekleşen eCPM ile ayrı izlenir.

## Açılış kapıları (sırayla)

1. **Paket ve hesap:** Üretim paket kimliği ve Play imza sertifikası kesinleşsin. Aynı kimlikle Firebase test uygulamasını bağla; kapalı testte gerçek Google girişi, oturum değiştirme, aynı hesabı iki cihazda açma ve yayın imzalı sürüm yükseltmesini doğrula. Misafir kaydını aktarırken tek seferlik ithal ve geri dönüş yedeği kullan. Kullanıcı silme isteği ve saklama politikası üretimden önce sınansın.
2. **Bulut kayıtları:** Sürüm ve çakışma kuralları ile cihazlar arası hikâye/Sonsuz/Arşiv geçişi. Ücretli haklar ve reklam işlemleri ayrı, sunucu yazımlı kayıtlar. Yerel JSON'u güvenilir bakiye olarak içe alma. Firebase kuralları önce emülatör ve ayrı test projesinde; geri dönüş planı olmadan canlıya çıkma.
3. **Play Billing:** Paket, ürün ve hesap bağını sunucuda [Play Billing üzerinden doğrula](https://developer.android.com/google/play/billing/security). Bekleyen ödeme hak vermesin. Başarı, satın alma geri yükleme, yinelenen istek, iade ve ağ kopması test edilsin. Acknowledgement ve iptal/iade işlemleri yetkili sunucu üzerinden tamamlanmadan gerçek satış açılmasın.
4. **AdMob:** Test uygulaması kimlikleri, izin/gizlilik akışı ve banner alanı; ardından gerçek ödüllü reklamın yalnız bir kez ödül verdiğini doğrula. Etkin reklam SDK’sına göre Play Data safety, gizlilik politikası ve uygulama içi gizlilik seçeneklerini tamamla.
5. **Sıralama ve sezon:** Sunucu kontrollü kurallar ve zamanı olan ayrı mod. Geçerli koşu, yinelenen iletim, sezon sınırı ve reklamsız eşit oyun alanı test edilsin. Kişisel Sonsuz Mod kaydı kaybolmadan eski sıralamanın rekabet verisinden ayrıldığı doğrulansın.
6. **Yayın:** Tek gerçek cihazda kurulum, açılış, kayıt, hesap geri yükleme ve satın alma testi yetmez; düşük donanımlı Android ile ikinci bir cihazda dene. Kapalı test şartı, üretim anahtarı ve ürün kimlikleri Play Console’da teyit edilir. Uygulama yayınlama ve reklam açma ayrı işlemlerdir.
