@echo off
title ALDO PLASTIK - jangan ditutup selama aplikasi dipakai
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
    echo Node.js belum terpasang. Unduh di https://nodejs.org lalu coba lagi.
    pause
    exit /b 1
)

rem Kalau aplikasi sudah berjalan, cukup buka browsernya
netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if not errorlevel 1 (
    echo Aplikasi sudah berjalan. Membuka browser...
    start "" http://localhost:5000
    exit /b 0
)

if not exist "node_modules" call npm install
if not exist "pos-backend\node_modules" call npm install --prefix pos-backend

echo Menyalakan ALDO PLASTIK, browser akan terbuka otomatis...
echo Untuk mematikan: tekan Ctrl + C, atau tutup jendela ini.
echo.

rem Tunggu backend dan tampilan siap (maksimal 60 detik), baru buka browser
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 60; $i++) { $ready = Get-NetTCPConnection -State Listen -LocalPort 3000,5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty LocalPort -Unique; if (@($ready).Count -eq 2) { Start-Process 'http://localhost:5000'; break }; Start-Sleep 1 }"

call npm start

echo.
echo Aplikasi berhenti.
pause
