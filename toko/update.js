// Update aplikasi dari GitHub, jalur "rilis". Versi baru disiapkan dan dicoba dulu di folder terpisah;
// aplikasi baru dimatikan setelah itu berhasil, dan versi lama dipasang lagi kalau penggantiannya gagal.
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { ROOT, APP, API_PORT, UserError, backend, dbFile, main, runningPid, stopApp, startApp, isHealthy, copyDb, backupDb, migrateDb, rename, remove } = require('./umum');

const REPO = 'aboe27/Project-Aldo';
const TEST = process.env.DUNSANAK_SUMBER; // Hanya untuk menguji update tanpa GitHub
const VERSION_URL = TEST ? `${TEST}/versi` : `https://api.github.com/repos/${REPO}/commits/rilis`;
const zipUrl = sha => TEST ? `${TEST}/zip/${sha}` : `https://codeload.github.com/${REPO}/zip/${sha}`;

const NEW = path.join(ROOT, 'aplikasi-baru');
const OLD = path.join(ROOT, 'aplikasi-lama');
const DOWNLOAD = path.join(ROOT, 'unduhan');
const TRIAL_PORT = 3987;

const read = file => fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
const currentVersion = () => { try { return JSON.parse(read(path.join(APP, 'versi.json'))).sha; } catch { return ''; } };

async function get(url, seconds) {
  let res;
  try {
    res = await fetch(url, { headers: { 'User-Agent': 'dunsanak-jaya-update' }, signal: AbortSignal.timeout(seconds * 1000) });
  } catch {
    throw new UserError('Tidak bisa terhubung ke internet. Aplikasi tidak berubah, coba lagi nanti.');
  }
  if (res.status === 404 || res.status === 422) throw new UserError('Belum ada versi yang dirilis untuk toko.');
  if (res.status === 403 || res.status === 429) throw new UserError('GitHub sedang membatasi permintaan. Coba lagi satu jam lagi.');
  if (!res.ok) throw new UserError(`Gagal mengunduh (${res.status}). Aplikasi tidak berubah, coba lagi nanti.`);
  return res;
}

async function download(sha) {
  for (const folder of [DOWNLOAD, NEW, OLD]) remove(folder);
  fs.mkdirSync(DOWNLOAD);
  const zip = path.join(DOWNLOAD, 'aplikasi.zip');
  const res = await get(zipUrl(sha), 300);
  try {
    fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
  } catch {
    throw new UserError('Unduhan terputus. Aplikasi tidak berubah, coba lagi nanti.');
  }
  const tar = spawnSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', zip, '-C', DOWNLOAD]);
  const folder = fs.readdirSync(DOWNLOAD, { withFileTypes: true }).find(f => f.isDirectory());
  if (tar.status !== 0 || !folder) throw new Error('hasil unduhan tidak bisa dibuka');
  await rename(path.join(DOWNLOAD, folder.name), NEW);
  for (const file of ['pos-backend/src/server.js', 'pos-backend/prisma/schema.prisma', 'pos-frontend/index.html', 'toko/jalankan.js', 'toko/update.js']) {
    if (!fs.existsSync(path.join(NEW, file))) throw new Error(`versi baru tidak lengkap (${file})`);
  }
  fs.writeFileSync(path.join(NEW, 'versi.json'), JSON.stringify({ sha, dipasang: new Date().toISOString() }));
  remove(DOWNLOAD);
}

function installPackages() {
  const env = path.join(backend(APP), '.env');
  if (fs.existsSync(env)) fs.copyFileSync(env, path.join(backend(NEW), '.env'));

  const lock = app => read(path.join(backend(app), 'package-lock.json')).replace(/\r/g, '');
  if (lock(NEW) === lock(APP)) {
    fs.cpSync(path.join(backend(APP), 'node_modules'), path.join(backend(NEW), 'node_modules'), { recursive: true });
    return;
  }
  console.log('  Mengunduh pustaka baru, ini bisa beberapa menit...');
  const npm = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  const result = spawnSync(process.execPath, [npm, 'ci', '--omit=dev', '--no-audit', '--no-fund'], {
    cwd: backend(NEW), encoding: 'utf8', env: { ...process.env, PATH: path.dirname(process.execPath) + ';' + process.env.PATH }
  });
  if (result.status !== 0) throw new Error('pustaka baru tidak bisa dipasang\n' + result.stderr.trim());
}

// Nyalakan versi baru sebentar dengan salinan database, di port lain
async function trial() {
  copyDb(dbFile(APP), dbFile(NEW));
  migrateDb(NEW);
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: backend(NEW), stdio: 'ignore', env: { ...process.env, PORT: TRIAL_PORT, WEB_PORT: '', BACKUP_OFF: '1' }
  });
  const closed = new Promise(resolve => child.on('exit', resolve));
  const ok = await Promise.race([isHealthy(TRIAL_PORT, 40), closed.then(() => false)]);
  child.kill();
  await closed;
  if (!ok) throw new Error('versi baru tidak bisa menyala');
}

// Tombol .bat ikut diperbarui, kecuali tombol update yang sedang dibaca Windows
function copyButtons() {
  for (const file of fs.readdirSync(path.join(APP, 'toko')).filter(f => f.endsWith('.bat') && !f.startsWith('Update'))) {
    fs.copyFileSync(path.join(APP, 'toko', file), path.join(ROOT, file));
  }
}

async function restoreOld(moved) {
  await stopApp();
  if (moved) {
    remove(NEW);
    if (fs.existsSync(APP)) await rename(APP, NEW);
    await rename(OLD, APP);
  }
  copyButtons();
  startApp();
  const ok = await isHealthy(API_PORT, 60);
  remove(NEW);
  return ok;
}

main(async () => {
  console.log('UPDATE DUNSANAK JAYA\n');
  runningPid(); // Berhenti dari awal kalau portnya dipakai program lain
  console.log('1. Memeriksa versi baru...');
  const { sha } = await (await get(VERSION_URL, 30)).json();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('jawaban GitHub tidak dikenal');
  if (sha === currentVersion()) return console.log('\nAplikasi sudah versi terbaru.');

  try {
    console.log('2. Mengunduh versi baru (aplikasi tetap bisa dipakai)...');
    await download(sha);
    console.log('3. Menyiapkan dan mencoba versi baru...');
    installPackages();
    await trial();
  } catch (error) {
    remove(DOWNLOAD);
    remove(NEW);
    if (error instanceof UserError) throw error;
    throw new UserError(`Update dibatalkan: ${error.message}\n\nAplikasi yang sekarang tidak berubah dan tetap bisa dipakai.`);
  }

  console.log('4. Mematikan aplikasi dan membuat backup data...');
  let moved = false;
  try {
    await stopApp();
    const name = backupDb();
    console.log(`   Backup: ${name}`);
    fs.copyFileSync(path.join(ROOT, 'Backup', name), dbFile(NEW));
    migrateDb(NEW);
    console.log('5. Memasang versi baru dan menyalakan aplikasi...');
    await rename(APP, OLD);
    moved = true;
    await rename(NEW, APP);
    copyButtons();
    startApp();
    if (!await isHealthy(API_PORT, 60)) throw new Error('versi baru tidak menjawab');
  } catch (error) {
    console.log(`\nUpdate gagal: ${error.message}\nMengembalikan versi lama...`);
    const ok = await restoreOld(moved);
    throw new UserError(ok
      ? 'Versi lama sudah kembali dan menyala. Data tidak berubah.'
      : `Versi lama sudah dikembalikan, tetapi belum menyala. Klik "Jalankan Dunsanak Jaya".`);
  }
  console.log('\nUpdate berhasil. Tekan Ctrl+F5 sekali di browser yang sudah terbuka.');
});
