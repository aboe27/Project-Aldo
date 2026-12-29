@echo off
title Update - DUNSANAK JAYA
cd /d "%~dp0"
if not exist "aplikasi" if exist "aplikasi-lama" ren "aplikasi-lama" "aplikasi"
"node\node.exe" "aplikasi\toko\update.js"
