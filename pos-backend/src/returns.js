// Retur pelanggan (batal penjualan) dan retur ke supplier (batal pembelian), boleh sebagian barang.
const { RequestError, addFinance, takeStock, generateNextTransactionRef, purchaseDebt } = require('./helpers');

const RETURNABLE_METHODS = ['CASH', 'QRIS', 'KASBON'];

// Cocokkan barang yang diretur dengan barang asalnya, lalu tandai jumlahnya.
// returnedQty dijaga di sini, supaya barang yang sama tidak bisa diretur dua kali.
async function claimItems(itemTable, originals, requested) {
  if (!Array.isArray(requested) || requested.length === 0) throw new RequestError('Pilih barang yang diretur');
  const claimed = [];
  for (const request of requested) {
    const { id, qty } = request || {};
    const item = originals.find(i => i.id === id);
    if (!item) throw new RequestError('Barang tidak ada di transaksi ini');
    if (!Number.isInteger(qty) || qty <= 0) throw new RequestError('Jumlah retur tidak valid');
    const { count } = await itemTable.updateMany({
      where: { id, returnedQty: { lte: item.qty - qty } },
      data: { returnedQty: { increment: qty } }
    });
    if (count === 0) throw new RequestError(`Jumlah retur ${item.name} melebihi sisa yang bisa diretur`);
    claimed.push({ item, qty });
  }
  return claimed;
}

async function changeMemberPoints(db, memberId, change) {
  const member = memberId && await db.member.findUnique({ where: { id: memberId } });
  if (member) await db.member.update({ where: { id: memberId }, data: { points: Math.max(member.points + change, 0) } });
}

// Disimpan sebagai transaksi RETUR dengan nominal dan jumlah minus, jadi semua laporan ikut berkurang.
async function createSalesReturn(db, { transactionId, items, note = '', cashier = '', date = new Date() }) {
  const sale = await db.transaction.findUnique({ where: { id: String(transactionId || '') }, include: { items: true } });
  if (!sale) throw new RequestError('Transaksi tidak ditemukan');
  if (!RETURNABLE_METHODS.includes(sale.method)) throw new RequestError('Transaksi ini tidak bisa diretur');
  const claimed = await claimItems(db.transactionItem, sale.items, items);

  // Diskon dan poin dibagi rata menurut harga barang. Dihitung dari total yang sudah diretur,
  // dikurangi retur sebelumnya, supaya retur bertahap tidak selisih karena pembulatan.
  const earlier = await db.transaction.findMany({ where: { returnOfId: sale.id } });
  const saleItems = await db.transactionItem.findMany({ where: { transactionId: sale.id } });
  const subtotal = saleItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const returned = saleItems.reduce((sum, i) => sum + i.price * i.returnedQty, 0);
  const share = key => {
    const before = earlier.reduce((sum, r) => sum - r[key], 0);
    return subtotal ? Math.max(Math.round(sale[key] * returned / subtotal) - before, 0) : 0;
  };
  const refund = share('total');
  const pointsUsed = share('pointsUsed');
  const pointsEarned = share('pointsEarned');

  for (const { item, qty } of claimed) {
    await db.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: qty } } });
  }

  // Kasbon: potong utangnya dulu. Kalau utangnya sudah dibayar, sisanya dikembalikan tunai.
  let debtCut = 0;
  if (sale.method === 'KASBON') {
    const customer = await db.topCustomer.findUnique({ where: { id: sale.memberId } });
    if (!customer) throw new RequestError('Pelanggan TOP tidak ditemukan');
    debtCut = Math.min(refund, customer.debt);
    await db.topCustomer.update({ where: { id: customer.id }, data: { debt: { decrement: debtCut } } });
    await removeUnpaidItems(db, customer.id, claimed, customer.debt === debtCut);
  } else if (!sale.isTop) {
    await changeMemberPoints(db, sale.memberId, pointsUsed - pointsEarned);
  }
  await addFinance(db, { income: -(refund - debtCut) });

  return db.transaction.create({
    data: {
      reference: await generateNextTransactionRef(date, 'RTR'),
      total: -refund, method: 'RETUR', memberId: sale.memberId, isTop: sale.isTop,
      pointsUsed: -pointsUsed, pointsEarned: -pointsEarned,
      cashier, date, note, returnOfId: sale.id, debtCut,
      items: {
        create: claimed.map(({ item, qty }) => ({
          productId: item.productId, name: item.name, qty: -qty, price: item.price, cost: item.cost, returnOfItemId: item.id
        }))
      }
    }
  });
}

// Daftar barang yang belum dibayar pelanggan TOP ikut dikurangi
async function removeUnpaidItems(db, topCustomerId, claimed, isPaidOff) {
  if (isPaidOff) return db.topUnpaidItem.deleteMany({ where: { topCustomerId } });
  for (const { item, qty } of claimed) {
    const unpaid = await db.topUnpaidItem.findFirst({ where: { topCustomerId, name: item.name, price: item.price, qty: { gte: qty } } });
    if (!unpaid) continue;
    if (unpaid.qty === qty) await db.topUnpaidItem.delete({ where: { id: unpaid.id } });
    else await db.topUnpaidItem.update({ where: { id: unpaid.id }, data: { qty: { decrement: qty } } });
  }
}

async function cancelSalesReturn(db, id) {
  const retur = await db.transaction.findUnique({ where: { id }, include: { items: true } });
  if (!retur || retur.method !== 'RETUR') throw new RequestError('Retur tidak ditemukan');
  await db.transaction.delete({ where: { id } });
  for (const item of retur.items) {
    await takeStock(db, item.productId, -item.qty);
    await db.transactionItem.update({ where: { id: item.returnOfItemId }, data: { returnedQty: { increment: item.qty } } });
  }
  if (retur.debtCut > 0) {
    const sale = await db.transaction.findUnique({ where: { id: retur.returnOfId } });
    await db.topCustomer.update({
      where: { id: retur.memberId },
      data: {
        debt: { increment: retur.debtCut },
        unpaidItems: { create: retur.items.map(i => ({ name: i.name, qty: -i.qty, price: i.price, date: sale.date })) }
      }
    });
  }
  if (!retur.isTop) await changeMemberPoints(db, retur.memberId, retur.pointsUsed - retur.pointsEarned);
  await addFinance(db, { income: -retur.total - retur.debtCut });
}

const withPayments = { items: true, payments: true, returns: true };

// Dana kembali sebesar harga beli. Pembelian hutang: potong sisa hutang dulu, kelebihannya uang kembali.
async function createSupplierReturn(db, { purchaseId, items, note = '', date = new Date() }) {
  const purchase = await db.supplierPurchase.findUnique({ where: { id: String(purchaseId || '') }, include: withPayments });
  if (!purchase) throw new RequestError('Pembelian tidak ditemukan');
  const claimed = await claimItems(db.supplierPurchaseItem, purchase.items, items);
  const products = [];
  for (const { item, qty } of claimed) products.push(await takeStock(db, item.productId, qty));

  const total = claimed.reduce((sum, { item, qty }) => sum + item.cost * qty, 0);
  const debtCut = Math.min(total, purchaseDebt(purchase));
  const refund = total - debtCut;
  await addFinance(db, { expense: -refund });
  const saved = await db.supplierReturn.create({
    data: {
      supplierPurchaseId: purchase.id, total, debtCut, refund, note, date,
      items: { create: claimed.map(({ item, qty }) => ({ purchaseItemId: item.id, productId: item.productId, name: item.name, qty, cost: item.cost })) }
    }
  });
  return { saved, products };
}

async function cancelSupplierReturn(db, id) {
  const retur = await db.supplierReturn.findUnique({ where: { id }, include: { items: true } });
  if (!retur) throw new RequestError('Retur tidak ditemukan');
  await db.supplierReturn.delete({ where: { id } });
  for (const item of retur.items) {
    await db.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
    await db.supplierPurchaseItem.update({ where: { id: item.purchaseItemId }, data: { returnedQty: { decrement: item.qty } } });
  }
  await addFinance(db, { expense: retur.refund });
}

module.exports = { createSalesReturn, cancelSalesReturn, createSupplierReturn, cancelSupplierReturn };
