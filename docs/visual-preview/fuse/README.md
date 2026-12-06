# Arşiv: elle Fuse

Bir ödül aynı eşyanın bir adet Lv1 kopyasını verir; seviye, kristal/para veya takılı yuva otomatik değişmez. Onay ekranı kaynak seviye, sonuç seviyesi, kalan stok ve gerçek eşya istatistik farkını gösterir. Bir onay yalnız **tek** seviye için gereken miktarı harcar. 13 Common → Lv1: 3, Lv2: 1. İki Legendary → Lv1: 0, Lv2: 1. Başka eşya veya başka seviye stoğu kullanılamaz. Protokol birleştirmesi ayrı ve eski davranışını korur.

| Özgün sınıf | Aynı seviye toplam adet |
|---|---|
| Statik | 10 |
| Taşıyıcı | 8 |
| Kararlı | 6 |
| Rezonans, Çekirdek | 4 |
| Nova, Anomali, Kayıp Sinyal | 2 |

Mevcut **sekiz** nadirlik kimliği, oranları ve bonusları korunmuştur. Beş eşik grubu yapılandırılabilir; sonraki ekonomi simülasyonu Kutular bölümündedir. Fuse en fazla 20 seviyedir. Takılı eşyayı Fuse yapmak kimliği/yuvasını değiştirmez; savaş etkisi hâlâ takılı kimliğin en yüksek eldeki seviyesinden okunur.

## Kayıt

- Arşivde `stockVersion: 1`, eşya başına `stock[level] = adet`. Eski `level/copies/seen` girişinde mevcut seviye bir adet olarak korunur; seviyesiz ekstra kopyalar Lv1 stoğuna taşınır. Eski format önceki tek kayıtlı seviyeye ait orijinal parçayı ayırabiliyordu ama kopya seviyelerini saklamıyordu.
- Önceki imzalı Operations belgesi `:before-equipment-stock-v1` uzantılı aynı hesap anahtarında birebir yedeklenir. Alan yetmezse eski kayıt silinmez ve yazma engellenir. Normal işlemler mevcut tek atomik kayıt akışındadır. Önizleme eşya ID, seviye, sayım, hesap ve kayıt revizyonuyla bağlıdır; eski onay yeniden kullanılamaz.
- Sürüm geri alma eski uygulamayı yeni stock kaydının üzerine çalıştırmak değildir. Sürüm düşürme gerekirse ilk private yedek ayrı güvenli kopya olarak saklanmalı; daha yeni Fuse sonuçları eski biçimde temsil edilemez. Yayın ve gerçek cihaz kontrolü ayrıca gerekir.
- Sonuç, hareketi azalt ayarında durgun; aksi durumda kısa birleştirme ve atlama. Ses konsol ayarına bağlı özgün kayıt miksidir. Animasyon veya atlama tekrar ödül yazmaz.

## Tekrar üretim

```sh
node --test security-lab/equipment-stock.test.cjs security-lab/meta-model.test.js security-lab/audio-motion-polish.test.cjs
STAGE="$(mktemp -d)/web"
node android-qa/stage-web.cjs "$STAGE"
node security-lab/equipment-fuse-browser.cjs "$STAGE" /tmp/fuse-proof
BROWSER_ENGINE=webkit node security-lab/equipment-fuse-browser.cjs "$STAGE"
```

Çevrimdışı web paketi; testten çıkan görüntüler fiziksel cihaz testi değildir.

## Görsel kanıt
- [568×320 onay ve 13 → 3 kopya](fuse-confirm-568.webp) · [390×780 sonuç](fuse-result-390.webp) · [844×390 sonuç](fuse-result-844.webp).
- [Gerçek Arşiv ekranının sessiz 844×390 video kaydı](lost-signal-fuse.mp4). Kayıt CDP ile alınır; ses açısından kanıt değildir. Ses kontrolü ayrı testlerde.
- Video için: `node docs/visual-preview/fuse/record.cjs "$STAGE" /tmp/fuse-record`; `ffmpeg -f concat -safe 0 -i /tmp/fuse-record/frames.ffconcat -r 30 -c:v libx264 -pix_fmt yuv420p -movflags +faststart /tmp/fuse.mp4`. PLAYWRIGHT kurulmalıdır.
