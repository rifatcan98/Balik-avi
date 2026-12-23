# Balık Avı – Oyun Tasarımı

Durum: **onaylandı** (2026-12-23).

## Amaç
TikTok canlı yayınında izleyicilerin birlikte oynadığı, hediye göndermek istediği ve yayıncıya gelir getirebilen bir balık avı oyunu. Yayıncı konuşmadan ve kameraya çıkmadan, oyun kendi kendine döner.

## Hedefler
- Herkes ücretsiz oynayabilir; hediye oyunu hızlandırır ve gösterişli yapar.
- İzleyici adını ekranda ve sesli duyar.
- 1–2 saatlik gözetimli oturumlarda sorunsuz çalışır.
- TikTok'a bağlanmadan, benzetim modunda denenebilir.

## Hedef dışı
7/24 yayın; giriş/hesap sistemi; oturumlar arası kalıcı puan; para veya ödül dağıtımı; birden çok dil.

## Kaçınılacak
- Hediye karşılığı şans, çekiliş veya para değeri olan ödül (kumar riski).
- Döngü halinde hediye isteme; kayıt veya döngü görüntü.
- İzleyici girdisi yüzünden yayında çökme veya ekranda uygunsuz yazı.

## Kısıtlar ve riskler
- Başında kimse olmayan yayında TikTok hediyeleri kapatabilir veya yayını kısıtlayabilir. Kaynak ikinci eldir; resmi sayfalar okunamadı. İlk yayından önce yayıncı LIVE kurallarını kontrol etmeli.
- TikTok bağlantısı resmi değildir (`tiktok-live-connector`, üçüncü taraf imza servisine dayanır); TikTok değişikliğinde bozulabilir.
- Hediye almak için 18 yaş ve canlı yayın açma şartları hesaba bağlıdır.
- Kazanç garanti değildir.

## Yaklaşımlar
Yayın biçimi:
1. **Kısa gözetimli oturumlar (seçildi):** yayıncı başlatır, ara sıra bakar. Sorun erken fark edilir.
2. Kesintisiz yayın: daha çok süre, ama kısıtlanma ve fark edilmeyen kopma riski yüksek.

TikTok bağlantısı (geliştiricinin seçimi):
1. **`tiktok-live-connector` (seçildi):** ücretsiz, mevcut Node kararına uyar; resmi değil.
2. Hazır araç (ör. TikFinity) olaylarını almak: ek program kurmak ve ona bağımlı olmak gerekir.

## Oynanış
Dikey 9:16 ekran: üstte dev balık alanı ve haberler, ortada göl ve balıkçılar, altta ilk 5 tablosu ve "nasıl oynanır" satırı.

| İzleyici eylemi | Oyundaki etki |
|---|---|
| Herhangi bir yorum | Balıkçı olarak göle katılır (en çok 30 görünür; en uzun süredir sessiz olan yer açar) |
| `olta` yorumu | Olta atar (kişi başı 8 sn bekleme) |
| Beğeni | Her 50 beğenide o kişinin oltası kendiliğinden atılır |
| Takip / paylaşım | 2 dakika iyi yem |

Balıklar: küçük (1 puan), orta (3), büyük (8), nadir (20). Hangi balığın geldiği ağırlıklı rastgeledir ve yalnızca puan verir.

### Hediyeler
Etki jeton değerine göre belirlidir, rastgele değildir. Seri hediyeler seri bitince toplam değerle bir kez işlenir.

| Jeton | Etki |
|---|---|
| 1–9 | İyi yem: 1 dakika daha büyük balık |
| 10–99 | Ağ: hemen 5 balık |
| 100–499 | Tekne: 5 dakika tekne ve çift puan |
| 500+ | Altın zıpkın: dev balığa büyük darbe, tam ekran kutlama |

### Dev balık
Her 8 dakikada bir gelir, 60 saniye kalır. Her olta darbe 1, hediye jeton başına ek 2 darbedir. Gereken darbe son 5 dakikadaki aktif oyuncu sayısına göre ayarlanır (oyuncu başı 5, en az 20); ücretsiz oyuncular da yakalayabilir. Yakalanırsa katılanlar puan alır, en çok katkı veren 3 ad gösterilir.

### Otomatik sunucu karakter
Katılanı, büyük avı, hediyeyi ve dev balığı yazı balonu ve sesle duyurur. Duyurular sıraya girer; hediye önceliklidir; sıra dolunca önemsizler atılır. Hediye istemez; "nasıl oynanır" bilgisini en fazla 3 dakikada bir, değişen cümlelerle verir. Ses: tarayıcının Türkçe konuşma sesi (`speechSynthesis`); ses yoksa yalnızca yazı.

## Teknik yapı
- Node.js 22 veya üstü gerekir (`tiktok-live-connector`'ın `got` ve `@sindresorhus/is` bağımlılıkları şart koşar).
- `src/server`: web sunucusu, olayların tarayıcıya iletilmesi.
- `src/tiktok`: bağlantı ve olayların ortak biçime çevrilmesi; kopunca artan beklemeyle yeniden bağlanma.
- `src/sim`: benzetim modu (sahte izleyiciler).
- `src/game`: kurallar; çizimden bağımsız, testli.
- `src/public`: canvas çizimi, ses, yayıncı durum göstergesi.
- `src/config`: tablodaki tüm sayılar. TikTok kullanıcı adı `.env` içinde.
- Test: `node:test`.

Oyun Chrome penceresinde açılır ve TikTok Live Studio / OBS'de pencere yakalama ile yayınlanır (tarayıcı kaynağında konuşma sesi çalışmayabilir; denenecek). Yayıncı için bağlantı koptu uyarısı ve duraklat tuşu bulunur.

## Girdi güvenliği
Adlar 16 karaktere kısaltılır, düz yazı olarak çizilir, yasaklı kelime listesine uyan ad "Balıkçı" olur. Yorum metni ekranda ve seste tekrar edilmez.

## Görseller
Öneri: görselleri yayıncı Antigravity ile üretir; o zamana kadar kodla çizilen yer tutucular kullanılır. Liste: göl arka planı (1080×1920), balıkçı (şeffaf PNG, 512×512), 4 balık, dev balık, tekne, ağ, zıpkın, sunucu karakter.

## Geliştiriciye bırakılanlar
Animasyon ayrıntıları, renkler, duyuru cümleleri, yasaklı kelime listesinin ilk hali.
