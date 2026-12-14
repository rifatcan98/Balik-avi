# Proje Temeli – Tasarım (kısa)

**Amaç:** TikTok canlı yayınında izleyicilerle birlikte oynanan oyun için, oyun yazılmadan önce ortak çalışma temelini kurmak.

**Hedefler:** kodlama kuralları; birden çok yapay zekanın çakışmadan çalışması; Windows/macOS'ta çift tıkla açılış; açılışta GitHub'dan güncelleme; geliştirme notları.
**Hedef dışı:** oyunun kendisi, TikTok bağlantısı (sonraki aşama).
**Kaçınılacak:** güncellemenin yerel değişikliklerin üzerine sessizce yazması.

**Yaklaşımlar:** (1) Node.js + tarayıcı oyunu (seçildi: TikTok kütüphaneleri Node tabanlı, launcher basit); (2) Unity/Godot (launcher ve ortak çalışma ağır); (3) Python (TikTok tarafı daha zayıf).

**Kararlar:** `Baslat.bat` / `Baslat.command`; `git pull --ff-only`; internet yoksa mevcut sürümle aç; belgeler `docs/` altında; `CLAUDE.md` ve `AGENTS.md` aynı kurallara yönlendirir.
**Builder'a bırakılan:** belge ayrıntıları, placeholder sunucu (`src/index.js`).
