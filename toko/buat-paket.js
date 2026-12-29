// Membuat folder siap pakai untuk laptop toko, dari komputer programmer:
//   node toko/buat-paket.js "C:\folder tujuan" [lengkap]
// Tanpa "lengkap", hanya barang, harga, akun, dan pengaturan yang dibawa; stok dan data lainnya dikosongkan.
// Hasilnya berisi data login dan token, jadi jangan dimasukkan ke git.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');
const { copyDb, dbFile, dbProblem, migrateDb, backend } = require('./umum');

const REPO = path.resolve(__dirname, '..');
const KEPT = ['Product', 'User', 'Role', 'SystemSetting'];
const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8' });

function emptyDb(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = OFF');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map(t => t.name);
  for (const name of tables) if (!KEPT.includes(name)) db.exec(`DELETE FROM "${name}"`);
  db.exec(`UPDATE Product SET stock = 0, expiryDate = ''`);
  db.exec('VACUUM'); // Supaya data yang dihapus tidak tertinggal di dalam file
  db.close();
}

const target = process.argv[2] && path.resolve(process.argv[2]);
if (!target) throw new Error('Tulis folder tujuannya');
if (fs.existsSync(target)) throw new Error(`${target} sudah ada, pilih folder lain`);
const app = path.join(target, 'aplikasi');

console.log('Menyalin aplikasi...');
for (const file of git('ls-files', '-z', '--', 'pos-backend', 'pos-frontend', 'toko').split('\0').filter(Boolean)) {
  fs.mkdirSync(path.dirname(path.join(app, file)), { recursive: true });
  fs.copyFileSync(path.join(REPO, file), path.join(app, file));
}
const clean = !git('status', '--porcelain').trim();
fs.writeFileSync(path.join(app, 'versi.json'), JSON.stringify({ sha: clean ? git('rev-parse', 'HEAD').trim() : '', dipasang: new Date().toISOString() }));
if (fs.existsSync(path.join(backend(REPO), '.env'))) fs.copyFileSync(path.join(backend(REPO), '.env'), path.join(backend(app), '.env'));

console.log('Menyalin Node.js...');
const nodeDir = path.dirname(process.execPath);
fs.mkdirSync(path.join(target, 'node'));
fs.copyFileSync(process.execPath, path.join(target, 'node', 'node.exe'));
fs.cpSync(path.join(nodeDir, 'node_modules', 'npm'), path.join(target, 'node', 'node_modules', 'npm'), { recursive: true });

console.log('Memasang pustaka...');
execFileSync(process.execPath, [path.join(nodeDir, 'node_modules', 'npm', 'bin', 'npm-cli.js'), 'ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: backend(app), stdio: 'inherit' });

console.log('Menyiapkan database...');
copyDb(dbFile(REPO), dbFile(app));
if (process.argv[3] !== 'lengkap') emptyDb(dbFile(app));
const db = new DatabaseSync(dbFile(app));
db.exec("DELETE FROM SystemSetting WHERE key IN ('session_secret', 'backup_folder')"); // Khusus tiap komputer
db.close();
migrateDb(app);
const problem = dbProblem(dbFile(app));
if (problem) throw new Error(`Database paket: ${problem}`);

fs.mkdirSync(path.join(target, 'Backup'));
for (const file of fs.readdirSync(path.join(app, 'toko')).filter(f => f.endsWith('.bat') || f.endsWith('.txt'))) {
  fs.copyFileSync(path.join(app, 'toko', file), path.join(target, file));
}
console.log(`Selesai: ${target}`);
