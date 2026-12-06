# Kör Röle · tek kuşatma, yeniden tasarım
Durum: **oynanabilir, ayrı test dalında; nihai ürün kabulü değil.** Eski üç odalı rota ve ana kayıt korunur. Doğrudan `relay-pilot.html` tek, ödülsüz prova. `index.html?relay-preview=1` ile Türkçe yerel test hesabında Zindan → Rota dosyası → Yeni Kör Röle, iki oynanabilir zorluk ve yalnız ilk zaferlerde 22/34 Parça. Main ve canlıya çıkmadı. Aşağıdaki saatli notlar geçmiş gelişimi, son bölümler güncel davranışı gösterir.

## Referanstan ölçü ve karar
- Kullanıcıya ait 720×1640 iki video tekrar izlendi. Klip 1: 01:58 (çok sayıda rakip ve hedefe bağlı mermi), 02:04 (saldırı bitiminde ödülden farklı yoğun sıcak darbe), 02:24 (alınan/gelecek ödül ikonları). Oda görünümü dikey ekranın yaklaşık üst %48'inde, aktiviteler yataydaki iki zıt grupta; arena panelinin kendi iki yanında boş şerit yok. Küçük yardımcılar ana hedefi gölgelemiyor. Klibin 02:04 karesinde büyük darbe yaklaşık arena genişliğinin üçte biri, 02:24'te ödül krokisi bağımsız.
- Klip 2: 00:11 (giriş ve etki), 00:15 (boss gövdesi kullanılabilir genişliğin yaklaşık %22–28'i, nöbetçi ve yardımcılar karşı yanda), 00:17 (zafer yazısı saha üzerinde, ardından ödül). Düğmeler yer değiştirmiyor; top/hasar katmanı ve gölgeler aktörleri sahaya bağlı tutuyor. Sayılar, gücün tek kanıtı değil: görünen eşlikçiler, farklı izler ve alan patlaması var. Dikey referansın menü formu veya varlıkları kopyalanmadı; kişisel kareler repoya konmadı.
- Önceki prototip 568×320'de sahnenin yalnızca yaklaşık %70 genişliğini ve %68 yüksekliğini kullanıyordu; Nöbetçi ilk bakışta yaklaşık 30 px, izler düz çizgi. Yeni hedef: kenardan kenara arka plan, solda ağırlık kazanan Nöbetçi ve sağda yaklaşan iri tehdit; sağ altta iki dokunmatik eylem; isim, gövde/boss göstergesi üstte küçük, koyu/şeffaf. Beyaz yerine fildişi, zeytin oksit, kömür ve eski bakır; ortak üst sol ışık, ağır yer teması, yatay anlamlı zeminde 3/4 kamera. Başlangıçta mevcut beğenilen arena kullanılır; tüm oyuna stil yayılmaz.
- 4 özgün raster Nöbetçi karesi: boşta, mekanik şarj kapakları, atış ve açılan fiziksel siper; aynı gövde ve perspektif. Tam hareket/hasar/zafer seti değildir. Savaş efektleri ve HUD prototip düzeyinde; ticari kabul, ham mekanik veya daha iri resimle verilmez.

## Yeni gerçek savaş kararı
Kule kendisi ateş eder. Kesici yakın mesafede seri tehdit, Siperli yavaş ama zırhı tutar ve daha ağır saldırır. **Kırıcı** zırha ciddi karar; **Siper** röle uyarısı vurduğu anda hasarı emer ve karşı saldırıyı besler. Röle kapandığında normal atış sekebilir; doğru anda açığa güçlü karşılık. İleri evrede ikinci ritim ve üçüncü tehlike; seviye yalnız can artışı değil. Joystick veya sürekli yön seçme yok. Aynı süre içinde gerçek beceri seçimi ve karar almayan kayıp. Yalnız doğrudan prova ödülsüz; yerel test hesabının ilerlemesi yukarıdaki önizleme yoluna özel.

## İlk taslaktaki doğrulama / kalan işler (tarihsel)
```sh
out="$(mktemp -d)"
node android-qa/stage-web.cjs "$out/web"
node --test security-lab/relay-pilot-core.test.cjs
RELAY_STILLS="$out/stills" node security-lab/relay-pilot-browser.cjs "$out/web"
RELAY_STILLS="$out/stills" BROWSER_ENGINE=webkit node security-lab/relay-pilot-browser.cjs "$out/web"
```
- Saf simülasyonda bilinçli strateji **51,06 sn** zafer, hareketsiz 28,92 sn kayıp; yalnız Siper veya yalnız Kırıcı da kaybediyor. Bu **gerçek zamanlı kabul videosu değil**. Eski gerçek 29 sn klip yeni kabul için geçersiz.
- Kalan: bütün açılış/hasar/ölüm ve yoldaş hareketleri, oynanışa özgü normal/özel efekt ailesi ve ses, boss faz pozları, metin ağırlığı giderilmiş ikonlu ödül sekansı ve gerçek atomik zincir, fiziksel telefon performansı. İkinci zindan yok. Son kabul, 45–90 sn kesintisiz gerçek oynanış önce/sonra ve nihai ürün görsel incelemesi. Başarıya kadar yeni stil diğer ekranlara yayılmaz.

| Önce (568×320) | Pilot (568×320) | Pilot geniş yatay (844×390) |
|---|---|---|
| ![İlk sürümde küçük alan ve kalın başlıklar](before.webp) | ![Yeni duruş ve iki tehdit](568-waves.webp) | ![Röle uyarısı ve ayrık savaş göstergeleri](844-boss.webp) |

[Pilot küçük telefonda boss](568-boss.webp). Raster atlas sekiz görsel: dört Nöbetçi pozu, Kesici yürüyüş/saldırı ve Siperli kapalı/açık. Entegrasyon gerçek, ancak iki poz tam hareket döngüsü yerine geçmez. Önceki yaklaşık 30 px Nöbetçi yerine pilotta yaklaşık 115 px görünür boy; yeni boss yaklaşık 195 px en, eski yaklaşık 85. Kontrol düğmeleri en az 44 px. Savaş zoomu aktörleri yaklaştırdı fakat dinamik doluluğu yalnız iri resimle çözmek kabul edilmedi; sonraki tur hedefi sahne boyunca daha ikna edici temas, boss evre geçişi ve sonuç.

## 08.30 turu: saldırıya göre değişen pozlar
- Röle'nin kapalı, hazırlık, açık ve çökmüş hâlleri farklı boyalı WebP'ler. Nöbetçi'nin takibi, isabet tepkisi, kaybı ve zafer nefesi de ayrı kareler; tek bir sprite'ın çevrilmesi değil. Tam hareket döngüsü veya yoldaş sistemi değildir.
- Tarama zemine yayılan iz; kırılma halka ve saçılan parçalar; ileri evre iki ayrı gerçek darbeli, arası 320 ms. İki darbeye de siper almak mümkün, ancak en çok bir karşılık şarjı gelir. İleri evre normal kazanılan turda gerçekten iki darbe vurur. Yıkılan normal hedef/saldırı izi, hedef modelden kaldırıldığında artık aynı anda silinmiyor.
- En az 44 px Siper/Kırıcı kontrollerinde mevcut boyalı ikonlar; dolum çizgisi ve kazanılan şarj görünür. İkinci evre ve açık çekirdek can göstergesinde farklı görünür.
- CC0 fiziksel metal foley: atış, sekme, ağır karşılık, boss uyarı/darbe, çöküş ve sonuç için farklı sesler. Ses yalnız etkileşim sonrası; ayrı sessize alma ve görünmeyen sekmede durdurma. Ana moddaki varsayılan davranış değişmedi. [Ses kaynakları](../../../../AUDIO_PROVENANCE.md).
- Saf testte uyarı→gerçek darbe→çekirdek açılması, çift darbe/tek şarj, giriş/çöküş ve kayıt izolasyonu **6/6**. Chromium/WebKit 568×320 ve 844×390 dokunmatik, gerçek cihaz değil. [Hazırlık](568-charge-stage.webp) ve [karşı saldırı penceresi](844-open-stage.webp).
- **Kısmi:** zaferde gerçek hesap ödülü yok. Eski zindanın rota ve kayıt şemaları değişmedi. Yoldaş, düşmanların tam hareket/ölüm kareleri, gerçek ödül ve tamamlanmış 45–90 sn kabul klibi açık. Sonraki adım doğrulanmış tek ödül ve boyalı ikonlarla sonuç akışı.

## 09.00 turu: zaferin hesabı ve ödülü (ikinci zorluk 11.00 bölümünde)
- Taslak yerel hesapta Türkçe dev önizleme: index adresine `?relay-preview=1` ekle, yerel hesapla gir, Zindan → Rota dosyası → Yeni Kör Röle · Önizleme. Ana menünün normal yolu eski provaya gider. Tek başına relay-pilot.html her zaman ödülsüz; misafir, cloud oturumu ve başka dilde önizleme düğmesi görünmez.
- Sadece yeni tam savaşın 9 normal rakip + gerçek boss çöküşüyle biten ilk zaferi, aynı açık oturumun cihazdaki imzalı operasyon kaydına 22 Parça ve ilk derinliği birlikte yazar. Aynı karşılaşmanın tekrarı ikinci kez ödemiyor. Savaş terk edilirse veya kimlik değişirse yazılmaz. Yazma hatasında para verilmiş gösterilmez; aynı başarılı karşılaşmanın sonucu sayfadan ayrılmadan yeniden kaydedilebilir.
- Arka planda değişmiş kaydı önbellekteki eski kayıt artık ezmez. Bilinmeyen yeni şema yazılmaz; imzası ve baytları olduğu gibi kalır. Bu cihaz içi tutarlılık, server-backed anti-cheat veya cloud transferi değildir. Eski derlemeye geri dönmeden önce yeni şema/ödül migrasyonunu yayına hazırlayın. İkinci derinlik kapsamda değil ve oynamaya açılmadı.
- Ödül kartı gerçek ikon, miktar, sıradan saha malzemesi, süre ve tekrar seçeneği içerir. [Gerçek kazanılmış ilk ödül ekranı](568-earned.webp). Tarayıcı donanım simülasyonu; henüz tamamlanmış kabul videosu veya fiziksel cihaz doğrulaması değil.

### Mekik · Kırıcı bağlantısı
Bu yeni küçük yoldaş Kum Feneri değildir. Kırıcı ile açılan düşman zırhına bir takip vuruşu yapar; boss açığında Kırıcı 44, Mekik 160 ms sonra 12 vurur. Toplam boss hasarı hâlâ 56; siperden şarj almadan çalışmaz. Hedef düşerse veya açığı kapanırsa takip vuruşu kaybolur. Dört özgün boyalı poz, bakır sade kule atışından ayrı soluk turkuaz yay ve atış sesi. Pilot dışında yoldaş/eşya ekonomisi, kilitler, kayıt ve üretim değişmedi. Bu bir tek saha yardımı; yoldaş koleksiyonu veya kalıcı yükseltme değil.

[568×320 Mekik ve iki düşman rolü](568-mekik-waves.webp). Saha kuralı (yoldaşın takip vuruşu) dahil 7 saf çekirdek testi; Chromium/WebKit'te iki yatay boyutta oynanış ve küçük boyutta eylemsiz kayıp. Yeni yerel zafer, kayıp ve terk ayrıca Chrome'da tekrar geçti. Normal rota otomatik olarak değişmez.

## 09.30 turu: düşmanların zeminde ağırlığı
- Kesici, kalkanlı Siperli ve kalkanı açılmış Siperli için toplam 12 boyalı hareket/tepki/enkaz karesi. Kareler ekran zamanı yerine yürünmüş mesafeye bağlı: durmuş robot yerinde ayak sallamıyor. Hafif Kesici hızlı adım atıyor; ağır robot daha seyrek ve geniş basıyor. Hasar ve takip sırasında ilgili gövde, yıkıldığında yerde aynı konumda kalan çizilmiş enkaz kullanılıyor. Açılmış zırh enkazda geri gelmiyor. Azaltılmış hareket tercihi döngüyü kapatıyor.
- Son çekirdek bozulduktan sonra enkazı zaferde de orada kalır; sonuç arkasında canlı Röle pozu artık geri gelmez. Ortak zemin gölgesi her aktör için yeniden hesaplanmak yerine tek pre-rendered doku kullanıyor. Fiziksel FPS ölçmedik.
- [568×320 ağır enkaz](568-armored-wreck.webp), [844×390 adım pozu](844-enemy-poses.webp). Test: iki motorda 6 tarayıcı senaryosu; başarılı akışta iki rolün adım kareleri ile enkazı gerçekten tuvale çizilmiş, son boss pozu çökmüş; hesaplı oyun tekrar test edildi. Saf çekirdek 8/8, darbe ve yıkım konumları korunuyor. İkinci zindan, yoldaş gelişim sistemi, cihaz uyumu ve ürün kabulü bu testlerden çıkmaz.

## 10.00 turu: Nöbetçi'nin hat değiştirmesi ve mevcut ekipman
- Nöbetçi otomatik izlediği hedefe göre iki atış hattı arasında boyalı iki adımla yer değiştirir ve boss girişinde merkeze döner. Joystick yok. Bu görsel yerleşim, saldırılardan otomatik kaçış veya yeni hasar bağışıklığı değildir. Siper ve Kırıcı zamanlaması hâlâ belirleyicidir.
- Kırıcı ve açık çekirdeğe hassas vuruş, standart atıştan ayrı gerçek boyalı poz, iz kalınlığı/rengi ve mevcut doğal foley ile ayrılır. Azaltılmış hareket tercihinde hızlı adım karesi oynatılmaz.
- Yerel hesap önizlemesindeki başlangıç kartı, yalnızca takılmış ve sahip olunan silah ve reliki ismiyle gösterir. Silah zırhsız normal atış veya açık çekirdek için en çok +2; kapalı çekirdek değişmiyor. Relik özetleri: Röle Dişi açık çekirdeğe +1–3; Yörünge Prizması yakındaki kalkanı açık ikinci düşmana tek +1–3; Yırtık Diyafram başarılı Siper'de en çok 3 hasar azaltır (en az 1 kalır); Yörünge Pusulası tetiklenmiş Mekik takibine +1–3. Bunlar bu karşılaşmaya özel, dengelenmesi kolay hafif etkiler; ana Relik etkileri ve eşya depoları değişmedi.
- Kuşatma akışında yetenekli ve ekipmanlı farklı sonuçlar Node'da kontrol edildi. Normal zırh kontrolü, kapanan çekirdek, ilk ödül ve tek yerel kayıt korunur. Yoldaş koleksiyon ilerlemesi, tüm cihazlarda fiziksel performans ve ürün kalite onayı hâlâ ayrı.

[568×320 ağır atış](568-sentinel-heavy.webp) ve [hesaba takılı gerçek donanım](568-earned-gear.webp). Çekirdek **10/10**, iki tarayıcı × üç doğrudan savaş testi **6/6**; Chromium yerel hesap donanım/kazanma/kayıp/terk **4/4**, WebKit yerel takılı silah/relik ile kazanma **1/1**. Eşya seviyesi, kopyaları ve kalıcı relik zarfı değişmedi; sadece savaş sonucunda mevcut ilk zafer ödülü yazılır.

## 10.30 turu: savaşta ne zaman müdahale edeceğin
- Üstteki orta gösterge, ana sahada kaç gerçek tehdidin temizlendiğini sayar (ör. 2/9); boss geldiğinde yerini boss gövdesine bırakır. Sağda oyuncunun Nöbetçisi ayrı isimle okunur. Ses düğmesi artık sağ üstten savaş alanına sarkmaz. Sol altta tek dokunuşla kapatılır; hücum ve savunma düğmeleri sağ altta birbirinden ayrılır.
- Turuncu sayaç kalan hazırlık/ikinci darbe zamanını, soluk yeşil sayaç gerçek çekirdek açığını gösterir. Metin ve eylem halkası, rengi ayırt etmeyi gerektirmeden karar penceresini açıklar. Bunlar simülasyonun zamanını gösterir; yeni bekleme veya hileli güçlendirme yok. Siper geçmişse hâlâ açık gövdeye bakarak normal saldırı; şarj varsa Kırıcı. Ayrıca Kırıcı artık normal zırhlı hedef geçerli mesafeyi aştığında yanlış şekilde önerilmez.
- [Önce: 568×320 boss taraması](568-hud-before.webp) → [sonra: adı ve kalan zamanı görünen tarama](568-hud-sweep.webp). [Gerçek temizlenen düşman sayısı](568-hud-route.webp) · [844×390 açık çekirdek ve şarjlı Kırıcı](844-hud-window.webp). Aynı yatay sahne ve aynı simülasyon koşullarında karşılaştırıldı. Yeni HUD zemini kapatmıyor. Dikey görünüm güvenli ve okunabilir, ama oyun hâlâ yatay ilk tasarım; dikeyde aynı saha kareye sığdırılıyor.
- Normal zindan, kalıcı ekonomi ve kayıt şeması değişmedi. Ticari kabul, zamanlamayı yeni bir oyuncunun yardımsız anlaması, ikinci zorluk ve gerçek Android/iPad denemesi ayrı işlerdir.
- Doğrulama: saf çekirdek **10/10**; Chromium + WebKit **8/8** (iki yatay gerçek zafer akışı, küçük yatay eylemsiz yenilgi ve 390×660 azaltılmış hareket); Chromium yerel hesap **4/4**. Test hem hazırlık hem zayıf çekirdek sayacının simülasyonla değiştiğini, normal sayacın boss sırasında gizlendiğini ve dokunma hedeflerinin görünür/ayrı olduğunu doğrular. Yatay önce/sonra ve dikey kareler gözle incelendi. Bu testler fiziksel cihaz veya nihai ürün onayı değildir.

## 11.00 turu: Gömülü Kat, aynı sahanın ikinci zorluğu
- Test hesabında Kör Röle galibiyeti ve ilk 22 Parça başarıyla yazılmadan Gömülü Kat görünmez. Zafer kartında yeni karşılaşmanın özeti, süre/tehdit sayısı, tekrar ve gerçekten açılmış rota görünür. İlk zaferden sonra oyunu kapatıp açınca da giriş kartından doğrudan Gömülü Kat seçilebilir.
- Yeni bir zindan değil: aynı arena, aynı Siper/Kırıcı kararları, 11 düşman ve kalkan baskınının farklı hat dizisi. Röle ikinci karşılaşmaya iki darbeli saldırıyla başlar; ardından zemin çatlağı ve tarama. İleri evrede atak dizisi yeniden değişir. Sadece can büyütmekle kalmaz; oyuncu daha erken birden fazla karar verir. Saf simülasyonda etkin kararlarla ekipmansız yaklaşık 55–56 oyun saniyesi ve kalan 49–76 can (karar eşiklerine göre). Tamamen bekleme veya tek beceri yeterli değildir.
- Gömülü Kat'ın ilk zaferi **34 Parça**, sonraki tekrarlar **0**. İlk rotayla toplam **56 Parça**, mevcut zarf ve şema ile. Eşya/relik dosyası aynı; kayıt yoksa açıldığını söylemez; üçüncü rota oyunda sunulmaz. Tek başına prova hâlâ birinci zorluğu oynatır ve ödül vermez.
- [İlk ödül ve açılan zorluk](568-depth-unlock.webp) · [Gömülü Kat zaferi ve gerçek ödül](568-depth-earned.webp). Bunlar 568×320 tarayıcı ekranları, fiziksel donanım ve ürün kabulü ayrı.
- Otomatik test: **11/11** saf savaş; Firestore emulator suite hariç yerel Node paketinde **458/458**. Chromium hesap akışı ilk 22, ikinci 34, kayıt sonrası aynı Gömülü Kat'a doğrudan giriş ve ödülsüz tekrar; yerel zarf imzası ve eşya/relik depolarının korunması kontrol edildi. Bu, canlı hesap, ticari kabul veya sunucu doğrulaması değildir.

## 11.30 turu: saldırı ile temas aynı anda, çöküş sahada kalır
- Aynı tek Kör Röle karşılaşmasında, Röle'nin tarama esnasında öne yüklenen pençesi ve çift darbede ağırlığını yere veren gövdesi için iki ayrı boyalı animasyon karesi. Boyu büyütülmüş aynı sprite değil. Üçüncü boyalı karede ayaklar ve anten gerçekten çökmüş; kısa hasar pozundan sonra ilk zafer ekranı arkasında o enkaz kalıyor.
- Kule saldırılarında simülasyon hasarı anlık idi ama mermi görünümü hedefe geç ulaşıyordu. Bu fark giderildi: gerçek isabetin ilk karesinde temas ve iz aynı anda görünür, iz sonrasında çekilir. Kırıcı daha kısa, geniş bakır darbe; hassas vuruş daha dar mat mor; zırh teması küçük, kırık bir kıvılcım. Azaltılmış harekette yanma ve parlama azaltıldı. Hasar, saldırı süreleri, ödeme veya zorluk modeli değişmedi.
- [568×320 tarama/darbe pozu](568-boss-strike-frame.webp) · [568×320 yenilgi ve yerde kalan enkaz](568-boss-breakdown-frame.webp). Her ikisi gerçek savaşın kareleri; üst üste bindirilmiş tasarım görseli değil. Boyut, ayak hizası ve renk sızıntısı oyunda gözle kontrol edildi.
- Karşılaştırma: [eski karşılaşma](before.webp) ile yenide aynı yaklaşım yok; Nöbetçi ve Röle aynı zemin ve ışıkta daha büyük okunur, kalkanlı ve hızlı düşmanın görevleri ayrı, iki zamanlamalı beceri açık çekirdeğe dönüşür, Mekik ayrı takip yapar, Röle artık gerçekten çöküp çekirdek söndüğünde yerinde kalır. Hâlâ ikinci bir boss modeli veya süreklilik gösteren animasyon sayfası yok; 3/4 perspektif ve kısıtlı kareli stil. Fiziksel cihaz ve yeni oyuncunun kendi başına oynadığı kalite testi yapılmadı.

## 12.00 turu: ilk oyunda iki hamlenin anlamı
- [Sahaya inmeden önce iki kısa talimat](568-field-brief.webp): Nöbetçi otomatik ateş eder. Siper, darbe anına denk gelirse karşılık şarjı verir. Kırıcı, normal kalkanı sökebilir; bossun açık çekirdeğinde şarj gerekir. Ek pencere, zorunlu bekleme veya öğretici sırasında bağışıklık yok.
- [Darbeyi karşılayınca gerçek şarj](568-earned-charge.webp) tek satırda görünür; şarjı tavanına ulaşmış vuruş ve çift darbenin ikinci parçası yeni şarj gibi sunulmaz. Kırıcı bekleme süresindeyken metin “doluyor” der, basmaya çağırmaz. Yenilgide son saldırıya özel kısa ipucu çıkar. Bunlar mevcut simülasyon olaylarıdır; hasar/denge/ödül aynı.
- Küçük yatayda görüntü gözle incelendi. Saf test 11/11; iki tarayıcıda gerçek eylem ve şarj bildirimi, kayıp ve dikey yerleşim doğrulandı. Fiziksel cihaz, yardımsız yeni oyuncu ve nihai ürün kabulü hâlâ ayrı.

## 12.30 turu: ilk boss için daha okunur tepki aralığı
- İlk zorlukta “Şimdi siper” artık darbeden yaklaşık **720 ms önce** beliriyor (önceden 540 ms). Gömülü Kat aynı 540 ms'de kalıyor. Düğme ve ekran mesajı tek savaş durumundan besleniyor; otomatik savunma, daha uzun Siper veya hasar indirimi yok. Çift darbenin 320 ms aralığı değişmedi. İkinci darbeye kadar savunma kalmayacaksa oyun “siper açık” demiyor.
- Sabit tepki beklemesi ekleyen sentetik tekrar: ilk zorlukta 600 ms gecikme önce kayıp, şimdi 56,6 saniyede 7 canla zafer; 700 ms hâlâ kayıp. Gömülü Kat 500 ms beklemede zafer, 600 ms'de kayıp. Kayıtsız, donanımsız simülasyon; gerçek oyuncu ölçümü veya erişilebilirlik belgesi değil. Hiç girdi vermeden kazanılmıyor.
- [568×320 daha erken Siper çağrısı](568-earlier-guard.webp). Gerçek tarayıcı karesi, donanım testi değil.

## 13.00 turu: Kesici ve Siperli artık birbirini etkiliyor
- [İlk karşılaşmada kalkanlı ön hat](568-shield-escort.webp). Belirli bir Kesici, eşleştiği Siperli arkasında onun hızına uyar; Nöbetçi o Kesici'ye ateş ederse atış kalkana seker. Kırıcı kalkanı açınca Kesici tekrar tam hızına çıkar. Diğer hattan yaklaşan Kesici etkilenmez. Aynı kurala Gömülü Kat'ta da daha geç ve öbür hatta rastlanır.
- İki düşman yalnız farklı siluetler değil, tek bir karar oluşturuyor: kalkanı kırınca arkadaki hafif düşman yerinde durmuyor. İki rolün silueti küçük ekranda ayrılıyor. İki zorlukta düşman sayısı ve ilk zafer ödülleri aynı; yeni zindan, otomatik yardım veya gerçek ödeme yok.
- Kural; eşleşme ve hat kontrolü, atışın doğru hedefe sekmesi, kalkan gidince hız farkı ve daha önceki 600 ms başlangıç toleransı ile sınandı. Fiziksel cihaz ve ürün onayı hâlâ ayrı.

### 13.30 — Açılışta sağ servis ağzından giriş

[Aynı 2,1 saniye: önce (568×320)](568-rim-before.webp) · [sonra (568×320)](568-rim-after.webp) · [WebKit (844×390)](844-rim-after.webp).
Düşman görünür zeminde bir anda belirmek yerine boyalı servis girişinin arkasından gelir ve saldırı menziline girmeden aynı savaş hattına bağlanır. Ayak/kalkan izi mesafeyle kayar, duran birim iz üretmeye devam etmez; iki hattın çizim sırası ayak noktasına göre. Boyanan karakter ve alan varlıkları aynı. Reduced motion'da iz/kum yok; mekânsal örtme kalır. Bu çevreye oturma düzeltmesidir, daha dolu karşılaşma veya ürün onayı değildir.
Saf savaş 13/13; Chromium + WebKit 8/8 (yatay iki galibiyet, girdisiz yenilgi, dar dikey/reduced-motion, her tarayıcı için). Eski ekran yalnız kıyas için alındı: yeni örtme denetiminde beklenen şekilde başarısız. Kural, hasar ve kayıt değişmedi. Fiziksel cihaz testi değil.

### 14.00 — Yalnız keşifçiden çapraz hat baskısına
[Aynı 7,4 saniye: eski](568-lanes-before.webp) · [yeni](568-lanes-after.webp) · [844×390 WebKit](844-lanes-after.webp).
İlk Kesici 1,60 yerine 0,82 saniyede başlar; ilk gerçek vuruş 2,58 yerine 1,80 saniyede. Sonra alt koridorda korumalı çift ve üstte korumasız Kesici aynı anda görülür. Oyuncu erken atışı boşa harcamadan korumasız hedefi indiren otomatik hedeflemeyi okuyabilir, ardından Kırıcı ile ikilinin düzenini bozar. İlk 8 saniyede üç düşman/iki gerçek hat doğrulandı; toplam düşman, son girişler, ödül, boss davranışı ve ikinci zorluk aynı. Boss açılışı ilk yeni dalgada ana senaryoda 24,62 sn, 0,6 saniye sabit tepki modelinde 25,18 sn. Aynı model 55,60 sn’de 7 canla kazanır; 0,7 saniyede hâlâ kaybeder. Gerçek insan reaksiyon ölçümü değil. Saf 14/14; Chromium/WebKit 8/8, fiziksel cihaz değil. İleri savaş hâlâ aynı örnek; ürün kabulü açık.

### 14.30 — Siperli artık erken bir hamle yapar
[Hazırlık karesi](568-screen-tell.webp) · [Siper'in tuttuğu an](568-screen-impact.webp). Eski 14.00 kaydında bu düşman yaklaşmayı bekliyordu; standart erken zaferlerin hiçbirinde bir normal düşman saldırısı yoktu. Korumalı ekibin Siperli'si artık bir kez darbe hazırlar: 820 ms fiziksel poz ve kum rengi hat. Siper hasarı 6'dan 2'ye indirir (karşılık şarjı vermez); Kırıcı hazırlığı kesebilir. Ölen ya da kalkanı açılan düşman daha sonra ateşleyemez. İki özgün boyalı WebP, aynı ayak hizasında menteşe ve gövde hareketi. Aynı karşılaşma; diğer oyun ve ödül şeması değişmedi. Yeni oynanış videosu bu tura ait değil; mevcut video 14.00 sürümüdür.
