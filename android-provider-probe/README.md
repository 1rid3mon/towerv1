# Android sağlayıcı bağlantı provası

Bu ayrı demo uygulaması **Lost Signal oyunu veya yayın adayı değildir**. Çevrimdışı oyun QA'sıyla aynı imzaya, paket kimliğine, kayıtlara veya verilere sahip olmaz. Uygulama bir Google hesap bağlantısı oluşturmaz, hesap verisi göstermez, oyunun WebView'una köprü kurmaz ve ödül veya hak veremez. Billing/Pass içermez. Release varyantı yoktur.

- İlk düğme yalnız Google'ın [resmî demo ödüllü reklamını](https://developers.google.com/admob/android/rewarded#always_test_with_test_ads) ister. Yükleme hatası, gösterme hatası, erken kapama ve demo ödül sinyali ekranda ayrıdır. Demo SDK çağrısı cihazdan Google'a gider; bağlantı testi için seçerek basılır. Demo, gerçek AdMob hesabı/UMP izin mesajı/SSV/ödül entegrasyonunu ispatlamaz.
- Gradle 8.13, JDK 17 ve Android SDK 36 ile `gradle -p android-provider-probe :app:assembleDebug` çalıştır. GitHub iş akışı yalnız derler ve debug artefaktını kaydeder. Hesap/SDK cihaz kabulü ayrı elde yapılır; [kabul tablosu](../docs/ANDROID_TICARI_SAGLAYICI_KABUL_TR.md).

## Ayrı gizlilik provası
İki eşleşen AdMob kimliğini `LS_ADMOB_APP_ID` ve `LS_ADMOB_REWARDED_UNIT_ID` ortam değişkenlerinden ver. İkisi de boşsa genel demo kalır; tek veya farklı yayıncıya ait eşleşme reddedilir. Bu ayar ayrı `.configured` Android kimliği kullanır. Kullanıcı açıkça düğmeye bastığında UMP gizlilik durumunu günceller; gereken form/izin başarısız olursa reklam SDK'sına yükleme isteği geçmez. Gerekli hâllerde gizlilik seçenekleri yeniden açılabilir.

Bu yapı da **yalnız Google demo reklam birimini gösterir**. Panelin gerçek reklam birimi kimliği biçim/eşleşme ve gelecekteki sunucu yapılandırması içindir; bu örnekte hiçbir şekilde reklam isteği veya oyun ödülü üretmez. Google demo CI'sı gerçek hesaba bağlanmaz.
