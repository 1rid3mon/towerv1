# Kör Röle: önce giriş, sonra savaş

| Önce: mevcut küçük prova | Sonra: tam ekran rota dosyası | Sonra: prova özeti |
|---|---|---|
| ![Eski prova girişi](eski-savunma.webp) | ![Kör Röle rota ekranı](rota.webp) | ![Ücretsiz prova açıklaması](prova.webp) |

Ekranlar gerçek, paketlenmiş Lost Signal, Chromium 568×320. Fiziksel Android testi değil. Tek açık rota gösterilir; önden savaş amacı ve üç oda görünür. Kum, aşınmış taş ve servis kapıları oyun için özgün kapak çizimidir. Prova ücretsiz ve ödülsüzdür; mevcut eski savaş güvenli şekilde açık kalır. Yeni zindan savaşı, zorluk seçimi ve gerçek kalıcı ödül **henüz bağlanmadı**.

## Tekrar üret

```sh
out="$(mktemp -d)"
mkdir "$out/screens"
node android-qa/stage-web.cjs "$out/web"
DUNGEON_OFFLINE_ONLY=1 DUNGEON_EVIDENCE="$out/screens" node security-lab/dungeon-entry-browser.cjs "$out/web"
node --test security-lab/dungeon-progress.test.cjs security-lab/dungeon-trial.test.cjs
```

Tarayıcı denetimi: paketli yerel sahne, yatay taşma olmaması, 44 px kontrol, klavye ile giriş, geri/odak ve Android QA geri katmanları, iç prova ve kapanışta ana kayıt/cüzdan eşitliği. `data/dungeon-progress.cjs` birebir ödül politikası adayıdır; çağrısı UI veya kalıcı kayıt sistemine henüz bağlı değildir. Zorlukların ilk temizleme teklifi 22/34/48 Parça, tekrar ödülü yok ve daha hızlı süre kaydedilebilir. Bu rakamlar açık beklenti, canlı ekonomi kararı değil. Gerçek oyun kontrolü private terminalden hesap ve oturum bağlamını doğrulamalıdır.

## Referans ve bir sonraki karar

Kişisel referans klip 1, 1:45 (ad ve amaç), 1:58 (savaşa ayrı ekran), 2:24–2:36 (önce ödül, sonra zorluk ve rota); klip 2, 0:11–0:17 (boss ve sonuç ritmi), 0:51 (yeniden giriş). Karakter, ikon, renk, kapı, arayüz veya kaynak kareleri kullanılmadı. Görüntüler repoya konmadı. Zindana özel iki oda davranışı ve tek boss ile başlayın; başka bir zindanı eklemeden rota boyunca kazanma, kaybetme, dokunmatik yön, dar ekran ve ödüle çift giriş doğrulansın.
