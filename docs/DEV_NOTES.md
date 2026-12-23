# Geliştirme Notları

Her çalışma oturumunda başta oku, sonda güncelle.

## Proje özeti
TikTok canlı yayınında izleyicilerle birlikte oynanan oyun. Teknoloji: Node.js + tarayıcıda çalışan oyun (OBS/TikTok Live Studio'ya eklenir). Oyun: Balık Avı; ilk sürüm hazır, gerçek yayında denenmedi.

## Aktif işler
| Kim | Dal | Konu / dosyalar |
|-----|-----|-----------------|

## Kararlar
| Tarih | Karar | Neden |
|-------|-------|-------|
| 2026-12-14 | Node.js + tarayıcı oyunu | TikTok canlı bağlantı kütüphaneleri Node tabanlı; launcher basit kalır |
| 2026-12-14 | Launcher: `Baslat.bat` / `Baslat.command`, `git pull --ff-only` | Çift tıkla güncelle ve çalıştır; yerel değişikliğin üzerine yazmaz |
| 2026-12-14 | Her yapay zeka ayrı dalda çalışır | Çakışmayı önlemek |
| 2026-12-23 | Oyun kendi kendine döner; kısa gözetimli oturumlar | Kullanıcı kameraya/sese çıkmayacak; kesintisiz yayın daha riskli |
| 2026-12-23 | Node.js 22+ (`package.json` engines) | `tiktok-live-connector` bağımlılıkları (`got`, `@sindresorhus/is`) Node 22 istiyor |

## Yapılacaklar
- [x] Oyun fikrini ve oynanışı netleştir
- [x] TikTok canlı yayın bağlantısını seç (`tiktok-live-connector`)
- [ ] Gerçek yayında dene
- [ ] Windows ve macOS'ta `Baslat` dosyalarını dene
- [ ] OBS / TikTok LIVE Studio'da pencere yakalama ve sesi dene
- [x] Görselleri üret (`docs/ASSETS.md`)
- [x] Test aracını seç, `CODING_RULES.md`'ye ekle (`node:test`)

## Fikirler / Sorunlar
- Denenmedi: gerçek TikTok yayını, Windows, macOS, OBS / LIVE Studio'da ses, gerçek Türkçe konuşma sesi.
- `tiktok-live-connector` AGPL-3.0: oyun dağıtılacak ya da satılacaksa lisans değerlendirilmeli.

## Oturum günlüğü
- 2026-12-14: Proje temeli kuruldu (belgeler, launcher, boş sunucu).
- 2026-12-23: Yapay zeka giriş dosyaları eklendi (CLAUDE, AGENTS, GEMINI, Copilot) ve web sohbeti başlangıç metni yazıldı.
- 2026-12-23: Uygulama planı Görev 1 (ad temizleme, oyun motorunun temeli) yapıldı.
- 2026-12-23: Uygulama planı Görev 2 (beğeni, takip/paylaşım, hediye etkileri) yapıldı. Zıpkının dev balık darbesi Görev 3'te bağlanacak (`engine.js` `harpoon`).
- 2026-12-23: Uygulama planı Görev 3 (dev balık etkinliği, `src/game/boss.js`) yapıldı. Dev balık varken her hediye jeton başına 2 darbe, zıpkın ek 1000 darbe.
- 2026-12-23: Uygulama planı Görev 4 (duyuru kuyruğu, `src/game/announcer.js`) yapıldı. "Nasıl oynanır" duyurusunu (`howto`) kuyruk boşken `next()` kendisi üretir.
- 2026-12-23: Uygulama planı Görev 5 (TikTok bağlantısı, `src/tiktok/`) yapıldı. Yalnızca sahte bağlantıyla test edildi; gerçek yayında denenmedi. `error` olayı yeniden bağlatmaz (yalnızca loglanır); `processInitialData` kapalı.
- 2026-12-23: Uygulama planı Görev 6 (sunucu `src/server/`, benzetim `src/sim/`) yapıldı. `src/public/index.html` yer tutucu (Görev 7 değiştirecek). Sunucu oyun saati duraklatınca durur; `Snapshot.now` oyun zamanıdır.
- 2026-12-23: Uygulama planı Görev 7 (oyun ekranı ve ses, `src/public/`) yapıldı. İsteğe bağlı görseller `src/public/assets/<ad>.png`; yoksa sunucu 204 döner ve sahne kodla çizilir. Ağ, zıpkın ve nadir balık efektleri duyurunun `effect` alanından tanınır (`draw.js` `startNotice`). Gerçek Türkçe ses, Windows/macOS ve OBS/Live Studio ile denenmedi.
- 2026-12-23: Uygulama planı Görev 8 (belgeler, uçtan uca kontrol) yapıldı. Node 22+; `--open` ile tarayıcı sunucu hazır olunca açılır; 11 dakikalık benzetim hatasız geçti.
- 2026-12-23: Son inceleme düzeltmeleri. Zıpkın ve dev balık duyuruları öncelik 4; `catch`/`gift` duyuruları `userId` ve `name` taşır. Ad filtresi aksan/rakam hilelerini ve harf harf yazımı da yakalar; kelime içine tek ayraç koyma (ör. "oro.spu") yakalanmaz.
- 2026-12-23: Antigravity görselleri (PR #2) kontrol edildi, benzetimde denendi ve main'e birleştirildi; tekne hizası düzeltildi.
