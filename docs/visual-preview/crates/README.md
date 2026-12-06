# İki ikmal kasası ve gerçek ödül makbuzu

- Arşiv ikmali: yassı bakır saha kasası; tekli **100**, 10'lu **900** sinyal kristali. Sezon kapsülü: dikey aşınmış seramik gövde; tek gerçek Sezon stoku harcar, kristal harcamaz. İkisi de özgün boyalı 336×336 kapalı/açık sprite çifti. Boya üretiminde referans oyunun görseli, karakteri ya da ekran karesi kullanılmadı; dosyalar `assets/station/workshop-visuals/delivery-*.webp`.
- Mevcut tek yazma işlemi gerçek çekilişi ve sonucu **önce** kaydeder. Kapalı kutu, mekanik kapak ve ödül makbuzu yaklaşık 0,93/1,19 saniye içinde görünür; yalnız gerçek nadirlik grubuna göre daha sıcak ve uzun ikinci kadraj. Oyuncu atlayabilir veya azaltılmış hareket kullanabilir; ödüller, kopyalar ve isteğe bağlı Tak/Birleştirme aynı kalır. Ses bir kez mevcut metal kaydını çalar, yeniden ödül tetiklemez.
- 568×320 yatayda 10 gerçek kart iki satır, üstte harcama ve ayrım. Daha dar/dikeyde kaydırılabilir; sonuç listesi eşya adetini ve tam nadirlik adını erişilebilir metinde saklar. Arşiv bağlantısı inceleme içindir, kendiliğinden takmaz veya Fuse yapmaz.
- [Önce: aynı 10 çekiliş](crate-ten-before.webp) · [Sonra: 568×320 teslim](crate-ten.webp) · [Arşiv kapağı](crate-opening.webp) · [Sezon kapsülü](crate-relay.webp) · [Sezon tek ödülü](crate-one.webp).
- [Tekli + 10'lu gerçek oyunun 568×320 videosu](lost-signal-crates.mp4). CDP kaydı sessiz; foley doğrulaması `security-lab/audio-motion-polish-browser.cjs` içinde. Ekran gerçek paketlenmiş uygulamadan, fiziksel cihazdan değil. Çekiliş, test kanıtının yeniden üretilebilmesi için tohumlu; normal oyun bunları garanti etmez.

## Ekonomi: bugün değiştirilmedi

12.000 deterministik sanal oyuncunun sıfır kopya ile başladığı, her çekilişin mevcut gerçek tabloları kullandığı deney. Amaç **ilk Fuse işlemine yetecek** kopyaya ulaşma; otomatik Fuse yapılmadı. Gün, ödeme veya oyuncu davranışı öngörüsü değildir.

| Hedef | Ortalama çekiliş | %10 | Ortanca | %90 |
|---|---:|---:|---:|---:|
| İlk herhangi bir uygun Fuse | 76,4 | 36 | 79 | 111 |
| Herhangi bir en üst Kayıp Sinyal eşya çifti | 804,4 | 256 | 718 | 1.454 |
| Belirli tek bir Kayıp Sinyal eşya çifti | 2.804,7 | 740 | 2.372 | 5.451 |

Hedefli nadir kopya ilerlemesi açık denge maddesidir; garanti eden ücretli mekanik yok. Bir sonraki testte beta oyuncusu ücretsiz kaynak ve hedefli üretim/ödül yolları gözlemlenmeli. 100/900 ve ağırlıklar değişmedi. Örnek **ücret tahmini olmayan** kaba ölçek: 79 çekiliş yalnız 10'lu paketlerle ve 10'a yuvarlayarak 7.200 sinyal kristali gerektirir; ücretsiz kasa ve başka kaynaklar bu hesabın dışında. Satılabilir rastgele ödül, gerçek reklam/ödeme veya ödül garantisi açılmadı.

## Yeniden üretme

```sh
STAGE="$(mktemp -d)/web"
node android-qa/stage-web.cjs "$STAGE"
node security-lab/crate-reveal-browser.cjs "$STAGE" /tmp/crate-proof
BROWSER_ENGINE=webkit node security-lab/crate-reveal-browser.cjs "$STAGE"
node security-lab/archive-impact-offline-browser.cjs "$STAGE"
node security-lab/audio-motion-polish-browser.cjs "$STAGE"
node docs/visual-preview/crates/economy.cjs
node docs/visual-preview/crates/record.cjs "$STAGE" /tmp/crate-film
ffmpeg -f concat -safe 0 -i /tmp/crate-film/frames.ffconcat -vf fps=15 -c:v libx264 -crf 32 -pix_fmt yuv420p -movflags +faststart /tmp/crates.mp4
```

Eski karşılaştırmada aynı paket dosyalarından yalnız `meta-ui.js` ve `meta-ui.css` önceki `240a68a` ile değiştirildi ve aynı 10 çekiliş çalıştırıldı.
