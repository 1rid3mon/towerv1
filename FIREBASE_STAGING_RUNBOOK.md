# Lost Signal: Firebase hazırlık testi

> Üretime geçiş kılavuzu değildir. Bu plan yalnızca ayrı Firebase hazırlık projesi ve üretilmiş test verileri içindir.

## İncelenen sürümler

- Web taslağı: `3b2feaf9eae49ab02ffa42da58dcf5e0bf4cf73c` (PR #145).
- Yerel referans: `d42f073affed4c9e6a1c9f33abc23de8e228801b`. Her iki sürümde kök `firestore.rules`, `firebase.json` ve çift emülatör yapılandırması aynı. Görsel ve oynanış değişiklikleri Firebase hazırlık projesi oluşturmaz.
- Bu repoda ayrı bir hazırlık projesi seçici yok. Normal web istemcisi hâlâ üretim projesine ayarlı. Hazırlık projesine yönlendirildiğini doğrulamadan mevcut web kopyasında hesap oluşturulmaz ve veri testi yapılmaz.
- `dev.lostsignal.towerv1.qa` çevrimdışı Android test uygulamasıdır. Manifestte internet izni yok, Firebase SDK scriptleri paketleyicide kaldırılıyor ve `connect-src 'none'` geçerli. Firebase web yapılandırması ortak kaynak dosyasında kalsa da bu paket çevrimiçi oturum açmak veya eşitleme yapmak için tasarlanmadı. Bu korumaları çevrimdışı pakette gevşetmeyin.

## Hazırlık ortamını kurma sırası

Yetkili Firebase/Google Cloud hesabı kullanın; parolayı, doğrulama kodunu, hizmet hesabı anahtarını veya kullanıcı verisini sohbetten istemeyin.

1. **Proje sınırı:** Özel, ayrı bir hazırlık Firebase projesi oluşturun veya yetkili mevcut test projesini seçin. Proje kimliğini not edin ve her işlemde hedefin bu olduğuna bakın. Faturalandırma yükseltmesi, üretim projesinin kopyalanması veya canlı veri içe aktarma bu test için gerekmez.
2. **Web uygulaması:** Hazırlık Firebase projesinde ayrı web uygulaması kaydı açın. Browser Auth için yalnızca hazırlık sitesinin kesin alan adını yetkilendirin. İlk turda e-posta/parola sağlayıcısı yeterli; Google sağlayıcısını bağımsız bir akış olarak ancak test edilecekse açın.
3. **Veritabanı:** Hazırlık projesinde Firestore'u kilitli başlangıç kurallarıyla açın. Bölgeyi seçmeden önce uygulamanın depolama ve mevzuat ihtiyaçlarını değerlendirin. Kök `firestore.rules` adayını sadece doğrulanmış hazırlık projesinde, aynı commit'ten çıkan istemciyle birlikte kullanın; geçici açık kurallar eklemeyin.
4. **Hazırlık derlemesi:** Hazırlık web derlemesine yalnızca o projeye ait herkese açık Firebase web yapılandırmasını verin. Derleme ve açılış, eksik veya üretim proje kimliğinde durmalı; üretim ayarlarına geri düşmemeli. Önizleme görünür bir TEST işareti taşısın; ağ trafiğinde Auth ve Firestore isteklerinin yalnız test projesine gittiğini ilk sentetik girişten önce doğrulayın.
5. **Android'i ayrı tutun:** Çevrimdışı QA paketi değişmeden kalır. Android'de bulut kaydı istenirse ayrı test paketi/uygulama kimliği, hazırlık Firebase Android kaydı ve uygun imza parmak izleri ile çevrimiçi bir uygulama çeşidi gerekir. Google girişi varsa mevcut web popup işlevini WebView'a kopyalamak yerine [desteklenen Android giriş akışını](https://firebase.google.com/docs/auth/android/google-signin?hl=tr) doğrulayın.

## Doğrulama sırası ve durma noktaları

| Adım | Gerçek ortamda beklenen sonuç |
| --- | --- |
| Misafir ve iki atılabilir hesap | Misafir oyunu çevrimdışı sürer; aynı tarayıcıda A → B → misafir → A zincirinde kayıtlar birbirine karışmaz. Firebase Auth e-posta olarak kullanıcı adından türetilmiş adres kullanır; gerçek e-posta ile kayıt veya parola sıfırlama varmış gibi beyan etmeyin. |
| İki cihaz/bağımsız profil | Aynı hesapla Hikâye ve Sonsuz Mod ilerlemesi ayrı ayrı eşitlenir. Yeniden yükleme, çevrimdışı dönüş ve daha yeni aynı dalga kaydı denenir. Bağlantı yokken cihaz kaydı kalır ve bulut başarı mesajı görünmez. |
| Eski kayıt ve kullanıcı adı | Temsilî anonimleştirilmiş V1/V2 kopyalarla başlatma ve geri dönüş doğrulanır. Eski sahipsiz cihaz kaydı misafirde kalır; geçersiz veya eski imzasız bulut kaydı sessizce kabul edilmez. |
| Silme ve kayıt saklama | Atılabilir hesapta yeniden kimlik doğrulama, iptal ve tekrar; Auth, iki kayıt, görünen skor, isim ve arkadaş kayıtlarının gerçek sonucu kontrol edilir. Firestore/Auth silmeleri tek işlem değildir. Belgelenmiş süre/gerekçeye sahip güvenlik kayıtları ayrı değerlendirilir. Uygulama dışındaki çalışan silme bağlantısı ve gizlilik beyanı [Play koşullarıyla](https://support.google.com/googleplay/android-developer/answer/13327111) eşleşir. |
| Gerçek Android | Çevrimiçi Android çeşidi tamamlandığında gerçek telefon, yeniden başlatma, ağ dönüşü, kimlik sağlayıcıları ve Cloud sync denenir. Çevrimdışı QA APK'sında bu testler **uygulanamaz**. |

**Geçiş şartı:** Başarısız veya denenmemiş adım varsa canlı yayın durur. Üretim verisi, üretim Rules sürümü ve Play Console beyanı bu kontrolün kapsamı dışındadır.

## Yerel kanıt

- `npm --prefix security-lab run test:firebase-release` yalnızca loopback `demo-towerv1-release` projesinde koştu ve 1/1 geçti. SDK düzeyinde atılabilir parola hesabı kaydı/tekrar giriş, misafir kısıtı, iki istemci, ayrı Hikâye/Sonsuz Mod kayıt belgeleri ve hesap sahibinin örnek kayıtları silmesi kapsanır. Tam uygulama silme akışı, Google girişi veya gerçek cihaz eşitlemesi bununla doğrulanmış sayılmaz.
- 54/54 hedefli Node testi geçti: kayıt sahipliği, gecikmiş yanıt ve zamanlayıcılar, kayıt imzası/geçişi, bulut çakışması ve hesap silme kontrolleri. `endless-account-saves.test.js` arayüz kaynak kodunu benzetimli Auth/Firestore ile çalıştırır; yönetilen Firebase bağlantısı değildir.

## Ayrı web test istemcisini derleme

Sahibinin doğruladığı ayrı projeden alınan **web uygulaması** yapılandırmasıyla repo kökünde çalıştırın:

```sh
node scripts/build-firebase-staging.cjs /private/staging-web-config.json /tmp/new-towerv1-test-web YOUR-STAGING-PROJECT-ID
```

Repo dışında yeni bir çıktı dizini kullanın. Derleme yerel çalışır; canlı proje kimliğini, uyuşmayan Auth alan adını ve hizmet hesabı JSON dosyasını reddeder. Kopyadaki canlı ayarları kaldırır, Auth ve Firestore'u aynı adlı test uygulamasına bağlar ve ekrana test ibaresi ekler. Girdiyi commit etmeyin ve kopyayı canlı oyunla aynı site kökeninde çalıştırmayın; tarayıcı o kökende yerel kayıtları paylaşır. Yetkili test hedefi doğrulanmadan alan adı, sağlayıcı veya başka ayar değiştirilmez.
