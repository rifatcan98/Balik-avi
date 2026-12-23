# Balık Avı

TikTok canlı yayınında izleyicilerin yorum, beğeni ve hediyeyle birlikte oynadığı balık avı oyunu. Oyun kendi kendine döner; konuşman ya da kameraya çıkman gerekmez.

**Kazanç garanti değildir.** Kaç kişinin izleyeceği ve hediye gönderip göndermeyeceği bilinemez.

## Kurulum (bir kez)

1. **Node.js 22 veya üstünü kur:** [nodejs.org](https://nodejs.org) adresinden "LTS" sürümünü indirip kur. Daha eski sürümle oyun çalışmaz.
2. **Git'i kur (isteğe bağlı):** [git-scm.com](https://git-scm.com). Oyunun açılışta kendini güncellemesi için gerekir; bunun için klasörün `git clone` ile indirilmiş olması da gerekir. ZIP olarak indirdiysen oyun çalışır ama güncellenmez.
3. **Ayar dosyasını oluştur:** oyun klasöründeki `.env.example` dosyasını kopyalayıp kopyanın adını `.env` yap (başındaki nokta dahil, sonunda `.txt` olmadan).
   - Windows: klasörde adres çubuğuna `cmd` yazıp Enter'a bas, sonra `copy .env.example .env` yaz. Dosyayı açmak için `notepad .env` yaz.
   - macOS: Terminal'de oyun klasörüne gidip `cp .env.example .env` yaz, sonra `open -e .env` ile aç.

Bu aşamada `TIKTOK_USERNAME=` satırını **boş bırak** ve önce benzetimle dene.

## 1. Önce benzetimle dene

| Sistem  | Çift tıklanacak dosya |
|---------|-----------------------|
| Windows | `Baslat.bat`          |
| macOS   | `Baslat.command`      |

- İlk açılış, gerekli parçalar indirildiği için biraz sürer ve internet ister.
- Açılan siyah pencereyi kapatma; kapatırsan oyun durur.
- Hazır olunca tarayıcı kendiliğinden açılır. Açılmazsa Chrome'a `http://localhost:3000` yaz. Varsayılan tarayıcın Chrome değilse bu adresi Chrome'da aç.
- Sayfadaki **"Sesi aç / Yayını başlat"** düğmesine tıkla. Tıklamadan ses çıkmaz. Sayfayı her yenilediğinde yeniden tıkla.
- Ad boşken ekranda **BENZETİM** yazar: sahte izleyiciler oynar. İlk dev balık yaklaşık 8 dakika sonra gelir.

Windows "bilgisayarınızı korudu" derse: **Ek bilgi → Yine de çalıştır**. macOS engellerse: dosyaya sağ tık → **Aç** (olmazsa Sistem Ayarları → Gizlilik ve Güvenlik → **Yine de Aç**). İzin hatası alırsan Terminal'de `chmod +x Baslat.command` yaz.

**Ses yoksa:** oyun yalnızca bilgisayarda Türkçe konuşma sesi varsa konuşur; yoksa duyurular yazı olarak görünür. Windows'ta Ayarlar → Saat ve dil → Konuşma → ses ekle → Türkçe; macOS'ta Sistem Ayarları → Erişilebilirlik → Seslendirilen İçerik → sistem sesini yönet → Türkçe. Sonra tarayıcıyı kapatıp aç.

## 2. Gerçek yayın

1. `.env` dosyasına TikTok kullanıcı adını `@` olmadan yaz: `TIKTOK_USERNAME=kullaniciadin`
2. Oyunu kapatıp `Baslat` dosyasına yeniden çift tıkla, ses düğmesine tıkla.
3. **TikTok LIVE Studio** ya da **OBS** ile oyunun açık olduğu tarayıcı penceresini **pencere yakalama** olarak ekle. Ekran dikeydir (9:16); F11 ile tam ekran yapıp kenarları kırpabilirsin. Pencereyi simge durumuna küçültme, görüntü donar.
4. Sesin yayına gittiğini kontrol et: pencere yakalama sesi almayabilir; masaüstü (ya da uygulama) sesi yakalamasını da açman gerekebilir. Bu, henüz OBS/LIVE Studio ile denenmedi.
5. Yayın boyunca oyun penceresini başka pencerelerle tamamen örtme; bir kısmı görünür kalsın ya da ikinci bir ekrana koy. Tamamen örtülen pencerede görüntü donabilir.
6. Bilgisayarın uyku ve ekran kilidi ayarlarını yayın süresince kapat.
7. Canlı yayını başlat. Bağlanana kadar oyun ekranında kırmızı uyarı görünür ve oyun kendisi yeniden dener.

Oyun penceresinde **P** tuşu duraklatır ve devam ettirir. Duraklatılmışken gelen yorum, beğeni ve hediyeler sayılmaz.

Benzetime dönmek için `.env` içindeki adı sil.

## İzleyiciler nasıl oynar

| Eylem | Etki |
|---|---|
| Herhangi bir yorum | Göle balıkçı olarak katılır |
| `olta` yazmak | Olta atar (8 saniyede bir) |
| Her 50 beğeni | Olta kendiliğinden atılır |
| Takip / paylaşım | 2 dakika iyi yem |
| 1–9 jetonluk hediye | 1 dakika iyi yem |
| 10–99 jeton | Ağ: hemen 5 balık |
| 100–499 jeton | Tekne: 5 dakika çift puan |
| 500+ jeton | Altın zıpkın: dev balığa büyük darbe ve kutlama |

Her 8 dakikada bir dev balık gelir; herkes birlikte yakalamaya çalışır. Puanlar oyun kapatılınca sıfırlanır.

## Yayından önce bil

- **TikTok LIVE kurallarını kontrol et.** Başında kimse olmayan yayında TikTok hediyeleri kapatabilir ya da yayını/hesabı kısıtlayabilir. Oturumları **kısa tut** (1–2 saat) ve ara sıra ekrana bak.
- Yayın açma ve hediye alma, hesabın yaş (18+) ve diğer TikTok şartlarını karşılamasına bağlıdır.
- **TikTok bağlantısı resmi değildir.** `tiktok-live-connector` kütüphanesi ve üçüncü taraf Euler Stream imza servisi kullanılır. TikTok bir şey değiştirirse bozulabilir, servis istek sınırı koyup bağlanmayı engelleyebilir. Henüz gerçek yayında denenmedi.
- **Lisans:** `tiktok-live-connector` AGPL-3.0 lisanslıdır. Oyunu kendin kullanırken genellikle sorun olmaz; ama oyunu başkasına dağıtır, satar ya da hizmet olarak sunarsan kaynak kodu paylaşma yükümlülüğü doğabilir. Bunu yapmadan önce lisansı incele ya da bir uzmana danış.
- **Kazanç garanti değildir.**

## Görseller

Görseller olmadan da oyun çalışır (kodla çizilir). Kendi görsellerini eklemek için: [Görsel listesi](docs/ASSETS.md).

## Geliştiriciler için

`npm start` (oyun), `npm run sim` (ad yazılı olsa bile benzetim), `npm test`.

- [Kodlama kuralları](docs/CODING_RULES.md)
- [Yapay zeka ve ortak çalışma](docs/AI_COLLABORATION.md)
- [Geliştirme notları](docs/DEV_NOTES.md)
- [Web sohbeti için başlangıç metni](docs/WEB_CHAT_PROMPT.md)
- [Değişiklik günlüğü](CHANGELOG.md)
