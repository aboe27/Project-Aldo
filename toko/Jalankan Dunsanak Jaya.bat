@echo off
title DUNSANAK JAYA - jangan ditutup selama aplikasi dipakai
cd /d "%~dp0"
rem Update yang terputus di tengah jalan (misalnya listrik mati): pakai versi lama
if not exist "aplikasi" if exist "aplikasi-lama" ren "aplikasi-lama" "aplikasi"
echo Menyalakan DUNSANAK JAYA, browser akan terbuka otomatis...
"node\node.exe" "aplikasi\toko\jalankan.js"
if errorlevel 2 pause
