# Android sağlayıcı bağlantı provası

Bu ayrı demo uygulaması Lost Signal oynanabilir test kopyasını içerir; **yayın adayı değildir**. Çevrimdışı oyun QA'sıyla aynı imzaya, paket kimliğine, kayıtlara veya verilere sahip olmaz. Uygulama bir Google hesap bağlantısı oluşturmaz, hesap verisi göstermez ve ödül veya hak veremez. Billing/Pass içermez. Release varyantı yoktur.

- İlk düğme yalnız Google'ın [resmî demo ödüllü reklamını](https://developers.google.com/admob/android/rewarded#always_test_with_test_ads) ister. Yükleme hatası, gösterme hatası, erken kapama ve demo ödül sinyali ekranda ayrıdır. Demo SDK çağrısı cihazdan Google'a gider; bağlantı testi için seçerek basılır. Demo, gerçek AdMob hesabı/UMP izin mesajı/SSV/ödül entegrasyonunu ispatlamaz.
- Gradle 8.13, JDK 17 ve Android SDK 36 ile `gradle -p android-provider-probe :app:assembleDebug` çalıştır. GitHub iş akışı yalnız derler ve debug artefaktını kaydeder. Hesap/SDK cihaz kabulü ayrı elde yapılır; [kabul tablosu](../docs/ANDROID_TICARI_SAGLAYICI_KABUL_TR.md).

## Ayrı gizlilik provası
İki eşleşen AdMob kimliğini `LS_ADMOB_APP_ID` ve `LS_ADMOB_REWARDED_UNIT_ID` ortam değişkenlerinden ver. İkisi de boşsa genel demo kalır; tek veya farklı yayıncıya ait eşleşme reddedilir. Bu ayar ayrı `.configured` Android kimliği kullanır. Kullanıcı açıkça düğmeye bastığında UMP gizlilik durumunu günceller; gereken form/izin başarısız olursa reklam SDK'sına yükleme isteği geçmez. Gerekli hâllerde gizlilik seçenekleri yeniden açılabilir.

Bu yapı da **yalnız Google demo reklam birimini gösterir**. Panelin gerçek reklam birimi kimliği biçim/eşleşme ve gelecekteki sunucu yapılandırması içindir; bu örnekte hiçbir şekilde reklam isteği veya oyun ödülü üretmez. Google demo CI'sı gerçek hesaba bağlanmaz.

## Oyun içi test bağlantısı
Bu ayrı Android kimliği oyunun yerel paketini açar. Ana menüde **Test reklamı · ödül yok** yalnız native köprü o WebView'da varsa görünür. Tıklama yalnız açık ana menü çerçevesinden, tam yerel origin ile kabul edilir; sabit tek mesaj Android demo ekranını açar. Buradan Google örnek reklamı isteğe bağlı başlatılır. Native geri oyuna döner. WebView dış sayfa/network yükleyemez, ayrı native demo ekranı dışında Google isteği açılmaz. Bu köprü oyuna sonuç, izin, bakiye, hız çarpanı veya ödül iletmez ve normal web/çevrimdışı QA'ya eklenmez.

Önce `npm ci --prefix android-qa --ignore-scripts`; asset üretimi Gradle `preBuild` üzerinden çalışır. Gerektiğinde `node android-provider-probe/stage-game.cjs` ile hazırlayıp, Playwright kurulu iken `node android-provider-probe/game-probe-browser.cjs` ile asıl paketlenmiş oyun girişinde iki senaryoyu (normal web ve Android köprüsü benzetimi) kontrol et. Tam Android reklam oynatma ve doğrulanmış gerçek ödül ayrı testlerdir.
