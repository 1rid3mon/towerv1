# Lost Signal · Ana menü v1

Bu ekranlar revizyon dalının gerçek, çevrimdışı paketlenmiş HTML oyunundan. Eski [stil provası](../README.md) ayrı; bu kez sahne uygulama tarafından yükleniyor. Ana dal ve canlı yayın değişmedi.

- [844×390 ana menü](menu-844.webp)
- [844×390, kayıtlı dalga 8 ile açılış](resume-wave-8.webp). Ekrandaki kayıt test için izole tarayıcı bağlamında oluşturulmuş olup gerçek oyuncu verisi değildir.

## Dosyalar ve davranış

- `index.html`: tek Sonsuz eylemi; doğrudan Zindan / Arşiv / Ayarlar / Etkinlikler / Sezon / Görevler. Hesap ve Başarımlar Diğer bölümler altında. Hikâye önizlemesi korundu. Kayıt, satın alma veya zindan savaş mantığı değişmedi.
- `lost-signal-arrival.css`: solda oyun eylemleri, sağda sahne. Dokunma 44 px, ana eylem 48 px, klavye odağı, dikey sahne kesimi, hareket azaltma. Mevcut yerel lisanslı Relay Serif/Relay Sans ve mevcut raster kısayol ikonları kullanılır.
- `assets/station/menu/observation-station.webp`: 1440×810, 50.718 B. Bu proje için üretilen özgün raster istasyon, üçüncü taraf veya referans oyunun varlığı yok. Offline stage tarafından paketlenir. Şu anki tipografik kelime işareti korunur; bunun ayrı özgün logo çizimi olduğu iddia edilmez.
- `ui.js`: salt okunur menü özeti. Doğrulanmış aktif oyunun dalgası, güncellenen dil ve kayıt kapsamı değişimleri izlenir. Yeni kullanıcıya Başla, ilerlemişse Devam et ve **mevcut** dalga gösterilir. Örneğin rekor 10'dan iki dalga önceye dönüldüyse 8 görünür; rövanş hedefi 10 olarak kalır. Yeni algoritma kayıt yazmaz.

## Doğrulama

```sh
npm --prefix android-qa ci --ignore-scripts
npm --prefix security-lab install --ignore-scripts
node android-qa/stage-web.cjs /tmp/lost-signal-arrival-stage
BROWSER_ENGINE=chromium node security-lab/arrival-menu-browser.cjs /tmp/lost-signal-arrival-stage /tmp/lost-signal-arrival-cr
BROWSER_ENGINE=webkit node security-lab/arrival-menu-browser.cjs /tmp/lost-signal-arrival-stage /tmp/lost-signal-arrival-wk
```

Playwright tarayıcıları kurulu olmalı. Test haricî ağ ve canlı Firebase kullanmaz. Canlı cihaz doğrulaması, özel geçişler ve nihai marka işareti sonraki blokta/uygun teslim aşamasında. Çevrimdışı QA paketi hesap girişini kasıtlı gizler.
