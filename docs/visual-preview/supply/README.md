# Günlük ikmal ve AFK Kampı
Gerçek oyun ekranları, çevrimdışı Android QA web içeriği, temiz test profili. Fiziksel pil veya cihaz ölçümü değildir.

- AFK: [390×780 önce](camp-before-390.webp) · [sonra](camp-after-390.webp). Parça bakiyesi ana bilgi; birikim hızı ve ayrılış başına sınır alt satırda. Ayrılınca biriken parçalar savaş ödülü değildir. İlk sektör, 12 saat sınırı, aynı dalgaya dönüş ve kararma sırasında çizim/simülasyonun durması korunur.
- Günlük: [390×780 önce](daily-before-390.webp) · [sonra](daily-after-390.webp) · [568×320 dar yatay](daily-after-568.webp). Bugünkü otomatik teslim ve sonraki günün parçası ayrı. Yedi günlük çizelge ve sürdür düğmesi küçük yatayda da görünür; 7. günden sonra 1. günün gerçek ödülü gösterilir. Görüntülemek tekrar ödeme yapmaz.
- Harcama, ekonomi, kayıt şeması, giriş veya AFK süresi değişmedi. Görseller mevcut özgün oyun varlıklarını kullanıyor; yeni illüstrasyon vaadi yok.

```sh
STAGE="$(mktemp -d)/web"
node android-qa/stage-web.cjs "$STAGE"
node security-lab/supply-ledger-browser.cjs "$STAGE" /tmp/ls-supply-cr
BROWSER_ENGINE=webkit node security-lab/supply-ledger-browser.cjs "$STAGE" /tmp/ls-supply-wk
```

Test: gerçek Ayarlar → AFK, sıfır/kararma/12 saat tavanı/ödülün bir kez yazılması, arka plan durdurma, yeniden açma, hazır bakiye, her iki modülün dokunmatik kontrolü, günlük modeldeki gerçek sonraki miktar, 7 → 1 döngüsü ve değişmeyen cüzdan. Üç dil ve dört boyut (568×320, 390×780, 844×390, 1180×820).
