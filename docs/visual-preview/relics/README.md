# Sinyal Relikleri: kalıcı koleksiyon

**Arşiv → Relikler.** Dört özgün, boyalı 192×192 WebP yerel olarak paketlenir. Her biri farklı silüet: üç dişli bakır iletken, yandan eski optik, kırık lacivert disk ve askıda ağırlık taşıyan açık halka. Katalog kayıp parçaları da gösterir. Yatay kompakt ekranda dört kaynak aynı listede, seçilenin yakın planı ve ikili değer masası sağda. Ücretsiz keşif yalnız gereken sektörün ana boss zaferinden sonra açılır. Keşif ve takma ayrı; yalnız **bir** relik takılır.

| Relik | Kaynak | Etki (Sv.1 → 5) |
|---|---|---|
| Röle Dişi | Sektör 1 ana boss’u | Sekme hariç mermiyle boss isabeti: +%5 → +%11 |
| Yörünge Prizması | Sektör 2 ana boss’u | Her dördüncü ana atış isabeti yakın normal düşmana tek ek darbe: ana hasarın %20 → %30’u. Hedef yoksa ilk uygun isabete dek hazır kalır; kendi kendini zincirlemez. |
| Yırtık Diyafram | Sektör 3 ana boss’u | Zırh sonrası kalkan öncesi hasar azaltma: %4,5 → %9,5 |
| Yörünge Pusulası | Sektör 4 ana boss’u | Savaş yoldaşı hasarı: +%4,5 → +%11,5. Yoldaş açmaz, iyileştirme veya yavaşlatma vermez. |

Efektler yalnız Sonsuz Mod savaşında. Hikâye, sıralama, geçici zindan perk'leri ve yeni para birimi eklenmedi. Dördü eşzamanlı birikmez. Bunlar küçük ilk denge değerleri, gerçek beta oyuncu telemetrisi değil.

## Kayıt ve güvenlik

- Mevcut hesap kapsamındaki imzalı Operations kaydına `permanentRelics:{version:1,owned,active}` eklenir; eski oyuncu eşyaları, kristalleri ve dalgaları yerinde kalır. Mevcut en yüksek **tamamlanmış sektör** kullanılır; sırf boss toplamı sayılmaz. Eski zindanın geçici kimlikleri (siper/mercek) kalıcı kazanım değildir.
- Keşif makbuzu relik kimliğine göre bir kez. Seviye satın alma yalnız eldeki Parça ile yapılır; 1→2 taban 18/25/32/45, sonraki seviyelerde taban×mevcut seviye. İşlemden önce hesap/revizyon/kimlik/seviye/bedel yeniden doğrulanır. Eşya ve Relik geliştirmeleri ayrı. Gelecek relik sürümünü bu sürüm okur-yazar sanıp ezmez. Yerel imza sunucu doğrulaması değildir; üretim bulut ve çapraz cihaz akışı bu turda değişmedi.
- Çevrimdışı gerçek paket: 568×320, 390×780 ve 844×390 Chromium + WebKit. Gerçek sektör makbuzu → keşif → tak → 18 parça yükseltme → aynı onayın reddi → yeniden açma. Savaş provasında aynı mermi 200→213, hasar 220→210, tek dron vuruşu 377→394, dört isabette tek %20 yankı. Hikâye modunda etkiler sıfır. Hesap/site/cihaz üretimi değildir.

## Kanıt ve tekrar üretme

- [Önce: kapalı Kalıntı bağlantısı](relic-before.webp) · [Sonra: henüz açılmamış 568×320 koleksiyon](relic-locked.webp) · [Takılı ve 2. seviye, 568×320](relic-owned-568.webp) · [Dikey 390×780](relic-owned-390.webp) · [Geniş yatay 844×390](relic-owned-844.webp).
- [Gerçek açma, takma ve yükseltme videosu](lost-signal-relics.mp4). CDP tarayıcı kaydı sessizdir; laboratuvar kaydının sahte kaynakları üretim oyununa girmez. Önce görseli aynı paket üzerinde eski `ab73e61:meta-ui.js` ile alındı.

```sh
node --test security-lab/{relics.test.cjs,meta-model.test.js,equipment-stock.test.cjs,endless-operations.test.js}
STAGE="$(mktemp -d)/web"
node android-qa/stage-web.cjs "$STAGE"
node security-lab/relic-browser.cjs "$STAGE" /tmp/relic-proof
BROWSER_ENGINE=webkit node security-lab/relic-browser.cjs "$STAGE"
node docs/visual-preview/relics/record.cjs "$STAGE" /tmp/relic-film
ffmpeg -f concat -safe 0 -i /tmp/relic-film/frames.ffconcat -vf fps=15 -c:v libx264 -crf 32 -pix_fmt yuv420p -movflags +faststart /tmp/relics.mp4
```
