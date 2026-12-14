#!/bin/bash
# macOS: çift tıkla açılır. Önce son sürümü GitHub'dan çeker.
cd "$(dirname "$0")" || exit 1
echo "=== Balık Avı ==="

if ! command -v git >/dev/null 2>&1; then
  echo "[!] Git bulunamadı, güncelleme atlandı."
elif [ ! -d .git ]; then
  echo "[!] Bu klasör bir git deposu değil, güncelleme atlandı."
elif ! git diff --quiet; then
  echo "[!] Yerel değişiklikler var, güncelleme atlandı. Önce commit edin veya geri alın."
else
  echo "Güncellemeler kontrol ediliyor..."
  git pull --ff-only || echo "[!] Güncelleme başarısız, mevcut sürümle devam ediliyor."
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[!] Node.js bulunamadı. Kurulum sayfası açılıyor..."
  open https://nodejs.org
  read -r -p "Kurulumdan sonra Enter'a basın..."
  exit 1
fi

npm install --no-audit --no-fund || { echo "[!] npm install başarısız."; read -r -p "Enter..."; exit 1; }

(sleep 2 && open http://localhost:3000) &
npm start
read -r -p "Kapatmak için Enter..."
