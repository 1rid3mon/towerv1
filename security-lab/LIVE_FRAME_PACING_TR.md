# Canlı savaş karesi denetimi

Bu ölçüm fiziksel Android/iPad FPS testi değildir. Headless Chromium ve WebKit, 390×780 ve 844×390 ekran boyutlarında sabit çevrimdışı oyun dosyalarını çalıştırır. Başka ölçümlerle eşzamanlı çalıştırmayın. WebKit yazılım çizimi ve test makinesinin yükü kare aralıklarını etkiler.

Ölçülenler: normal 11. dalga, aynı anda 32 düşmanla 101. dalga ve Kryos ile 35. dalga. Test gerçek düşman üretimini, hareketi, mermileri, oyun güncellemesini ve kendi çizim döngüsünü kullanır; yalnızca başlangıç sahnesi hazırlanır ve savunma düzeyi örnekleme süresince oyunda kalacak şekilde ayarlanır. Yenilgi ekranında ölçümü kabul etmez. P95, ölçümlerin %95'inin altında kaldığı süredir. JavaScript çizim çağrısının süresi GPU'nun kareyi ekrana verme süresi değildir; ikisi ayrı kaydedilir.

```sh
node android-qa/stage-web.cjs /tmp/lost-signal-pacing
BROWSER_ENGINE=chromium node security-lab/live-frame-pacing.cjs /tmp/lost-signal-pacing
BROWSER_ENGINE=webkit node security-lab/live-frame-pacing.cjs /tmp/lost-signal-pacing
```

`FRAME_WIDTH=390`, `FRAME_LIVE_SCENES=dense`, `FRAME_DENSE_THEME=desert`, `FRAME_SAMPLES` ve `FRAME_ROUNDS` ile daraltılabilir. CI için hız eşiği değildir; aynı tarayıcı ve donanımda karşılaştırma aracıdır.

## Sessiz son ölçüm: 90 tarayıcı karesi/sahne

| Tarayıcı ve görünüm | Sahne | Güncelleme P95 | Çizim P95 | Tarayıcı kare aralığı P95 | Çizim aralığı P95 |
| --- | --- | ---: | ---: | ---: | ---: |
| Chromium 390×780 | Normal | 1,7 | 4,4 | 16,8 | 17,7 |
| Chromium 390×780 | 32 düşman | 2,7 | 5,3 | 16,8 | 18,9 |
| Chromium 390×780 | Kryos | 1,1 | 4,8 | 16,7 | 18,1 |
| Chromium 844×390 | Normal | 1,1 | 5,4 | 16,7 | 18,4 |
| Chromium 844×390 | 32 düşman | 1,3 | 5,4 | 16,8 | 17,6 |
| Chromium 844×390 | Kryos | 1,2 | 5,4 | 16,8 | 17,7 |
| WebKit 390×780 | Normal | 1 | 2 | 27 | 27 |
| WebKit 390×780 | 32 düşman | 2 | 2 | 24 | 24 |
| WebKit 390×780 | Kryos | 2 | 2 | 40 | 39 |
| WebKit 844×390 | Normal | 2 | 2 | 47 | 47 |
| WebKit 844×390 | 32 düşman | 2 | 3 | 47 | 47 |
| WebKit 844×390 | Kryos | 2 | 2 | 30 | 32 |

Süreler milisaniye. WebKit çizim çağrısı kısa olsa da headless kare aralıkları daha değişkendi; ölçüm iPad'e genellenemez.

## 04.00 kararı: Çöl önbelleği eklenmedi

32 düşman, oynayan simülasyon ve aynı arena görünümüyle mevcut çizim ve statik Çöl arka planı önbelleği kıyaslandı. Sıra eski → yeni → yeni → eskiydi. Sunucu yükü nedeniyle tekrarlar dalgalandı; yeni sürüm P95 çizimde tekrarlanabilir kazanım göstermedi:

| Headless, Çöl | Mevcut draw P95 (ms) | Önbellek denemesi draw P95 (ms) |
| --- | ---: | ---: |
| Chromium 390×780 | 5,2–5,9 | 6,0–8,2 |
| Chromium 844×390 | 6,7–7,1 | 7,1–7,4 |
| WebKit 390×780 | 3–5 | 6–8 |
| WebKit 844×390 | 3–6 | 4–6 |

Bu yüzden üretim kodu, render hedefi, oyun mekanikleri ve saydam katmanlar değişmedi. Gelecek güvenilir adım fiziksel cihazda uzun savaş + ısınma ölçümü; tek turluk headless hızını garanti etmemek.

## 6 Aralık, 20.03 turu: 32 canlı düşman, gömülü Cengiz teması

844×390 ve 2× ölçekli headless tarayıcı, 101. dalga, 90 kare × 2 tekrar.
Her turda 32 düşman fiilen hareket etti ve mermi üretildi; yenilgi yok.
Süreler ms, aynı makinede ardışık çalıştırıldı; gerçek cihaz testi değil.

| Tarayıcı | Draw P95 önce → sonra (iki tekrar) | RAF P95 önce → sonra |
| --- | --- | --- |
| Chromium | 10,0 / 10,1 → 9,9 / 11,5 | 16,7 / 16,7 → 16,8 / 16,7 |
| WebKit | 2 / 3 → 2 / 3 | 20 / 18 → 22 / 20 |

Ölçüm hız kazancını doğrulamadı. Kodun gerçek kazanımı, hareket tercihini
düşman başına değil kare başına okuyarak geçici nesneleri azaltması ve
oyun içi azaltılmış hareketi boyalı düşman yürüyüşünde de uygulaması.
Uyarı çizimleri, hitbox ve simülasyon değişmedi. Gerçek mobil cihazda
uzun oturum, termal davranış ve daha yoğun dalgalar açık.

## 6 Aralık, 20.42 sonrası: 48 düşman ve iki biyom

Aynı gerçek oyun döngüsünde örnekleme 48 düşmana çıkarılabilir:
`FRAME_DENSE_COUNT=48 FRAME_ROUNDS=1 FRAME_SAMPLES=110 FRAME_LIVE_SCENES=dense`.
Cengiz ve Çöl, 390×780 ve 844×390, Chromium/WebKit. Ölçüm boyunca
düşmanların çoğu canlı kalmalı, gerçek düşman hareketi ve mermi üretimi
görülmeli, yenilgi olmamalı. Tek tarayıcıda aralıklı gecikmeler gerçek
telefon FPS garantisi değildir.

Boyalı düşman siluetinin geçici kömür katmanı artık her yeni tür için
ayrı ayrı oluşturulmuyor; tek sıfırlanıp yeniden kullanılan tuvalden
kopyalanıyor. Hazır boyalı bitimler ayrı kalıyor. Bir varlık yeniden
kaydedilirse eski bitim bellekten bırakılır. Görsel ve atlas kesim alanı
değişmiyor. Ölçülen şey geçici tahsis sayısıdır, cihaz RAM kullanımı değil.

48 düşmanlı ilk WebKit denemesinde, 32 için kullanılan test kulesi örnekleme
bitmeden yenildi; bu yüzden o ölçüm geçersiz sayıldı. Yenilgi beklentisi
gevşetilmedi: sadece 48'lik test kulesinin dayanıklılığı yükseltildi.
Geçerli karşılaştırmada sekiz sahnenin tamamında medyan 48 canlı düşman,
hareket ve mermi, 110 kare ve 0 yenilgi adımı vardı. Eşzamanlı tarayıcı
testleri sırasında ölçülen WebKit P95 kare aralığı yaklaşık 184–286 ms;
Chromium örnekleri de dalgalı. Bu sayılar cihazın kendisine genellenemez,
fakat takılmaları göz ardı ederek FPS'i onaylamak doğru olmaz.

### Çöl animasyonu

Aynı saydamlıktaki 45 dekoratif kum çizgisi ayrı ayrı gönderilmek yerine tek
Canvas path/stroke çağrısına gidiyor. Kalabalıkta yarısı çizilir ama parçacıkların
ilerleyişi kesilmez; azaltılmış harekette dekor sabit. Düşman, mermi, uyarılar
ve hasar döngüsü değişmedi. Birim test çizim çağrısı sayısını ve sabit modu
ölçer; bu tek başına gerçek cihaz FPS iddiası değildir.
