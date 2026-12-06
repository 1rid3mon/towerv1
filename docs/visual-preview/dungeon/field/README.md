# Kör Röle: tam ekran savaşı

İlk uçtan uca oynanabilir dilim. **Saha provasıdır; ödül/yeni seviye yazmaz.** Eski deneme ayrıca korunur. Tek Kör Röle rotası; yeni düşman ya da sahte ikinci sefer kataloğu yok. Ekran kanıtları 568×320 gerçek paket Chromium, fiziksel Android değil.

| Bakım Koridoru | Kum Haznesi | Kör Röle |
|---|---|---|
| ![Koridor](room-0.webp) | ![Haznenin tarama sütunu](room-1.webp) | ![Boss hedef dairesi](room-2.webp) |

[28,6 saniyede üç oda ve zafer: gerçek, normal zamanlı oyun kaydı (sessiz)](field-playthrough.mp4). [Yenilgi ve nedeni](lose.webp) · [Zafer](win.webp).

- İlk oda iki akış yönü; paslı ağır sınıf 35 can / 61 birim hız, hafif sınıf 18 can / 115 birim hız; hafif sınıf üst zorluklarda daha sık. İkinci oda yatay ve dikey basınç hattı gösterir: hareket alanı ve köşeler değişir. Üçüncü odada ek düşman yok; rölenin darbe dairesi ve kalın kesik yaklaşan vuruş izi ayrılır. İkinci ve üçüncü zorluğun davranış ayarları saf çekirdekte mevcut; henüz oyuncu seçimine bağlanmadı.
- Kum Nöbetçisi kendiliğinden ateş eder. Güvenli zemine dokun/sürükle veya ok/WASD; Boşluk ve ekrandaki İtki yakındaki uygun hedefi geçici uzaklaştırır. İtki uzaktaki düşmanı veya kapalı bossu etkilemez. Can, boss, oda, tehlike/kaçış yönü Canvas dışında okunur. Art ve boyalı mevcut savaş varlıkları yerel, üç yeni ortam toplam 125.688 B. Yeni özgün Röle Nöbetçisi, santrali koruyan aşınmış endüstriyel gövde.
- Ayrı çekirdek ve 20 ms tick; kare başına 100 ms telafi üst sınırı, gizliyken zaman geri işlenmez. Tek terminal, yeniden deneme ve donanım Geri. Üretim Firebase dahil hiçbir ödül veya kayıt şeması değişmedi.

## Kalite kanıtı

```sh
out="$(mktemp -d)"
node android-qa/stage-web.cjs "$out/web"
FIELD_EVIDENCE="$out/chromium" node security-lab/dungeon-field-browser.cjs "$out/web"
FIELD_EVIDENCE="$out/webkit" BROWSER_ENGINE=webkit node security-lab/dungeon-field-browser.cjs "$out/web"
node --test security-lab/dungeon-field-core.test.cjs
```

İki motor × üç boyut: küçük ve orta yatayda dokunmatik kaçışla gerçek zafer ve hiç hareket etmeden yenilgi, dikeyde yenilgi/geri/açılır alan; cüzdan ve ana oyun kaydı her seferinde aynı. Sabit tick testleri üç kare hızı, art arda arka plan, üç zorluk, mesafe ve itki. Videonun zamanını hızlandıran sahte oyun yok: `FIELD_RECORD` tarayıcı CDP gerçek zamanlı çekim; hareket dokunma olayları.

Kalan: boss giriş/ölüm FX, daha iyi sonuç tasarımı, aşamaya göre kilit/giriş, hesap bağlı güvenli ilk zafer kaydı, test sonucu ekranı ve fiziksel cihaz doğrulaması. Bu geliştirme birleştirilmedi.

[Devralma ve kalıcı ödül bağlantısı](NEXT_TR.md).
