# Lost Signal · Web hesap ve bulut kaydı

## Kapsam

- Web sürümünde Google sağlayıcısı, E-posta/Şifre sağlayıcısı ve
  `towerv1-murex.vercel.app` yetkisi Firebase Console'da **3 Aralık 2026**
  tarihinde salt okunur kontrol edildi. Bu, gerçek OAuth girişinin başarıyla
  tamamlandığının kanıtı değildir.
- İlk web sürümünde Google + cihazda misafir yeterli; var olan kullanıcı
  adı/parola girişini kaldırmayın. Eski kullanıcı adı hesabı sentetik e-posta
  kullanır; gerçek e-posta ile parola kurtarmayı vaat etmeyin. Otomatik yönlendirme
  yerine Google seçici kullanılır. Açılır pencere engeli için anlaşılır hata
  gösterilir. [Firebase web Google giriş kılavuzu](https://firebase.google.com/docs/auth/web/google-signin).
- Sonsuz Mod oyun kaydı ve Hikâye ilerlemesi kendi UID kapsamlarında tutulur.
  Başka bir cihaz bulut kaydını değiştirdiyse Sonsuz Mod otomatik yazmayı durdurur;
  iki kayıt korunur. Kullanıcı açıkça buluttan yüklerse önceki cihaz kaydı aynı
  hesaba ait yerel bir kurtarma kopyasında saklanır.
- Arşiv, Pass ve İstasyon envanteri ayrı yerel kayıt kullanır; cihazlar arasında
  eşitlenmez. Bu verileri ana kayıt sanıp taşımayın. Cihazlar arası envanter için
  ödül tekrarını engelleyen ve değişiklikleri birlikte yazan ayrı bir taşıma
  testi gerekir.
- Android QA APK'sı çevrimdışıdır. Gerçek Android Google oturumu ve bulut kaydı
  için ayrı çevrimiçi uygulama çeşidi ve
  [Firebase Android Google girişi](https://firebase.google.com/docs/auth/android/google-signin)
  gerekir. Web popup'ını WebView'a kopyalamayın.

## Kural adayı ve tesisat

`firestore.rules` yerel emülatörle test edilen kural adayıdır. Hesap sahibi kendi
Sonsuz Mod/Hikâye belgelerine erişir; yeni kayıtların alanları ve türleri
sınırlanır. Eski ek alanlar kendiliğinden silinmez ve değiştirilemez. Mevcut
arkadaş isteği ve sıralama sınırları korunur. Yerel kayıt imzası, sunucu tarafı
hile denetimi veya ücretli hakların kanıtı değildir.

- `npm --prefix security-lab test`: sürümlenmiş kurallar ve istemci regresyonları.
- `npm --prefix security-lab run test:firebase-release`: yalnız loopback demo
  emülasyonunda parola ve sentetik Google kimliği, iki istemci, ayrı UID'ler ve
  eski kaydın yeni bulut kaydını ezmemesi. Gerçek Google hesabı kullanılmaz.
- Canlı kuralları **bu çalışmada yayınlamadık**. Üretimde bir yayın gerekirse
  önce mevcut sürümden geri dönüşü hazır tutun, ayrı staging tarayıcı
  kökeninde atılabilir gerçek Google hesabı ile giriş ve iki cihaz testi
  yapın. Üretim oyuncu belgelerine deneme verisi yazmayın. Hesap silme ve
  mağaza beyanları ayrıca doğrulanmalıdır.
