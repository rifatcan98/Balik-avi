# Balık Avı

TikTok canlı yayınında izleyicilerle birlikte oynanan oyun.

## Çalıştırma (çift tıkla)

| Sistem  | Dosya              |
|---------|--------------------|
| Windows | `Baslat.bat`       |
| macOS   | `Baslat.command`   |

Açılışta otomatik olarak GitHub'dan son sürüm çekilir, bağımlılıklar kurulur ve oyun başlar.
Gerekli: [Node.js](https://nodejs.org) 20+ ve Git. Yerel değişiklik varsa güncelleme atlanır, internet yoksa mevcut sürümle açılır.

macOS'ta ilk açılışta engellenirse: dosyaya sağ tık → Aç. İzin hatası alırsanız: `chmod +x Baslat.command`.

## Test

`npm test`

## Belgeler

- [Kodlama kuralları](docs/CODING_RULES.md)
- [Yapay zeka ve ortak çalışma](docs/AI_COLLABORATION.md)
- [Geliştirme notları](docs/DEV_NOTES.md)
- [Web sohbeti için başlangıç metni](docs/WEB_CHAT_PROMPT.md)
- [Değişiklik günlüğü](CHANGELOG.md)
