# Lost Signal: ana menü görsel denemesi

**Ürün entegrasyonu değil.** Uygulama bu belge klasörünü yüklemez; tasarım, test tarayıcısında gerçek mevcut ana menünün üstüne uygulanmıştır. Boyalı istasyon özgün raster çalışmadır; özel referans kareleri veya başka oyunun varlıkları kullanılmadı. `observation-station.webp`: 1440×810, 50.718 bayt.

## Önce ve sonra

İki görselde de üstte mevcut menü, altta aynı boyutta stil provasının gerçek tarayıcı görüntüsü yer alıyor. İkisi de yeni, temiz misafir oturumundan.

- [568×320 yatay telefon](menu-568-before-after.webp)
- [844×390 yatay telefon](menu-844-before-after.webp)

Kabul edilen örnek: sahne sağda tek bir görsel odak, logo ve savaş girişi solda; Hikâye tek bir ikincil satır. İkincil kontroller küçük yatayda aşağı kaymadan ulaşılabilir. Görsel ağırlık bütün ekranı dolduran eş çerçeve ve panellerden sahne ile ana eyleme taşındı.

## Prova bileşenleri

- Başlık yerel Relay Serif; açıklama ve kontrol yerel Relay Sans. Sadece dekor katmanı değil, ana eylem, ikincil düğme ve açılır bölüm bağımsız hiyerarşiler.
- Altı ikincil düğme ile açılır bölüm en az 44×44 CSS px; ana düğme en az 48 px yüksek. Büyüyen etiket satır kırabilir; zorunlu metin kırpılmaz.
- İkincil menü için yerel HTML `details/summary`; klavye odağı 2 px ve Enter ile aç/kapat. İki açılma işaretinden yalnız biri kalır. Hareket azaltmada animasyon/geçiş kullanılmaz; oynanıştan vazgeçilmez.
- Üretime geçmeden önce taşınacak eksikler: gerçek kayıttan Dalga/Devam et (misafir, hesaba geçiş, rövanş ve bulut gecikmesi ayrı), Zindan ve Envanter'in doğrudan erişim kararı, bütün rotaları tıklayarak dönüş, ilk yüklemede mevcut font ve arka planın çevrimdışı bütçesi. Bu örnek görünmeyen Mağaza/Relik özelliği varmış gibi buton eklemez.
- Üretim sınırı: `ui.js` içindeki doğrulanmış aktif Sonsuz Mod durumu kullanılmalı; demo veya profil bilgisi için `localStorage` tekrar ayrıştırılmamalı. Kayıt yükleme, hesap kapsamı veya `returnToMainMenu()` davranışı tasarım adına değiştirilmemeli. Daha sonra UI-only gösterge güncellenebilir; kayıt/rövanş mantığı aynı kalır.

## Yeniden üretme

Temiz yerel oyunda gerçek menü açıkken tarayıcı geliştirici araçlarında:
```js
const pilot = document.createElement('link');
pilot.rel = 'stylesheet';
pilot.href = '/docs/visual-preview/menu-pilot.css';
document.head.append(pilot);
```

Yeniden yükleyince kalkar; kullanıcı profili veya kayıt ayarları değişmez. Playwright ve tarayıcılar hazırsa (argüman 1 oyun kökü veya paketlenmiş web kökü, argüman 2 çıktı):
```sh
BROWSER_ENGINE=chromium node docs/visual-preview/menu-pilot-check.cjs . /tmp/lost-signal-menu-chromium
BROWSER_ENGINE=webkit node docs/visual-preview/menu-pilot-check.cjs . /tmp/lost-signal-menu-webkit
```

Test haricî ağ isteklerini engeller; canlı kayıt veya hesabı kullanmaz. Boyut ve dil matrisi: 568×320 ile 844×390'da TR/EN/DE/ES, 390×780 ile 1180×820'de TR; iki tarayıcı. Ayarlanan dil doğrulanır, bu test çeviri kapsamı veya doğruluğu garantisi değildir. Test açık ilk ekranı, yüklenen rasterı, yatay taşmayı, yedi dokunma hedefini, Enter ile aç/kapatmayı, görünür klavye odağını ve gerçek Sonsuz Mod'a girişi doğrular. Fiziksel telefon/tablet testi değildir.
