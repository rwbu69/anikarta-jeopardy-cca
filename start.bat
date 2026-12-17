@echo off
title CCA ANIKARTA - Anime Song Jeopardy
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  where winget >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Node.js dan winget tidak ditemukan.
    echo Pasang Node.js LTS dari https://nodejs.org/ atau instal winget, lalu jalankan ulang.
    pause
    exit /b 1
  )

  echo [INFO] Memasang Node.js LTS menggunakan winget. Ikuti prompt instalasi jika muncul...
  winget install --id OpenJS.NodeJS.LTS --exact --accept-source-agreements --accept-package-agreements
  if errorlevel 1 (
    echo [ERROR] Instalasi Node.js melalui winget gagal.
    echo Pasang Node.js LTS dari https://nodejs.org/, lalu jalankan ulang.
    pause
    exit /b 1
  )

  rem Perbarui PATH untuk instalasi standar agar Node.js dapat dipakai di sesi ini.
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
  if exist "%LocalAppData%\Programs\nodejs\node.exe" set "PATH=%LocalAppData%\Programs\nodejs;%PATH%"
  where node >nul 2>nul
  if errorlevel 1 (
    echo [ERROR] Node.js terpasang, tetapi belum tersedia di PATH sesi ini.
    echo Tutup terminal, buka kembali, lalu jalankan start.bat lagi.
    pause
    exit /b 1
  )
)

node -e "const [major, minor] = process.versions.node.split('.').map(Number); if (!((major === 20 && minor >= 19) || major > 22 || (major === 22 && minor >= 12))) process.exit(1)"
if errorlevel 1 (
  echo [ERROR] Versi Node.js tidak didukung. Gunakan Node.js ^20.19.0 atau >=22.12.0.
  echo Versi saat ini:
  node --version
  echo Perbarui Node.js melalui winget atau dari https://nodejs.org/, lalu jalankan ulang.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm tidak ditemukan. Pasang ulang Node.js LTS dari https://nodejs.org/.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] Mengunduh dan memasang dependency project...
  call npm ci
  if errorlevel 1 (
    echo [ERROR] Gagal memasang dependency project.
    pause
    exit /b 1
  )
)

echo [INFO] Menjalankan aplikasi di http://localhost:5173 ...
call npm run dev -- --open
pause
