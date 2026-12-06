# Lost Signal – Android ticari sağlayıcı kabulü

Durum: Ayrı geliştirme dalı. Gerçek reklam, ödeme, yayın veya kullanıcı hesabı açılmadı. Normal QA ve Röle APK'ları çevrimdışı kalır. Yeni sağlayıcı betiği bu APK'lara girmez.

## Bu değişiklik
- [AdMob SSV kılavuzu](https://developers.google.com/admob/android/ssv) ve Tink'in [Google anahtar kaynağı](https://fuchsia.googlesource.com/third_party/tink/+/03835da89dbe78092b3a991418b9dc9f898ebc03/apps/rewardedads/src/main/java/com/google/crypto/tink/apps/rewardedads/RewardedAdsVerifier.java) doğrultusunda, sunucuda yalnız sabit HTTPS adresinden P-256 anahtarlarını alıp geçici önbelleğe koyan bağdaştırıcı eklendi. Yeni anahtar kimliğinde sınırlı yenileme, tek ağ isteğine birleştirme, boyut/zaman sınırı ve yönlendirmenin reddi var. Anahtar süresi dolduysa erişim sorunu başarıya çevrilmez. İstekten URL veya anahtar alınmaz. Sunucu rotası henüz yayına alınmadı.
- Bir staging hizmeti, bu modülü bir kere başlatıp her callback'te aynı örneği kullanmalı: `createAdMobCallbackVerifier(createAdMobKeySource())`. HTTP yönlendirme katmanı, sorguyu yeniden kodlamadan doğrulayıcıya verir. SSV eşleşmesindeki `ad_unit` sayısal callback birim kimliğidir; Android SDK'ya verilen `ca-app-pub-…/…` değeriyle karıştırılmaz.
- `node --test release-backend/*.test.cjs`. Yeni testler sentetik imzalı cevap, anahtar yenileme, eşzamanlı istek, anahtar kaynağı kesintisi, yanlış adres, yanlış anahtar türü ve bozuk cevabı kapsar. Kapsam canlı AdMob, Android SDK veya gerçek cihaz değildir.

## Sağlayıcı denemesinin kabul tablosu

| Adım | Beklenen sonuç | Şu an |
| --- | --- | --- |
| Android staging uygulaması | QA'dan ayrı kimlik; doğru Android imzası ve ayrı staging kimliği; uygun HTTPS uç noktaları | İmzalı staging derleme / uygulama kaydı doğrulanmadı |
| Google Play Billing | Play Console'da Pass ürünü ve lisans testçisi; test aracı başarı, iptal ve pending; yenileyince doğru hesapta hak; tekrar/iade doğru | Yetkili Console erişimi, gerçek test ürünü ve Android SDK bağlantısı doğrulanmadı |
| Ödüllü AdMob | Önce [resmî demo reklam](https://developers.google.com/admob/android/test-ads); ardından AdMob SSV test aracı ve sağlayıcı kontrollü staging birimi | Native SDK, AdMob uygulama kaydı ve staging SSV URL'si doğrulanmadı |
| Reklam gizliliği | [UMP](https://developers.google.com/admob/android/privacy) ile gerekiyorsa form; `canRequestAds()` olumsuzsa reklam isteme; gerekli hâllerde Ayarlar'dan geri dönülebilir gizlilik seçenekleri | UMP ürün akışı doğrulanmadı |
| Hak ve ödül | Satın alma yalnız doğrulanmış tamamlanmış işlemi bir kez teslim eder; reklam yarıda kesilirse hak yok; yalnız SSV sonrası bir sıralamasız 2× saldırı hakkı | Sunucu çekirdekleri ve emülatör örnekleri mevcut; dağıtılmış sağlayıcı şartı açık |
| Geri alma | Reklam veya satın alma ayrı durdurulabilir; durum bozulduğunda ana oyun çalışır, yanlış hak verilmez | Yayın anahtarları ve üretim denemesi yok |

## Uygulama sırası
1. Sahip Play Console'da uygulama erişimini ve test hesabı rolünü sağlar; ürün, fiyat ve yayın değişiklikleri ayrı onaya tabidir. Ürünün hedefi Sezon 1 için tüketilmeyen tek seferlik Pass; Android fiyatı Google Play'den yerelleştirilmiş olarak göstermeli. Google'ın [Billing test](https://developer.android.com/google/play/billing/test) ve [pending / acknowledge](https://developer.android.com/google/play/billing/integrate) kılavuzları kullanılır.
2. Ayrı test uygulamasında ve ayrı staging kaydında önce ücretsiz oyun ve hesap açma/silme yürütülür. Test verisi dışında oyuncu kaydı kullanılmaz; sağlayıcı erişimi rol aracılığıyla verilir. Sohbete veya repoya servis anahtarı, keystore, parola ya da ödeme tokenı konmaz.
3. AdMob demo reklamı yalnız native yükleme/izleme/kapama kontrolüdür; demo göstermek oyundaki gerçek hak döngüsünü doğrulamaz. SSV test aracı da imzalı sunucu yolunu ayrı doğrular. Hak sağlayıcı ve staging uç noktası doğrulanmadan üretim oyununun hesabına yazılmaz.
4. İmzalı staging paketi gerçek Android'de gözlemlenir. AdMob test modu ve Google Play lisans test yöntemleri dışında gerçek görüntüleme, tahsilat, reklam trafiği veya herkese açık yayın yok.

## Ödüllü reklamın test birimi ve callback bağlantısı
- AdMob uygulama kaydı: **Lost Signal**, Android, mağazada henüz listelenmiyor. Tek reklam birimi: **Ödüllü**, önerilen ad `lost_signal_rewarded_speed`, ödül adı `tower_speed`, miktar `1`. Zorunlu geçiş veya alt banner açılmıyor. Bunlar panelde doğrulanana kadar hazır sayılmaz. Önce Google örnek birimiyle cihaz testi yapılır; gerçek birime geçme ayrı onay ister.
- `release-backend/admob-ssv-http.cjs` düz Node HTTP bağlayıcısıdır. Staging HTTPS rotası `GET /admob/ssv` üzerinde imzalı ham sorguyu aynen (kaçış harfleri ve sıra dâhil) mevcut otoriteye geçirir. Proxy sorgu günlüğünü kapatmalı, biçimi korumalı ve istek oranını sınırlamalı; ham sorguyu veya bileti hataya da yazmamalı. Bu değişiklik rota yayımlamaz.
- Başarı ve tekrar için yalnız atomik işlemden sonra 200; doğrulanmamış callback 400; geçici sunucu/anahtar hatası 503. Yerel HTTP ve sentetik ECDSA testi yanlış imzayı, aynı geçerli bildirimin iki kez gelişini ve sağlayıcı kesintisini doğrular. Biri dâhil tüm testler Google'ın canlı callback'inin yerine geçmez.

### AdMob paneliyle ayrı imza provası
`release-backend/admob-verifier-probe.cjs` Google anahtarıyla doğrulanmış callback için geçici sınama yapar, **ödül kaydı yoktur**. `release-backend/deployment-examples/admob-probe-entry.cjs` örneğini ayrı, oyuncu içermeyen geçici Node 22/Vercel test projesinin `/api/admob-ssv.js` dosyasına kopyala. `admob-keys.cjs`, `admob-ssv.cjs` ve `admob-verifier-probe.cjs` dosyaları `lib/` altında olsun ve yalnız `public/` statik yayınlansın. `LS_PROBE_CONFIG` hassas sunucu ayarında: rastgele 32 karakterli base64url `challenge`, sayısal birim kimliği `unit` (dize) ve kısa, milisaniye cinsinden `expiresAt`. Oyuncu veya üye bilgisi yok. Bu geçici test adresi Google'a ulaşabilir olmalı; oyunun asıl adresi ve Vercel koruması değişmez. Test süresi bittiğinde 410 döner.

Panelde özel veri alanına challenge gir, kullanıcı kimliğini boş bırak ve sadece **URL'yi doğrula**'ya bas. Geçici URL'yi kalıcı birime **kaydetme**. Gerçek ödül için ayrı yetkilendirilmiş üretim işlemi gerekir. Yalnız başarılı doğrulamayı belirten genel log tutulur, veriler/kimlikler loglanmaz.
