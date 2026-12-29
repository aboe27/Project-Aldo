// Backup database otomatis: saat aplikasi dinyalakan, lalu tiap beberapa jam selama menyala.
// Disalin juga ke folder kedua (OneDrive, flashdisk) supaya tetap ada kalau laptopnya rusak.
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { RequestError } = require('./helpers');

const APP_DIR = path.resolve(__dirname, '../..');
const FOLDER = path.resolve(process.env.BACKUP_DIR || path.join(APP_DIR, 'Backup'));
const HOUR = 60 * 60 * 1000;
const EVERY_HOURS = 3;
const KEEP_DAYS = 30;
const KEEP_MIN = 10; // Selalu disisakan, walau lebih tua dari KEEP_DAYS
const NAME = /^dunsanak-(\d{4})-(\d\d)-(\d\d) (\d\d)\.(\d\d)\.(\d\d)\.db$/;

const pad = n => String(n).padStart(2, '0');
const fileName = d => `dunsanak-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.db`;

// Daftar backup di satu folder, terbaru dulu. Hanya file bernama pola di atas yang dianggap backup
function listBackups(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder)
    .map(name => ({ name, match: NAME.exec(name) }))
    .filter(f => f.match)
    .map(({ name, match: [, y, mo, d, h, mi, s] }) => ({ name, date: new Date(y, mo - 1, d, h, mi, s) }))
    .sort((a, b) => b.date - a.date);
}

function removeOld(folder) {
  const limit = Date.now() - KEEP_DAYS * 24 * HOUR;
  for (const f of listBackups(folder).slice(KEEP_MIN)) {
    if (f.date.getTime() < limit) fs.rmSync(path.join(folder, f.name), { force: true });
  }
}

async function checkFile(file) {
  const copy = new PrismaClient({ datasources: { db: { url: 'file:' + file.replace(/\\/g, '/') } } });
  try {
    const [row] = await copy.$queryRawUnsafe('PRAGMA quick_check');
    if (Object.values(row)[0] !== 'ok') throw new Error('Hasil backup rusak');
    await copy.product.count();
  } finally {
    await copy.$disconnect();
  }
}

function createBackup({ prisma, getSetting, setSetting }) {
  let error = '';
  let secondError = '';
  let running = null;

  // Belum diatur di laptop toko: pakai OneDrive kalau ada. 'off' = sengaja dimatikan
  async function secondFolder() {
    const saved = await getSetting('backup_folder');
    if (saved === 'off') return '';
    if (saved) return saved;
    if (!process.env.TOKO_DIR) return '';
    const oneDrive = process.env.OneDrive || path.join(process.env.USERPROFILE || '', 'OneDrive');
    return path.join(oneDrive, 'Backup Dunsanak Jaya');
  }

  async function copyToSecond(name) {
    const folder = await secondFolder();
    secondError = '';
    if (!folder) return;
    try {
      // Induknya harus sudah ada, supaya flashdisk yang dicabut atau OneDrive yang belum aktif ketahuan
      if (!fs.existsSync(path.dirname(folder))) throw new Error('folder tidak ditemukan');
      fs.mkdirSync(folder, { recursive: true });
      const temp = path.join(folder, name + '.tmp');
      await fs.promises.copyFile(path.join(FOLDER, name), temp);
      await fs.promises.rename(temp, path.join(folder, name));
      removeOld(folder);
    } catch (e) {
      secondError = `Backup tidak bisa disalin ke ${folder} (${e.message})`;
      console.error(secondError);
    }
  }

  async function write() {
    const name = fileName(new Date());
    const temp = path.join(FOLDER, name + '.tmp');
    try {
      fs.mkdirSync(FOLDER, { recursive: true });
      fs.rmSync(temp, { force: true });
      // VACUUM INTO aman dipakai saat kasir sedang bertransaksi, tidak seperti menyalin filenya langsung
      await prisma.$executeRawUnsafe(`VACUUM INTO '${temp.replace(/\\/g, '/').replace(/'/g, "''")}'`);
      await checkFile(temp);
      await fs.promises.rename(temp, path.join(FOLDER, name));
      error = '';
    } catch (e) {
      error = `Backup gagal dibuat (${e.message})`;
      console.error(error);
      fs.rmSync(temp, { force: true });
      return;
    }
    removeOld(FOLDER);
    await copyToSecond(name);
  }

  // Hasilnya pesan kesalahan, atau '' kalau berhasil.
  // Permintaan yang datang saat backup masih berjalan menunggu backup yang sama
  function run() {
    running ??= write().catch(e => { error = `Backup gagal dibuat (${e.message})`; }).then(() => error).finally(() => { running = null; });
    return running;
  }

  function runIfDue() {
    const last = listBackups(FOLDER)[0]?.date;
    const now = new Date();
    if (!last || last.toDateString() !== now.toDateString() || now - last >= EVERY_HOURS * HOUR) return run();
  }

  function start() {
    if (process.env.BACKUP_OFF) return;
    const check = () => Promise.resolve().then(runIfDue).catch(e => { error = `Backup gagal dibuat (${e.message})`; });
    check();
    setInterval(check, 10 * 60 * 1000);
  }

  async function status() {
    const files = listBackups(FOLDER);
    const second = await secondFolder();
    return {
      folder: FOLDER, count: files.length, lastAt: files[0]?.date || null, error,
      second, secondLastAt: (second && listBackups(second)[0]?.date) || null, secondError,
      secondOff: (await getSetting('backup_folder')) === 'off'
    };
  }

  // Peringatan untuk lonceng notifikasi; urusan folder kedua hanya untuk yang boleh membuka System Setting
  async function warning(canManage) {
    if (process.env.BACKUP_OFF) return '';
    const last = listBackups(FOLDER)[0]?.date;
    if (error) return error;
    if (last && Date.now() - last > 24 * HOUR) return 'Sudah lebih dari sehari tidak ada backup';
    return canManage ? secondError : '';
  }

  async function setSecondFolder(value) {
    const text = String(value ?? '').trim();
    if (text && text !== 'off') {
      const folder = path.resolve(text);
      const root = path.resolve(process.env.TOKO_DIR || APP_DIR);
      const inside = path.relative(root, folder);
      if (!/^[A-Za-z]:[\\/]/.test(text)) throw new RequestError('Tulis alamat folder lengkap, contoh: E:\\Backup Toko');
      if (!inside.startsWith('..') && !path.isAbsolute(inside)) throw new RequestError('Pilih folder di luar folder aplikasi');
      if (!fs.existsSync(path.dirname(folder))) throw new RequestError('Folder atau drive itu tidak ditemukan');
      await setSetting('backup_folder', folder);
    } else {
      await setSetting('backup_folder', text);
    }
  }

  return { run, start, status, warning, setSecondFolder };
}

module.exports = { createBackup };
