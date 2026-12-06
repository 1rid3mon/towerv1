# Lost Signal · Savaş göstergeleri ve Atölye

Ekran görüntüleri paketlenmiş, gerçek çevrimdışı tarayıcı oyunundan. Ana dal ve canlı yayın etkilenmedi.

- [568×320 Atölye önce/sonra](workshop-568-before-after.webp). Üstte eski, altta yeni.
- [568×320 normal dalga, can ve kalkan](field-568-hull-and-shield.webp). Can 75/100, kalkan 23/50 ayrı çubuklar; değerler izole test profiline ait.
- [390×780, MAX yükseltme teklifleri](workshop-390.webp).

## Davranış ve kapsam
- Yatay savaşta asıl dalga numarası ayrı ilk satır. Bölge ve mevcut sayaç korunur; boss dalgasında normal kota yerine “Tek hedef”. Boss yenilgisinin iki dalga geri adımı ve manuel rövanş olduğu gibi kalır. Dikey cihazın mevcut dalga ve can/kalkan HUD'u korunur. İki ayrı oyun/senaryo çalışma alanı birbirini örtmez.
- Yatay Atölye ve dikey yükseltme çekmecesinde “Şimdi / Sonra / Bedel”. Ölçüm ve fiyat mevcut `getBulkUpgradeInfo()` ile gerçek `UPGRADE_DEFS.getValueText()` üzerinden okunur. Yeni fiyat/denge formülü yok. Dikey kilitli veya azami seviyedeki hayali bir sonraki değer gösterilmez. 44 px satın alma hedefi korunur.
- Story menüsü regresyonu: yeni ana menü CSS'i Story'nin ayrı oyun çerçevesinde izin verilen kontrollerin önüne geçmişti. Açık Story çalışma ortamında yeni menü katmanı kesin gizlenir. Dört boyut × iki tarayıcı gerçek Story duraklatma, hız ve kontrol testlerinden tekrar geçti.

## Test tekrarı
```sh
node android-qa/stage-web.cjs /tmp/lost-signal-combat-stage
BROWSER_ENGINE=chromium node security-lab/combat-hud-browser.cjs /tmp/lost-signal-combat-stage /tmp/combat-chromium
BROWSER_ENGINE=webkit node security-lab/combat-hud-browser.cjs /tmp/lost-signal-combat-stage /tmp/combat-webkit
node --test security-lab/workshop-preview.test.cjs security-lab/meta-command-state.test.cjs security-lab/ui-save-validation.test.js
```

- 8/8 yeni paket tarayıcı senaryosu, 6/6 eski yükseltme alımı ve makbuz senaryosu, 15/15 hedefli Node testi. Gerçek düğmeler üzerinden ×1/×10/MAX teklifleri ve altın düşümü doğrulandı. Tarayıcı emülasyonu fiziksel cihaz değildir.
- Görsel eksik: arena zemini henüz eski. 568×320'de yan araçlar sınırlı yer kullanmaya devam ediyor; sonraki tur arena ve kenar kontrollerinin önceliği, daha yoğun düşman sahnesi, klavye/dokunma çakışmaları.
