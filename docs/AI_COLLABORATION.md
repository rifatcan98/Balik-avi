# Yapay Zeka ve Ortak Çalışma Kuralları

Bu projede birden fazla yapay zeka (Claude, ChatGPT/Codex, Gemini vb.) ve insan çalışır. Çakışmayı önlemek için:

## Başlarken
1. `git pull` ile son hali al.
2. `docs/DEV_NOTES.md` oku: güncel durum, açık işler, alınan kararlar.
3. Başka birinin üzerinde çalıştığı işi alma (DEV_NOTES "Aktif işler" tablosuna bak).

## Çalışırken
- Her yapay zeka ve her iş **ayrı dal** açar: `ai/<araç>/<konu>` (ör. `ai/claude/chat-handler`).
- Doğrudan `main`'e yazılmaz; birleştirme kullanıcı onayıyla (PR) yapılır.
- "Aktif işler" tablosuna işi ekle (kim, hangi dal, hangi dosyalar). Aynı dosyalara dokunan iki iş aynı anda yürümez.
- Kapsam dışı değişiklik yapma. Fark ettiğin başka sorunu DEV_NOTES "Fikirler/Sorunlar" bölümüne yaz.
- Alınmış kararları (DEV_NOTES "Kararlar") kullanıcıya sormadan değiştirme.

## Bitirirken
- DEV_NOTES'u güncelle: yapılan, kalan, karar ve öğrenilenler.
- Kullanıcıya görünen değişiklik varsa `CHANGELOG.md` dosyasına ekle.
- Aktif işler tablosundan satırını sil.
- Commit mesajı kurallarına uy (`docs/CODING_RULES.md`).

## Genel ilkeler
- Emin olmadığında varsay değil, DEV_NOTES'a bak; yoksa kullanıcıya sor.
- Çalışmayan veya test edilmemiş kodu "tamam" diye bildirme.
- Gizli bilgileri (token, anahtar) hiçbir dosyaya veya commit'e yazma.
