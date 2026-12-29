// Menyalakan atau mematikan "aplikasi menyala sendiri saat laptop dihidupkan"
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, START_BAT, main } = require('./umum');

main(() => {
  const link = path.join(process.env.APPDATA, 'Microsoft\\Windows\\Start Menu\\Programs\\Startup', 'Dunsanak Jaya.lnk');
  if (fs.existsSync(link)) {
    fs.rmSync(link);
    return console.log('Nyala otomatis DIMATIKAN. Klik tombol ini lagi untuk mengaktifkan.');
  }
  const script = '$s = (New-Object -ComObject WScript.Shell).CreateShortcut($env:LINK); $s.TargetPath = $env:TARGET; $s.WorkingDirectory = $env:FOLDER; $s.WindowStyle = 7; $s.Save()';
  spawnSync('powershell', ['-NoProfile', '-Command', script], {
    env: { ...process.env, LINK: link, TARGET: path.join(ROOT, START_BAT), FOLDER: ROOT }
  });
  if (!fs.existsSync(link)) throw new Error('pintasan tidak bisa dibuat');
  console.log('Nyala otomatis AKTIF. Aplikasi akan menyala setiap laptop dihidupkan.\nKlik tombol ini lagi untuk mematikan.');
});
