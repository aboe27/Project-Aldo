// Tanggal expired contoh untuk barang makanan dan minuman, dihitung dari hari ini.
//   node scripts/dummy-expired.js
// Hanya mengisi barang yang tanggal expired-nya masih kosong.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Awal nama barang -> sisa hari; minus berarti sudah lewat
const DAYS = {
  'Keju Procheez': -6, 'Puding Susu': -14, 'Fermipan': -2,
  'Mamayo': 5, 'Tepung Beras': 12, 'Indomie': 19, 'Pop Ice': 27,
  'Terigu Segitiga': 55, 'Gula Merah': 70, 'Terigu Cakra': 95, 'Wijen': 120, 'Tapioka': 160, 'SKM 3 Sapi': 210,
  'Kopi Good Day': 240, 'Nutrisari': 260, 'Top Ice': 290, 'Kopi Kapal Api': 310, 'Nutrijell': 340,
  'Minyak Goreng': 365, 'Cokelat Bubuk': 400
};

async function main() {
  const now = new Date();
  let total = 0;
  for (const [name, days] of Object.entries(DAYS)) {
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + days)).toISOString().slice(0, 10);
    const { count } = await prisma.product.updateMany({ where: { name: { startsWith: name }, expiryDate: '' }, data: { expiryDate: date } });
    total += count;
  }
  console.log(`${total} barang diberi tanggal expired contoh.`);
}

main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
