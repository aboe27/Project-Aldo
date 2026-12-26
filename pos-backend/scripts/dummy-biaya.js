// Data contoh biaya operasional untuk bulan lalu dan bulan ini.
//   Tambah: node scripts/dummy-biaya.js
//   Hapus : node scripts/dummy-biaya.js hapus
// Semua keterangan berakhiran "(Contoh)", dan hanya data itu yang dihapus.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const MARK = '(Contoh)';
const COSTS = [
  { day: 3, category: 'LAINNYA', note: 'Sewa toko', amounts: [1500000, 1500000] },
  { day: 5, category: 'WIFI', note: 'Internet bulanan', amounts: [350000, 350000] },
  { day: 10, category: 'LISTRIK', note: 'Tagihan listrik', amounts: [475000, 520000] },
  { day: 12, category: 'AIR', note: 'Tagihan air', amounts: [120000, 135000] },
  { day: 18, category: 'LAINNYA', note: 'Bensin kurir', amounts: [200000, 250000] }
]; // amounts = [bulan lalu, bulan ini]

async function changeExpense(db, amount) {
  const finance = await db.finance.findFirst() || await db.finance.create({ data: {} });
  await db.finance.update({ where: { id: finance.id }, data: { expense: { increment: amount } } });
}

async function add() {
  if (await prisma.operationalCost.count({ where: { note: { endsWith: MARK } } })) {
    return console.log('Biaya contoh sudah ada. Hapus dulu kalau ingin membuat ulang.');
  }
  const now = new Date();
  const data = COSTS.flatMap(({ day, category, note, amounts }) => amounts.map((amount, i) => ({
    category, amount, note: `${note} ${MARK}`,
    date: new Date(now.getFullYear(), now.getMonth() - 1 + i, day, 12)
  }))).filter(cost => cost.date <= now); // tagihan yang tanggalnya belum lewat tidak dibuat

  const total = data.reduce((sum, cost) => sum + cost.amount, 0);
  await prisma.$transaction(async (db) => {
    await db.operationalCost.createMany({ data });
    await changeExpense(db, total);
  });
  console.log(`Dibuat: ${data.length} biaya contoh, total Rp ${total.toLocaleString('id-ID')}`);
}

async function remove() {
  await prisma.$transaction(async (db) => {
    const costs = await db.operationalCost.findMany({ where: { note: { endsWith: MARK } } });
    const total = costs.reduce((sum, cost) => sum + cost.amount, 0);
    await db.operationalCost.deleteMany({ where: { id: { in: costs.map(cost => cost.id) } } });
    if (total) await changeExpense(db, -total);
    console.log(`Dihapus: ${costs.length} biaya contoh, total Rp ${total.toLocaleString('id-ID')}`);
  });
}

(process.argv[2] === 'hapus' ? remove() : add())
  .catch(error => { console.error('Gagal:', error.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
