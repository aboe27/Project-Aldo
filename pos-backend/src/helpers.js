// Fungsi bersama untuk server.js, returns.js, dan skrip data contoh.
// db = client transaksi, supaya ikut dibatalkan jika langkah lain gagal

// Kesalahan input (bukan kerusakan server): dibalas dengan status 400
class RequestError extends Error {}

async function addFinance(db, { income = 0, expense = 0 }) {
  const finance = await db.finance.findFirst();
  if (!finance) return db.finance.create({ data: { income, expense } });
  return db.finance.update({
    where: { id: finance.id },
    data: { income: { increment: income }, expense: { increment: expense } }
  });
}

// Kurangi stok lalu kembalikan data barang terbaru; ditolak kalau stoknya tidak cukup
async function takeStock(db, productId, qty) {
  const { count } = await db.product.updateMany({
    where: { id: productId, stock: { gte: qty } },
    data: { stock: { decrement: qty } }
  });
  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product) throw new RequestError('Barang tidak ditemukan');
  if (count === 0) throw new RequestError(`Stok ${product.name} tidak cukup, tersisa ${product.stock} ${product.unit}`);
  return product;
}

async function generateNextTransactionRef(date = new Date(), prefix = 'INV') {
  const yyyymmdd = date.getFullYear().toString() + 
                   (date.getMonth() + 1).toString().padStart(2, '0') + 
                   date.getDate().toString().padStart(2, '0');
  // Generate 4 random uppercase alphanumeric characters
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${yyyymmdd}-${randomStr}`;
}

// Sisa hutang satu pembelian supplier, setelah pembayaran dan retur
function purchaseDebt(purchase) {
  if (purchase.method !== 'HUTANG') return 0;
  return purchase.totalAmount - purchase.payments.reduce((sum, p) => sum + p.amount, 0)
    - purchase.returns.reduce((sum, r) => sum + r.debtCut, 0);
}

module.exports = { RequestError, addFinance, takeStock, generateNextTransactionRef, purchaseDebt };
