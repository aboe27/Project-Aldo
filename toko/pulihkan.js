// Mengembalikan data ke salah satu backup. Data saat ini dibackup dulu, jadi bisa dibatalkan
const fs = require('fs');
const path = require('path');
const { APP, BACKUP, API_PORT, UserError, dbFile, ask, main, stopApp, startApp, isHealthy, dbProblem, backupDb, migrateDb } = require('./umum');

const SHOWN = 30;

main(async () => {
  console.log('PULIHKAN DATA DUNSANAK JAYA\n');
  const files = !fs.existsSync(BACKUP) ? [] : fs.readdirSync(BACKUP).filter(f => f.endsWith('.db'))
    .map(name => {
      const m = /(\d{4})-(\d\d)-(\d\d) (\d\d)\.(\d\d)(?:\.(\d\d))?/.exec(name);
      const date = m ? new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6] || 0) : fs.statSync(path.join(BACKUP, name)).mtime;
      return { name, date };
    })
    .sort((a, b) => b.date - a.date).slice(0, SHOWN);
  if (!files.length) throw new UserError(`Belum ada backup di ${BACKUP}`);

  files.forEach((f, i) => console.log(`${String(i + 1).padStart(3)}. ${f.date.toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}   (${f.name})`));
  const answer = await ask('\nKetik nomor backup yang dipakai, atau Enter untuk batal: ');
  const chosen = /^\d+$/.test(answer) && files[answer - 1];
  if (!chosen) return console.log('\nDibatalkan, data tidak berubah.');

  const source = path.join(BACKUP, chosen.name);
  const problem = dbProblem(source);
  if (problem) throw new UserError(`Backup itu tidak bisa dipakai: ${problem}. Data tidak berubah, pilih backup lain.`);

  console.log(`\nData akan kembali ke ${chosen.date.toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' })}.`);
  console.log('Transaksi setelah waktu itu tidak ada lagi di aplikasi.');
  if ((await ask('Ketik YA untuk melanjutkan: ')).toUpperCase() !== 'YA') return console.log('\nDibatalkan, data tidak berubah.');

  await stopApp();
  const db = dbFile(APP);
  // Database yang sudah rusak tidak bisa dibackup, jadi disimpan apa adanya
  let saved;
  if (dbProblem(db) === null) {
    saved = backupDb();
  } else if (fs.existsSync(db)) {
    saved = `rusak-${Date.now()}.db.simpan`;
    fs.copyFileSync(db, path.join(BACKUP, saved));
  }
  if (saved) console.log(`\nData sebelum dipulihkan disimpan sebagai: ${saved}`);

  const replaceDb = file => {
    for (const suffix of ['-journal', '-wal', '-shm']) fs.rmSync(db + suffix, { force: true });
    fs.copyFileSync(file, db);
  };
  try {
    replaceDb(source);
    migrateDb(APP);
    startApp();
    if (!await isHealthy(API_PORT, 60)) throw new Error('aplikasi tidak menjawab');
  } catch (error) {
    if (!saved) throw error;
    await stopApp();
    replaceDb(path.join(BACKUP, saved));
    startApp();
    throw new UserError(`Pemulihan gagal: ${error.message}\nData sebelumnya sudah dikembalikan.`);
  }
  console.log('\nData berhasil dipulihkan dan aplikasi sudah menyala.');
});
