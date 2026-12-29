// Fungsi bersama untuk tombol-tombol di laptop toko. Susunan foldernya:
//   Dunsanak Jaya\            <- ROOT, berisi tombol .bat
//     node\                   <- Node.js bawaan, jadi tidak perlu dipasang
//     aplikasi\               <- isi repo; diganti utuh saat update
//     Backup\                 <- backup database, tidak pernah disentuh update
process.removeAllListeners('warning');
process.on('warning', () => {}); // node:sqlite masih bertanda percobaan; tidak perlu tampil ke kasir
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync, execFileSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '../..');
const APP = path.join(ROOT, 'aplikasi');
const BACKUP = path.join(ROOT, 'Backup');
const API_PORT = Number(process.env.DUNSANAK_API || 3000);
const WEB_PORT = Number(process.env.DUNSANAK_WEB || 5000);
const START_BAT = 'Jalankan Dunsanak Jaya.bat';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const backend = app => path.join(app, 'pos-backend');
const dbFile = app => path.join(backend(app), 'prisma', 'dev.db');

// Kesalahan yang pesannya sudah jelas untuk pengguna
class UserError extends Error {}

function ask(question) {
  const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.on('close', () => resolve(''));
    rl.question(question, answer => { resolve(answer.trim()); rl.close(); });
  });
}

// Jalankan satu tombol; jendela menunggu Enter supaya pesannya sempat dibaca
async function main(action) {
  let code = 0;
  try {
    await action();
  } catch (error) {
    code = 1;
    console.log('\n' + (error instanceof UserError ? error.message : `Terjadi kesalahan: ${error.message}`));
  }
  if (process.stdin.isTTY) await ask('\nTekan Enter untuk menutup jendela ini.');
  process.exit(code);
}

// Nomor proses yang memakai port, atau null
function portOwner(port) {
  const out = execFileSync('netstat', ['-ano', '-p', 'TCP'], { encoding: 'utf8' });
  const line = out.split('\n').map(l => l.trim().split(/\s+/)).find(c => c[1]?.endsWith(':' + port) && c[2]?.endsWith(':0'));
  return line ? Number(line[4]) : null;
}

// Proses aplikasi ini yang sedang berjalan, atau null. Program lain di port yang sama tidak boleh dimatikan
function runningPid() {
  for (const port of [API_PORT, WEB_PORT]) {
    const pid = portOwner(port);
    if (!pid) continue;
    const exe = spawnSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${pid}).Path`], { encoding: 'utf8' }).stdout.trim();
    if (exe.toLowerCase() === process.execPath.toLowerCase()) return pid;
    throw new UserError(`Port ${port} sedang dipakai program lain (${exe || 'tidak dikenal'}). Tutup program itu dulu.`);
  }
  return null;
}

async function stopApp() {
  const pid = runningPid();
  if (!pid) return;
  process.kill(pid);
  for (let i = 0; i < 40; i++) {
    if (!portOwner(API_PORT) && !portOwner(WEB_PORT)) return sleep(500);
    await sleep(250);
  }
  throw new UserError('Aplikasi tidak bisa dimatikan. Tutup jendelanya lalu coba lagi.');
}

function startApp() {
  spawn('cmd.exe', ['/d', '/c', `start "" "${START_BAT}"`], {
    cwd: ROOT, detached: true, stdio: 'ignore', windowsVerbatimArguments: true
  }).unref();
}

// Aplikasi sehat = server menjawab dan databasenya bisa dibaca (login asal ditolak dengan benar)
async function isHealthy(port, seconds) {
  for (let i = 0; i < seconds * 2; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'periksa-aplikasi', password: '-' }), signal: AbortSignal.timeout(3000)
      });
      if (res.status === 401 || res.status === 429) return true;
      if (res.status >= 500) return false;
    } catch { /* belum siap */ }
    await sleep(500);
  }
  return false;
}

// Salinan database yang utuh, juga saat aplikasi sedang dipakai
function copyDb(from, to) {
  fs.rmSync(to, { force: true });
  const db = new DatabaseSync(from);
  try {
    db.exec('PRAGMA busy_timeout = 10000');
    db.exec(`VACUUM INTO '${to.replace(/'/g, "''")}'`);
  } finally {
    db.close();
  }
}

// null kalau file itu database toko yang utuh, selain itu alasannya
function dbProblem(file) {
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    if (Object.values(db.prepare('PRAGMA quick_check').get())[0] !== 'ok') return 'isinya rusak';
    db.prepare('SELECT count(*) FROM Product').get();
    db.prepare('SELECT count(*) FROM "Transaction"').get();
    return db.prepare('SELECT count(*) AS n FROM User').get().n ? null : 'tidak ada akun di dalamnya';
  } catch {
    return 'bukan database aplikasi ini';
  } finally {
    db?.close();
  }
}

const pad = n => String(n).padStart(2, '0');
// Pola namanya sama dengan pos-backend/src/backup.js
function backupDb() {
  const d = new Date();
  const name = `dunsanak-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.db`;
  fs.mkdirSync(BACKUP, { recursive: true });
  copyDb(dbFile(APP), path.join(BACKUP, name));
  const problem = dbProblem(path.join(BACKUP, name));
  if (problem) throw new Error(`backup gagal, ${problem}`);
  return name;
}

// Sesuaikan kolom database dengan versi aplikasinya. Berhenti kalau ada data yang akan hilang
function migrateDb(app) {
  const result = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', 'db', 'push'], {
    cwd: backend(app), encoding: 'utf8', env: { ...process.env, CHECKPOINT_DISABLE: '1', PRISMA_HIDE_UPDATE_MESSAGE: '1' }
  });
  if (result.status !== 0) throw new Error('database tidak bisa disesuaikan\n' + (result.stderr || result.stdout).trim());
}

// Windows kadang masih menahan folder sesaat setelah programnya ditutup
async function rename(from, to) {
  for (let i = 0; ; i++) {
    try { return fs.renameSync(from, to); } catch (error) { if (i >= 40) throw error; }
    await sleep(500);
  }
}

const remove = target => fs.rmSync(target, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });

module.exports = {
  ROOT, APP, BACKUP, API_PORT, WEB_PORT, START_BAT, UserError, sleep, backend, dbFile, ask, main, portOwner, runningPid,
  stopApp, startApp, isHealthy, copyDb, dbProblem, backupDb, migrateDb, rename, remove
};
