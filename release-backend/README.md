# Android satın alma yetkisi: yerel sunucu çekirdeği

Bu klasör **yayına bağlı değil**. Sunucu tarafında çalışacak satın alma kararını ve atomik hak kaydını test eder; HTTP/Cloud Functions, Firebase Admin, Google Play veya AdMob bağlantısı açmaz. Android paketine eklenmez ve oyun kodu buraya çağrı yapmaz.

| Google Play için önerilen ürün kodu | Yalnızca bu hakkı verir | Türkiye açılış planı |
| --- | --- | --- |
| `lost_signal_season_01_premium` | `season.01.premium` | 69,99 TL, tek sefer |
| `lost_signal_remove_bottom_banner` | `ads.remove_bottom_banner` | 29,99 TL, tek sefer |

İkisi de tüketilmeyen tek seferlik ürün. İkinci ürün sadece alt bandı kaldırır; isteğe bağlı ödüllü 2× videoyu kaldırmaz, hız veya sıralama avantajı vermez. Sezon 1 hakkı Sezon 2'ye aktarılmaz; zaten kazanılmış kozmetiklerin korunması ayrı sunucu envanteri/ürün kuralı. **Fiyat satın alma yetkisine gönderilmez veya çekirdekte sabitlenmez.** Android, güncel ve yerelleştirilmiş fiyatı Play ürün bilgisi üzerinden gösterir; tablo henüz açılmamış fiyat hedefidir.

## Üretime bağlamadan önce yapılacaklar

1. **Kimlik:** Gerçek Android paketinde Firebase girişini doğrula. Kimlik adaptörü doğrulanmış Firebase ID token verisinden UID alır, iptal edilmiş veya misafir kimliğini reddeder; cihazın gönderdiği UID'yi kabul etmez. Play Billing çağrısından önce hesabın kendisine `getAccountBinding` sonucu verilir ve `setObfuscatedAccountId` olarak iletilir. Bu değer e-posta veya UID değildir; API yanıtında yoksa otomatik teslim yok, destek uzlaştırması gerekir. İki farklı 32 baytlık rastgele sunucu anahtarını Secret Manager'da sakla. Uygulama ve staging anahtarları/verisi ayrı olmalı. Anahtarları plansız değiştirirsen eski bağ ve kayıtlar tanınmaz; sürümlü uzlaştırma tasarla, eski-kayıt kontrolü yapmadan anahtar yenileme.
2. **Google doğrulaması:** `verifyPlayPurchase` sabit, izinli paket adına Play Developer API [ProductPurchaseV2](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2) çağrısı yapar. Yanıtın o paket sorgusuna ait olduğunu, gerçek/test ayrımını, tamamlanmış alımı, açık bir acknowledgement durumunu, izinli kalıcı satın alma teklifini ve iade/tüketim bilgisini doğrulayıp normalize eder. `productOfferDetails` miktar/iade durumu veya diğer zorunlu alanlar bilinmiyorsa izin verme. `policyStatus: 'clear'` değeri istemciden gelmez; sunucudaki ürün/teklif ve risk doğrulamasının sonucudur. Play'den doğrulanmamış, iptal, riskli, bekleyen, bilinmeyen veya iade edilmiş işlemler hak vermez. Tüm çağrılara sunucu limiti koy, kullanıcıya hassas ayrıntı içermeyen hata döndür; işlem token'ını, hesabın bağını veya kimlik bilgilerini loglama.
3. **Atomik kayıt:** `runTransaction` gerçek Firestore Admin transaction adaptörü olmalı. Okumalar ve oluşturma işlemleri aynı transaction'da gerçekleşmeli; iki cihazın eşzamanlı çağrısı ve transaction retry testi emülatörde de yapılmalı. Önerilen ayrı alanlar: sunucu dışında erişilmeyen `paymentReceipts/{digest}` ve oyuncunun sadece okuyabildiği `playerEntitlements/{uid}/owned/{entitlementId}`. API adaptörü UID'yi doğrulanmış kimlikten alır. Normal bir istemci bu alanlara asla yazamamalı. Mevcut yerel kayıt, yerel Premium bayrağı ve yedekten aktarma satın alma kanıtı değildir. Ham ödeme token'ı çekirdek veritabanına yazılmaz. Mevcut gerçek Firestore Rules bu belgeyle değiştirilmez.
4. **Onay, iade ve geri alma:** Onayı transaction içinde atma. Atomik teslim onaylandıktan sonra, başarı cevabındaki `acknowledgeRequired` ise Play'e idempotent sunucu onayı gönder. Uygulama kapanması veya zaman aşımı halinde güvenilir retry/uzlaştırma gerekli; yalnızca cihazın yeniden istek yapmasına bel bağlama. İmzalı/yetkili sunucu bildirimlerinden token tekrar alınabilmeli ve gerekirse denetlenmiş, şifreli, kısa ömürlü ayrı iş kuyruğu işletilmeli; hak kayıtlarında ham token yok. [Google Play işlem yaşam döngüsü](https://developer.android.com/google/play/billing/lifecycle/one-time) onay süresini, iptal bildirimlerini ve [Voided Purchases](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.voidedpurchases) uzlaştırmasını açıklar. İptal/iade için ayrı güvenilir adaptör ilgili makbuzu atomik olarak `revoked` işaretler, yalnızca o makbuza bağlı hakkı geri alır, makbuz işaretini silmez. Eski bir olumlu sorgunun iadeyi ezmemesi için iade bildirimi hak tesliminden önce gelirse de transaction'da ilgili digest için engel kaydı bırakılmalı. Bu çekirdek yeni iade işlemlerinden hak vermez ve tombstone varsa yeniden teslim etmez; geri alma karar çekirdeği yerelde yazıldı; gerçek bildirim bağlayıcısı ve Play onayı henüz **uygulanmadı**. İkinci bir ödeme aynı hakkı hedefliyorsa otomatik onaylama; açıkça uzlaştır/iade et.
5. **Yayın kapısı:** Gerçek lisans testinde başarılı, bekleyen, iptal, iade, doğru hesaba ikinci cihazdan geri yükleme, yanlış hesaba teslim etmeme, çift istek, kopan bağlantı ve uygulama yeniden açılışı görülmeden mağazayı açma. Sahiplik server kaydıyla doğrulanmadan istemcide hak etkinleştirme. Mevcut QA APK çevrimdışı kalır; bu modül onu değiştirmez. Sıralama ve ödüllü reklam ödülleri kendi ayrı sunucu akışlarını gerektirir.

## Yerel kontrol

```sh
node --test release-backend/purchase-authority.test.cjs
```

Testlerde Google/Firebase taklidi sadece test dosyasındaki sentetik fixture'dır. Entegrasyon kanıtı veya gerçek satın alma değildir.

## Bu dalda ne doğrulandı?
- 14 yerel senaryo: uygun satın alma ve tekrar, yanlış hesap/ürün/paket, test–üretim ayrımı, bekleyen/iptal/iade, eşzamanlı istek, tutarsız makbuz ve atomik yazma başarısızlığı. Sağlayıcı ve depo testlerde sahtedir; Google Play veya Firestore'da test işlemi yapılmadı. GitHub Actions aynı yerel testleri koşar.
- `android-qa/stage-web.cjs` bu klasörü Android WebView varlıklarına kopyalamaz. Vercel dağıtım girdisinden de `.vercelignore` ile çıkarılır. Bir çağrı yolu/anahtar/SDK/gerçek fiyat bu revizyonla eklenmedi.
- Mevcut oyun ücretsiz ve Premium önizlemeyi gösterir, satın alma akışı yoktur. "2×" ürünün alt bandı kaldıracağının iddiası değildir. Ödüllü reklam bağımsızdır ve [imzalı AdMob SSV](https://developers.google.com/admob/android/ssv) sonucu doğrulanıp kayıt anahtarı tekilleştirilmeden verilmez.

## İsteğe bağlı ödüllü reklam: kapalı alan testi

`rewarded-authority.cjs` trafik almayan sunucu mantığıdır; SDK, API rotası,
sağlayıcı anahtar doğrulayıcısı ve kalıcı depolama bağdaştırıcısı **yoktur**.
İstemci ödeme veya reklam sonucunu onaylayamaz. Doğrulanmış hesap için 15
dakikalık tek kullanımlık, opak bilet üretir. [AdMob SSV](https://developers.google.com/admob/android/ssv)
bağdaştırıcısı ancak sağlayıcının imzasını doğruladıktan sonra işlem kimliği,
bilet, reklam birimi, ödül türü, miktar ve zaman bilgilerini iletebilir.
Bilet tüketimi, makbuz ve kazanım yalnız atomik sunucu işlemiyle yazılmalıdır.
Bu model başarılı tekrar bildirimi tekrar ödüllendirmez; süre sınırından önce
işlenemeyen ilk doğrulama ödül vermez. Gerçek testte sağlayıcının gecikmiş
bildirimleri, kullanıcı bekleme durumu ve bu politikanın etkisi ayrıca ölçülmeli.

Aday ödül: sıralamasız savaşta **30 saniye aktif savaş boyunca 2× kule saldırı
hızı**; reklam uzunluğu vaat edilmez. Yetkili savaş sayacı ve tek-seferlik tüketim ayrı alan çekirdeğinde
modellenir; gerçek savaş sunucusuna bağlanmadı. Bu ödül sıralamalı oyuna taşınmamalı veya boss rövanşını
zorlamamalı. Bağlayıcılarda ortam ayrımı, sınırlandırılmış bilet üretimi, güvenli
makbuz saklama süresi ve sağlayıcı test reklamı gerekir. AFK bonusu/kristal bu
çalışmada eklenmedi. Gerçek reklamlar kapalıdır.

`node --test release-backend/rewarded-authority.test.cjs` dokuz bellek senaryosunu
çalıştırır. Bunlar gerçek SSV, AdMob, cihaz, ağ veya kalıcı veritabanı testi değildir.

### İmzalı reklam bildirimi için çevrimdışı doğrulama

`admob-ssv.cjs`, [Google'ın SSV sözleşmesine](https://developers.google.com/admob/android/ssv)
göre ECDSA/SHA-256 imzasını sunucuda, ham sorgu baytlarını değiştirmeden doğrular.
Yalnızca opak bilet ve gereken ödül alanlarını yetki çekirdeğine geçirir. İstemci
adresi, istemci ödül callback'i, doğrulanmamış alanlar ve kullanıcı kimliği ödül
kararının kaynağı değildir. Testlerin anahtarları işlem içinde oluşturulur.

Eksik yayın kapıları: Dağıtılmış rota, Google'ın sabit adresine bağlı yetkili
anahtar yükleyici ve rotasyon, kalıcı transaction adaptörü, provider test ad
unit / SSV test aracı, bekleyen ödülün cihaz ekranı, sıralamasız savaşta
tek-seferlik kullanım ve reklam sıklığının ölçümü. Anahtar servisi geçici
hata verirse erişim katmanı hatayı ödül başarısı olarak dönmemeli. Anahtarın
canlı ortamda en fazla 24 saat önbelleklenmesi ve yenilenmesi Google
kılavuzuna göre uygulanmalı. Bu dalda gerçek reklam yayınlanmadı.

### Google Play makbuzunu daraltan bağdaştırıcı

`play-product-v2.cjs`, sunucuda zaten kimliği doğrulanmış Play istemcisini
bağımlılık olarak alır ve yalnız yapılandırılmış paket üzerinden
[`getproductpurchasev2`](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2)
okur. Başarılı HTTP yanıtı bile tek başına hak vermez: yalnız açıkça izinli
ürün/satın alma seçeneği, tam ödenmiş, iade edilmemiş, tüketilmemiş ve doğru
hesaba bağlı alım yetki çekirdeğine iletilir. Ayrı risk kararı zorunludur.
Yerel sözleşme testleri sunucudaki store ve istemciyi taklit eder; sağlayıcı
hesabı, canlı okuma, gerçek lisans testçisi, acknowledge/RTDN ve hak iptali
tamamlanmadı. Bu kod QA cihaz paketine dâhil edilmez.


### 21.11 sonrası: iade ve ödül kullanım çekirdekleri

- `play-revocation.cjs` yalnız yetkili kaynakça doğrulanmış terminal iptal/tam
  iade olayını işler. İlk teslimden önce aynı makbuz için engel kaydı
  oluşturur; teslimden sonra yalnız makbuza ait hakkı transaction içinde
  geri alır. Başka ürün/hak silinmez. Ham satın alma tokenı ledger'a yazılmaz.
  Gerçek RTDN/Voided Purchases doğrulayıcısı, kalıcı Firestore transaction,
  Play acknowledge/retry ve fiziksel lisans testleri gereklidir.
- `rewarded-activation.cjs` onaylı bir ödülü tek bir sıralamasız savaşa bir
  kez bağlar; 30 saniye **aktif savaş** boyunca kule atış hızı 2×, durduğunda
  süre kalır, üst üste binmez. İstemci saati veya reklamı tamamladım sinyali
  kaynak değildir. Yetkili savaş sayacı, kalıcı depo, Android SDK ve AdMob
  test reklamı bağlanmadan oyunda bu ödül çalıştırılmaz.

`node --test release-backend/*.test.cjs` tüm yerel durumları birlikte koşar;
hiçbir test dış ağa, gerçek oyuncuya veya para hesabına dokunmaz.

### Onay kuyruğu ve reklam ekranı denemeleri (ağa bağlanmaz)

- `play-ack.cjs` doğrulanmış, mevcut hakla eşleşmeyen veya süre aşımına
  uğramış işi göndermeyen yerel onay işçisi sözleşmesidir. Yeniden deneme
  sınırlıdır. Dağıtılmış Play istemcisi, görev kuyruğu, şifreli token
  depolama ve zaman sınırları üretime bağlanmadı.
- `rewarded-flow.cjs` yalnız sağlayıcıdan bağımsız bir test akışıdır.
  Yüklenmeyen/yarıda kapanan reklama yerel ödül vermez; bağlantı geri gelip
  sunucu doğrulaması göründüğünde kullanılabilir olur. İstemcinin kendi
  saati, reklam mesajı veya hatalı tekrar yanıtı ödül sayılmaz. Gerçek
  UI, SDK ve sunucu uç noktası yoktur.

### Yerel uçtan uca prova
- Ödüllü reklam akışındaki sentetik imza, onay, yeniden açılma, bağlantı
  kesintisi, tek seferlik hak ve 30 saniye aktif savaş şartı aynı yeni
  testte birlikte sınanır. Gerçek reklam izlenmez.
- Satın alma/iptal işlem birlikte çalışmasını gerçek **yerel Firestore
  emülatöründe** sınamak için `security-lab/purchase-ledger-emulator.cjs`
  başındaki ayrı demo proje/loopback yönergesini izleyin. Bu test
  6/6 geçti; üretim Firestore kurallarını veya Google Play'i temsil etmez.
  Paralel yazma, kısmi kaydın geri alınması ve iptalden sonra eski
  onayın yeniden hak verememesi kontrol edilir.
