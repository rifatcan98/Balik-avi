# Görsel Listesi (Antigravity)

Hepsi isteğe bağlıdır: olmayan görselin yerine oyun kendi çizimini kullanır. Dosyayı tam bu adla `src/public/assets/` klasörüne koy ve oyun sayfasını yenile (F5), sonra ses düğmesine yeniden tıkla.

## Genel kurallar

- Biçim PNG. `lake.png` dışında **arka plan şeffaf** olmalı. Üretilen görselde arka plan düz renk ya da damalı desen olarak "boyanmışsa" bir arka plan silme aracıyla temizle.
- Nesne tuvali doldursun; kenarlarda büyük boşluk bırakma (boşluk, ekranda nesneyi küçültür). Oran korunur, ekrandaki genişlik sabittir.
- Yön: balıklar, dev balık, balıkçı ve zıpkın **sağa** bakar; oyun gerektiğinde kendisi çevirir.
- Görsellerde yazı, logo, marka ya da gerçek kişi olmasın.

Her betimlemenin başına şu ortak üslup cümlesini ekle:

> Mobil oyun için sevimli, canlı renkli, temiz koyu kenar çizgili, hafif gölgeli 2 boyutlu çizgi film üslubu; yazı ve logo yok.

## Liste

| Dosya | Boyut (piksel) | Ekrandaki genişlik | Betimleme (üretim metni) |
|---|---|---|---|
| `lake.png` | 1080×1920 | tüm ekran | Dikey göl manzarası, gün batımı. Üst %29 gökyüzü, uzak tepeler ve çam ağaçları; ufuk çizgisi üstten 560. pikselde. Altı tamamen sakin, koyulaşan mavi su. Balık, insan, tekne, iskele yok. Üstteki ve alttaki yazı alanları sade kalsın. |
| `fisher.png` | 512×512 | 100 | Şeffaf arka plan. Hasır şapkalı, sevimli bir balıkçı, belden yukarısı, yandan ve sağa dönük; elinde sağ üste uzanan olta, ucunda kırmızı-beyaz şamandıra. Tekne, sal ya da su yok. Küçük boyutta seçilebilecek kadar sade. |
| `fish-small.png` | 512×320 | 91 | Şeffaf arka plan. Küçük, tombul, açık mavi bir balık; tam yandan, sağa bakıyor, neşeli büyük göz. |
| `fish-medium.png` | 512×320 | 130 | Şeffaf arka plan. Orta boy turuncu balık; tam yandan, sağa bakıyor, belirgin yüzgeçler. |
| `fish-big.png` | 512×320 | 195 | Şeffaf arka plan. İri, güçlü yeşil balık; tam yandan, sağa bakıyor, pullu gövde, geniş kuyruk. |
| `fish-rare.png` | 512×320 | 169 | Şeffaf arka plan. Nadir altın sarısı balık; tam yandan, sağa bakıyor, ışıltılar ve dalgalı süslü yüzgeçler. |
| `boss.png` | 1024×768 | 384 | Şeffaf arka plan. Dev göl canavarı balık; mor gövde, turuncu sırt dikeni, kızgın kaşlar, sivri dişli açık ağız, tam yandan ve sağa bakıyor. Korkutucu ama çocuklara uygun, kan yok. |
| `boat.png` | 512×256 | 190 | Şeffaf arka plan. Altın sarısı küçük ahşap teknenin yandan görünüşü, içi boş. Gövde görselin alt yarısında olsun (balıkçının önüne çizilir); üst yarıda yalnızca sol uçta küçük kırmızı bayraklı ince direk. |
| `net.png` | 512×512 | en çok 380 | Şeffaf arka plan. Üstten görünen, açılmış yuvarlak balık ağı; açık krem renkli ipler, kenarında küçük mantarlar. İplerin arası şeffaf. |
| `harpoon.png` | 1024×256 | 220 | Şeffaf arka plan. Yatay duran altın zıpkın; sivri ucu sağda, solunda tüylü kuyruk, parıltılı. |
| `host.png` | 512×512 | 190 | Şeffaf arka plan. Oyunun sunucusu: güler yüzlü, beyaz sakallı yaşlı kaptan; lacivert kenarlı beyaz kaptan şapkası, yuvarlak lacivert çerçeve içinde baş ve omuzlar, önden. |

Not: tek `fisher.png` tüm balıkçılar için kullanılır (kodla çizimdeki renk çeşitliliği kaybolur). `host.png` kullanılınca sunucunun ağzı hareket etmez.
