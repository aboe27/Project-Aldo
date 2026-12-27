// Data contoh retur pelanggan dan retur ke supplier, diambil dari penjualan dan pembelian yang sudah ada.
//   Tambah: node scripts/dummy-retur.js
//   Hapus : node scripts/dummy-retur.js hapus
// Semua alasan berakhiran "(Contoh)", dan hanya data itu yang dihapus.
const { PrismaClient } = require('@prisma/client');
const { createSalesReturn, cancelSalesReturn, createSupplierReturn, cancelSupplierReturn } = require('../src/returns');
const { purchaseDebt } = require('../src/helpers');
const prisma = new PrismaClient();

const MARK = '(Contoh)';
const DAY = 24 * 60 * 60 * 1000;
// ago = kira-kira berapa hari yang lalu transaksi asalnya; all = semua barang diretur
const SALES = [
  { ago: 58, method: 'CASH', reason: 'Salah ukuran' },
  { ago: 45, method: 'QRIS', reason: 'Plastik bocor' },
  { ago: 33, method: 'CASH', reason: 'Pelanggan batal beli', all: true },
  { ago: 22, method: 'CASH', reason: 'Kemasan penyok' },
  { ago: 14, method: 'QRIS', reason: 'Salah pilih barang' },
  { ago: 9, method: 'KASBON', reason: 'Kelebihan pesan' },
  { ago: 5, method: 'CASH', reason: 'Barang tidak sesuai pesanan', all: true },
  { ago: 2, method: 'CASH', reason: 'Salah ukuran' }
];
const PURCHASES = [
  { ago: 50, method: 'CASH', reason: 'Barang cacat dari pabrik' },
  { ago: 30, method: 'CASH', reason: 'Salah kirim ukuran' },
  { ago: 18, method: 'HUTANG', reason: 'Kemasan rusak saat dikirim' },
  { ago: 8, method: 'HUTANG', reason: 'Jumlah kiriman berlebih' },
  { ago: 4, method: 'CASH', reason: 'Kualitas tidak sesuai' }
];

// Retur dicatat sehari setelah transaksinya, tetapi tidak di masa depan
const returnDate = date => new Date(Math.min(date.getTime() + DAY, Date.now()));
const rupiah = n => 'Rp ' + n.toLocaleString('id-ID');

async function add() {
  await prisma.$transaction(async (db) => {
    if (await db.transaction.count({ where: { method: 'RETUR', note: { endsWith: MARK } } })) {
      return console.log('Retur contoh sudah ada. Hapus dulu kalau ingin membuat ulang.');
    }
    // Pilih yang tanggalnya paling dekat dengan "ago" dan memenuhi syarat
    const closest = (list, ago, fits) => list.filter(fits)
      .sort((a, b) => Math.abs(Date.now() - ago * DAY - a.date) - Math.abs(Date.now() - ago * DAY - b.date))[0];

    const sales = await db.transaction.findMany({ include: { items: true } });
    const debts = new Map((await db.topCustomer.findMany()).map(c => [c.id, c.debt]));
    const used = new Set();
    for (const { ago, method, reason, all } of SALES) {
      const sale = closest(sales, ago, s => s.method === method && !used.has(s.id) && s.items.length > 1 && s.total < 1500000
        && s.items.every(i => i.returnedQty === 0) && (method !== 'KASBON' || debts.get(s.memberId) >= s.total));
      if (!sale) { console.log(`Dilewati: tidak ada penjualan ${method} yang cocok`); continue; }
      used.add(sale.id);
      const items = all ? sale.items.map(i => ({ id: i.id, qty: i.qty })) : [{ id: sale.items[0].id, qty: Math.ceil(sale.items[0].qty / 2) }];
      const retur = await createSalesReturn(db, {
        transactionId: sale.id, items, note: `${reason} ${MARK}`, cashier: sale.cashier, date: returnDate(sale.date)
      });
      console.log(`Pelanggan ${sale.reference}: ${rupiah(-retur.total)} - ${reason}`);
    }

    const purchases = await db.supplierPurchase.findMany({ include: { items: true, payments: true, returns: true } });
    for (const { ago, method, reason } of PURCHASES) {
      const stock = new Map((await db.product.findMany()).map(p => [p.id, p.stock]));
      // Sisakan stok minimal 5 supaya contoh ini tidak membuat barang tampak hampir habis
      const spare = i => Math.min(Math.ceil(i.qty / 4), (stock.get(i.productId) || 0) - 5);
      const purchase = closest(purchases, ago, p => p.method === method && !used.has(p.id) && !p.returns.length
        && (method !== 'HUTANG' || purchaseDebt(p) > 0) && p.items.some(i => spare(i) > 0));
      if (!purchase) { console.log(`Dilewati: tidak ada pembelian ${method} yang cocok`); continue; }
      used.add(purchase.id);
      const item = purchase.items.find(i => spare(i) > 0);
      const { saved } = await createSupplierReturn(db, {
        purchaseId: purchase.id, items: [{ id: item.id, qty: spare(item) }], note: `${reason} ${MARK}`, date: returnDate(purchase.date)
      });
      console.log(`Supplier ${purchase.supplierName}: ${rupiah(saved.total)} (potong hutang ${rupiah(saved.debtCut)}) - ${reason}`);
    }
  }, { timeout: 30000 });
}

async function remove() {
  await prisma.$transaction(async (db) => {
    const sales = await db.transaction.findMany({ where: { method: 'RETUR', note: { endsWith: MARK } } });
    const suppliers = await db.supplierReturn.findMany({ where: { note: { endsWith: MARK } } });
    for (const retur of suppliers) await cancelSupplierReturn(db, retur.id);
    for (const retur of sales) await cancelSalesReturn(db, retur.id);
    console.log(`Dihapus: ${sales.length} retur pelanggan dan ${suppliers.length} retur supplier contoh`);
  }, { timeout: 30000 });
}

(process.argv[2] === 'hapus' ? remove() : add())
  .catch(error => { console.error('Gagal:', error.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
