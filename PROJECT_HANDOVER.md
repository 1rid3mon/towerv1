# Lost Signal / TowerV1 — proje devir dosyası

**Güncel durum (6 Aralık 2026 TSİ): [#162 taslak revizyon](https://github.com/1rid3mon/towerv1/pull/162), mağazaya hazır değil.** #161 ana dala birleşti; #162 ana dala birleşmedi. Canlı dağıtım ayrı doğrulanmalıdır. Aşağıdaki zamanlı notlar tarihsel; en güncel numaralı durum [96 iş tablosunda](docs/REVISION_TRACKER_TR.tsv).

- Öncelik Sonsuz Mod. Kör Röle iptal edilmedi: 44 ve 46–56 numaralı işleri açık;
  deneme ve varlıkları silinmedi. Savaş görseli kısmi: varsayılan kulenin
  özgün boyalı başlığı ve alternatif kule, 21 ayrı normal düşman, beş boss
  ve beş yoldaş savaş varlığı. 21 normal düşman için 42 özgün hareket/saldırı
  pozu var; fiziksel cihazın görsel kabulü yapılmadı.
- [Arşiv kanıtı](docs/visual-preview/archive/README.md): 60 eşya kimliğinin
  60'ı ayrı raster ikon kullanıyor. Eski 15 sayısı, tamamlanmadan önceki
  ara durum. Bu kanıt bütün oyun çizimlerinin bittiği anlamına gelmez.
- Yeni misafir ilk yükseltme, sandık, takma, doğal Dalga 1 ödülü ve yeniden
  açılış doğrulandı. Sezon ve ilerlemiş oyuncu kanıtı aşağıda. Fiziksel
  Android/iPad, üretim Firebase, gerçek ödeme/reklam ve Play yayın kapıları açık.
- Devir için önce bu dalı checkout edin; gerçek cihaz yoksa CI ve çevrimdışı
  web deneyini öyle etiketleyin. Doğrulanmamış bir canlı veya önizleme
  bağlantısını bu taslakla aynı sürüm kabul etmeyin.

### Son görsel tur
- Ganimet/Diken/Yükselt yatayda alt kenara alındı; 960×540 Chromium ve WebKit’te atölye açma, yükseltme işlemi ve boss kartı kontrolü geçti. Bu gerçek cihaz testi değildir.
- İkinci sekizli: görevler, giriş ödülü, AFK, yoldaş, tema, relik, sezon/etkinlik/mağaza ve Kör Röle sonuç görünümü güncellendi. Kayıt, ödül, ekonomi ve yayın anahtarları değişmedi. Yüzeylerin tamamı cihazda doğrulanmadı; numaralı kabul durumları şişirilmedi.
- #162, #161 birleştikten sonra main’i hedefliyor. Önceki #162 WebKit CI’da Hikâye’nin bölüm tamamlama düğmesinde zaman aşımı vardı. Başarısız kontrolü zayıflatmayın veya draft’ı zorla birleştirmeyin.

## 1. Nereden devam edilir?
- Repo: [1rid3mon/towerv1](https://github.com/1rid3mon/towerv1).
- Ana dalın doğrulanan başlangıcı: `b6004b0f4489e2602477e74846744ead243bd6cd` (#160). Önceki çalışma [#161](https://github.com/1rid3mon/towerv1/pull/161), main’e alındı (birleştirme: `a6ffd0a`), head `3df044635ef1a2c294a3e1993facc12dfa04fde4`. Yeni çalışma dalı `dot/lost-signal-24h` bu head'den açıldı. Ana dal veya #161 değişikliklerini ezmeyin.
- `git clone https://github.com/1rid3mon/towerv1.git`, ardından `git switch dot/lost-signal-24h`. Repoyu yetkili GitHub hesabıyla açın. Temiz iş ağacında `python3 -m http.server 8000` ile temel web önizlemesini deneyin; güvenli test için misafir/ayrı tarayıcı profili kullanın, üretim hesabını kullanmayın. Paketle birebir çevrimdışı doğrulama için Android QA akışı aşağıda.
- Dosyalar: `index.html` giriş/HTML; `engine.js`, `render.js`, `ui.js` ana savaş; `meta-model.js`, `meta-runtime.js`, `meta-ui.js`, `endless-operations.js` envanter ve meta; `dungeon-trial.js/.css` önceki zindan prototipi; `android-qa/` izole Android QA; `security-lab/` regresyon testleri; `.github/workflows/` CI.

## 2. Korunacaklar ve açık işler
- Kayıtları sıfırlamayın. Misafir, Firebase UID ve farklı oyun modlarının kayıtlarını ayrı tutun; şema değişikliğinde eski örnek kaydı, tekrar yükleme ve geçişin iki kez çalışması test edilir. [Veri mimarisi](DATA_STORAGE_ARCHITECTURE.md) · [Firebase mevcut durum](FIREBASE_RELEASE_READINESS.md) · [Staging kılavuzu](FIREBASE_STAGING_RUNBOOK.md). Üretim kimlik bilgisi veya gerçek oyuncu verisi repoya eklenmez.
- **Güncel öncelik Sonsuz Mod.** Kör Röle açık; ana oyunun görsellerinden sonra ele alınacak ve henüz yayına hazır değil. Kalıcı relik koleksiyonunu geçici zindan bonuslarından ayrı tutun.
- Fuse gereksinimi: aynı kimlik ve aynı seviyeden elle birleştirme; Common **10**, Legendary **2**; 8/6/4 ara değerler yapılandırılabilir/simülasyonla test edilir. Fazla kopya ve takılı yuva korunur, max seviye yanlışlıkla tüketilemez, çift işlem ve kayıt bozulması engellenir. Sandıkta 1/10 gerçek ödül, tek harcama, atlama sonucu değiştirmez. Hiçbiri bu başlangıç dosyasıyla tamamlanmış sayılmaz.
- Arşivde 60 eşya ve 60 ayrı raster ikon var; dal değiştikçe kapsama ve küçük ekranda okunabilirliğe tekrar bakın. Geçici şekil, emoji, neon, sırf renk değiştirme kalite onayı değildir. Lisanslı/özgün görselleri gerçek oyun içinde, özellikle küçük yatay ekranda kontrol edin.
- Önceki #161'de 34 tarayıcı senaryosu ve 3 GitHub kontrolü geçti; kapsamı yeni dala otomatik taşımayın. Fiziksel Android/iPad denemesi yapılmadı. Yoğun savaşta başsız WebKit'te seyrek kısa takılmalar görüldü. 40 düşmanla eşleşen senaryo ve gerçek cihaz ölçümüyle yeniden inceleyin. Sorunları SHA, cihaz, adımlar ve çözüm adayıyla bu dosyaya veya bağlantılı issue'ya yazın.

## 3. Android/AAB: çevrimdışı prova ve gerçek sürüm farklıdır
1. [Repo QA rehberini](android-qa/README.md) izleyin: Node 22, JDK 21, zip, SDK platform 36 ve build-tools 36.0.0; `ANDROID_SDK_ROOT` ayarlı.
2. `npm --prefix android-qa ci --ignore-scripts`; `bash android-qa/build.sh`. QA APK, ayrı kimlik, özel QA anahtarı ve İnternet izni olmayan derlemedir. Üretim imzası veya tüketici dağıtımı için kullanmayın.
3. Bundle provası: `BUNDLETOOL_JAR=/absolute/path/bundletool-all-1.18.1.jar bash android-qa/build.sh`. Üretilen bundle'ı [bundletool](https://developer.android.com/tools/bundletool) ile doğrulayın; fiziksel Android'de doğru imza ve sürümle yükleme/güncelleme, çevrimdışı kullanım ve kayıt korunmasını test edin. QA AAB yüklemeye hazır değildir.
4. Üretim için ayrı paket kimliği, artan versionCode, geçerli hedef API, upload anahtarı ve [yayın derlemesi](https://developer.android.com/build/build-for-release) gerekir. Ardından Play App Signing, yetkili staging backend ve signed AAB. Keystore, parolalar ve servis hesabı anahtarları yalnız güvenli depoda. Firebase Auth, cloud save ve satın alma gibi sistemleri nihai imzalı cihazda doğrulamadan yayınlamayın.

## 4. AdMob ve Play Billing — kurulum sırası, henüz bağlı değil
- **AdMob:** Yetkili AdMob hesabı ve Android uygulama kaydı gerekir. Uyumluluk ve gerektiğinde rıza akışını belirleyin. Önce [resmî test reklamı](https://developers.google.com/admob/android/test-ads) ve [ödüllü reklam](https://developers.google.com/admob/android/rewarded) ile staging'de doğrulayın. 2× hız ve AFK bonusu isteğe bağlı; kapanma, tamamlamama, ağ hatası ve tekrar callback ödül vermemeli. Sunucu tarafı [SSV](https://developers.google.com/admob/android/ssv) doğrulaması ve benzersiz işlem kimliğiyle en fazla bir ödeme. Çevrimdışı imza doğrulayıcı [sunucu notlarında](release-backend/README.md); gerçek reklam kimliği, trafik, sağlayıcı doğrulaması yok.
- **Billing:** Play Console ürünleri ve lisans testçileri gerekir. [Entegrasyon](https://developer.android.com/google/play/billing/integrate) ve [test](https://developer.android.com/google/play/billing/test) kılavuzlarını izleyin. Premium sezonu doğru kullanıcı/sezon/SKU ile satın alma tokenı üzerinden backend'de Google Play ile doğrulayın; pending/iptal durumunda hak vermeyin. Tek yetkilendirme, acknowledge, yeniden başlatma/geri yükleme, RTDN ve iade/iptal testleri. Altyapı ve mağaza hesabı onaylanmadan gerçek ödeme yok.

## 5. Google Play, erişimler ve masraflar
1. Gerekli sahiplik: GitHub yazma izni, Google Play Console owner/uygulama erişimi, güvenli imzalama anahtarları, varsa Firebase staging ve AdMob yöneticisi, Billing backend ve gerekli Google Play Developer API yetkisi, gizlilik/hesap silme sayfasını barındırma. Şifre/anahtar kopyası istemeyin, rol verin.
2. [Play Console geliştirici hesabı](https://support.google.com/googleplay/android-developer/answer/6112435) için Google tek seferlik **25 USD** kayıt ücreti belirtiyor; varsa kur/vergi farkını ödemeden önce kontrol edin. Sunucu ve Firebase maliyeti seçilen kota/kullanıma; olası mağaza hizmet bedelleri seçilen ürün/programa bağlıdır. Bu dosya hiçbir harcamayı yetkilendirmez.
3. Uygulama kaydı → iç test AAB → fiziksel cihaz smoke, kayıt ve ön lansman raporu → mağaza ekran görüntüleri/ikon/açıklamalar → gizlilik, içerik derecelendirmesi, reklam beyanı, erişim ve [Veri Güvenliği](https://support.google.com/googleplay/android-developer/answer/10787469) → gerekliyse kapalı test → üretim erişimi başvurusu → onay sonrası kontrollü yayın. Yeni kişisel hesaplar için [Google’ın şartı](https://support.google.com/googleplay/android-developer/answer/14151465): en az 12 testçi, kesintisiz en az 14 günlük katılım (13 Kasım 2023 sonrası açılmış kişisel hesaplar). Güncel hesabın Play Console koşullarını tekrar kontrol edin. Satın alma ve reklamlarda politikaları, özellikle gerçek parayla rastgele ödül olasılığını, yayından önce doğrulayın.

## 6. Sonraki devralan için kontrol noktası
- Tarihsel başlangıç notu: güvenli dal ve temel devir kılavuzu. Güncel taslakta oyun kodu değişti; son kanıt için yukarıdaki özet ve aşağıdaki zamanlı notları kullanın.
- Açık: [takip tablosundaki](docs/REVISION_TRACKER_TR.tsv) bitmemiş revizyon işleri, fiziksel cihaz, gerçek staging giriş/bulut kaydı, tam hesap silme, ödemeler/reklam ve Play. Test, erişim ve hatalar değiştikçe burada ve ilgili repo belgelerinde güncellenir.
- Geri dönüş: yayın/ana dala otomatik geçme. Yeni değişiklikler izole dalda kalır; sorunlu commit'i `git revert` ile veya temiz önceki SHA'dan test dalı açarak geri al. Daha önce kaydedilmiş kullanıcı verisini silme veya eski sürüme zorla yazma.

### 6 Aralık 00.00 — başlangıç denetimi
- **01 tamamlandı (denetim).** Ana dal b6004b0, eski açık taslak #161 3df0446; revizyon dalının başlangıç belge commit’i 451490b. Mevcut kod korunarak ayrı çalışma dalı açıldı. Node: `node --test security-lab/save-migration.test.js security-lab/cloud-save-regression.test.js security-lab/endless-account-saves.test.js security-lab/ui-save-validation.test.js` **30/30 geçti**; emülatör, canlı kayıt veya cihaz testi değil.
- **Fuse kayıt engeli:** `meta-model.js` eski tek `level + copies` kaydı ve tek çağrıda birden fazla seviye yükseltebilen `fuse` döngüsü kullanıyor. Yeni ID × seviye stoğuna geçerken eski en yüksek sahiplik ve takılı yuva korunmalı; eldeki eski kopyaları sessizce yüksek seviyeye terfi ettirmeyin. Sahiplik/alt seviye yorumu ve geri dönüş örneklerini ürün kararından önce teste yazın. Bu blok kayıt biçimini değiştirmedi.
- **02 tamamlandı (ilk referans denetimi).** [Kare ve zaman aralıklarının analizi](docs/REVISION_REFERENCE_AUDIT_TR.md). Özel kaynak görseller repoya eklenmedi. Bir sonraki blokta 27 ekran mevcut oyunda denetlenecek ve önceliklenecek.

### 6 Aralık 00.30 — ekran tabanı ve iş sırası
- **03–04 tamamlandı (denetim, uygulama değil).** [27 ekran ve P0–P2 sırası](docs/REVISION_SCREEN_AUDIT_TR.md), [96 işin tek tek durumu](docs/REVISION_TRACKER_TR.tsv). Chromium ve WebKit’te 390×780 ve 844×390 dokunmatik boyutuyla dört tarayıcı turu geçti. Haftalık sekme gerçekten seçildi; Atölye, Arşiv, Sandık, Ayarlar, Olay, AFK/Sezon ve kozmetik akışları açıldı. Ayrı kalıcı relik ekranı, zindan zorluğu ve gerçek mağaza bulunmuyor.
- Karar: önce Fuse/sandık veri güvenliği ve tam ekran tek zindanın oynanış dilimi; kalan ekranlar ve ticarileştirme bunları bekler. Ana menü ve savaş için sonraki çalışma: tutarlı sanat rehberi, sonra gerçek başla/devam hiyerarşisi. Kod, kayıt ve yayın değişmedi.

### 6 Aralık 01.00 — sanat rehberi ve erken menü denemesi
- **05–06 tamamlandı (tasarım standardı):** [sanat rehberi](docs/ART_DIRECTION_TR.md), renk/ışık, biyom, tipografi, sekiz mevcut nadirlik işareti, boyalı varlık silüetleri, hareket ve test eşikleri. Saf token kontrastı dört eşleşmede 5,43:1–12,11:1; gerçek UI doğrulamasının yerini tutmaz.
- **07–08 devam ediyor:** [oyuna bağlı olmayan menü denemesi](docs/visual-preview/README.md). Özgün raster istasyon sahnesi ve gerçek mevcut menü üzerine tarayıcıda prova; ana eylem, dikey kesim ve küçük yatay ayar denendi. 568×320’de ikincil erişimler henüz aşağı kayıyor. Devam kaydı, yerelleştirme/klavye ve üretim entegrasyonu açık. Canlı oyun ve kayıt biçimi aynı.

### 6 Aralık 01.30 — bileşenler ve doğrulanmış görsel prova
- **07–08 tamamlandı (örnek ve standart):** [gerçek menüde önce/sonra, CSS ve tekrar çalıştırılabilir test](docs/visual-preview/README.md). 568×320’de ilk ekrana yedi ikincil hedef de sığıyor. Enter ile açılan bölümde tek işaret ve 2 px odak; telefon yatayında 44×44 px ikincil hedef ve 48 px ana eylem. Boyalı sahne sağda; özgün logo olarak sunulmayan tipografik başlık solda. CSS yalnız prova katmanı; canlı oyunda değişiklik yok.
- Bir sonraki ürün dilimi: sahneyi paketlenen varlıklara ekle; yerleşimi `index.html` içinde oluşturup rota ve odak sırasını koru. Ana eylem / Zindan ve gerçek Envanter yolu / daha az kullanılan Hesap ve Hikâye hiyerarşisini kur. Gerçek oturumun doğrulanmış dalga durumunu salt okunur kullan; ayrıca bir kayıt okuma/yazma mekanizması açma. Hesap çevrimi ve bulut gecikmesi yeni işin test matrisinde. Ayrı mağazanın mevcut olduğunu söyleme.
- Prova testi: Chromium/WebKit × iki yatay boyut ve dört dil ayarı + iki ek boyut, **20/20**. Gerçek Sonsuz Mod açıldı; net yatay sayfa taşması ve ikincil hedeflerin ilk ekrandan çıkması görülmedi. Yerel dil ayarı, eksiksiz çeviri kanıtı değildir; fiziksel cihaz değildir.

### 6 Aralık 02.00 — ilk gerçek menü dilimi
- **09 ürün kodu:** [gerçek paket ekranı, dalgaya devam kanıtı ve test adımları](docs/visual-preview/arrival/README.md). Zindan ve Arşiv artık doğrudan açılır; Hesap/Başarımlar açılır bölümde. Mevcut Story önizlemesi ve görevden dönüş korunur. Aktif oyunun doğrulanmış dalgası görünür; yeni kayıt biçimi veya kaydetme davranışı yok. Sahne ve font yerel paketle geliyor.
- **10 kısmen tamamlandı:** 50.718 B özgün boyalı istasyon oyuna entegre ve offline pakette doğrulandı; başlık şimdilik tipografik Lost Signal. Bağımsız özgün marka işareti henüz yok. Animasyon ve tam mobil karşılaştırma 11–12'ye devam. Üretim Firebase, mağaza, Android cihaz, main ve dağıtım değişmedi.
- Yerel doğrulama: paketlenmiş webde 4 boyut × Chromium/WebKit **8/8**; iki yatay boyutta dört dil değişimi; gerçek Zindan/Arşiv/Sezon/Etkinlikler/Görevler rotaları; kayıtlı dalga 8/rövanş 10 yeniden açılış ve dil değişiminde byte düzeyinde aynı kayıt; **30/30** mevcut save regresyonu. Önceki tipografi/Hikâye önizleme/etkinlik testleri Chromium'da geçti. GitHub CI ayrı kanıt, henüz sonuç alınmadı.

### GitHub: üst üste iki taslak; otomatik birleştirme yok
- [Taslak #162](https://github.com/1rid3mon/towerv1/pull/162) yalnız revizyon farkını göstermek için önceki [#161](https://github.com/1rid3mon/towerv1/pull/161) dalını (`dot/visual-five-1300`, başlangıç `3df0446`) hedefler. Revizyon dalı o çalışma görüntüsünün devamıdır ve #161'deki değişikliklere bağlıdır.
- #162'yi birleştirmek canlıya yayın anlamına gelmez; inceleme sırasında da birleştirmeyin. Daha sonra geliştirici ana dala geçiş isterse önce #161 içeriğini ve çakışmaları değerlendir, ardından #162'yi gerekirse yeniden ana dala hedefle, testleri **son hedef ve SHA** üzerinde yeniden doğrula. Branch koruma ve canlı dağıtım durumunu ayrıca kontrol et.

### Erken 02.30 dilimi — özgün işaret, düğme ve geçiş
- **10–12:** 8.008 B saydam özgün anten damgası, tipografik ana marka yanında gerçek oyunda kullanıldı. Basış rengi anlık; hover yalnız farede, sistem veya oyun ayarında hareket azaltma açıksa kısa renk geçişi de kapalı. Geçiş odak veya geri davranışını bloke etmez. [Gerçek önce/sonra ve yeniden üretme komutları](docs/visual-preview/arrival/README.md).
- 4 tarayıcı boyutu testine markanın doğru yüklenmesi, sabit yazımı ve taşmaması eklendi. 568×320 ve 844×390 yatayda dört dil. Dikey telefon ve tablet emülasyonu da var; fiziksel cihaz/üretim yok. Sonraki iş savaş HUD'u ve yükseltmede mevcut/yeni/fiyat farkı; kayıt algoritmasına dokunma.

### 6 Aralık 02.30 — Story regresyonu ve erken 03.00 savaşı
- Önceki PR SHA `94b90e2`: Android offline QA + Mobile meta acceptance geçti. [Security lab #1183](https://github.com/1rid3mon/towerv1/actions/runs/47580502629) kırmızıydı; Story iframe'inde yeni menü duraklatma butonunu kapatıyordu. CSS düzeltmesi `8a473fc` ve mevcut testte gerçek izolasyon iddiası. Aynı Story smoke Chromium ve WebKit’te **8/8**, gerçek mobil Story tamamlaması iki tarayıcıda da gerçekleşti. GitHub'daki yeni başın kontrolleri ayrı, bitmeden birleştirme yok.
- **13–14 tamamlandı:** [savaş HUD'u, yatay/dikey Atölye kanıtı ve test komutları](docs/visual-preview/combat/README.md). Kalkan ve can ayrıldı, asıl dalga görünür; boss-rövanş 10→8 ve hedef 10 korunuyor. ×1/×10/MAX önizleme gerçek stat/fiyat fonksiyonlarına bağlandı; 8/8 paket tarayıcı, 6/6 eski satın alma/alış bildirimi, 15/15 Node. Mevcut kayıt/ekonomi değişmedi.
- **15 devam ediyor:** özgün mat kum-çelik arazi adayı var; üretim render katmanına taşınmadı. Sonraki adım ilk bölgeye güvenli yerleştirip zoom/crop, düşman okunabilirliği ve yoğun tarayıcı ölçümleri; kozmetik temalar ve Story bundan etkilenmemeli. Fiziksel cihaz ve üretim doğrulaması yok.

### 6 Aralık 03.00 — Kör Kum ve küçük ekran
- **15–16 tamamlandı:** [önce/sonra, iki yük görüntüsü, dosya, test ve ölçüm sınırları](docs/visual-preview/arena/README.md). İlk bölgenin varsayılan Endless arenası özgün mat rasterla yenilendi. Yüklü değilse eski tema çalışır, Story ve özel temaların görünümü değişmez. Küçük yatayda ikincil Akın kısaltıldı; eylemi ve 44 px hedefi aynen çalışıyor.
- Yerel **8/8** arena, **4/4** eksik varlık fallback, **10/10** mevcut telefon/tablet dokunma, **6/6** mevcut telsiz/sis. 40 düşman sentetik çizim ölçümü fiziksel cihaz değildir. Sonraki iş Envanter/Arşiv: ilgili dört referans anı yeniden bakıldı (0:49, 0:57, 1:08, 1:17), kaynak kareler repoda yok.
- Önceki `f42266e` GitHub Android + mobil geçti. [Security #1185](https://github.com/1rid3mon/towerv1/actions/runs/47583401403): Story tarayıcı işi artık geçti; kırmızı kalan adım Story VM testinde gerçek teklif yardımcısı yüklenmediği için `legacyUpgradeQuote is not defined`. VM sınırına gerçek yardımcı eklendi ve yeni teklif iddiası eklendi, eski test/iddialar silinmedi. Yerel hedefli test 92/92; tekrar Story + komuta 81/81. Tam yerel Firestore emülatörü denemesi gereken JAR'ı indiremedi; yeni GitHub çalıştırması ayrı izlenir. Üretim Firebase'e bağlanılmadı.

### 6 Aralık 03.30 — Arşiv rafı ve iki CI tanısı
- **17 tamamlandı; 18 kısmen tamamlandı:** [gerçek önce/sonra ve doğrulama komutları](docs/visual-preview/archive/README.md). Dar ekranda ilk anda dört yerine altı tam eşya, filtreler yan yana, alt işlemler tek sıra. Kart seçmek harcamaz/takmaz/birleştirmez. Seviye, mevcut kopya, takılı ve gerçekten birleştirilebilir durum ayrı. 60 kimlik, sekiz nadirlik ve sandık ekonomisi değişmedi. StationArt eşlemesi: 15 boyalı, 45 eski çizim; son görsel kalite için 25–28'e devret. Dosyalar: meta-ui.js/css, tarayıcı testi, görsel kanıt ve 96 iş tablosu.
- CI: [46d4fb7 Android QA](https://github.com/1rid3mon/towerv1/actions/runs/47585867064) açılış arenası görüntü testini geçti, eski menfez deneyi yeni Kör Kum sahnesinde eski varlıkları arayıp zaman aşımına girdi. Güncel testte menfez testi yalnız yeni arka planın yüklenemediği durumu seçiyor, istasyon varlığı ve ödül kapağı iddiaları aynen korunuyor; normal yüklemeyi ayrı Android QA testi kontrol ediyor. [Security](https://github.com/1rid3mon/towerv1/actions/runs/47585867012) tarayıcıları geçti, Node yaratık çizimi dosya sınırı ise yeni arena yükleyicisini render.js içinde buldu. Yükleyici sahne modülüne taşındı; Node testi değişmedi, yaratık çiziminin yükleyiciye bağımlılığı yok. [Mobil kabul](https://github.com/1rid3mon/towerv1/actions/runs/47585867011) geçti.
- Yerel Node 312/312 (Firestore kuralları emülatör testi hariç), eski istasyon fallback 3/3 Chromium. Yeni commit'in GitHub kontrolleri ayrı doğrulanır; main ve üretim değişmedi. Sonraki 19–20: gerçek takılı eşyaya karşı öngörü/çıkarma ve filtre geri dönüşünü tamamla; yeni manuel Fuse ayrı iş.

### 6 Aralık 03.30 — ileri alınan eşya karşılaştırması
- **19–20 tamamlandı (silüet yenilemesi değil):** [tak/çıkar gerçek görüntüleri ve komutlar](docs/visual-preview/archive/README.md#eşya-kararı). MetaRuntime.compareWeapon(null) boş yuvayı yazarak değil, aynı savaş formülüyle öngörür; takılı pasif sahiplik bonusları korunur. Dokunarak tak/çıkar/dön, fiyat/kayıt etkisiz önizleme, filtre, kilitli eşya, kopya ve maksimum seviye kontrolü. Eylem sonrası odak korunur. Kopya işlemi hâlâ eski model; 29–32 ayrı.
- Dosyalar: meta-runtime.js, meta-ui.js/css, archive-item-detail-browser.cjs ve Android QA. Chromium/WebKit 6/6 detay ve gerçek tak/çıkar, geniş Arşiv kontrolleri iki motorda 6/6. Bu sırada önceki GitHub çalıştırmaları sürüyordu; yeni commit'te birleştirmeden önce gerekli kontrolleri yeniden doğrula. 21–22 yoldaş/kozmetik ve görev/başarımdan devam et; eski davranışı tekrar kodlama.

### 6 Aralık 04.00 — Hangar, görevler ve Arşiv kabul düzeltmeleri
- **21–22 tamamlandı (arayüz ve doğrulama):** [önce/sonra ve yeniden üretim](docs/visual-preview/hangar-missions/README.md). Takılı/elde/kilitli kostümler ayrı; temiz yoldaş önizlemesi, notlar satır içinde, eski üstte açılan kutu yalnız bu alandan kaldırıldı. Savaş gücü, kristal ve Pass sahipliği değişmiyor. Görevde dönem başına hazırlanmış gerçek ödüller sayılıyor; alınanlar geriye gider. Eski başarım ekranının gerçek ana menü rotasıyla 37/6 ve 4 dili doğrulandı.
- Önceki 0bc6ebe [Security](https://github.com/1rid3mon/towerv1/actions/runs/47588515219) geçti. [Mobil meta](https://github.com/1rid3mon/towerv1/actions/runs/47588515218) iki motorda 11 px kopya/hazır etiketlerine takıldı; 12 px ve hesaplanan font kontrolü eklendi. [Android QA](https://github.com/1rid3mon/towerv1/actions/runs/47588515216) eski portre buton seçicisiyle yeni gerçek açılır filtreyi kullanmıyordu; test her görünümde gerçek kontrolü kullanıyor, 60 eşya ve tüm siluet ölçütleri korundu. Yerelde siluet 3/3, Node 312/312 (emülatör kuralları hariç). Tam web kabulünün dış CDN bağımlılıkları yerelde erişilemedi; bunu yeşil sayma. Son commit'in CI sonuçlarını sonraki turda doğrula.
- Sonraki 23–24: AFK ve günlük ikmal ekranlarının aynı ödül dilini kullanması, kesintisiz tek hak talebi ve kayıt; kararma/geri dönüş mevcut davranış, yeniden icat etme. 45 eski eşya çizimi ve yeni Fuse planlandığı gibi açık. Canlı, main ve gerçek ödeme/reklam değişmedi.

### 6 Aralık 04.30 — günlük ikmal ve AFK Kampı
- **23–24 tamamlandı:** [önce/sonra, kısa yatay ve test](docs/visual-preview/supply/README.md). AFK: toplanabilir parça ana satır, hız ve sınır ayrı. Günlük: bugünkü otomatik ödeme ve sonraki günün gerçek miktarı, 7→1 geçişi ve kısa yatay çizelge. Ücret, kayıt şeması veya oynanış değiştirilmedi.
- Yerel Android QA web içeriği: iki tarayıcıda sekiz dokunmatik senaryo, gerçek AFK giriş/dönüş, kararmada sıfır güncelleme, 12 saat tavanı, kayıt/tek ödeme ve günlük cüzdan. Cihaz/pil veya gerçek backend ölçümü değil. APK varlıkları için aynı test Android CI'ya eklendi. Önceki cedb1e8: [mobil](https://github.com/1rid3mon/towerv1/actions/runs/47591217574), [Android](https://github.com/1rid3mon/towerv1/actions/runs/47591217575), [güvenlik](https://github.com/1rid3mon/towerv1/actions/runs/47591217603) geçti. Bu commit ayrı doğrulanır.
- Sonraki: 25–28 yeni boyalı eşya ikonları, sonra 29–32 yeni Fuse. Referans görsel kopyalama; 60 kimlik ve mevcut kayıt/satın alma davranışını koru. Eşya kanıtı küçük gerçek Arşiv ve siluet testi olmadan tamamlandı sayılmaz.

### 6 Aralık 04.30 — erken eşya sanatı
- **25 tamamlandı, 26 ve 18 kısmen:** [gerçek Arşiv öncesi/sonrası](docs/visual-preview/archive/README.md#boyalı-eşya-güncellemesi). Hasar odaklı sekiz eşyanın eski çizimde kalan beşi artık özgün bitmap; savunmadan beş ek parça. Toplam 25/60 boyalı, 35 eski. Kimlik, nadirlik, oran, ekonomi ve sahiplik aynı.
- 12 adayın ikisi 32px kontur eşiğinde benzediği için yayına alınmadı (weapon_15 Son Frekans, weapon_37 Kireç Plakası). On geçerli ikonla gerçek Arşiv/ödül testi 6/6, Node varlık testi 5/5. 32px min. kontur Chromium .167, WebKit .165; min. biçim+yüzey .262/.265. Test eşiği düşmedi. Gerçek cihaz değil. Değişen varlık listesi assets/station/foundry/early-paint-ART.md; anahtar eşlemesi data/station-art.js.
- Sonraki: 26 kalan savunma ile 27 hız/menzil; bu parçada yeni Fuse yok. Eksik ikonlar nihai ürün diye kabul edilmez. Ana dal/ödeme/canlı Firebase aynı.

### 6 Aralık 05.00 — Arşiv, ikinci boyalı tur ve günlük ikmal CI
- **18, 26, 27, 28 kısmen:** [karşılaştırmalı gerçek Arşiv](docs/visual-preview/archive/README.md#ikinci-boyalı-tur-savunma-menzil-ve-hız). 17 özgün bitmap daha; toplam 42/60. Hasar 8/8, savunma 17/18, menzil 9/17, hız 8/17; 18 açık. 60 kimlik, kayıt ve oranlar aynı.
- [dca330e Android QA](https://github.com/1rid3mon/towerv1/actions/runs/47593945998) gerçek APK tarayıcı test dizisinde takıldı. AFK provası saati 13 saat ileri alıp geri getirirken CI'nın saatinde ertesi günün ikmalini de alıyordu; test artık 13 saati aynı 04.00 ikmal gününde ve sabit UTC öğleden önce çalıştırıyor. Gerçek 7→1 ve otomatik ödeme beklentileri korunuyor. Yerel çevrimdışı eşdeğer pakette 8/8; uzak CI bu commit için ayrıca doğrulanır. Uygulamanın ikmal veya kayıt mantığı değişmedi.
- Yeni ikonların paket tarayıcı testi 6/6 (Chromium/WebKit); 32px minimum kontur .162/.160, biçim+yüzey .306/.321. Node varlık testi 5/5. Bir sonraki adım: eksik 18 varlığa aynı kalite eşiği; sonra ayrı committe manuel Fuse ve geçmiş kayıt geçişi. Fiziksel cihaz ve yayın testleri açık.

### 6 Aralık 05.00 — Arşiv çizimleri, tamamlanan kapsam
- **18, 25–28 tamamlandı:** 60/60 ekipmanın normal yolu 60 farklı özgün 192×192 saydam WebP (toplam 644.220 bayt). Mevcut kimlik/düşme/nadirlik/kayıt ve ödül hesapları değişmedi. [Nova Çiçeği önce/sonra ve gerçek yatay ekran](docs/visual-preview/archive/README.md#koleksiyonun-tamamı-boyalı). Ön plan cam/plastik parlaklığı veya vektör yerine mat boya, küçük ölçekte farklı kontur.
- Aynı 32px kabul eşikleriyle 6/6 tarayıcı; Chromium/WebKit en yakın kontur .162/.160, biçim+yüzey .306/.331. Node 5/5 varlık testi. 52 numaranın benzer ilk taslağı reddedildi, yeni kancalı siluet geçti. Fiziksel telefon testi yapılmadı. GitHub Actions son commit için ayrıca kontrol edilir.
- Sonraki adım 29–32 manuel Fuse: kopya seviyesi temelli kayıt geçişi, atlanabilir sunum, tam işlem ve tekrar tuşu testleri. Kalıcı relikler, yeni sandık animasyonu ve zindan bu çizim teslimine dahil değil.

### 6 Aralık 05.30 — elle Fuse, kayıt geçişi ve kanıt
- **29–32:** [kayıt şeması, tekrar üretim, telefon görüntüleri ve gerçek oyun videosu](docs/visual-preview/fuse/README.md). Aynı eşya ve seviye. Common 10, Legendary 2, ara gruplar 8/6/4; 60 eşya ve sekiz nadirliğin aynı oranları. Yeni çekimler Lv1 olarak birikir; ödül dönüşümü ve otomatik Fuse yok. Ekipmanda toplu işlem kaldırıldı; Protokol aynı.
- Her açık Fuse onayı gerçek stok, eşya, seviye, sahip ve Operations revizyonuna bağlı. Tek commit kaydı, 13→3+1, 2→üst seviye, takılı kimlik korunuyor. Önceki Operations belgesi birebir yedekleniyor; kota reddinde yazma yok, eski kayıt durur. Gelecek şema geriye çevrilmez. Yükselen kozmetik, market, kayıt güvenliği veya sunucu özelliği diye raporlama; Firebase/cihaz testi ayrı.
- Onay kartı küçük ekranlarda okunur; 520ms atlanabilir sonuç, hareketi azalt modu, yalnızca başarıda çalan kayıt kaynaklı `forge` (konsol ses ayarına bağlı). Video sessiz. Chromium/WebKit üç boyutta onay/iptal, çift dokunma, gerçek imzalı legacy yüklemesi, tekrar açılış, takılı yuva. Test: 10 saf stok, 4 Operations yedek/kota/rollback/gelecek şema, ses ve mevcut envanter/tekli-onlu ödül regresyonları. Bulunup giderildi: modal yeniden çiziminde bağlantısı kopan canlı toast düğümü yeniden kullanılmalıydı; sonuç artık güvenli kapanıyor.
- **Önceki 57aeba5:** [Mobil](https://github.com/1rid3mon/towerv1/actions/runs/47596425707), [Android](https://github.com/1rid3mon/towerv1/actions/runs/47596425642), [Güvenlik](https://github.com/1rid3mon/towerv1/actions/runs/47596425655) yeşil. Bu yeni değişiklik ayrı CI gerektirir.
- Sonraki 33–36: yeni kasa türleri ve gerçek sonuç animasyonu, 1/10 kesin teslim, fiyat/şeffaf oran ve Fuse hız modeli. Fiziksel cihazlar, canlı Firebase, Play ve ödeme hâlâ doğrulanmadı.

### 6 Aralık 06.00 — Arşiv ikmali, Sezon kapsülü ve teslim makbuzu
- **33–36:** İki özgün boya varlığı (kapalı/açık), kısa mekanik açılış ve gerçek tekli/10'lu ödüller. [Önce/sonra, gerçek video, tekrar komutları ve ekonomi](docs/visual-preview/crates/README.md). Kasa kodu `meta-ui.js/css`; stok/çekiliş zaten `meta-model.js` → güvenli Operations işlemi. UI animasyonu başlatmadan önce tek işlem; sahne bitişi ve atlamayı ödül kaydı için kullanmayın.
- CI: Önceki Fuse SHA `240a68a` Mobile [47599614824](https://github.com/1rid3mon/towerv1/actions/runs/47599614824), Android [47599614826](https://github.com/1rid3mon/towerv1/actions/runs/47599614826), Security [47599614830](https://github.com/1rid3mon/towerv1/actions/runs/47599614830) başarılı. Yeni SHA'nın sonuçlarını #162'de ayrı doğrulayın.
- Açık odak: ilk herhangi bir Fuse ortanca 79; belirli en üst eşya için 2.372 çekiliş. Oran/fiyat değişmedi. Daha ileri ekonomi turu beta süresinde doğal kristal geliri ve garantili, ücretsiz hedefli ilerleme yoluna bakmalı. Sonraki 37–40: kalıcı relik koleksiyonu, kaynak ve yükseltme; zindanın iki geçici perk'ü ödül veya kalıcı relik sayılmasın.

### 6 Aralık 06.30 — kalıcı Sinyal Relikleri
- **37–40:** Arşiv → Relikler; dört özgün paketli eser, sektör 1–4 ana boss’larından açılan keşif, tek takılı yuva, beş seviye ve Parça maliyeti. [Gerçek ekran/video, etkiler ve yeniden üretme](docs/visual-preview/relics/README.md). Eski zindanın yalnız oturumluk siper/mercek bonusları ayrı kaldı.
- Model `data/relics.js` + Operations kaydındaki `permanentRelics.version=1`; UI `meta-ui.js/css`, hesap ve kayıt revizyonlu yükseltme `meta-runtime.js`; dört savaş noktası `engine.js`. Gelecekteki alt şema bilmeden yazılmaz; önceki sürümle açıp yeni relik kayıtlarını üstüne kaydetmeyin. Cihazlar arası bulut relikleri ve fiziksel cihaz henüz doğrulanmadı. Tarayıcı testinde aynı mermi 200→213, hasar 220→210, yoldaş 377→394; 4 ana isabet bir ek yankı. 6/6 paket senaryosu, 52/52 hedef Node.
- Sandık SHA `ab73e61`: [Mobile 47601513890](https://github.com/1rid3mon/towerv1/actions/runs/47601513890), [Android 47601513784](https://github.com/1rid3mon/towerv1/actions/runs/47601513784), [Security 47601513727](https://github.com/1rid3mon/towerv1/actions/runs/47601513727) başarılı. Yeni relik SHA kontrolleri ayrı.
- Sıradaki kritik bölüm 41–56: tek iyi tam ekran Kör Röle zindanı. Eski denemeyi sessizce ödüllü hâle getirmeyin; gerçek zafer ve yazma onayı olmadan ödül yok. Geçici destekleri relik yuvası veya sandık ekonomisine bağlamayın. Önce rota, mod/ilerleme sınırları ve dokunmatik savaş temelini kurun.

### 6 Aralık 07.00 — Kör Röle giriş dilimi
- **41 ve 43 tamamlandı:** önceki küçük prova ve iki referans kaydı zindan özelinde denetlendi. Ana menüde Zindan artık `dungeon-route.js/.css` ile opak tam ekran sefer listesine, özgün Kör Röle kapak çizimine ve rota özetine açılıyor. Sadece mevcut rota var. [568×320 önce/sonra ve test yönergesi](docs/visual-preview/dungeon/README.md).
- **42 kısmen tamamlandı:** oynanabilir eski prova şimdilik ayrı, ücretsiz ve ödülsüz. Modal katmanları eşzamanlı üst üste açılmaz. Kapatınca özet, sonra liste, sonra ana menü; Android QA Geri de aynı sıra. Bu değişiklik savaş motoru veya save şemasını değiştirmedi.
- **44 kısmen tamamlandı:** `data/dungeon-progress.js` sıralı üç zorluk, sadece ilk temizlemede 22/34/48 Parça ve daha iyi süre için saf karar modeli. Model oyuna ödül yazmıyor. Hedef bağlama: sadece gerçek terminal zaferden hesap bağlamıyla imzalı Operations işlemi, sonra reload/başka hesap/yetersiz kota ve aynı terminalin tekrar reddi. Üretim, main ve fiziksel cihaz değişmedi. Sonraki öncelik: üç ayrı oda davranışı, tam ekran aktif savaş, boss telgrafı ve kaybetme/kazanma; yeni zindan için gerçek video henüz yok.
- Bu dilimde paketlenmiş ve yerel bağımlılıklı web, 568×320 / 390×780 / 1180×820, Chromium+WebKit **12/12**; ana menü dokunmatik Chromium **4/4**, hedef Node **11/11**. Önceki relik `d4f6544` üç GitHub workflow yeşil; yeni commit için ayrı CI beklenir.

### 6 Aralık 07.30 — Kör Röle ilk tam oynanabilir rota
- **42, 45–47 tamamlandı; 48 kısmi.** Ana menü → Zindan → Rota dosyası → **Sahaya in**. Üç özgün boyalı zemin ve gerçek farklı oda oynanışı: Koridorda yön ve yakın düşman, Haznede basınç hattı, sonda yan yaratığı olmayan boss. Nöbetçi dokunma/sürükleme veya klavye, ayrı itki, süreli ve okunur bölge uyarısı. Eski prova ayrıca durur.
- `dungeon-field-core.js`: izole 20 ms ve en fazla 100 ms telafi, saf state/terminal; `dungeon-field.js/.css`: açık modal, sanat, HUD ve işlevsel sonucu gösterir. `DungeonField.open` şimdi bir ödülsüz saha provası başlatır. Kayıt şeması/ürün erişimi değişmedi. [Üç oda, kayıp ve gerçek 28,6 sn tam zafer videosu](docs/visual-preview/dungeon/field/README.md).
- Chromium/WebKit üçer boyut (568×320 / 390×780 / 844×390) **6/6**; dört yatay koşulda gerçek dokunmatik zafer ve hareketsiz yenilgi, dikeyde düzen/yenilgi/geri. Ana kayıt/cüzdan eşit. Önceki rota ve prova ayrıca Chromium **6/6**, yeni çekirdek **6/6**. 07.00 commit'i `25e5ded`: GitHub üç kontrol geçti; bu dilimin yeni CI sonucu ayrı.
- Özgün boyalı Röle Nöbetçisi eklendi; sırada telegraphta detay ve boss giriş/ölüm/zafer animasyonları; `data/dungeon-progress.js` ilerleme testini canlı olmayan yerel hesap bağlamına atomik bağla (44 açık), oyuncunun girişte doğru ödül/zorluk bilgisini görmesini sağla ve iki kez ödül/kota/UID/yenileme testi. Cihaz, gerçek Firebase, ödeme ve main değişmedi.

### 6 Aralık 08.00 — geri bildirimle savaşın yeniden tasarlanması
- 07.30 görsel dilimi ürün olarak reddedildi; önceki teknik testler geçerliliğini koruyor, satış kalitesi onayı değil. Ana mod, önceki Kör Röle ve kayıt değişmedi. 46/47 yeniden kısmi olarak açıldı; 48/49 kısmi; 96 numara ve 48+1 uyanış aynı.
- [Yeni Kör Röle pilotu, referans ölçümü ve sıradaki işler](docs/visual-preview/dungeon/pilot/README.md). İzole `relay-pilot.html` gerçek, otomatik ateşli kule savunma; ayrı `dungeon-relay-pilot-core.js` 20 ms saf sim. İki düşman rolü, kalkanı kırma, zamanında Siper ile karşı saldırı şarjı, değişen üç boss saldırısı, savunmasız pencere, çöküş ve sonuç. 51,06 sn saf simülasyon zaferi, oyuncu müdahalesi yoksa kayıp. Bu, 45–90 sn ürün kabul videosunun yerine geçmez.
- Beğenilen arena korunup kenardan kenara açıldı; sol kule, sağ tehdit, alt iki eylem ve ayrı boss canı. Yeni Nöbetçi ortak ışıklı dört gerçek raster pozla çalışır. Geçici efektler hâlâ baştan ele alınmalı. Bu denemede mevcut kullanıcı rotası, kayıt, gerçek ödül, ödeme veya dağıtım yok. Sonraki: düşman/özellikle boss poz değişimi, farklı efekt dili ve ses, ikonlu ödül ve kalıcı ilerlemenin güvenli bağlantısı; sonra 45–90 saniye normal zamanlı gerçek kayıt ve karşılaştırma. Önceki commit `71be39c` üç GitHub kontrolü yeşil.
- Küçük ve geniş yatay gerçek paket Chromium/WebKit: **6/6** (iki motorda iki dokunma ile zafer, bir eylemsiz kayıp); çekirdek **4/4**. Yatay önce/sonra üç kare gözle değerlendirildi. İki normal düşmana da ayrı iki boyalı poz eklendi. İlk çekirdek ve UI prototipi; ticari yayın/ödül öncesi alpha test ve fiziksel telefon gerekli.

### 6 Aralık 08.30 — Pilot boss ve Nöbetçi animasyonları
- 46–50 kalite kabulü olmadan açık. Dört ayrı Röle pozu, dört yeni Nöbetçi pozu; üç saldırıya farklı hareket, ileri evrede iki isabet/tek karşılık şarjı, fiziksel metal sesleri ve ayrı ses düğmesi. [Uygulama, ekranlar ve kalan işler](docs/visual-preview/dungeon/pilot/README.md). Ana rota ve meta/hesap kayıtları değişmedi.
- Bir sonraki öncelik: tek pilotu dungeon-progress modeli ve doğrulanmış çıkış sözleşmesi üzerinden yalnız gerçek zaferde atomik hesap ödülüne bağla; kayıp/terk/çift callback, tanınmayan şema, depolama başarısızlığı, hesap geçişi ve yeniden yükleme kontrolü. Görsel sonuçta ödül, tekrar ve sonraki derinlik taranabilir olmalı. Yeni zindan veya gerçek ödeme, reklam ve yayın yok. Fiziksel Android/iPad ölçülmedi.

### 6 Aralık 09.00 — Kör Röle yerel önizleme ödemesi
- Dinamik çalışma sırası: 51/52 tekrar doğrulanıyor; tek kalite dilimi henüz ürün kabulü değil. Yerel Türkçe kullanıcı ile sadece taslakta `?relay-preview=1` üzerinden Kör Röle, karşılaşma sonunda ilk seferde 22 Parça verir. Doğrudan pilot ve normal üç odalı prova ödeme yapmaz. [Çalıştırma, sınırlar ve kanıt](docs/visual-preview/dungeon/pilot/README.md).
- `data/dungeon-progress.js` V1, ana meta sanitize ve imzalı yerel operasyon zarfının güvenli işlem yoluna bağlı. Önizleme köprüsü kazanma durumunu iframe'in canlı oturumundan ve aynı yerel kullanıcı nesnesi üzerinden alır; sunucu, ödeme veya sıralama güvenliği değildir. Önceki düşük şema ya da boyut sorunlarına karşı raw zarf değişiklik kontrolü, yeniden deneme ve tekrar ödülü engeli çalıştırıldı. Kalan: yardım robotu, telefon performansı, sonuç ve gerçek oynanışın ürün görsel değerlendirmesi; ikinci derinlik hazırmış gibi gösterilmez.

### 6 Aralık 09.00 turu devamı — Mekik pilotu
Yeni yoldaş yalnız Kör Röle pilotunda. Kırıcı'nın eski 56 boss hasarını iki gerçek isabete ayırır (44+12); kapalı çekirdeğe/şarj yokken çalışmaz. Özgün dört WebP, tek amaçlı rol. Kalıcı yoldaş koleksiyonu, ilerlemesi veya ikinci zindan yok. Sıra: son oynanışın gerçek normal hızda, sesli ve bütün ödül akışıyla çekimi; telefonu taklit eden 568×320 ve 844×390 görüntü kontrolü; eski üç odalı 29 saniyelik video ile karşılaştır. Fiziksel cihaz olarak sunma.

### 6 Aralık 09.30 — Normal rakip hareketi ve zeminde yıkım
- Pilot 12 gerçek boyalı kare kullanır: Kesici, korumalı ve korumasız Siperli ayrı adımlar/tepki/enkaz. Poz döngüsü mesafeye bağlı, az hareket seçeneği uygulanıyor. Hareket zarfı, 9 normal rakip, şarj, ödül ve canlı ana rota değişmedi. Zaferde Röle gövdesi çökmüş kalır. [Kanıt ve tarayıcı testi](docs/visual-preview/dungeon/pilot/README.md).
- Üretim/cihaz kalite doğrulaması ayrı. Bir sonraki kullanıcıya yararlı iş: bir sonraki ana öncelikte tanıtım sayfası veya envanterin telefon boşlukları ve pratik kullanımını, aynı kalite standardını bütün oyuna otomatik yaymadan iyileştirmek; ya da savaşla ilgili kullanıcı yönü gelirse bu tek pilotta önce onu düzeltmek. Operasyonun kalan 96 kalemi TSV'de; test taslağı main'e geçmedi.

### 6 Aralık 10.00 — Pilot hareketi ve takılı donanım
- Nöbetçi hedef hattına göre adım/iz ve ayrı Kırıcı/hassas vuruş pozlarına sahip. Yerel önizleme gerçek takılı silah ve reliki bir kez sefere girerken alır (mevcut hesap zarfından); sınırlı savaş etkileri ve canvas izleri sadece pilotta. Eşya/relik stok ve seviyeleri değiştirilmez. [Varyantlar ve rakamlar](docs/visual-preview/dungeon/pilot/README.md).
- Ödül 22 Parça ve aynı güvenli yazma kuralı. Yeni zindan, live, Play, Firebase, ödeme ve reklam yok. Sıra: mobil okunabilirlik (özellikle beceri dolumu ve hedefin aldığı şarj tepkisi), seçenekler ve tutarlı reduced-motion doğrulaması; bir daha yeni savaş kaydını ancak belirgin kalite farkı varsa kullanıcıya gönder. Ekran ölçeğini veya büyük render kutularını ana oyuna yayma.

### 6 Aralık 10.30 turu — Tek Kör Röle karşılaşmasında karar HUD'ı
- İlk 9 tehdidi sayan gösterge boss gelince kalkar; isimli can çubukları ayrıdır. Bir küçük sayaç bossun darbeye kalan gerçek süresini, ardından Kırıcı için çekirdek açığını gösterir. Eylem hedefleri yatay iki boyutta ve dar dikey ekranda 44 CSS px ve çakışmasız; ortamı ayrı bir panelle örtmez. [Önce/sonra ve sınırlar](docs/visual-preview/dungeon/pilot/README.md).
- Başarı ölçütü görsel/kullanıcı kabulü hâlâ açık; sıradaki çalışma aynı karşılaşmanın zafer ekranı, tekrar ve kilidi gerçekten açılabilen sonraki zorluk. Yeni dungeon/üretim/ödeme yok. Mevcut kayda dokunmadan ilk veri geçişi riskini kontrol et; pilot ve normal üç odalı rota ayrılığını koru.

### 6 Aralık 11.00 turu — Gömülü Kat seçimi, ödülü ve kaydı
- Yeni bir zindan değil, aynı Kör Röle sahasının ikinci zorluğu. İlk zafer kaydı onaylanırsa seçim açılır. Erken çift darbe, farklı kalkan dizisi ve 11 düşman. Balans kontrolü ve yeniden oturum testleri için [pilot notuna bak](docs/visual-preview/dungeon/pilot/README.md).
- İlk temizlemeler 22 ve 34 Parça; aynı imzalı yerel zarf üzerinden, tekrar ödeme yok. Simülasyon ve köprü ortak pilot spec'i kullanır; yalnız 1/2 etkin, üçüncü zorluk depoda tanımlı olsa da sunulmaz. Normal rota, prod, cihazlar, çevrimiçi sıralama ve ödemeler değişmedi.

### 6 Aralık 11.30 turu — Tarama ve çift darbede farklı gövde, sahada gerçek enkaz
- Bu tek savaşta üç boyalı Röle karesi ve saldırı temasının daha net görünmesi. Ana mantık, ödül ve diğer savaşlar değişmedi. [Kareler, teknik ayrım ve açık ürün kabulü](docs/visual-preview/dungeon/pilot/README.md).

### 6 Aralık 12.00 turu — İlk iki hamleyi ve kazanılan şarjı anlat
- [Kör Röle test girişi ve güncel durum](docs/visual-preview/dungeon/pilot/README.md). Siper/Kırıcı açıklaması yalnız girişte; şarj bildirimi ve yenilgi ipucu gerçekten o koşul oluşursa görünür. Hasar ve ekonomi değişmedi. Sırada yeni oyuncu için yardımsız oynama provası ve sahnenin ritmi, ürün onayı iddia edilmez.

### 6 Aralık 12.30 turu — İlk bossun tepki ipucunu genişlet
- İlk zorluk Siper ipucu 720 ms; Gömülü Kat 540 ms. Ortak g.prompts() sadece yönlendirir; hasar, savunma süresi/ödül ve giriş koşulları aynı. [Deney ve modelin sınırı](docs/visual-preview/dungeon/pilot/README.md).

### 6 Aralık 13.00 turu — Hat savunması ve gerçek düşman etkileşimi
- Sadece tek Kör Röle arenasında, işaretli Kesici-Siperli çifti aynı hatta taktik oluşturur. Kalkan hasarı yakalar; kalkan açılınca Kesici hızlanır. Normal hareket ve ödül kuralları korunur. [Oyunda ekran görüntüsü](docs/visual-preview/dungeon/pilot/README.md).

### 6 Aralık 13.30 turu — Düşmanı boyalı çevreye bağla
- Servis ağzı önce/sonra kareleri, zemine göre çizim ve konuma bağlı izler: [Kör Röle pilot notları](docs/visual-preview/dungeon/pilot/README.md). Savaş dengesi ve kayıt değişmedi. Bu revizyon yalnız tek test arenasında; sonraki görsel çalışma açılışın boş kalması ve farklı düşmanların saldırı duruşlarının okunurluğu.

### 6 Aralık 14.00 turu — İlk dalganın iki hattı
- İlk tanıtım vuruşu 0,78 sn öne; erken alt koridor kalkanlı çift + üst koridor korumasız Kesici. Son dalga ve ödüller korunur, Gömülü Kat aynı. [Önce/sonra, ölçüm ve teknik ayrım](docs/visual-preview/dungeon/pilot/README.md). Sonraki iyileştirme: Siperli ve Kesici'nin kendi saldırı duruşları gerçek sonuçlardan ayırt edilsin.

### 6 Aralık 14.30 turu — Siperli’nin baskı darbesi
- Siperli koruma rolünü sürdürürken önden okunabilir tek darbe atar; Siper/Kırıcı iki farklı savunma sağlar. İki boyalı kare, birim/simülasyon ve gerçek tarayıcı kanıtı [Kör Röle pilot notlarında](docs/visual-preview/dungeon/pilot/README.md). Kayıt ve ödeme işlemi yok; sıradaki ayrım hızlı Kesici’nin hareket ve saldırı rolü.

### 6 Aralık 15.00 turu — Kesici’nin sıyrılması
- Kırıcı sonrası korunan Kesici aynı hat içinde yana açılıp özgün iki pozla hızlanıyor. Ek otomatik hasar yok; [iki oyun karesi ve denge rakamları](docs/visual-preview/dungeon/pilot/README.md). Siperli’nin telegraph duruşuyla karışmaz. Sıradaki iş, parçacık sayısını artırmadan Nöbetçi ve Mekik’in bu hamleye verdiği fiziksel ve işitsel tepkiyi ayırmak.

### 6 Aralık 15.30 turu — Kör Röle çekirdeğinin isabet tepkisi
- Kırıcı ile takip eden Mekik ayrı okunuyor; gerçek ikinci temas olmadan efekt yok. [Kare ve mevcut değerler](docs/visual-preview/dungeon/pilot/README.md). Yalnız zindan örneği sürüyor. Asıl Sonsuz Mod 61–64 bekliyor: çizim, saldırı/uyarı, animasyon, iki dalga geri/rövanş bütünlüğü ayrı modda ele alınmalı.

### 6 Aralık 16.00 turu — Zindan sonuçları ve ayrı Sonsuz Mod denetimi
- Kör Röle zaferinde ilk ödül ayrı büyük görsel; tekrar zaferde yeniden ödeme yok. Yenilgide son darbe ve o denemedeki aşama, boss'a ulaşıldıysa kalan gövde, ardından doğrudan aynı zorlukta rövanş. Kayıt şekli değişmedi. [Sonuç akışı ve kanıt](docs/visual-preview/dungeon/pilot/README.md).
- **Sonsuz Mod'un mevcut davranışı, kod değişikliği değil:** `engine.js` içindeki `recoverFromDefeat()` geçerli boss yenilgisini iki dalga geriye, hazırlık moduna alır; `retrySectorBoss()` iki dalga iyileşme sonrası aynı bossu çağırır. Yükseltmeler korunur, hazırlık yenilgisi geri dönüşü tekrar aşağı itmez; `security-lab/overhaul-engine.test.js` bu vakaları doğrular. Bu tur ana modda 61–64 için yeni görsel/oynanış teslimi olarak sayılmaz.

### 6 Aralık 16.30 turu — Takılı donanımın gerçek savaş katkısı
- Kör Röle'de takılı silah ve seçili dört kalıcı relik kendi gerçek tetiklenme anında kısa bir bilgi gösterir. Siper zamanlaması ve boss uyarısıyla aynı alanı kullanmaz; eşyasız savaşta görünmez. Mevcut küçük hasar sınırları, kayıt ve ödüller değişmedi. Bu sadece pilot için; bütün oyun dengesi (67), yoldaş ilerlemesi ve gerçek cihaz incelemesi açık. [Uygulama ve test](docs/visual-preview/dungeon/pilot/README.md).

### 6 Aralık 17.00 — Dalga sonrası sezon ödülü, satın alım yok
- `MetaModel.earnSeasonWave()` yalnız mevcut Sonsuz Mod dalga işleminin içinden çağrılır. Gerçek dalga +10 XP; eşik geçildiyse ödül ve ilgili haklar aynı hesap işleminde otomatik kaydolur. Depo doluysa kazanılan XP tutulur; ödül silinmez, yer açılınca manuel toplu işlem veya sonraki uygun dalga ile alınır. Premium etkin değilse Premium ödülü yok. Açılmamış tarih/sezon ve gerçek ödeme değişmedi.
- Önceki katalogda 33 ücretsiz ödül basamağı var; son şartnamede 30 isteniyor. Mevcut kazanılmış/bekleyen ödülleri sessizce eksiltmeden sonraki takvime uyarlanmalı. 30/60/100 setleri ve geçişte kozmetik sahipliği mevcut testlerde regresyon olarak kontrol edilir; yeni çizimler/tam UI tasarımı bu turda yapılmadı. [Teknik davranış](SEASON_PASS.md).

### 6 Aralık 17.30 — 30 ücretsiz Sezon 2 kademesi, eski haklar aynı
- Hâlen önizlemedeki eski Sezon 1’in 33 kademesi ve unclaimed kazançları değişmedi. Yayın tarihi girilmemiş Sezon 2, 30 ücretsiz ve 100 Premium kademe: 37 kristali → 51 (60 kristal), 62 takviyesi → 65 (2 kullanım), 92 sandığı → 100 (2 sandık). Kaynak toplamları ve 30'daki ücretsiz kule aynı. 30/60/100'deki Premium setler ve önceki kozmetik sahipliği korunur. Tarih, ödeme veya yayın etkinleştirilmedi.
- UI ve kayıt aynı katalogdan okur. Önceki Mobile meta acceptance hatası (11 px otomatik ödül metni) 12 px yapıldı; kontrolün eşiği değiştirilmedi. Mevcut önizleme grafikleri ve ödeme test kapıları bundan bağımsızdır.

### 6 Aralık 18.00 — Satın alma karar çekirdeği taslakta
- Önceden ayrı yama olarak duran sunucuya özel iki kalıcı ürün çekirdeği bu dala taşındı: Sezon 1 Premium ve sadece alt bandı kaldırma. Güvenilir Play/kimlik/transaction adaptörleri takılana kadar çalıştırılan ağ yolu yok; istemci/Android QA varlıklarına ve Vercel girdisine eklenmez. 14/14 bellek içi test geçti, gerçek sağlayıcı/lisans test cihazı henüz yok. [Kurulum ve canlıya geçmeme koşulları](release-backend/README.md).
- Bir önceki Mobile meta hatasının nedeni ortak testte dalgadan kazanılmış mevcut sandık adedini sıfır saymaktı. Gerçek ödül miktarı azaltılmadı; test önceki stoğa tam artış ve ikinci tahsilatta sıfır farkı kontrol eder. 33 eski / 30 yeni sezon planı değişmedi.

### 18.30 TSİ — Ödüllü reklam altyapısı (75, kısmi)

- `release-backend/rewarded-authority.cjs` yalnız sunucuda kullanılacak izole alan
  modeli: yetkili hesaba süreli bilet, beklenen reklam/ödül bilgisi ve benzersiz
  işlem kimliği, bilet + makbuz + kazanımın tek işlemde yazılması.
- Aday ödül sıralamasız savaşta 30 saniye aktif savaş boyunca 2× saldırı hızı.
  Oyun süresi sayımı, ödül tüketimi, canlı bağdaştırıcı, SSV imzası, SDK,
  AdMob test reklamı, kalıcı işlem ve fiziksel cihaz denenmedi. Oyun içi reklam
  kapalı; oyuncuya reklam süresi garantisi yok. 9 bellek testi; ayrıntılar
  [sunucu notlarında](release-backend/README.md).
- Önceki satın alma/tutarlılık revizyonu (`95def69`) için GitHub Mobile Meta,
  Android Offline QA ve Security Lab başarıyla tamamlandı.

### Akşam öncelik değişikliği — Sonsuz Mod

Kör Röle açık işleri 44 ve 46–56 ertelendi, silinmedi; diğer 40 açık iş korunur.
Akşam hedefi 22.00 TSİ. 12 paket çalışma sırası, tamamlanma garantisi değil:
57–60; 61–64; 77–79; 81–84; 65–68; 80/85/86; 87–89; 90–92;
69–71; 72–74; 75/76/93; 94–96. İlk öncelik ana savaş görselleri.
Paket uzarsa doğrulanmamış işleri tamamlandı işaretleme. Kayıt ve güvenli
teslim kontrollerini sıkıştırma. Gerçek reklam/ödeme/yayın yok.

İlk görsel dilim: 4 boyalı düşman ve varsayılan kulenin ayrı seramik döner
başlığı; eski gövde, namlu hareketi, vuruş alanı ve kayıtlar korunur.
`?enemyArt=baseline` aynı sahnede karşılaştırma için. Eski çizimler tutuldu.
[Kaynak ve yatay tarayıcı test notu](assets/enemies/v17/dustworks/ART.md).

### 19.00 turu (erken, elle) — Yatay savaş şeridi ve ilk yürüyüş

- Yatay Sonsuz Mod: boss bilgisi sol uçta, Günlük Akın ve Görevler sağ uçta
  aynı şeritte. Aradaki boşluk sahaya dokunmayı engellemez. Geniş ekran telsiz
  kartı bu iki düğmenin altına alındı. Dikey ekranın akışı değişmedi.
- Normal Keşifçi için ayrı boyalı adım karesi. Adımı gerçek konum mesafesi
  seçer; duruşta ve azaltılmış harekette eski kareye döner. Diğer düşmanların
  özgün animasyonları ve Sonsuz boss sanat/atak revizyonu açık.
- Bulut tarayıcı ve yerel testler fiziksel cihaz testi değildir. 19.00 turu
  manuel başladı; kalan otomasyonlar 19.24, 19.54 ve yarım saat arayla 23.54
  finale kadar, 21.54 hedef kontrolü. Röle ertelendi, ana dal değişmedi.

### 19.24 TSİ — Sonsuz Mod / Zırhlı Titan

Sonsuz'un ilk boss ailesi özgün iki boyalı kareye geçti: nötr ve kaya
hazırlığında açık kıskaç. Yakın darbe ve kaya atışı mevcut savaş kuralından
ayrı okunur; can, hasar, süre ve ödül dengesi değiştirilmedi. Rövanş ekranı
gücün korunduğunu söyler. İki dalga geri, oyuncu seçene kadar gelişim,
yeniden yükleme, tek boss ve kota beklemeden zafer test akışında korundu.
Diğer boss ailelerinin yeni çizimleri, özel giriş/yara/ölüm animasyonları ve
gerçek cihaz kabulü açık. Kanıt sabit Dalga 5 test sahnesi, doğal dalga videosu
değil. Test: `security-lab/dustworks-boss-visual.cjs` ve
`security-lab/boss-readout-browser.cjs`.

### 19.54 turu (elle, 19.46 TSİ) — Sonsuz Titan vuruş ve ödül dili

- Gerçek boss hasarı: mevcut kaya uyarısından farklı, kısa ve mat seramik
  çizikleri. Ölünce mevcut parçacık sayısı, RNG tüketimi ve bütçe korunur;
  Titan zırh kırıntıları farklı biçimde çizilir. Hasar, ilerleme koşulu, kayıt ve
  ödül tutarları aynıdır. Düşük efekt modunda sade çizim, azaltılmış hareket
  modunda parçacıklar mevcut ayarlarla bastırılır.
- Düello fişinde +0 sayımı beklenmez. Kazanılmış üç para birimi anında,
  ayrı tonlarda; yatayda daha az yer kaplar. Varsayılan menüdeki ikincil
  bağlantı çekmecesi 150 ms açılır; hareket azaltmada anında açılır.
- Test: `security-lab/boss-readout-browser.cjs` (Chromium ve WebKit;
  fiziksel cihaz değil), sentetik Dalga 5→6 gerçek zafer/ödül yolu.
  Genel menü geçişleri, diğer boss/ödüller, yoğun sahne ölçümü ve ses turu açık.
- 19.54 alarmı elle başlatıldığı için tekrarlanmıyor. Kalan alarmlar 9 dk
  ileri: 20.33, 21.03, 21.33, 22.03 hedef kontrolü, 22.33, 23.03,
  23.33, 7 Aralık 00.03 final (TSİ). Asıl çizelge saati = alarm − 3 dk.

### 20.33 turu (elle) — Titan için gerçek kayıt foley'i

Kayayı hazırlayan mekanizmanın sürtünme/kilit sesi ve temasın tok darbesi
ayrıldı. Kaya kalkana da çarpsa tek darbe çalar, genel hasar sesi üstüne binmez.
Düşük öncelikli atış seslerine kısa bir ara veren miks; simülasyon, kayıt ve
görsel uyarı aynı. Yeni harici kayıt, sentezlenmiş efekt veya müzik yok.
Kullanılan metal kayıtlarının CC0 kaynağı [belgeli](AUDIO_PROVENANCE.md).

Doğrulama: `security-lab/audio-motion-polish-browser.cjs` (staged offline,
Chromium/WebKit; görsel uyarı anı, darbe/kalkan, sandık, ayrı ses tercihleri,
ses katmanları) ve `security-lab/audio-motion-polish.test.cjs` (ses aralığı,
ses sayısı, Fuse, kayıt malzemesi). Fiziksel cihaz/hoparlör, diğer savaş
rolleri ve tam görsel-işitsel kabul açık.

### 20.03 turu (elle) — Düşman animasyon ve yoğun savaş ölçümü

Düşman hareket tercihini kare başına bir kez çöz, oyun içi azaltılmış
hareketi raster adım ve gövdeye uygula. İşlem önceliği, hitbox, hedef,
kayıt ve model aynı. Düşman başına geçici aday dizisi ve adım geçmişinde
sürekli nesne oluşturulması kaldırıldı. Son performans kararı gerçek
oynanıştan; bu ölçüm fiziksel cihaz FPS sonucu değildir.

**Son zamanlama:** ilk sekiz iş (yeni oyuncu) 20.22'de başladı. Tek kalan
çalışma turu TSİ **20.42**: ikinci sekiz iş, sezon/mağaza ve son regresyon
ile devir. Eski 20.25/20.55 alarmları geçersiz. Final ayrı, **6 Aralık
23.00 TSİ**; o saatten sonra başka alarm yok.

20.03 ölçüm ayrıntısı: [canlı savaş kare süreleri](security-lab/LIVE_FRAME_PACING_TR.md).
32 hareketli düşmanla örnekleme tamamlandı; düzenli FPS artışı doğrulanmadı.

### Önceki 20.25 turu (elle) — Menü yükü ve eski envanter kaydı

- Soğuk açılışta 7 yerine 4 boyalı düşman gövdesi istenir. Raider, Amber ve
  Titan gövdesi menüde alınmaz: kaynak dosyaları toplam 51.786 bayt
  (~50,6 KiB) daha az açılış aktarımı; hiçbir varlık paketten silinmedi.
  Titan gövdesi ve kaya pozu dalga 4'te, doğrudan dalga 5'e girilirse
  boss doğarken ısınır. Yüklenene kadar mevcut çizim var; savaş bekletilmez.
- Sentetik eski, imzalı misafir envanteri açılırken ham kayıt aynen
  yedeklenir. Common/Legendary Fuse, iptal, çift dokunuş, takılı eşya,
  kalan kopyalar ve yeniden açılış doğrulanır. Veri şeması bu tur değişmedi.
  568×320, 390×780, 844×390, 1180×820 tarayıcı görünümü;
  Android/iPad donanımı, üretim hesabı, bellek ve ısınma ölçümü açık.
- Testler: `security-lab/equipment-fuse-browser.cjs`,
  `security-lab/endless-dustworks-art.cjs`,
  `security-lab/dustworks-boss-visual.cjs`.

### 20.25 kayıt turu (elle) — Çevrimdışı yeniden açılış ve emülatör

- Staged Android QA web dosyalarında ilk dalgayı oynama, sayfayı yenileme
  ve bağımsız Story sahnesi, 740×360 ve 1180×820 Chromium'da.
- Yeni test `security-lab/android-reopen-save-browser.cjs`: test misafiri
  yükseltmeyi dokunarak alır, kaydını bırakır, yeni sayfada tekrar açar;
  eski, kapanmamış oturum kilidi yenisine devredilir. Altın, dalga, seviye
  ve kayıt geçerliliği doğrulanır. Chromium ve WebKit 568×320 / 1180×820.
  Android QA CI, bu senaryoyu APK içinden çıkarılan dosyalarda koşturur.
- Yerel Auth + Firestore emülatörlerinde iki hesap/kayıt ve 46 Firestore
  kural senaryosu geçti. Üretim Firebase projesine veya gerçek hesaba bağlanılmadı; gerçek
  Google oturumu, üretimdeki kurallar, cihaz süreci ve çevrimiçi/çevrimdışı
  senkron yine açık. Doğrulama planı: [gerçek Firebase testi](security-lab/REAL_FIREBASE_TEST_PLAN.md).
- Durum kontrolü: Röle dışındaki 39 açık kalemin tamamı yetişmedi.
  Kod taslak dalda; ana dal ve canlı sürüm değişmedi. Yayın onayı verilmedi.

### 20.22 TSİ — İlk sekiz yeni oyuncu kontrolü

1. Soğuk açılış ve Sonsuz Mod girişi.
2. Zorunlu açılır pencere olmadan doğal Dalga 1 ve başlangıç bakiyesi.
3. İlk yükseltme; tam fiyat düşümü ve +1 seviye.
4. İlk sandık uyarısı dar ekranda dokunma düğmesine sığıyor.
5. Gerçek sandık çizimi ve bir kez 100 kristal düşümü.
6. Ödül otomatik takılmıyor; oyuncu takınca doğru eşya kuşanılıyor.
7. İlk dalga doğal oynanıyor; 14+ gerçek düşman, +3 Sinyal Kristali bir kez.
   Bu turdan önce bakiyeye geliyordu ancak fişte görünmüyordu. Fiş artık
   kredilenen +3'ü gösterir. İlave ödeme veya ekonomi değişikliği yok.
8. Yeniden açılışta Dalga 2, eşyası ve yükseltmesi korunuyor; ödül tekrarlanmıyor.

`FIRST_WAVE_JOURNEY=1 node security-lab/first-crate-browser.cjs <stage>`
bu hattı gerçek tarayıcı oyunu üzerinden yapar. Rekor dalga, ödül veya
envanter enjekte edilmez. Android QA CI, doğal dalgayı 568×320'de de
oynar. Cihaz ve gerçek hesap testi değildir.

### 20.29 sonrası — Sekiz ana iş için kapatma turu

Alt kontrol sayısını ana iş sayısı olarak kullanmayın. Hedef satırlar
**64, 68, 69, 70, 71, 72, 94, 95**. Sürüm kapsamı: çevrimdışı aday ve
tarayıcı regresyonları; gerçek cihaz, ödeme, reklam ve oyun yayını ayrı.

- Geçit üstünde artık sıradaki **gerçek ücretsiz ödül**, kademesi ve miktarı
  görünür. Boş kademeler atlanır; 30/60/100 setleri önizlenebilir, kazanılanlar takılabilir.
  Kazanılmış görünümde hangi setin takılı olduğu belirtildi. Sürüm 1'in 33
  eski hakkı korunur; tarih provasında Sezon 2 ücretsiz 30/Premium 100,
  90 gün, kilitli Premium ve önceki kozmetiklerin korunması sınanır.
- Tek boss, yenilgi sonrası iki dalga geri, güç toplayıp rövanş, yeniden
  yükleme ve sonraki üç sektör; donanım veya üretim iddiası yok.
- İlerlemiş misafir provası: Dalga 210 rövanş kaydı, prestij sonrası
  doğru kota ve 11 öldürmenin korunması, eski dolu defterin geçişi ve
  aynı dalga ödülünün tekrar alınamaması. Sentetik test kaydı kullanılır; oyuncu
  hesabına dokunulmaz.
- Testler: `season-pass-offline-browser.cjs`, `boss-readout-browser.cjs`,
  `starter-protocol-browser.cjs`, `sector-route-browser.cjs`,
  `late-reward-replay-browser.cjs`, `relic-browser.cjs`,
  `progression-loop-polish.browser.cjs` ve `crate-reveal-browser.cjs`.

### 20.35 sonrası — İkinci sekiz ana iş: mağaza, hareket, ses, kayıt

- Mağaza önizlemesi: Arşiv sandığının oyun içi kristal rotası çalışır.
  Kristal paketi ve Premium satışta değil; kozmetik önizlemesi ayrı açılır.
  Fiyat tahmini, sahte satın alma veya gerçek ödeme ağı yok.
- Menü hareketleri kısa, dokunma alanını oynatmıyor. Sistem ya da oyun içi
  hareket azaltmada geçişler kalkar. Ayarlar kapanınca odak bekletilmez.
- İlk ödülün tutarı sabit kalırken kısa bir fiş animasyonu ve gerçek kayıt
  sesi yalnız bir kez görünür/duyulur. Sandık ve Fuse, atla/kapama ve
  hareket azaltmada ödülü ikinci kez vermez. Sesin kökeni AUDIO_PROVENANCE.md.
- Sonradan gelen otomatik kayıt, parse edilemeyen veya eski imzasız kaydın
  saklanamamış orijinalini ezmiyor. Kota düzelince orijinal baytlar yerel
  yedekte doğrulanıp sonraki geçerli imzalı kayıt yazılır. Bu koruma misafir
  ve hesap anahtarlarını karıştırmaz; yedeksiz başarılı eşitleme bildirilmez.
- Firebase: yerel demo Auth/Firestore ve aday kuralların testi ile **canlı
  proje/gerçek Google/hesap silme/ağ geri dönüşü kabulü ayrıdır**. Gerekli
  canlı doğrulama, staging ve Play yayın işleri açık; üretime işlem yok.
- Çevrimdışı QA: araçla ağ kesme, aynı yerel profili tarayıcı kapanıp
  yeniden açılınca yükleme, eski oturum kilidinin temizlenmesi ve bağlantı
  gelince kayıt değişmezliği. Fiziksel Android süreç öldürme testi değil.

### 20.42 sonrası — Üçüncü sekiz ana iş: savaş, denge, yoğun sahne

- Beş boss ailesinin uyarısı gerçek saldırı durumundan okunuyor:
  Titan kaya/yakın, Vector atılma, topçu şarj/seri, Leviathan seri,
  Kryos dondurucu atış. Boşta ve menzil dışında yanlış tehdit yok.
  Dar yatayda uyarı aktifken giriş yazısı yer açar; Akın/Görevler açık kalır.
- Beş yoldaş rolü doğrulandı. Buzul Küresi hedefsizken ve daha güçlü EMP'yi
  bastıramayacağı anda beklemeye girmez; onarım dronu yararsız tetiklemez,
  gerçek iyileştirmeyi gösterir. 274'e kadar çarpan aynı. Sonrasında
  otomatik yoldaş çarpanı 2,5× sınırına oturur; 40/150/1000 dalga ve
  ekipman/relik etkileri test edildi. Tüm oyun ekonomisine sertifika değil.
- Normal isabet, kritik, zırh, gerçek kalkan ve frost ayrı malzeme
  geri bildirimi. Düşük harekette ve kalabalıkta bütçe korunur. Doğal CC0
  kayıtlar (hafif, zırh, emilim ve normal düşüş), boss ölümüyle üst üste
  bindirilmez. Bkz. AUDIO_PROVENANCE.md. Gerçek hoparlör/miks testi ayrı.
- 48 canlı düşmanlı iki tema ve iki telefon boyutunda iki motor test edildi.
  Dalga 101 test sahnesi gerçek hareket/mermi çalıştırır, sentetik dayanıklılık
  ayarı oyuncu dengesine yazılmaz. Yoğun WebKit örneklerinde takılma var;
  kayıpsız FPS veya fiziksel cihaz sonucu iddia edilmez. Geçici boya tuvali
  tür başına yeniden ayrılmıyor; bitmiş görsel değişmez. Ayrıntı:
  [kare ve varlık testi](security-lab/LIVE_FRAME_PACING_TR.md).

### 20.48 sonrası — Dördüncü ana tur: özgün raster ve efekt maliyeti

Nöbetçi ve Seramik Röle gövde/başlık/namlusu altı özgün boyalı WebP.
Kule dönüşü, geri tepme ve çoklu atış aynı. Beş normal yoldaşın 36 KB
boyalı rol atlası hem alanda hem kartlarda; kozmetikler ve haklar aynı.
21 sıradan düşman ve beş boss tabanı farklı raster. Bu tur sıradan
düşmanlarda 6 yeni hareket/atış karesi ve Hiperiyon/Kryos için 4 şarj/
atış karesi eklendi. Tam animasyon hedefi açık: toplam 4/21 sıradan
hareket ve 3/21 saldırı; Phantom ve Leviathan alternatif kareleri ve
boss giriş/yara/ölüm sekansları tamamlanmadı.

Çöl dekorunda 45 ayrı Canvas stroke yerine bir tane; kalabalıkta yarım
şerit, hareket azaltmada durgun. 48 düşmanla aynı yatay tarayıcı
senaryosunda çizim P95 Chromium 13,1→11,5 ms, WebKit 4→3 ms.
WebKit'in toplam kare aralığı iyileşmedi; gerçek telefon FPS iddiası yok.
Mevcut CC0 seslerde uyarı/ödül sırasında arka dokunun seviyesi kısa süre
0,24'e düşer, sonra geri gelir; Web Audio rampası iki tarayıcıda kontrol
edildi, fiziksel hoparlör testi değil.

Tekrar test: tower-painted-browser.cjs, enemy-dustworks-motion-browser.cjs,
painted-boss-poses-browser.cjs, painted-companions-browser.cjs,
audio-motion-polish-browser.cjs, desert-animation-budget.test.cjs ve
live-frame-pacing.cjs (security-lab dizininde).

### 6 Aralık 21.00 sonrası: Sonsuz Mod ve yayın provası

- Beş Sonsuz Mod bossu ayrı boyalı giriş/hazırlık/atak/isabet/yenilgi
  pozları kullanıyor. Gerçek atış veya hücum ve ödül sonrası dalga geçişi
  568×320 Chromium/WebKit'te beş boss için geçti. Testte başlangıç
  durumu kuruldu; fiziksel cihaz veya Kör Röle kabulü değil.
- Normal düşmanda 9/21 boyalı hareket, 9/21 boyalı saldırı; 12 tür eksik.
  Çizilen 18 poz için dört motor/boyut kombinasyonunda gerçek Canvas kontrolü.
- [Dar Arşiv filtreleri](docs/visual-preview/archive/README.md#dar-yatayda-filtre-yazısının-tamamı)
  dört dilde 44 px dokunma yüksekliğini koruyor. [Kare aralığı notları](security-lab/fps-playtest.md)
  fiziksel cihaz veya kararlı WebKit FPS iddiası değildir.
- [Play/AdMob sunucu adaptörleri](release-backend/README.md) 65 yerel alan testi
  ile sınandı. SDK/gerçek sağlayıcı, Firebase canlı erişimi ve ödeme/reklam
  yayını yok. QA APK/AAB yalnız çevrimdışı prova; hiçbir QA imzasını Play'e
  gönderme. Üretim erişim ve hesap kurulumunu yukarıdaki rehberden tamamla.

### 6 Aralık 21.09: Sonsuz Mod normal düşman hareketi
- 21/21 türün ayrı hareket ve saldırı pozları var (42 saydam WebP, iki
  boyalı alt poz; uzun kare-kare döngü değil). Kayıt şeması, hasar, sahiplik,
  çarpışma, hareket hızı ve saldırı aralığı değiştirilmedi.
- Ortak boyalı kayıtlar normal yükleme bütçesini aşmasın diye imge ile
  işlenmiş tuval sınırları ayrıldı. Açılış hâlâ dört gövdeyi önden okuyor.
- `node --test` 540/540 (FireStore emülatörü ayrı; 65 ticari test bu 540'a
  dahildir). 568×320 iki motor, 844×390 Chromium, ve tüm türler tek
  oturumda yükleme testi geçti. [Teslim dizini](docs/FINAL_TESLIM_TR.md).


### 6 Aralık 21.14: kapalı paket ve yayın doğrulaması
- [Teslim kanıt listesi](docs/FINAL_TESLIM_TR.md) ve [çevrimdışı gizlilik
  taslağı](docs/PLAY_GIZLILIK_TASLAGI_TR.md). Yayıncı/irtibat yer tutucuları
  henüz doldurulmadı; herhangi bir beyan yayımlanmadı.
- QA APK, AAB ve web ZIP içinde 461 web varlığı birebir aynı. ZIP
  localhost'tan iki motorla gerçekten oynandı ve yeni oyuncu kaydı-yükseltme-
  sandık-eşya-ilk dalga zinciri yeniden açılışa kadar geçti.
- İade mutabakatı veya doğrulanmış reklam hakkının 30 saniye etkin kullanımı
  sunucu test çekirdeğidir; pakete, gerçek sağlayıcıya ya da istemciye
  bağlanmadı. İzin ve erişim olmadan üretim işlemi yok.

### 6 Aralık 21.20 sonrası: yayın metni ve kullanım sözleşmeleri
- [Türkçe/İngilizce mağaza taslağı](docs/PLAY_MAGAZA_TASLAGI_TR_EN.md):
  çevrimdışı Sonsuz Mod, test kareleri ve çekim sırası. İngilizce Arşiv
  etiketleri düzeltildi; diğer İngilizce ekranları mağazaya göndermeden önce denetleyin.
- Onay kuyruğu ve reklamın bağlantı/iptal/tekrar akışlarının
  [yerel test sözleşmeleri](release-backend/README.md) eklendi. Gerçek
  sağlayıcı, fiziksel cihaz ve yayın izni hâlâ ayrı.
- [Fiziksel cihaz kabul kartı](docs/CIHAZ_KABUL_KARTI_TR.md): gerçek cihazda
  yapılacak sekiz kontrol. Boş sonuçları geçmiş saymayın.
