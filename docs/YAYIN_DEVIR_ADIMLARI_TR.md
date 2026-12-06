# Lost Signal — yayın devri
Son gözden geçirme: 6 Aralık 2026. Bu bir yayın veya satın alma talimatı değildir; aşağıdaki izin ve kontroller tamamlanmadan gerçek reklam, ödeme ya da herkese açık yayın açılmaz.

## 1. Üç sürümü karıştırma
- **QA APK:** Telefona elle kurulabilen, ayrı kimlikli çevrimdışı deneme. Yerel kayıt kullanır; gerçek Google girişi, AdMob ve Play Billing yoktur. Bir gerçek cihaz oynanış testinde kullanılabilir ama mağaza adayı değildir.
- **İmzasız QA AAB:** Biçim ve varlık eşitliği kontrolü içindir. Telefonda açılamaz ve Play Console’a yayın adayı olarak yüklenmez.
- **Üretim AAB:** Henüz yok. Sahibe ait üretim uygulama kimliği, geliştirici hesabı, imza ve SDK/izin seçimi gerekir. Native araçlar hazır olduğunda artırılan versionCode ve SHA bilgisiyle saklayın. Güncel mobil yeni uygulama eşiği Android 16 / API 36: [hedef API](https://support.google.com/googleplay/android-developer/answer/11926878?hl=tr).

## 2. En hızlı masrafsız oynanış turu
1. Android’de ayrı QA APK’yı kur; mevcut oyun veya tarayıcı kaydını değiştirme. Sürüm, cihaz, Android/WebView sürümü ve sahneyi test notuna yaz.
2. iPad’de aynı web ZIP’i bir bilgisayarda yerel sunucudan aç. Aynı Wi-Fi varsa sunucu yalnız o yerel ağda erişilebilir olacak şekilde bilgisayarda açılır; iPad’de Safari’den bilgisayarın yerel IP’si kullanılır. Şifre, üretim hesabı ya da kişisel kayıt kullanma. Bitince sunucuyu kapat.
3. Ana menü, Kum Feneri (yalnız #163 dahilse), yükseltme dokunuşu, Arşiv/Fuse, ilk boss, uygulamadan çıkıp dönüş ve yeniden açmada kayıt. Kör Röle için #164’ün web önizlemesinde iki katı, normal yayın düğmesini açmadan ayrı değerlendir.
4. Aynı 60 saniyelik yoğun sahneyi soğuk ve birkaç dakika ısınmış durumda dene. Sayı ölçemiyorsan gerçek FPS uydurma; takılma sayısını, dokunma gecikmesini ve videoyla yeniden üretim adımını yaz.

## 3. Play ve hesap açma
1. [Play Console hesabı](https://support.google.com/googleplay/android-developer/answer/6112435): Google bir defalık 25 USD kayıt ücreti belirtiyor. Kur, vergi ve hesaba özel adımları ödeme ekranında kontrol et; burada ödeme yapılmadı.
2. Üretim kimliği ve Play App Signing’i geliştirici hesabında ayır; upload key/parolası veya Firebase servis dosyası sohbete ya da repoya yüklenmez. İşbirliği için rol ver.
3. Geliştirici kaydı → uygulama kaydı → imzalı iç test AAB → fiziksel kabul → veri ve içerik formları → gerekiyorsa kapalı test → üretim erişimi izni → kontrollü yayın. 13 Kasım 2023’ten sonra açılan yeni kişisel Play hesaplarında en az 12 testçi kesintisiz 14 gün kapalı testte olmalı; sonra üretim başvurusu yapılabilir: [kapalı test](https://support.google.com/googleplay/android-developer/answer/14151465). Bu durumda aynı gün genel yayın vaat edilemez.
4. Ad, ekran görüntüleri, ikon, TR/EN açıklama, içerik derecelendirmesi, reklam beyanı ve gerçek uygulamaya göre Veri Güvenliği formu. Hesap açma varsa uygulama içi silme seçeneği ve erişilebilir harici silme adresi gerekir: [Google hesap silme gereksinimi](https://support.google.com/googleplay/android-developer/answer/13327111). Prova kopyasıyla formu kesinleştirme.

## 4. Önce staging, sonra sağlayıcı testi
### Oyuncu hesabı / Firebase
- Staging Android uygulamasını gerçek paket adına, doğru imza parmak izlerine ve ayrı test projesine bağla. Giriş/yeniden giriş, iki ayrı sentetik hesapla izolasyon, çevrimdışı kaydet + yeniden aç, hata sonrası eşitleme ve silme akışını dene. Üretim kimliği, gerçek oyuncu kayıtları ve anahtarları staging’e taşıma.
- Karşılaştır: `FIREBASE_STAGING_RUNBOOK.md`, `FIREBASE_RELEASE_READINESS.md`, `DATA_STORAGE_ARCHITECTURE.md`. Yetki yoksa yerel hesap/çevrimdışı QA testinden “Firebase bağlı” sonucu çıkarma.

### Play Billing
- Gerçek tahsilatı açmadan Play Console’da test SKU, lisans testçileri ve uygulama kimliği eşleşmesi hazırla. [Resmî Billing test kılavuzu](https://developer.android.com/google/play/billing/test) ile başarı, bekleme, iptal, geri yükleme, iade/iptal bildirimi ve tekrar dene. Lisans test yöntemlerini kullan; gerçek kartla test satın alma yapma.
- Bekleyen/iptal/yanlış hesaba hak yok; aynı satın alma tek hak; kapatıp açınca doğru kullanıcıya geri yükleme; iadede hak doğrulanmış sağlayıcı bildirimiyle kaldırılır. Firebase Admin/servis hesabının üretim yetkisi onaylanmadan gerçek ürün açılmaz.
- `release-backend/` yerel sözleşme ve emülatör kanıtıdır; native mağaza ve sağlayıcı doğrulamasının ikamesi değildir.

### AdMob
- Yalnız [test reklam birimleri](https://developers.google.com/admob/android/test-ads), doğru test cihazı ve [ödüllü reklam](https://developers.google.com/admob/android/rewarded) kılavuzu. Sunucu [SSV](https://developers.google.com/admob/android/ssv) uçtan uca sağlayıcının testiyle doğrulanmadan gerçek ödül açılmaz.
- Tam izleme tek ödül; yarıda kapatma, yükleme hatası, ağ kesintisi ve yinelenen çağrı fazladan ödül vermez. Reklam başarısız olursa oyuna devam edilir. 2× hız ve AFK bonusu testte ayrı senaryo.
- Çevrimdışı paketle reklam/video veya Billing denemeye çalışma; uygun sürümde bu özellikler bulunmaz.

## 5. Dur / devam kararı
- **Dur:** CI kırmızı, kayıt kaybı, yanlış/çift ödül, kontrol taşması, cihazda kritik takılma, hesap silme/yasal açıklama veya imza hesabı hazır değil.
- **Devam:** Onaylı kaynak SHA + başarılı CI; fiziksel cihaz kabulü; staging ve test mağazası sonuçları; doğru mağaza metin/formları; geliştiricinin açık yayın onayı.
- `PROJECT_HANDOVER.md` teknik giriş; `docs/REVISION_TRACKER_TR.tsv` 96 kalemin tablosu; bu dosya mağaza/devralma sırası. #162 ana revizyon, #163 Kum Feneri, #164 Kör Röle ayrı taslaklardır; hepsi aynı sürüm gibi dağıtılmaz.
