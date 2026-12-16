@echo off
title CCA ANIKARTA - Anime Song Jeopardy
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js belum terpasang di komputer ini.
  echo Silakan unduh dan pasang Node.js LTS dari: https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] Menginstal dependensi untuk pertama kali...
  call npm install
  if %errorlevel% neq 0 (
    echo [ERROR] Gagal menginstal dependensi.
    pause
    exit /b 1
  )
)

echo [INFO] Menjalankan aplikasi di http://localhost:5173 ...
call npm run dev -- --open
pause
