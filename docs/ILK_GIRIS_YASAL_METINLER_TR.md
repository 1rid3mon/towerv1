# İlk giriş — kullanım koşulları ve gizlilik

Bu akış hukuk/yayın onayı almamış **Türkçe önizlemedir**. Canlıya çıkarmadan denemek için yerel test sayfasına `?termsPreview=1` ekle. Android çevrimdışı QA yapılandırmasında `QA_FIRST_ENTRY_TERMS_PREVIEW=1` ile oluşturulan paket ilk açılışta ekranı doğrudan gösterir. Varsayılan paket ve normal web girişinde taslak kapalıdır.

Koşullar ve gizlilik ayrı ayrı okunur. “Kabul et ve devam et” yalnızca gösterilen koşul sürümünü cihazda hatırlar; öğretici ayrı kalır, kayıtlar ve cüzdan değişmez, reklam/veri izni verilmez. Ayarlar'dan iki metne yeniden ulaşılır.

## Yayını açmadan önce

- Yayıncı adı, yetkili destek/gizlilik adresi, yürürlük tarihi, para birimi/iade bilgileri ve koşul sürümü kesinleştirilmeli; çeviriler ve hukuk/uyumluluk incelemesi tamamlanmalı.
- Reklamlı/ödeme alan gerçek AAB'nin SDK/izin ve veri akışı envanteri çıkarılmalı. Hesaplar, bulut kaydı, satın alma, reklam, analitik, saklama, silme ve alıcılar doğrulanmadan QA metni yayımlanmamalı.
- Onaylanmış gizlilik metni herkese açık bir URL'ye taşınmalı, hem uygulama hem Play Console'da bağlantılanmalı. Hesap açılacaksa uygulama içi ve harici hesap silme akışı doğrulanmalı.
- Koşulların kabulü, sözleşmeden bağımsız gizlilik/SDK bildirim ve rıza gerekliliklerinin yerine geçmez. Gerektiğinde ayrı akış, reklam SDK'sı kişisel veri işlemeye başlamadan önce test edilmeli. Bu önizleme hiçbir sağlayıcıyı etkinleştirmez.
- Önizleme kaydı üretim kabulü değildir; üretim sürümü ayrı kimlikle açıkça kabul edilmeli.

İlgili belgeler: [çevrimdışı gizlilik taslağı](PLAY_GIZLILIK_TASLAGI_TR.md), [Google Play Kullanıcı Verileri](https://support.google.com/googleplay/android-developer/answer/10144311), [hesap silme](https://support.google.com/googleplay/android-developer/answer/13327111), [Veri Güvenliği](https://support.google.com/googleplay/android-developer/answer/10787469).
