# Kör Röle: iki oynanabilir derinliğin ekonomi ve ilerleme kabulü (#56)

Kapsam: Kör Röle'nin mevcut yerel, sıralamasız önizlemesi. Saha Keşfi ve Gömülü Kat aynı karşılaşmanın iki gerçek zorluğudur. İkinci zindan veya üçüncü derinlik bu kabulün parçası değildir. Prova ödülsüzdür; gerçek para, reklam veya Firebase kullanımı yoktur.

| Derinlik | Giriş | Ödül | Sonraki |
|---|---|---|---|
| Saha Keşfi | Yerel hesaplı önizlemede giriş açık | İlk kayıt edilen zaferde 22 Parça | Gömülü Kat |
| Gömülü Kat | İlk derinliğin kayıt edilmiş zaferi | İlk kayıt edilen zaferde 34 Parça | Bu önizlemenin sonu |
| Tekrar | Önceki geçerli zafer korunur | Parça yok; yalnızca daha iyi süre kaydedilebilir | Yeni içerik taklidi yapılmaz |

## Oyuncu ilerlemesi ve ekonomi

- Ekipmansız 300 ms gecikmeli otomatik test profili iki katı da temizleyebiliyor. Derin katta 11 tehdit ve daha baskın boss düzeni var; ilk katta 9 tehdit var. Aynı hesapta derin kayıp kayıt/ödül değiştirmedi; sonraki zafer ilk ödemeyi verdi. Otomatik girdiler oyun özelliği değildir ve cihazda insan testi yerine geçmez.
- İki ilk zafer toplam **56 Parça**. Röle Dişi'nin ilk iki geliştirmesi **18 + 36 = 54 Parça**: oyuncu ilgili Sonsuz Mod sektörünü tamamlamışsa ve reliki edinmişse 1 → 2 → 3 yapabilir, 2 Parça kalır (başka kaynaklar hariç). Sonraki tek geliştirme 54 Parça ister. Saha ödülü bir sektörü tamamlamaz, reliki keşfetmez/kuşanmaz, eşya stoğu açmaz; kristal, kredi, sezon XP'si veya kozmetik vermez.
- Yeni oyunda AFK ikmal oranı sektör ilerlemesine bağlıdır. Test modelinde sektör 1 sonrası iki tam saatte 2 Parça; 30 Parça/saat tavanına ulaşan ileri hesapta iki tam saatte 60 Parça. Kör Röle ilk zaferleri tek seferlik anlamlı destektir; tekrar veya görünür AFK ile ikame edilebilir sonsuz kaynak değildir. Kör Röle bekleyen AFK ikmaline, sektör ve saat sayacına dokunmaz.
- Para sınırına tam yeten ödül kaydedilir. Tek Parça eksik boşluk varsa işlem tamamen reddedilir: kısmi ödeme, makbuz, derinlik açılışı veya süre güncellemesi yok. Parça harcadıktan sonra geçerli zafer yeniden işlenebilir ve yalnızca bir kez ödenir.
- İleri hesapta eskiden kayda geçmiş üçüncü kat satırı ve süreleri yükleme/kaydetmede korunur; o kat oynanabilir diye gösterilmez, ona yeni ödeme yapılmaz. Aktif katın iyileşen kişisel rekoru eski satıra dokunmaz ve Parça vermez.

## Yeniden üretme ve kabul sınırı

```sh
node --test security-lab/relay-economy.test.cjs security-lab/dungeon-progress.test.cjs security-lab/relay-pilot-core.test.cjs
```

Ekonomi testleri gerçek 20 ms savaş çekirdeğini, gerçek ödül/hesap işlemi modelini ve istasyonun relik/normal dalga ödül API'sini kullanır. Sektör tamamlaması ve hesap deposu kontrollü fikstür; eski kayıt serileştirme, sınır, rövanş, 16 ileri hesap tekrarı ve pozitif relik harcaması ayrı doğrulanır. Gerçek önizleme rota, imzalı yerel kayıt, 22/34 kazanç ve yeniden açma davranışı ayrıca `security-lab/relay-reward-browser.cjs` içindeki `depth` senaryosundadır.

Bu, iki oynanabilir derinliğin **yerel mekanik ve ekonomi kabulüdür**. Fiziksel telefon testi, gerçek oyuncu davranışı ve üretim kullanımı bu sonuçlardan çıkarılamaz. Yeni zindan/kat eklenirse düşman/tehlike çeşitliliği, kayıt geçişi ve kaynak dengesi yeniden açılır.
