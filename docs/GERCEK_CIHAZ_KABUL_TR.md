# Lost Signal · Gerçek cihaz kabul fişi

**Cihazlar:** Infinix Hot 40 (Android QA APK) ve iPad Air 13″ M3 (Safari web). Başlangıç turu yaklaşık 10–15 dk/cihaz; ilerlemeye bağlı dalgalar ek süre alabilir. FPS ölçümü ayrı ve isteğe bağlıdır; ölçemediysen “ölçülmedi” yaz. Bu fiş boşken #85 ve #88 gerçek cihaz açısından açıktır.

- **Sürüm / APK adı veya web URL’si:** __________ · **Tarih:** __________
- **Android / WebView sürümü:** __________ · **iPadOS / Safari sürümü:** __________
- **Yön / yenileme hızı (biliniyorsa) / güç tasarrufu / efekt ayarı:** __________

## 1. Doğru sürümü aç

- **Infinix:** Yalnız geliştiricinin gönderdiği imzalı **QA APK**’yı boş bir test kurulumunda aç. Önceki QA kaydını koruyarak yükseltmeyi deniyorsan önce **dalga, bir görünüm, takılı eşya ve sandık adedini** not et. Paket kimliği ve imza aynı, sürüm kodu daha yüksek olmalı. Kurulum reddedilirse **silme, veriyi temizleme**; hatanın ekran görüntüsünü al. QA çevrimdışı çalışır; Google girişi, bulut kayıt, reklam ve satın alma testlerini bu pakete yazma. AAB telefona doğrudan kurulmaz.
- **iPad:** Geliştiricinin aynı revizyon için verdiği test adresini **Safari**’de aç; APK iPad’e kurulmaz. Her testte aynı adresi ve normal Safari profilini kullan; başka alan adı, gizli sekme ve Android QA APK ayrı kayıt ortamlarıdır. Hesapla giriş veya canlı satış denemesi gerekmez.

## 2. Aynı kısa turu iki cihazda da yap

| Adım | Beklenen | Infinix / iPad · kanıt |
|---|---|---|
| **Savaş ve dokunma:** Sonsuz Mod’a gir; Hasar/Zırh’a dokun, Ayarlar’ı aç/kapat. | İlk ipucu yükseltme butonunu kapatmaz. Tek dokunma tek işlem; Ayarlar açıkken savaş durur, kapanınca önceki durum korunur. | ___ / ___ · ekran/klip ___ |
| **Döndürme ve geri:** Bir düşman ve mermi görünürken duraklat; yatay→dikey→yatay döndür. Arşiv/Ayarlar açıkken de tekrarla. Android’de Sistem Geri, Safari’de uygun kapat/geri kontrolünü dene. | Savaş alanı tuvale oturur; HUD, çentik/kenar ve dokunma hedefleri taşmaz. Kule canı/dalga değişmez; mermi veya düşman konumu kuleye göre sıçramaz. Geri yalnız öndeki paneli kapatır. | ___ / ___ · klip ___ |
| **Kum Feneri giriş provası (#163 varsa):** Yeni, boş profilde oyunu ilk aç; prova daveti savaş başlamadan görünsün. Bir tur Atla, bir tur Ayarlar → Öğreticiyi tekrar oyna. | Sarı kesikli hedef görünür. Gerçek para/eşya/ilerleme değişmez. #162 tek başına giriş provasını içermez. | ___ / ___ · klip ___ |
| **Savaş içi Kum Feneri uyarısı:** Dalga 6 veya 7 başında sahayı izle. Belirince sürükle-bırak, sonra ayrı bir dokunuşla aç. Kaçırırsan **Tarama**’dan uyarıyı aç. | Sürükleme panel açmaz; ayrı dokunuş uyarıyı açar. Fener sürekli kule yanında kalmaz, saldırmaz; uyarı sonra Tarama’dan okunur. | ___ / ___ · klip ___ |
| **Zemin ve boss:** Aktif savaşı 30 sn izle; mümkünse kalabalık bir dalga ve bir boss daha kaydet. | Düşmanlar zeminde seçiliyor, saldırı uyarısı okunuyor; menüler savaşı gereksiz yere örtmüyor. Belirgin takılma varsa dalga ve video zamanını yaz. | ___ / ___ · klip ___ |
| **AFK, arka plan, kayıt:** Ayarlar → AFK Modu → ekranı karart; dokunup geri dön. Ardından savaşı 30 sn arka plana alıp dön. Android’de zorla durdurup yeniden aç; iPad’de aynı URL’yi yeniden yükle. | AFK’dan çıkış çalışır; dönüşte dalga bir anda atlamaz, can/timer sıçramaz. Son kaydedilmiş ilerleme yerinde kalır. Varsa ayrı AFK ikmali savaş ilerlemesi değildir. | ___ / ___ · kayıt öncesi/sonrası ___ |

## 3. Gerçek cihaz kare süresi (bilgisayar varsa)

- **Android QA:** Güvendiğin bilgisayara fiziksel USB ile bağla. [ADB](https://developer.android.com/tools/adb) ile cihazı doğrula (`adb devices -l`; seri numarasını paylaşma). Her sahneden hemen önce `adb shell dumpsys gfxinfo dev.lostsignal.towerv1.qa reset`, sahneden hemen sonra `adb shell dumpsys gfxinfo dev.lostsignal.towerv1.qa framestats` al. [Android’in çıktısı](https://developer.android.com/tools/dumpsys) uygulamanın kaydedilen karelerini gösterir: WebView kareleri çıkmıyorsa “ölçülmedi” yaz; oyun dosyalarını değiştirme veya dağıtılan sürümde hata ayıklamayı açma.
- **iPad Safari:** iPad’i güvendiğin bir Mac’e kabloyla bağla. [Apple Web Inspector](https://developer.apple.com/documentation/safari-developer-tools/inspecting-ios) ile yalnız oyun sekmesini seç. [Timelines → Rendering Frames](https://webkit.org/web-inspector/timelines-tab/) kaydını oyun açıkken al. Mac yoksa ekran videosu yalnız takılmayı gösterebilir; FPS sayısı vermez.
- **Örnekleme:** Normal dalga / 30+ canlı düşman bulunabilirse kalabalık sahne / boss sahnesi; her biri iki kez, mümkünse aynı yükte 30–60 sn. Ölçümü ekran kaydından ayrı yap. Ham çıktıyı sakla; gerekirse tabloya yeni satır ekle. Varsa **medyan ve p95 kare süresi**, **25 ms ve 50 ms üstü kare sayısı** ve örnek sayısını yaz. Yoğun sahneye ulaşılamadıysa “test edilmedi” de; 60 FPS sonucunu ekran yenileme hızından veya emülasyondan çıkarma.

| Cihaz / sahne / tur | Kare örneği | Medyan / p95 (ms) | >25 / >50 ms | Ham kayıt |
|---|---:|---|---|---|
| __________ | ___ | ___ / ___ | ___ / ___ | __________ |
| __________ | ___ | ___ / ___ | ___ / ___ | __________ |

**Sonuç:** Infinix ___ · iPad ___ (**Geçti / Kaldı / Test edilmedi**). Sorun varsa: **cihaz + sürüm + dalga + hangi tuş + beklenen / görülen + video zamanı**. Paylaşırken hesap bilgilerini ve bildirimleri gizle.
