# Kör Röle • ilk dokuz açık madde (44, 46–53)

Bu dalda ilk karşılaşmanın telefon tarayıcısı önizlemesi geliştirilmiştir. Google Play, canlı oyuncu ve fiziksel cihaz kabulü yapılmadı. Zindan kayıt köprüsü hâlâ yalnız özel `?relay-preview=1` önizlemesindeki yerel, derecesiz hesapla çalışır. Yeni sahne/üçüncü zorluk açılmaz; sahte içerik gösterilmez.

| İş | Değişiklik ve doğrulama |
| --- | --- |
| 44 | Yalnız gerçek iki derinlik. İlk zaferler 22/34 Parça, aynı zorluğun tekrarı ödeme yapmaz. Geçerli savaş süreleri ve gereken 9/11 düşman terminal kanıtında doğrulanır. Eski kazanılmış kayıtlar silinmez. |
| 46 | Siperli ile Kesici’nin koruma ilişkisi sahada çizilir. Kırıcı, gösterilen kalkanı seçer; başka hedefi vurarak yanlış geri bildirim üretmez. |
| 47 | Arka arkaya girilen iki farklı hamle sırayla işlenir; eski girdi 110 ms sonra biter ve saklanıp sonraki denemeye taşınmaz. |
| 48 | Süpürme, yer kırılması ve çift vuruş farklı uyarı, isabet ve pozlara sahip. İkinci güçlü vuruş ayrı bir saldırıdır. |
| 49 | Tam ekran savaşta gövde, tehdit, boss ve hamle süresi üst-alt kenarda; kısa yatay ekranda savaş alanı açık tutulur. |
| 50 | Gerçek isabetten tetiklenen çizimler, iki faz/temas izi ve sınırlı parçacık; azaltılmış harekette uyarı korunur. |
| 51 | Ayrı zafer ve yenilgi ekranı, gerçek ilk zafer makbuzu, rövanş, açılmışsa sonraki kat. |
| 52 | Gerçek oyunun menü, Siper/Kırıcı, zafer/yenilgi, çekilme ve derinlik akışına odaklanan Chromium/WebKit sahne testleri. Video, otomatik zamanlanmış gerçek dokunuşların kesintisiz kaydıdır; elle doldurulmuş sahte bir animasyon değil, elle oynanmış görüşme de değil. |
| 53 | Savaşta Çık/geri artık oyunu durdurur; dön veya çekil kararı verir. Çekilme önceki ödülleri bozmaz. Fiziksel mobil cihaz ve tasarım kabulü hâlâ açık. |

Yerel çalıştırma:
- Pure: `node --test security-lab/dungeon*test.cjs security-lab/relay*test.cjs`.
- Staged: `node android-qa/stage-web.cjs /tmp/relay-stage` (boş yol); `BROWSER_ENGINE=webkit RELAY_REWARD_CASES=win,lose,exit,depth node security-lab/relay-reward-browser.cjs /tmp/relay-stage`. Chromium için aynı komutu ilgili tarayıcı ile tekrarla.
- Kabul, en azından gerçek Android/iPad dokunma ve düşük donanım ölçümü gerektirir; emülasyon o boşluğu kapatmaz.

## İkinci kabul turu
- #46–51, kendi yerel ürün kapsamlarında kapatıldı. Bu karar gerçek Android/iPad (#88), gerçek cihaz FPS (#85) veya yayın onayı (#76) yerine geçmez.
- #53 açıktır. Yeni brifing, tek arena ve iki katı anlatır; ödülsüz eski provayı özel yerel hesap önizlemesinden ayırır. Çekilmede duraklatır, geri tuşu ile kontrolü sürdürür ve sonuçtan rotaya döner. Fakat kullanıcının oynadığı fiziksel cihazda son kabul ve normal menüde yayın kararı yapılmadı. Bu yüzden #54/#55 kalite eşiği atlanarak açılmadı.
- Kırıcı hedef vurgusu, canlı kalkan baskısının gerçek kaynağını ve bekleme süresini kullanır. Erken basılan Siper ikinci darbeye yetmediğinde gönderilen uyarı ile bekleme durumu uyuşur.
- CI’ye gerçek klavye/dokunma sırası ve normal/azaltılmış hareket savaş efektleri senaryoları eklendi.
