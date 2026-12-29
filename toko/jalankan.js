// Menyalakan aplikasi di laptop toko: server dan tampilannya dalam satu program
const os = require('os');
const { spawn } = require('child_process');
const { ROOT, APP, BACKUP, API_PORT, WEB_PORT, UserError, backend, main, runningPid, isHealthy } = require('./umum');

const url = `http://localhost:${WEB_PORT}`;
const openBrowser = () => {
  if (!process.env.DUNSANAK_TANPA_BROWSER) spawn('cmd.exe', ['/d', '/c', 'start', '', url], { stdio: 'ignore', windowsHide: true });
};

function start() {
  Object.assign(process.env, { PORT: API_PORT, WEB_PORT, TOKO_DIR: ROOT, BACKUP_DIR: BACKUP });
  // Kode 2 = berhenti karena kesalahan; jendelanya menunggu supaya pesannya terbaca (lihat file .bat)
  const exit = process.exit.bind(process);
  process.exit = code => exit(code ? 2 : 0);
  process.on('uncaughtException', error => { console.error('Aplikasi berhenti:', error); exit(2); });
  process.chdir(backend(APP));
  require('../pos-backend/src/server.js');

  isHealthy(API_PORT, 60).then(ok => {
    if (!ok) return console.log('Aplikasi belum menjawab. Tutup jendela ini lalu coba lagi.');
    const addresses = Object.values(os.networkInterfaces()).flat()
      .filter(a => a.family === 'IPv4' && !a.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address));
    console.log('\nDUNSANAK JAYA sudah menyala. Jangan tutup jendela ini, cukup dikecilkan.\n');
    console.log(`  Di laptop ini         : ${url}`);
    for (const a of addresses) console.log(`  Dari HP (Wi-Fi sama)  : http://${a.address}:${WEB_PORT}`);
    console.log('');
    openBrowser();
  });
}

try {
  if (runningPid()) {
    console.log('Aplikasi sudah berjalan. Membuka browser...');
    openBrowser();
    setTimeout(() => process.exit(0), 1500);
  } else {
    start();
  }
} catch (error) {
  main(() => { throw error instanceof UserError ? error : new Error(error.message); });
}
