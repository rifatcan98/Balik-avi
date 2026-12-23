# Balık Avı Oyunu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** TikTok canlı yayınında kendi kendine dönen, izleyicilerin yorum, beğeni ve hediyeyle birlikte oynadığı balık avı oyunu.

**Architecture:** Node sunucusu olayları (TikTok veya benzetim) ortak biçime çevirip saf oyun motoruna verir; durum ve duyurular Server-Sent Events ile tarayıcıya gider; tarayıcı yalnızca çizer ve konuşur.

**Tech Stack:** Node.js 20+ (ES modülleri), `tiktok-live-connector@2.6.0`, `node:http`, SSE, Canvas 2D, `speechSynthesis`, `node:test`. Başka bağımlılık yok.

**Spec:** docs/superpowers/specs/2026-12-23-oyun-tasarimi-design.md

## Global Constraints

- Node 20+ (kütüphane şartı; `package.json` engines, `CODING_RULES.md`, `README.md` güncellenir). Windows ve macOS'ta aynı çalışır.
- Kod adları İngilizce; ekrandaki ve sesli metinler Türkçe. Dosyalar `kebab-case`, 2 boşluk, LF.
- Tüm oyun sayıları `src/config/game.js` içinde; TikTok adı `.env` içinde (`TIKTOK_USERNAME`), `.env` commit edilmez.
- Hediye karşılığı şans/para ödülü yok; duyurular hediye istemez; yorum metni ekranda ve seste tekrar edilmez.
- Oyun motoru `Date.now`, `Math.random`, DOM ve ağ kullanmaz: zaman ve rastgelelik parametreyle gelir.
- Dal: `ai/claude/oyun-tasarimi`; `main`'e yazılmaz.

## Review Focus

- Alanları eksik/bozuk olay (kullanıcısız, sayısız): yok sayılır, süreç çökmez (Task 5).
- Emoji, HTML, yön değiştiren ya da boş ad: temiz, en çok 16 karakter veya "Balıkçı" (Task 1).
- Seri hediye: ara olaylar sayılmaz, yalnızca bitişte bir kez (Task 5).
- Olay yağmuru (yüzlerce beğeni/katılım): duyuru kuyruğu ve görünür balıkçı sınırlı kalır (Task 1, 4).
- Yayın henüz açık değil ya da bağlantı koptu: artan beklemeyle yeniden dener, ekranda uyarı (Task 5, 7).

## Ortak tipler

- `GameEvent = { type:'comment'|'like'|'follow'|'share'|'gift', userId:string, name:string, text?:string, likes?:number, coins?:number }` (`coins` = serinin toplam jeton değeri)
- `Notice = { kind:'join'|'catch'|'gift'|'boss-start'|'boss-caught'|'boss-escaped'|'howto', priority:1|2|3, text:string }` (hediye ve dev balık 3, büyük/nadir av 2, diğerleri 1)
- `Snapshot = { now, fishers:[{userId,name,boatUntil,baitUntil}], top:[{name,score}], boss:null|{hp,maxHp,endsAt,top:[name]}, nextBossAt }`

---

### Task 1: Ad temizleme ve oyun motorunun temeli

**Files:**
- Create: `src/config/game.js`, `src/game/sanitize-name.js`, `src/game/engine.js`, `test/sanitize-name.test.js`, `test/engine.test.js`
- Modify: `package.json` (`"type":"module"`, engines `>=20`, `"test":"node --test"`), `src/index.js` (ESM'e çevir), `docs/CODING_RULES.md`, `README.md`

**Interfaces:**
- Produces: `CONFIG`; `sanitizeName(raw: unknown): string`; `createEngine({ now:number, random:()=>number }) => { handle(event:GameEvent, now:number): Notice[], tick(now:number): Notice[], snapshot(now:number): Snapshot }`

Değerler: 30 görünür balıkçı; `olta` beklemesi 8000 ms; balık puanı/ağırlığı küçük 1/60, orta 3/28, büyük 8/10, nadir 20/2; iyi yemde ağırlıklar 30/40/24/6.

- [ ] **Step 1: Testleri yaz**
  - `sanitizeName('  Ali  ') === 'Ali'`; 30 karakterlik ad 16 kod noktasına iner; `'\u202Eabc'` → `'abc'`; `''`, `null`, yasaklı kelimeli ad → `'Balıkçı'`; `'<b>x</b>'` içinde `<` kalmaz.
  - İlk yorum balıkçı ekler ve `join` duyurur; yorum metni hiçbir `Notice.text` içinde geçmez.
  - `text:' OLTA '` puan ekler (`random: () => 0` → küçük, 1); 7999 ms sonra ikinci atış yok, 8000'de var.
  - 31. oyuncu gelince görünür liste 30 kalır, en uzun süredir sessiz olan çıkar, puanı korunur.
  - `top` en çok 5 kayıt, puana göre azalan.
- [ ] **Step 2:** `npm test` → FAIL (modül yok)
- [ ] **Step 3:** Uygula. Türkçe küçük harf için `toLocaleLowerCase('tr')`.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: oyun motorunun temeli`

### Task 2: Beğeni, takip, paylaşım ve hediyeler

**Files:** Modify `src/game/engine.js`, `src/config/game.js`; Test `test/gifts.test.js`

**Interfaces:** Consumes Task 1 motoru. Produces: aynı `handle`; `fishers[].boatUntil/baitUntil` dolu.

Değerler: kişi başı 50 beğeni = 1 atış (kalan birikir, bekleme uygulanmaz, tek olayda en çok 5 atış); takip/paylaşım 120000 ms yem; hediye 1–9 → 60000 ms yem, 10–99 → 5 atış, 100–499 → 300000 ms tekne ve çift puan, 500+ → zıpkın (dev balık varsa 1000 darbe) ve `gift` priority 3.

- [ ] **Step 1: Testler:** 49 beğeni atış yok, 1 daha → 1 atış; 100000 beğeni → 5 atış; sınır değerleri 9/10/99/100/499/500 doğru etkiyi verir; teknede puan ×2; süre dolunca etki biter; aynı türden süre üst üste eklenir; `coins` 0, negatif, `NaN` → etkisiz; hediye atan katılmamışsa önce katılır.
- [ ] **Step 2:** `npm test` → FAIL  - [ ] **Step 3:** Uygula  - [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: beğeni, takip ve hediye etkileri`

### Task 3: Dev balık

**Files:** Create `src/game/boss.js`; Modify `engine.js`, `config/game.js`; Test `test/boss.test.js`

**Interfaces:** Produces: `createBoss({ activePlayers:number, now:number }) => { hp, maxHp, endsAt, hit(userId,name,damage): boolean /* öldü mü */, contributors(): [{userId,name,damage}] }`

Değerler: her 480000 ms, 60000 ms sürer; `maxHp = max(20, 5 × son 300000 ms'de aktif oyuncu)`; atış 1 darbe; hediye jeton başına ek 2 darbe; yakalanırsa her katılana 10 puan, ilk 3 ad duyurulur.

- [ ] **Step 1: Testler:** 479999'da yok, 480000'de `boss-start`; 0 ve 10 oyuncuda `maxHp` 20 ve 50; öldürünce `boss-caught` ve puanlar; 60000 dolunca `boss-escaped`, puan yok; sonraki dev balık bir öncekinin gelişinden 480000 sonra; dev balık yokken zıpkın çökmez.
- [ ] **Step 2–4:** FAIL → uygula → PASS
- [ ] **Step 5:** Commit `feat: dev balık etkinliği`

### Task 4: Duyuru kuyruğu (sunucu karakter)

**Files:** Create `src/game/announcer.js`; Test `test/announcer.test.js`

**Interfaces:** Produces: `createAnnouncer({ now, random }) => { push(notices: Notice[]): void, next(now): Notice|null, size(): number }`

Değerler: kuyruk en çok 10; duyurular arası en az 2500 ms; `howto` en erken 180000 ms'de bir, en az 4 farklı cümle, art arda aynısı yok; hiçbir cümlede "hediye gönder/at" çağrısı yok.

- [ ] **Step 1: Testler:** yüksek öncelik önce; 500 `join` sonrası `size() <= 10` ve sonradan gelen `gift` kaybolmaz; 2499 ms'de `null`; `howto` aralığı; `howto` cümlelerinde `/hediye/i` yok.
- [ ] **Step 2–4:** FAIL → uygula → PASS
- [ ] **Step 5:** Commit `feat: duyuru kuyruğu`

### Task 5: TikTok bağlantısı

**Files:** Create `src/tiktok/normalize.js`, `src/tiktok/connect.js`, `test/normalize.test.js`, `test/connect.test.js`, `.env.example`; Modify `package.json` (bağımlılık `tiktok-live-connector` `2.6.0`)

**Interfaces:**
- Produces: `normalize(type: 'comment'|'like'|'follow'|'share'|'gift', data: unknown): GameEvent|null`; `startTikTok({ username, onEvent, onStatus, createConnection, setTimer }) => { stop(): void }`, `onStatus('connecting'|'connected'|'disconnected', detail?)`

Kütüphane v3 şeması: `data.user.{id, displayId, nickname}`, yorum `data.content`, beğeni `data.count`, hediye `data.gift.{diamondCount, type}`, `data.repeatCount`, `data.repeatEnd`. Olay adları `chat, like, follow, share, gift`.

- [ ] **Step 1: Testler:** her tür için örnek nesne doğru `GameEvent` verir (`userId = user.id || user.displayId`); `gift.type===1 && !repeatEnd` → `null`; bitişte `coins = diamondCount × repeatCount`; `null`, `{}`, kullanıcısız → `null`; sahte bağlantıyla: hata/kopmada bekleme 2000, 4000, 8000 … en çok 60000, bağlanınca sıfırlanır; `stop()` sonrası deneme yok.
- [ ] **Step 2–4:** FAIL → uygula → PASS
- [ ] **Step 5:** Commit `feat: TikTok canlı bağlantısı`

### Task 6: Sunucu ve benzetim modu

**Files:** Create `src/server/app.js`, `src/sim/simulator.js`, `test/server.test.js`; Modify `src/index.js`, `package.json` (`"sim": "node src/index.js --sim"`)

**Interfaces:**
- Consumes: Task 1–5.
- Produces: `startSimulator({ onEvent, random, intervalMs }) => { stop() }`; `startServer({ port, sim, username }) => Promise<{ port:number, close(): Promise<void> }>`
- HTTP: `GET /` ve `src/public` dosyaları; `GET /events` SSE: `state` (Snapshot, 250 ms'de bir), `notice`, `status`; `POST /pause` duraklat/devam (duraklatınca olay işlenmez, süreler donar). Yalnızca `127.0.0.1` dinler.

`--sim` veya `TIKTOK_USERNAME` boşsa benzetim; ekranda "BENZETİM" yazar. `.env` `process.loadEnvFile` ile okunur, yoksa sorun değil.

- [ ] **Step 1: Testler:** `port:0` ile açılır; `/` 200; `/../package.json` 404; `/events` bir `state` olayı verir; benzetimde oyuncu görünür; `POST /pause` sonrası puanlar değişmez.
- [ ] **Step 2–4:** FAIL → uygula → PASS
- [ ] **Step 5:** Commit `feat: sunucu ve benzetim modu`

### Task 7: Oyun ekranı ve ses

**Files:** Create `src/public/index.html`, `client.js`, `draw.js`, `speech.js`, `style.css`, `assets/.gitkeep`

**Interfaces:** Consumes Task 6 SSE olayları. Produces: `drawFrame(ctx, snapshot, sprites, now)`; `speak(notice)`.

Tuval 1080×1920, pencereye oranı koruyarak sığar. Üstte dev balık ve haber balonu, ortada göl ve balıkçılar, altta ilk 5 ve "Yorum yaz: katıl • olta: balık tut". `assets/<ad>.png` varsa kullanılır (`lake, fisher, fish-small, fish-medium, fish-big, fish-rare, boss, boat, net, harpoon, host`), yoksa kodla çizilir. Adlar `fillText` ile çizilir. Tarayıcı ses için bir tık ister: "Sesi aç / Yayını başlat" düğmesi. Türkçe ses yoksa yalnızca yazı. `P` tuşu duraklatır; bağlantı koparsa kırmızı şerit.

- [ ] **Step 1:** Uygula.
- [ ] **Step 2: Doğrula:** `npm run sim`, Playwright ile 1080×1920 ekran görüntüsü: balıkçılar, tablo, haber balonu görünür; konsolda hata yok; sunucu kapatılınca kırmızı şerit çıkar.
- [ ] **Step 3:** Commit `feat: oyun ekranı ve sesli sunucu`

### Task 8: Belgeler ve uçtan uca kontrol

**Files:** Modify `README.md`, `CHANGELOG.md`, `docs/DEV_NOTES.md`; Create `docs/ASSETS.md`

- [ ] **Step 1:** README: `.env` ayarı, benzetim, TikTok Live Studio/OBS pencere yakalama, yayın öncesi LIVE kuralları kontrolü. `ASSETS.md`: Antigravity için dosya adı, boyut ve betimleme listesi.
- [ ] **Step 2:** `npm test` hepsi PASS; `npm run sim` 10 dakika döner (en az bir dev balık), hata yok.
- [ ] **Step 3:** DEV_NOTES güncelle, aktif iş satırını sil; denenmeyenleri yaz (gerçek yayın, Windows, macOS, OBS'de ses). Commit `docs: kullanım ve görsel listesi`
