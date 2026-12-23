# Kodlama Kuralları

## Genel
- Dil: JavaScript (Node.js 22+, ES modülleri). Kod, değişken ve fonksiyon adları İngilizce; yorumlar ve belgeler Türkçe olabilir.
- Girinti 2 boşluk, UTF-8, LF satır sonu (`.editorconfig` uygulanır). `.bat` dosyaları CRLF.
- Bir fonksiyon tek iş yapar; kısa tut. Gereksiz soyutlama ekleme.
- Sihirli sayı yok: sabitler dosya başında veya `src/config` altında isimlendirilir.
- Gizli bilgi (anahtar, token) koda yazılmaz; `.env` kullanılır, `.env` commit edilmez.

## İsimlendirme
- Değişken/fonksiyon: `camelCase`; sınıf: `PascalCase`; sabit: `UPPER_SNAKE_CASE`.
- Dosya/klasör: `kebab-case` (ör. `chat-handler.js`).

## Klasör yapısı
- `src/` oyun ve sunucu kodu
- `docs/` belgeler
- Kökte yalnızca yapılandırma, launcher ve README.

## Git
- `main` her zaman çalışır durumda olmalı.
- Commit mesajı: `tip: kısa açıklama` (tipler: `feat`, `fix`, `docs`, `refactor`, `chore`).
- Küçük, tek amaçlı commitler. Büyük dosyaları ve `node_modules` commit etme.

## Test ve kalite
- Yeni davranışa test yaz (`node:test`, `test/` klasörü, `npm test`).
- Hata yutma; hataları anlamlı mesajla logla.
- Canlı yayında çökmemeli: izleyiciden gelen her girdi doğrulanır.

## Platform
- Windows ve macOS'ta aynı çalışmalı. Yol birleştirmede `path` modülü kullan; sabit `\` veya `/` yazma.
