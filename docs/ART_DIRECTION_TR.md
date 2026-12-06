# Lost Signal · Sanat yönetimi ve varlık kabulü

**6 Aralık 01.00 TSİ / Tasarım standardı. Bu dosya ekrana uygulanmış bir değişiklik değildir.**
Ana fikir: kumun altında kalmış ama hâlâ çalışan uzay teknolojisi. Başlık, sahnenin bir parçası gibi; savaş ve ödül ise okunaklı ve hızlı. Slime Idle’dan alınacak şey büyük ayırt edilebilir silüet, kuvvetli sahne hiyerarşisi ve tatmin edici ödül ritmi. Karakter, obje, ekran deseni, renk dizilimi, müzik ve birebir geçiş kopyalanmaz.

## 1. Görsel sözlük

| Rol | Renk | Kullanım |
|---|---|---|
| Petrol gece | `#20272B` | Menü gölgesi, arena tabanı, koyu panel. Kule/kaya ile ilişkili parlaklık ayrılır. |
| İstasyon kurşunu | `#303A42` | İkincil yüzey, sahne çerçevesi. Ön plandan geri çekilir. |
| Soluk kum kâğıdı | `#DEC28F` | Koleksiyon ve detayın okuma yüzeyi; öğe arkasında sınırlı. |
| Açık keten | `#F1E5C9` | Koyu zeminde oyun metni ve seçili yaşam değeri. |
| Koyu mürekkep | `#2B231C` | Kâğıtta metin. Siyah degrade ile gölge taklidi yapma. |
| Emaye yeşil | `#47614F` | Birincil devam/tek eylem; üstünde açık keten metin. |
| Bakır plaka | `#965938` | İkincil vurgu, eskimiş kapak ve bağlantı. Küçük metin rengi olarak yok. |
| Tehlike | `#F1A27E` | Koyu arenada yön, kalın kenar ve hareketle; renk tek başına yeterli değil. |

**Biyom ayrımı:** Çöl/mahzen: oluklu okra tortusu, iri gölge, petrol gökyüzü. Fabrika: yıpranmış emaye, kanal ve soğuk metal; kir yerine enerji hatlarının izleri. Kristal mağarası: soğuk bazalt ve dumanlı mavi-yeşil mineral; parıltı yalnız oynanış işareti için. Buz bölgesi: gri-mavi sis ve açık yüzey çatlakları, düşmanı soluk fon üzerinde kaybetme. Aynı kâğıt dokusunu her biyoma uygulatma.
**Işık ve perspektif:** sol üst/görece kuzeybatı; küçük obje gölgesi sağ alta, canlı savaş gölgesi zemine temas eder. Eşya ve relikte üstten 3/4, görünür yüzü %55–65; kule/düşman üstten arena açısıyla birlikte. Açık kenar / gövde / koyu oyuk olmak üzere 3 ana ton. Silüetin içine kırık emaye veya bakırı tek vurgu koy; parlak plastik malzeme istemiyoruz.

## 2. Nadirlik ve okunurluk

Mevcut katalog sekiz ID kullanır; sanat önerisi kayıt ID’si, düşme olasılığı veya Fuse eşiği değiştirmez. Sekiz ID’nin beş tarif grubuna eşlenmesi ayrı veri çalışmasıdır; daha önce kazanılan nadirlik değiştirilmez. Kullanıcı için kesin 10/2 tarifleri daha sonra kayıt ve ekonomi testinden geçer.

| Mevcut görsel ID | Kenar işareti | Koyu zemin işareti |
|---:|---|---|
| 0 | Tek kesik çentik | `#A8B4B2` |
| 1 | Çift çentik | `#9CBDA5` |
| 2 | Üç çentik | `#97B8C9` |
| 3 | Dar kenar plakası | `#C0AFD4` |
| 4 | Çift köşe plakası | `#E1BB75` |
| 5 | Halkalı plaka | `#98C4B8` |
| 6 | Kırık halka | `#ECAB91` |
| 7 | Mühür ve dış iz | `#ECD7A0` |

Kenar rengi, küçük çentik biçimi ve **yazılı nadirlik adı** aynı anda. Açık kâğıtta koyu metin kullan; renk örneklerini küçük metne çevirme. Yeni, Takılı, Fuse hazır ve kilitli birbirinden bağımsız durumlardır; her biri aynı köşede ve en fazla iki öncelikli etiket. Oyuncunun geri kalanı detay ekranından okunur.

## 3. Varlık tarifleri: kullanılacak ve reddedilecekler

- **Silah ve ekipman:** 256 px kare transparan çalışma, 128/192 px WebP teslim, 48–64 px kartta gerçek ekran testi. Sağ/sol parça eşleştirmesi şart değil; her rol farklı ağırlık merkezi ve dış hat: hasar kalın çıkış, hız açık makara/rotor, menzil uzun tüp ve geniş ön yüz, savunma geniş gövde/levha. %10 boşluk, doku 1× boyutta görünüşü bozmasın. Gölge ayrı gerekiyorsa runtime ikon yerine render gölgesi olarak. Aynı resmi döndürme/boyama yeni eşya sayılmaz.
- **Relik:** tek işlev tek motif; siper yarılmış kütle, sekme yansıtıcı açık formlar, yavaşlatma ağır kafes gibi. Küçükte önce obje okunur, ad ve seviye sonradan. Kalıcı koleksiyon artı koşullu etki bilgisi; zindan içi geçici seçim ayrı süs/başlık.
- **Sandık:** düz/kapalı ve açılmış iki ayrı resim aynı menteşe, perspektif, temas çizgisi. Nadirlik zarfı sonuçtan sonra. Tekli sandıkta tek obje; 10'lu sonuç için kaybolmayan 10 ödül yuvası, küçük ekranda gerekirse kaydırma/atlama.
- **Düşman/yoldaş:** normal ağır mekanik öne eğik geniş silüet, hızlı gezgin uzun ince kütle, uçan gövde zeminden ayrı gölge, Kum Nöbetçisi kule yerine küçük asimetrik röle. Varlık hazırken hasar kutusunu değiştirme. Hareket 160–300 ms ağırlıkla; normal sprite 32–54 CSS px, gözle ayırt edilmiyorsa ayrıntıyı azalt.
- **Kule ve boss:** kule sabit taban + dönen namlu + callback muhafazası; ilüstrasyon yeni olsa da menzil/geri tepme aynı kalmalı. Boss normal rakibin ölçeklenmiş hâli değil; en az iki ayrı silüet pozu (duruş ve tehlike). Hasar/ölüm gösterimi 200–420 ms, temas ve saldırı uyarısı okunur. Görsel yön tehdidin saldırı yönü ile aynı.
- **Çıktı:** illüstrasyon için gerçek raster çizim, matte pigment ve seçilen form. Başlangıç hedefi ikon ≤45 KB, sprite ≤90 KB, menü arkaplanı ≤350 KB; sert limit değil, geçmeden cihaz bütçesi ve formatı ölç. Tek raster WebP görseli defalarca yükleme; ortak decode ve render katmanı. Geçici SVG/emoji/CSS öğesi veya sadece SVG’nin PNG’ye çevrilmesi nihai varlık değildir. İşlevsel arayüz çizgisi veya odak çerçevesi illüstrasyon sayılmaz. Ticari lisans, kaynak, boyut ve kullanıldığı ekranı kaydedin; kullanıcı referans görüntüleri repoya girmez.

## 4. Tipografi, bileşen ve animasyon eşikleri

- Mevcut yerel Fraunces (Relay Serif) yalnız logo/atmosfer başlığı; Source Sans 3 (Relay Sans) kontrol ve metin. Yerel OFL metinleri `assets/station/menu/*-OFL.txt` içinde. Başlık geniş yatay 32–48 px, bölüm 20–26, sayaç/temel değer 14–18, açıklama 12–15 px. Dar durumda metni küçültmek yerine ikinci bilgi açılır alana taşınır. Türkçe karakter, uzun Almanca/İspanyolca ve sayılarda kaydırma kontrolü.
- Ana eylem butonu: logo altında tek güçlü dolgu, 6–10 px köşe, en az 44×44 CSS px hedef. Sekme/yardımcı eylem: düz, üstte bir odak çizgisi; bütün çevresine aynı çerçeve yok. Kart yalnız obje, başlık, stat ve birincil eylem. İşlevsel çizgi 1 px; tehlike/klavye odağı en az 2 px. Hafif temas gölgesi ve boşluk; her kartın altına ayrı parlama yok.
- Yatay Android 844×390 ve 568×320: scene ve içerik yarışmasın. Menüde birincil devam kompozisyonu solda, ortam sağda. Zindanda menü örtüsü değil oyun sahnesi; kalıcı sayaç üstte, itki ve çıkış güvenli köşelerde. 390×780 ve 1180×820, safe-area, ESC/geri, odak ve dokunma ayrı test.
- Etkileşim 90–130 ms; panel girişi 140–180 ms; sandık kilit/kapak/ödül yerleşmesi toplam 650–900 ms, Fuse 450–650 ms, hepsi atlanabilir. Boss’a özgü tehlike süresi mekanik veri ve okunurluk testi olmadan kısaltılmaz. Ödül dışında büyük tam ekran geçiş yok. Hareket azaltmada beklemeden aynı bilgi/eylem.
- Parçacık bütçesi: normal darbe 3–5, kritik en fazla 8, zaferde kısa ayrı vuruş, tek oturumda toplam aktif üst sınırı ölçümle seç; başta ≤48. Saldırı ipucu, kule ve düğme üstüne parçacık binmez. Ses: doğal metal/bez, az katman, tekrar hızlıyken sınırlayıcı. Puan ve kazanım animasyon tamamlanmasına bağlı değil.

## 5. Kabul yolu

1. Fotoğraf değil gerçek ekran görüntüsü: 844×390 + 568×320, sonra dikey ve tablet. Önce/sonra aynı save/oyun anı; marka resmi üstünde okunurluk ayrı. Kullanıcı bu aşamada görsel dil seçebilir, ancak bir varlık oyunda denenmeden bitti denmez.
2. Gri ölçek bakışı: kontrol metni ve tereddüt anı seçiliyor mu? 48 px ikon çifti ve 1 saniyelik bakış: bir hasar, bir savunma, bir normal rakip, bir boss birbirine karışıyor mu?
3. Yazı kontrastında normal metin için hedef 4,5:1; büyük metin 3:1. Kapalı/odak/hareketi azalt durumları; yalnız CSS rengi değil gerçek arka plan üzerinde gözle.
4. “Web paneli mi?” kontrolü: aynı kutuların üstüne yeni boya sürülmüşse, dekor başlıktan öndeyse, sahne görünmüyorsa veya oyun eylemleri menülerle yarışıyorsa reddet. İlk örnek ekran 08 işi, bu doküman tek başına tamamlanmış UI değildir.
