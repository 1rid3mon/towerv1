# Lost Signal — Gizlilik politikası taslağı (çevrimdışı Android sürümü)

**Yayınlanacak metin değildir.** Yalnız şu anki çevrimdışı Android QA
paketiyle aynı erişim ve veri kapsamını koruyan bir Play adayı için başlangıçtır.
Canlı web sürümünü, Google ile girişli sürümü veya reklamlı sürümü kapsamaz.
Yayıncı/iletişim, sürüm ve yürürlük tarihi doğrulanmadan kullanılmamalı.

## Yayımlanacak metin için taslak

**Lost Signal Gizlilik Politikası**

Uygulamanın yayıncısı: **[Play mağaza kaydındaki ad]**
Gizlilik ve veri soruları: **[yayımlamaya yetkili olduğunuz e-posta veya destek adresi]**
Yürürlük tarihi ve sürüm: **[doğrulanacak]**

Bu çevrimdışı sürüm hesap açmayı, giriş yapmayı veya oyuncu verilerini
geliştiricinin sunucusuna göndermeyi gerektirmez. Bölüm, yükseltme, envanter,
oyun kaynakları ve oyun ayarları, geri döndüğünüzde oyuna devam edebilmeniz
için uygulamanın cihazdaki yerel depolama alanında tutulur.

Bu çevrimdışı sürümde geliştirici, uygulama içinden oyuncu verilerini
toplamaz veya üçüncü taraflarla paylaşmaz; reklam, analitik, bulut kayıt
ve satın alma hizmetleri kullanılmaz. Android veya Google Play'in işletim
sistemi ve mağaza işlevleri kendi gizlilik koşullarına tabidir.

Yerel oyun kaydı, verilerini silene veya uygulamayı kaldırana kadar
cihazdaki uygulama alanında kalır. Android Ayarlar → Uygulamalar → Lost
Signal → Depolama bölümünden uygulama verilerini silebilirsiniz. Bu işlem
oyun ilerlemesini ve ayarları kalıcı olarak kaybettirebilir. Geliştiricide
silinecek bir çevrimiçi oyun hesabı veya bu sürüme ait sunucu kaydı yoktur.

Bir sonraki sürüm veri işleme biçimini değiştirirse bu metin ve ilgili
mağaza beyanları güncellenir.

## Yayımdan önce doldurulacak veri güvenliği kontrolü

| Kategori | QA kanıtı | Yayın adayı için yapılacak |
| --- | --- | --- |
| Oyun ilerlemesi ve ayarlar | Uygulama içi WebView yerel depolama; yeni ağ izni yok, QA manifestinde yedekleme kapalı | Fiziksel Android'de silme, tekrar yükleme ve cihaz aktarımı politikalarını yeniden doğrula. Yerel kayıt ile sunucuya gönderimi ayır. |
| Hesap ve kimlik | Çevrimdışı pakette oturum açma, Firebase, hesap oluşturma yok | Açılırsa veri kategorilerini, kullanılan sağlayıcıyı, açık hesap silme sürecini ve web silme bağlantısını belgele. |
| Reklam, satın alma ve analitik | QA'nın ağ izni, SDK'sı ve ödeme entegrasyonu yok | Nihai pakette SDK ve izin envanteri çıkar; veri akışı, amaç, paylaşım, rıza ve saklama sürelerini doğrula; ayrı paket için bu taslağı aynen kullanma. |
| Destek | Oyun içinden otomatik destek verisi gönderilmiyor | Harici destek varsa gönderilen verileri ve saklama politikasını ayrı açıkla; yetkili irtibat adresi seç. |
| Yayın kanalı | QA, mağaza sürümü değil | İmzalı nihai AAB üzerinden formu doldur. Kapsam ve SDK değişirse yeniden kontrol et. |

Kaynaklar: [Google Play Kullanıcı Verileri politikası](https://support.google.com/googleplay/android-developer/answer/10144311),
[Veri Güvenliği formu](https://support.google.com/googleplay/android-developer/answer/10787469)
ve [hesap silme gereklilikleri](https://support.google.com/googleplay/android-developer/answer/13327111).
Google Play, veri toplamayan uygulamalar için de uygulama içinden erişilebilen
politika ve Play Console'da herkese açık bir bağlantı ister. Bu taslak o
bağlantı değildir ve hiçbir veri beyanı gönderilmemiştir.
