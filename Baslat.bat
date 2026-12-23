@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Balik Avi

echo === Balik Avi ===

where git >nul 2>nul
if errorlevel 1 (
  echo [!] Git bulunamadi, guncelleme atlandi. https://git-scm.com
  goto :node
)

if not exist ".git" (
  echo [!] Bu klasor bir git deposu degil, guncelleme atlandi.
  goto :node
)

git diff --quiet
if errorlevel 1 (
  echo [!] Yerel degisiklikler var, guncelleme atlandi. Once commit edin veya geri alin.
  goto :node
)

echo Guncellemeler kontrol ediliyor...
git pull --ff-only
if errorlevel 1 echo [!] Guncelleme basarisiz, mevcut surumle devam ediliyor.

:node
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js bulunamadi. Kurulum sayfasi aciliyor...
  start https://nodejs.org
  pause
  exit /b 1
)

node -e "process.exit(parseInt(process.versions.node) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo [!] Node.js surumu eski; 22 veya ustu gerekli. Kurulum sayfasi aciliyor...
  start https://nodejs.org
  pause
  exit /b 1
)

call npm install --no-audit --no-fund
if errorlevel 1 (
  echo [!] npm install basarisiz.
  pause
  exit /b 1
)

call npm start -- --open
pause
