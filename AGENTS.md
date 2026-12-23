# Yapay zeka ajanları için talimatlar (Codex, Cursor vb.)

Çalışmaya başlamadan önce sırayla oku:
1. `docs/AI_COLLABORATION.md` (ortak çalışma kuralları, zorunlu)
2. `docs/CODING_RULES.md`
3. `docs/DEV_NOTES.md` (güncel durum ve kararlar)

## Kritik kurallar (kısa özet, ayrıntı docs/ altında)
1. `main` dalına doğrudan yazma. Her iş için kendi dalını aç: `ai/<araç>/<konu>`.
2. İşe başlamadan `git pull` yap ve `docs/DEV_NOTES.md` oku (Aktif işler, Kararlar).
3. Başkasının aktif işindeki dosyalara dokunma; kendi işini "Aktif işler" tablosuna yaz.
4. Alınmış kararları kullanıcıya sormadan değiştirme; kapsam dışı değişiklik yapma.
5. Bitirince `docs/DEV_NOTES.md` (ve gerekirse `CHANGELOG.md`) güncelle, aktif iş satırını sil.
6. Gizli bilgi (token, anahtar) yazma. Test etmediğin işi "tamam" deme.
7. Kullanıcıyla Türkçe konuş.
