# Sonsuz Mod · para birimleri ve ayırt edilebilirlik
6 Aralık 2026. Bu inceleme yalnız belgeyi değiştirir; etiketler, renkler, simgeler, fiyatlar, bakiyeler ve kayıt yapısı henüz değiştirilmemiştir.

| Oyuncunun gördüğü | Kaynak | Harcama | Görsel tasarım önerisi |
|---|---|---|---|
| Altın | Savaş, dalga ödülleri ve bazı görevler (`game.gold`) | Savaş sırasındaki kule yükseltmeleri | Mat bal rengi, yuvarlak sikkeler |
| Kredi | Dalga ve Günlük İkmal (`meta.currencies.kredi`) | Kalıcı hasar seviyesi | Adaçayı yeşili, kare kredi fişi |
| Sinyal Kristali | Dalga, seçili boss, ikmal ve sezon (`meta.currencies.kristal`) | Arşiv ekipman/protokol sandığı | Mat petrol mavisi, uzun köşeli kristal; kısa etiket “Sinyal” |
| Kristal (eski bakiye) | Düşman/boss ve Görevler (`game.crystals`) | Yoldaş ve eski görünüm/kutu işlemleri | Soluk mor, yuvarlak kesimli taş; kısa etiket “Yoldaş Kristali” değerlendirmeye açık |
| Parça | Günlük İkmal, AFK ve uygun Kör Röle yerel ilk zaferleri (`meta.currencies.parca`) | Özellikle relik geliştirme | Açık metal rengi, altı köşeli somun |
| Ruh Taşı | Prestij/sıfırlama (`game.souls`) | Prestij yükseltmeleri | Sis beyazı/lila, çentikli yuvarlak taş – eski kristalden ayrı siluet |

Günlük **Görevler** bakiyeyi `creditGameplayCrystals` ile günceller. **Günlük İkmal**, Arşiv’in kullandığı `meta.currencies.kristal` bakiyesine yazabilir. Normal **Arşiv ekipman** sandığı 1 için 100, 10 için 900 Sinyal Kristali. Sezon kapsülü ayrı **stok** tüketir; bu, para birimi değildir. Üst HUD’daki şimşek **hasar** değeridir; sezon XP, sıralama puanı ve takviye sayısı da para birimi sayılmaz. Bu liste Hikâye’nin görev içi nesnelerini kapsamaz. QA bakiyeleri ayrı kayıt alanında kalır.

Görsel uygulamaya geçilirse: renk tek başına işaret olmasın; aynı kaynak için HUD, fiyat, kazanım bildirimi ve makbuzda aynı kısa isim/siluet kullanılsın. Normal metin için kontrastı ve 568×320 yatayda etiket taşmasını kontrol et. Kayıt veya bakiyeleri birleştirme. Değişiklikten önce kaynak/harcama testleri, sonra kısa Türkçe/İngilizce ekran karşılaştırması.
