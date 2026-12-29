const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
require('dotenv').config();
const crypto = require('crypto');
const auth = require('./auth');
const { RequestError, addFinance, takeStock, generateNextTransactionRef, purchaseDebt } = require('./helpers');
const returns = require('./returns');
const path = require('path');
const { createBackup } = require('./backup');

const app = express();
app.use(cors());
app.use(express.json());

let sessionSecret;

async function initDb() {
  // Kunci penandatangan token login, dibuat sekali lalu disimpan
  sessionSecret = await getSetting('session_secret');
  if (!sessionSecret) {
    sessionSecret = crypto.randomBytes(32).toString('hex');
    await setSetting('session_secret', sessionSecret);
  }

  // Default admin check on start
  const superadminRole = await prisma.role.findUnique({ where: { name: 'Superadmin' } });
  const admin = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (superadminRole && !admin) {
    await prisma.user.create({
      data: {
        name: 'Admin Utama',
        username: 'admin',
        password: await auth.hashPassword('admin'),
        roleId: superadminRole.id,
        status: 'Aktif'
      }
    });
  }

  // Password lama yang masih berupa teks biasa diacak; password untuk login tetap sama
  for (const user of await prisma.user.findMany()) {
    if (auth.isHashed(user.password)) continue;
    const plain = user.password || (user.username === 'admin' ? 'admin' : crypto.randomBytes(16).toString('hex'));
    await prisma.user.update({ where: { id: user.id }, data: { password: await auth.hashPassword(plain) } });
  }
}

// -------------------------------------------------------------
// SYSTEM SETTINGS HELPER
// -------------------------------------------------------------
async function getSetting(key, fallback = '') {
  const row = await prisma.systemSetting.findUnique({ where: { key } });
  return row ? row.value : fallback;
}

async function setSetting(key, value) {
  await prisma.systemSetting.upsert({
    where: { key },
    update: { value: String(value) },
    create: { id: key, key, value: String(value) }
  });
}

// -------------------------------------------------------------
// FINANCE HELPERS
// -------------------------------------------------------------
function sendError(res, label, error) {
  if (error instanceof RequestError) return res.status(400).json({ error: error.message });
  console.error(`${label} ERROR:`, error);
  res.status(500).json({ error: 'Terjadi kesalahan di server' });
}

// Catat stok masuk dari menu Inventaris agar muncul sebagai pengeluaran di laporan
async function recordStockIn(db, product, qty, label) {
  const totalAmount = qty * product.cost;
  await db.supplierPurchase.create({
    data: {
      supplierName: label,
      totalAmount,
      items: { create: [{ productId: product.id, name: product.name, qty, cost: product.cost }] }
    }
  });
  await addFinance(db, { expense: totalAmount });
}

// Laba = uang yang ditagih - modal. Total sudah dipotong diskon, poin, dan harga custom.
function calcProfit(trx) {
  return trx.total - trx.items.reduce((sum, i) => sum + i.cost * i.qty, 0);
}

// -------------------------------------------------------------
// WHATSAPP NOTIFICATION
// -------------------------------------------------------------
// Bagian transaksi yang benar-benar uang masuk (atau keluar, untuk retur). Kasbon dihitung saat dilunasi,
// dan retur kasbon hanya dihitung sebesar uang yang dikembalikan. Sama dengan cashShare di store.js
function cashShare(trx) {
  if (trx.method === 'KASBON') return 0;
  return trx.debtCut ? 1 + trx.debtCut / trx.total : 1;
}

async function sendWhatsAppNotification(productName, remainingStock) {
  const enabled = await getSetting('wa_enabled', 'false');
  if (enabled !== 'true') return;

  const apiKey = await getSetting('wa_api_key');
  const phone = await getSetting('wa_phone');
  if (!apiKey || !phone) return;

  const text = `*Peringatan Stok Menipis!*%0ABarang: ${encodeURIComponent(productName)}%0ASisa Stok: ${remainingStock}`;
  const url = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${text}&apikey=${apiKey}`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) console.error('Gagal mengirim WA. Status:', res.status);
    else console.log('Notifikasi WA berhasil dikirim untuk', productName);
  } catch (error) {
    console.error('Error saat mengirim pesan WA:', error.message);
  }
}

// -------------------------------------------------------------
// TELEGRAM NOTIFICATION
// -------------------------------------------------------------
async function sendTelegramNotification(productName, remainingStock) {
  const enabled = await getSetting('telegram_enabled', 'false');
  if (enabled !== 'true') return;

  const token = await getSetting('telegram_token');
  const chatId = await getSetting('telegram_chat_id');
  if (!token || !chatId) return;

  const text = `⚠️ *Peringatan Stok Menipis!*\n\nBarang: ${productName}\nSisa Stok: ${remainingStock}`;
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: 'Markdown'
      })
    });
    if (!res.ok) console.error('Gagal mengirim Telegram. Status:', res.status);
    else console.log('Notifikasi Telegram berhasil dikirim untuk', productName);
  } catch (error) {
    console.error('Error saat mengirim pesan Telegram:', error.message);
  }
}

// -------------------------------------------------------------
// AUTH
// -------------------------------------------------------------
const withoutPassword = ({ password, ...user }) => user;

// Ambil hanya kolom yang boleh diisi dari luar
function pick(body, keys) {
  const data = {};
  for (const key of keys) if (body?.[key] !== undefined) data[key] = body[key];
  return data;
}

app.post('/api/auth/login', async (req, res) => {
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const key = `${req.ip}|${username}`;
  if (auth.isLocked(key)) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi 5 menit lagi.' });
  }

  const user = await prisma.user.findUnique({ where: { username }, include: { role: true } });
  if (!user || !(await auth.verifyPassword(password, user.password))) {
    auth.recordFailure(key);
    return res.status(401).json({ error: 'Username atau password salah!' });
  }
  if (user.status === 'Nonaktif') return res.status(403).json({ error: 'Akun dinonaktifkan' });

  auth.clearFailures(key);
  res.json({
    id: user.id, name: user.name, username: user.username, role: user.role,
    token: auth.createToken(user, sessionSecret)
  });
});

// Semua endpoint /api di bawah baris ini wajib login
app.use('/api', async (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  const user = await auth.verifyToken(token, sessionSecret, id =>
    prisma.user.findUnique({ where: { id }, include: { role: true } }));
  if (!user) return res.status(401).json({ error: 'Sesi berakhir, silakan login lagi.' });

  req.user = user;
  req.isSuperadmin = user.role.name === 'Superadmin';
  try { req.permissions = JSON.parse(user.role.permissions); } catch (e) { req.permissions = []; }
  next();
});

// Cukup punya salah satu akses menu yang disebut (nama sama dengan menu di frontend)
const allow = (...menus) => (req, res, next) => {
  if (req.isSuperadmin || menus.some(m => req.permissions.includes(m))) return next();
  res.status(403).json({ error: 'Anda tidak memiliki akses untuk tindakan ini.' });
};

// -------------------------------------------------------------
// USERS
// -------------------------------------------------------------
app.get('/api/users', allow('users'), async (req, res) => {
  const users = await prisma.user.findMany({ include: { role: true } });
  res.json(users.map(withoutPassword));
});

// Username disimpan huruf kecil karena login juga mengubahnya ke huruf kecil
async function cleanUserData(req) {
  const data = pick(req.body, ['name', 'username', 'password', 'roleId', 'status']);
  if (data.username !== undefined) data.username = String(data.username).trim().toLowerCase();
  if (data.password !== undefined) {
    if (String(data.password).length < 6) throw new RequestError('Password minimal 6 karakter');
    data.password = await auth.hashPassword(String(data.password));
  }
  if (data.roleId !== undefined && !req.isSuperadmin) {
    const role = await prisma.role.findUnique({ where: { id: String(data.roleId) } });
    if (role && role.name === 'Superadmin') throw new RequestError('Hanya Superadmin yang boleh memberi role Superadmin');
  }
  return data;
}

// Akun Superadmin hanya boleh diubah oleh Superadmin
async function findEditableUser(req) {
  const user = await prisma.user.findUnique({ where: { id: req.params.id }, include: { role: true } });
  if (!user) throw new RequestError('User tidak ditemukan');
  if (user.role.name === 'Superadmin' && !req.isSuperadmin) {
    throw new RequestError('Hanya Superadmin yang boleh mengubah akun Superadmin');
  }
  return user;
}

function sendUserError(res, error) {
  if (error.code === 'P2002') return res.status(400).json({ error: 'Username sudah digunakan' });
  sendError(res, 'USER', error);
}

app.post('/api/users', allow('users'), async (req, res) => {
  try {
    const data = await cleanUserData(req);
    if (!data.password) throw new RequestError('Password wajib diisi');
    res.json(withoutPassword(await prisma.user.create({ data, include: { role: true } })));
  } catch (error) {
    sendUserError(res, error);
  }
});

app.put('/api/users/:id', allow('users'), async (req, res) => {
  try {
    const target = await findEditableUser(req);
    const data = await cleanUserData(req);
    if (target.username === 'admin') {
      // Akun utama tidak boleh terkunci
      delete data.username;
      delete data.roleId;
      delete data.status;
    }
    res.json(withoutPassword(await prisma.user.update({ where: { id: target.id }, data, include: { role: true } })));
  } catch (error) {
    sendUserError(res, error);
  }
});

app.delete('/api/users/:id', allow('users'), async (req, res) => {
  try {
    const target = await findEditableUser(req);
    if (target.username === 'admin') throw new RequestError('Akun admin utama tidak bisa dihapus');
    await prisma.user.delete({ where: { id: target.id } });
    res.json({ success: true });
  } catch (error) {
    sendUserError(res, error);
  }
});

// -------------------------------------------------------------
// ROLES
// -------------------------------------------------------------
app.get('/api/roles', allow('users'), async (req, res) => {
  const roles = await prisma.role.findMany();
  res.json(roles);
});

function cleanRoleData(body) {
  const data = pick(body, ['name', 'permissions']);
  if (data.permissions !== undefined) {
    let list = null;
    try { list = JSON.parse(data.permissions); } catch (e) { /* ditolak di bawah */ }
    if (!Array.isArray(list)) throw new RequestError('Hak akses tidak valid');
  }
  return data;
}

function sendRoleError(res, error) {
  if (error.code === 'P2002') return res.status(400).json({ error: 'Nama role sudah ada' });
  sendError(res, 'ROLE', error);
}

app.post('/api/roles', allow('users'), async (req, res) => {
  try {
    res.json(await prisma.role.create({ data: cleanRoleData(req.body) }));
  } catch (error) {
    sendRoleError(res, error);
  }
});

app.put('/api/roles/:id', allow('users'), async (req, res) => {
  try {
    const role = await prisma.role.findUnique({ where: { id: req.params.id } });
    if (!role) throw new RequestError('Role tidak ditemukan');
    const data = cleanRoleData(req.body);
    if (role.name === 'Superadmin') {
      if (!req.isSuperadmin) throw new RequestError('Hanya Superadmin yang boleh mengubah role Superadmin');
      delete data.name;
    }
    res.json(await prisma.role.update({ where: { id: role.id }, data }));
  } catch (error) {
    sendRoleError(res, error);
  }
});

app.delete('/api/roles/:id', allow('users'), async (req, res) => {
  const role = await prisma.role.findUnique({ where: { id: req.params.id } });
  if (role && role.name === 'Superadmin') {
    return res.status(400).json({ error: 'Cannot delete Superadmin role' });
  }
  const userCount = await prisma.user.count({ where: { roleId: req.params.id } });
  if (userCount > 0) {
    return res.status(400).json({ error: `Role masih dipakai oleh ${userCount} user. Ganti role user tersebut dulu.` });
  }
  await prisma.role.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

// -------------------------------------------------------------
// INVENTORY
// -------------------------------------------------------------
async function generateNextProductCode() {
  const products = await prisma.product.findMany({ select: { code: true } });
  let maxId = 0;
  for (const p of products) {
    if (p.code && p.code.startsWith('BRG-')) {
      const num = parseInt(p.code.substring(4), 10);
      if (!isNaN(num) && num > maxId) maxId = num;
    }
  }
  return `BRG-${(maxId + 1).toString().padStart(3, '0')}`;
}

const PRODUCT_FIELDS = ['name', 'unit', 'stock', 'cost', 'price', 'minPrice', 'expiryDate'];

const rupiah = n => 'Rp ' + n.toLocaleString('id-ID');

// Harga terendah yang boleh dipakai kasir. Belum diisi = harga modal.
// Harga jual normal selalu boleh, walau di bawah modal. Sama dengan minSellPrice di store.js
const minSellPrice = p => Math.min(p.price, p.minPrice || p.cost);

function checkMinPrice(product) {
  if (!Number.isInteger(product.minPrice) || product.minPrice < 0) throw new RequestError('Batas minimal jual tidak valid');
  if (product.minPrice > product.price) throw new RequestError('Batas minimal jual tidak boleh melebihi harga jual');
}

// Tanggal expired disimpan sebagai teks YYYY-MM-DD supaya tidak bergeser karena zona waktu
function checkExpiry(date) {
  if (date === undefined || date === '') return;
  const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date) : NaN;
  if (isNaN(parsed) || parsed.toISOString().slice(0, 10) !== date) throw new RequestError('Tanggal expired tidak valid');
}

// Stok baru datang: selama stok lama masih ada, tanggal yang lebih dekat tetap dipakai
function nearestExpiry(product, incoming = '') {
  checkExpiry(incoming);
  if (product.stock <= 0 || !product.expiryDate) return incoming;
  return incoming && incoming < product.expiryDate ? incoming : product.expiryDate;
}

// Total satu baris keranjang; customTotal = total yang diketik kasir
const lineTotal = i => i.customTotal ?? i.price * i.qty;

app.get('/api/inventory', async (req, res) => {
  const items = await prisma.product.findMany({ orderBy: { code: 'asc' } });
  res.json(items);
});

app.post('/api/inventory', allow('inventory'), async (req, res) => {
  try {
    checkExpiry(req.body.expiryDate);
    const data = { ...pick(req.body, PRODUCT_FIELDS), code: await generateNextProductCode() };
    const item = await prisma.$transaction(async (db) => {
      const created = await db.product.create({ data });
      checkMinPrice(created);
      if (created.stock > 0) await recordStockIn(db, created, created.stock, 'Stok Awal (Inventaris)');
      return created;
    });
    res.json(item);
  } catch (error) {
    sendError(res, 'INVENTORY', error);
  }
});

app.put('/api/inventory/:id', allow('inventory'), async (req, res) => {
  try {
    const item = await prisma.$transaction(async (db) => {
      const oldItem = await db.product.findUnique({ where: { id: req.params.id } });
      if (!oldItem) throw new RequestError('Barang tidak ditemukan');
      const data = pick(req.body, PRODUCT_FIELDS);
      checkExpiry(data.expiryDate);
      // Restock: newExpiry = tanggal expired barang yang baru datang
      if (data.expiryDate === undefined && data.stock > oldItem.stock) data.expiryDate = nearestExpiry(oldItem, req.body.newExpiry);
      const updated = await db.product.update({ where: { id: oldItem.id }, data });
      checkMinPrice(updated);
      const added = updated.stock - oldItem.stock;
      if (added > 0) await recordStockIn(db, updated, added, 'Restock (Inventaris)');
      return updated;
    });
    res.json(item);
  } catch (error) {
    sendError(res, 'INVENTORY', error);
  }
});

// Hapus seluruh daftar barang. Data dibackup dulu; kalau backupnya gagal, tidak ada yang dihapus.
// Transaksi, pembelian, dan laporan lama tetap ada karena menyimpan nama dan harga barangnya sendiri
app.delete('/api/inventory', async (req, res) => {
  if (!req.isSuperadmin) return res.status(403).json({ error: 'Hanya Superadmin yang boleh menghapus semua barang.' });
  try {
    if (req.body?.confirm !== 'HAPUS') throw new RequestError('Ketik HAPUS untuk melanjutkan');
    const backupError = await backup.run();
    if (backupError) throw new RequestError(`Barang tidak dihapus. ${backupError}`);
    const { count } = await prisma.product.deleteMany();
    res.json({ count });
  } catch (error) {
    sendError(res, 'INVENTORY', error);
  }
});

// Unit splitting
app.post('/api/inventory/split', allow('inventory'), async (req, res) => {
  try {
    const { sourceId, targetName, targetCost, targetPrice, conversionRate } = req.body;
    if (!Number.isInteger(conversionRate) || conversionRate <= 0) throw new RequestError('Jumlah Pcs tidak valid');
    const newCode = await generateNextProductCode();

    await prisma.$transaction(async (db) => {
      const { count } = await db.product.updateMany({
        where: { id: sourceId, stock: { gte: 1 } },
        data: { stock: { decrement: 1 } }
      });
      if (count === 0) throw new RequestError('Stok Dus kosong, tidak bisa memecah');

      const { expiryDate } = await db.product.findUnique({ where: { id: sourceId } });
      const target = await db.product.findFirst({ where: { name: targetName, unit: 'Pcs' } });
      if (target) {
        await db.product.update({
          where: { id: target.id },
          data: { stock: { increment: conversionRate }, expiryDate: nearestExpiry(target, expiryDate) }
        });
      } else {
        await db.product.create({
          data: {
            code: newCode,
            name: targetName,
            stock: conversionRate,
            cost: targetCost,
            price: targetPrice,
            unit: 'Pcs',
            expiryDate
          }
        });
      }
    });
    res.json({ success: true });
  } catch (error) {
    sendError(res, 'SPLIT', error);
  }
});

// -------------------------------------------------------------
// MEMBERS
// -------------------------------------------------------------
const MEMBER_FIELDS = ['name', 'phone', 'points'];

app.get('/api/members', allow('members', 'pos'), async (req, res) => {
  const items = await prisma.member.findMany();
  res.json(items);
});

app.post('/api/members', allow('members'), async (req, res) => {
  try {
    const item = await prisma.member.create({ data: pick(req.body, MEMBER_FIELDS) });
    res.json(item);
  } catch(e) {
    res.status(400).json({ error: 'Phone number already exists' });
  }
});

app.put('/api/members/:id', allow('members'), async (req, res) => {
  const item = await prisma.member.update({
    where: { id: req.params.id },
    data: pick(req.body, MEMBER_FIELDS)
  });
  res.json(item);
});

// -------------------------------------------------------------
// TOP CUSTOMERS
// -------------------------------------------------------------
app.get('/api/top', async (req, res) => {
  const items = await prisma.topCustomer.findMany({
    include: { unpaidItems: true }
  });
  res.json(items);
});

app.post('/api/top', allow('top'), async (req, res) => {
  const item = await prisma.topCustomer.create({ data: pick(req.body, ['name', 'phone', 'type', 'limit']) });
  res.json(item);
});

app.post('/api/top/:id/settle', allow('top'), async (req, res) => {
  try {
    const { amount } = req.body;
    if (!Number.isInteger(amount) || amount <= 0) throw new RequestError('Nominal pelunasan tidak valid');

    await prisma.$transaction(async (db) => {
      const cust = await db.topCustomer.findUnique({ where: { id: req.params.id } });
      if (!cust) throw new RequestError('Pelanggan tidak ditemukan');
      if (amount > cust.debt) throw new RequestError('Nominal pelunasan melebihi total tagihan');

      await db.topCustomer.update({
        where: { id: cust.id },
        data: { debt: { decrement: amount } }
      });
      if (amount === cust.debt) {
        await db.topUnpaidItem.deleteMany({ where: { topCustomerId: cust.id } });
      }

      // Perkirakan modal dari riwayat KASBON pelanggan ini (setelah diskon)
      const kasbons = await db.transaction.findMany({
        where: { memberId: cust.id, method: 'KASBON' },
        include: { items: true }
      });
      const kasbonTotal = kasbons.reduce((sum, k) => sum + k.total, 0);
      const kasbonProfit = kasbons.reduce((sum, k) => sum + calcProfit(k), 0);
      const marginRatio = kasbonTotal > 0 ? kasbonProfit / kasbonTotal : 0.2; // default 20% if no history

      // Create PELUNASAN transaction so it shows up in Finance
      await db.transaction.create({
        data: {
          reference: `LNS-${Date.now().toString().substring(5)}`,
          total: amount,
          discount: 0,
          method: 'PELUNASAN',
          memberId: cust.id,
          isTop: true,
          cashier: req.user.name,
          items: {
            create: [{
              productId: 'LUNAS',
              name: 'Pelunasan Kasbon',
              qty: 1,
              price: amount,
              cost: Math.round(amount * (1 - marginRatio))
            }]
          }
        }
      });

      await addFinance(db, { income: amount });
    });

    res.json({ success: true });
  } catch (error) {
    sendError(res, 'SETTLE', error);
  }
});

// -------------------------------------------------------------
// TRANSACTIONS
// -------------------------------------------------------------
app.get('/api/transactions', allow('finance', 'members', 'returns'), async (req, res) => {
  const trx = await prisma.transaction.findMany({
    include: { items: true },
    orderBy: { date: 'desc' }
  });
  res.json(trx);
});

app.post('/api/transactions', allow('pos'), async (req, res) => {
  try {
    const { total, method, memberId, items } = req.body;
    const discount = req.body.discount || 0;
    const pointsUsed = req.body.pointsUsed || 0;
    const pointsEarned = req.body.pointsEarned || 0;
    const isTop = req.body.isTop || false;

    if (!Array.isArray(items) || items.length === 0) throw new RequestError('Keranjang kosong');
    if (![total, discount, pointsUsed, pointsEarned].every(n => Number.isInteger(n) && n >= 0)) {
      throw new RequestError('Nominal transaksi harus bilangan bulat');
    }
    if (!items.every(i => Number.isInteger(i.qty) && i.qty > 0)) throw new RequestError('Jumlah barang tidak valid');
    if (!items.every(i => Number.isInteger(i.price) && i.price >= 0 && Number.isInteger(lineTotal(i)) && lineTotal(i) >= 0)) {
      throw new RequestError('Harga barang tidak valid');
    }
    const subtotal = items.reduce((sum, i) => sum + lineTotal(i), 0);
    if (total !== subtotal - discount - pointsUsed) throw new RequestError('Total tidak sesuai dengan harga barang');
    if (pointsUsed > 0 && (!memberId || isTop)) throw new RequestError('Tukar poin hanya untuk member');
    if (method === 'KASBON' && !(isTop && memberId)) throw new RequestError('Kasbon hanya untuk pelanggan TOP');

    // Semua langkah berhasil bersama, atau dibatalkan semua
    const { trx, soldProducts } = await prisma.$transaction(async (db) => {
      // 1. Reduce stock
      const soldProducts = [];
      const itemsWithCost = [];
      for (const item of items) {
        const { count } = await db.product.updateMany({
          where: { id: item.id, stock: { gte: item.qty } },
          data: { stock: { decrement: item.qty } }
        });
        if (count === 0) throw new RequestError(`Stok ${item.name} tidak cukup`);

        const product = await db.product.findUnique({ where: { id: item.id } });
        // Harga setelah diskon tidak boleh di bawah batas; saat ada diskon, selisih Rp 1 boleh karena pembulatan
        const paid = lineTotal(item) - (subtotal ? discount * lineTotal(item) / subtotal : 0);
        if (paid < minSellPrice(product) * item.qty - (discount ? 1 : 0)) {
          throw new RequestError(`${product.name} di bawah batas minimal jual ${rupiah(minSellPrice(product))}`);
        }
        soldProducts.push(product);
        itemsWithCost.push({ productId: item.id, name: item.name, qty: item.qty, price: item.price, cost: product.cost });
      }

      // 2. Members points
      if (memberId && !isTop) {
        const { count } = await db.member.updateMany({
          where: { id: memberId, points: { gte: pointsUsed } },
          data: { points: { increment: pointsEarned - pointsUsed } }
        });
        if (count === 0) throw new RequestError('Poin member tidak cukup');
      }

      if (method === 'KASBON') {
        // 3. TOP Kasbon
        const customer = await db.topCustomer.findUnique({ where: { id: memberId } });
        if (!customer) throw new RequestError('Pelanggan TOP tidak ditemukan');
        if (customer.debt + total > customer.limit) {
          throw new RequestError(`Melebihi limit kasbon ${customer.name}. Limit ${rupiah(customer.limit)}, utang saat ini ${rupiah(customer.debt)}`);
        }
        await db.topCustomer.update({
          where: { id: memberId },
          data: {
            debt: { increment: total },
            unpaidItems: { create: items.map(i => ({ name: i.name, qty: i.qty, price: i.price })) }
          }
        });
      } else {
        // 4. Update Finance Income (if not Kasbon)
        await addFinance(db, { income: total });
      }

      // 5. Save Transaction
      const trx = await db.transaction.create({
        data: {
          reference: await generateNextTransactionRef(),
          total, discount, method, memberId, pointsUsed, pointsEarned, isTop,
          cashier: req.user.name, // dari akun yang login, bukan kiriman browser
          items: { create: itemsWithCost }
        }
      });
      return { trx, soldProducts };
    });

    res.json(trx);

    // 6. Notifikasi stok, hanya setelah transaksi benar-benar tersimpan
    notifyLowStock(soldProducts).catch(e => console.error('Gagal memproses notifikasi stok:', e.message));
  } catch (error) {
    sendError(res, 'TRANSACTION', error);
  }
});

async function notifyLowStock(products) {
  const waThreshold = parseInt(await getSetting('wa_threshold', '5')) || 5;
  const tgThreshold = parseInt(await getSetting('telegram_threshold', '5')) || 5;
  for (const product of products) {
    if (product.stock <= waThreshold) sendWhatsAppNotification(product.name, product.stock);
    if (product.stock <= tgThreshold) sendTelegramNotification(product.name, product.stock);
  }
}

// -------------------------------------------------------------
// SUPPLIERS & PURCHASES
// -------------------------------------------------------------
app.get('/api/suppliers', allow('purchases'), async (req, res) => {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: 'asc' }
  });
  res.json(suppliers);
});

app.post('/api/suppliers', allow('purchases'), async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const supplier = await prisma.supplier.create({
      data: { name, phone, address }
    });
    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: 'Terjadi kesalahan di server' });
  }
});

app.get('/api/purchases', allow('purchases', 'finance', 'returns'), async (req, res) => {
  const purchases = await prisma.supplierPurchase.findMany({
    include: { items: true, payments: { orderBy: { date: 'asc' } }, returns: { include: { items: true }, orderBy: { date: 'asc' } } },
    orderBy: { date: 'desc' }
  });
  res.json(purchases);
});

app.post('/api/purchases', allow('purchases'), async (req, res) => {
  try {
    const { items } = req.body;
    const supplierName = String(req.body.supplierName || '').trim();
    const method = req.body.method || 'CASH';

    if (!supplierName) throw new RequestError('Nama supplier wajib diisi');
    if (!['CASH', 'HUTANG'].includes(method)) throw new RequestError('Metode pembayaran tidak valid');
    if (!Array.isArray(items) || items.length === 0) throw new RequestError('Keranjang pembelian kosong');
    if (!items.every(i => Number.isInteger(i.qty) && i.qty > 0 && Number.isInteger(i.cost) && i.cost > 0)) {
      throw new RequestError('Jumlah atau harga modal barang tidak valid');
    }
    const totalAmount = items.reduce((sum, i) => sum + i.cost * i.qty, 0);

    const purchase = await prisma.$transaction(async (db) => {
      // 1. Save Purchase Record
      const saved = await db.supplierPurchase.create({
        data: {
          supplierName,
          totalAmount,
          method,
          items: {
            create: items.map(i => ({ productId: i.id, name: i.name, qty: i.qty, cost: i.cost }))
          }
        }
      });

      // 2. Update Stock and Cost (HPP)
      for (const item of items) {
        const product = await db.product.findUnique({ where: { id: item.id } });
        if (!product) throw new RequestError('Barang tidak ditemukan');
        await db.product.update({
          where: { id: item.id },
          data: { stock: { increment: item.qty }, cost: item.cost, expiryDate: nearestExpiry(product, item.expiryDate) }
        });
      }

      // 3. Update Finance Expense (hutang baru dihitung saat dibayar)
      if (method === 'CASH') await addFinance(db, { expense: totalAmount });
      return saved;
    });

    res.json(purchase);
  } catch (error) {
    sendError(res, 'PURCHASE', error);
  }
});

// Bayar hutang supplier, boleh dicicil
app.post('/api/purchases/:id/pay', allow('purchases'), async (req, res) => {
  try {
    const { amount } = req.body;
    if (!Number.isInteger(amount) || amount <= 0) throw new RequestError('Nominal pembayaran tidak valid');

    const payment = await prisma.$transaction(async (db) => {
      const purchase = await db.supplierPurchase.findUnique({
        where: { id: req.params.id },
        include: { payments: true, returns: true }
      });
      if (!purchase) throw new RequestError('Pembelian tidak ditemukan');
      if (purchase.method !== 'HUTANG') throw new RequestError('Pembelian ini sudah dibayar cash');
      const remaining = purchaseDebt(purchase);
      if (amount > remaining) throw new RequestError('Nominal pembayaran melebihi sisa hutang');

      const saved = await db.supplierPayment.create({ data: { supplierPurchaseId: purchase.id, amount } });
      await addFinance(db, { expense: amount });
      return saved;
    });

    res.json(payment);
  } catch (error) {
    sendError(res, 'PURCHASE PAY', error);
  }
});

// -------------------------------------------------------------
// RETURNS
// -------------------------------------------------------------
const returnNote = body => String(body.note || '').trim().slice(0, 200);

app.post('/api/returns/sales', allow('returns'), async (req, res) => {
  try {
    const { transactionId, items } = req.body;
    res.json(await prisma.$transaction(db =>
      returns.createSalesReturn(db, { transactionId, items, note: returnNote(req.body), cashier: req.user.name })));
  } catch (error) {
    sendError(res, 'SALES RETURN', error);
  }
});

app.delete('/api/returns/sales/:id', allow('returns'), async (req, res) => {
  try {
    await prisma.$transaction(db => returns.cancelSalesReturn(db, req.params.id));
    res.json({ success: true });
  } catch (error) {
    sendError(res, 'SALES RETURN', error);
  }
});

app.post('/api/returns/suppliers', allow('returns'), async (req, res) => {
  try {
    const { purchaseId, items } = req.body;
    const { saved, products } = await prisma.$transaction(db =>
      returns.createSupplierReturn(db, { purchaseId, items, note: returnNote(req.body) }));
    res.json(saved);
    notifyLowStock(products).catch(e => console.error('Gagal memproses notifikasi stok:', e.message));
  } catch (error) {
    sendError(res, 'SUPPLIER RETURN', error);
  }
});

app.delete('/api/returns/suppliers/:id', allow('returns'), async (req, res) => {
  try {
    await prisma.$transaction(db => returns.cancelSupplierReturn(db, req.params.id));
    res.json({ success: true });
  } catch (error) {
    sendError(res, 'SUPPLIER RETURN', error);
  }
});

// -------------------------------------------------------------
// EMPLOYEES & SALARIES
// -------------------------------------------------------------
// Tanggal YYYY-MM-DD yang benar-benar ada di kalender
function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !isNaN(date) && date.toISOString().startsWith(value);
}

function cleanEmployeeData(body) {
  const text = key => String(body?.[key] ?? '').trim();
  const data = {
    name: text('name'), position: text('position'), phone: text('phone'),
    joinDate: text('joinDate'), baseSalary: body?.baseSalary, status: text('status') || 'Aktif',
    salaryType: text('salaryType') || 'BULANAN'
  };
  if (!data.name || !data.position) throw new RequestError('Nama dan jabatan wajib diisi');
  if (!isDate(data.joinDate)) throw new RequestError('Tanggal mulai kerja tidak valid');
  if (!Number.isInteger(data.baseSalary) || data.baseSalary <= 0) throw new RequestError('Gaji pokok tidak valid');
  if (!['Aktif', 'Nonaktif'].includes(data.status)) throw new RequestError('Status tidak valid');
  if (!['BULANAN', 'HARIAN'].includes(data.salaryType)) throw new RequestError('Sistem gaji tidak valid');
  return data;
}

async function findEmployee(db, id) {
  const employee = await db.employee.findUnique({ where: { id: String(id) } });
  if (!employee) throw new RequestError('Karyawan tidak ditemukan');
  return employee;
}

app.get('/api/employees', allow('employees'), async (req, res) => {
  res.json(await prisma.employee.findMany({ orderBy: { name: 'asc' } }));
});

app.post('/api/employees', allow('employees'), async (req, res) => {
  try {
    res.json(await prisma.employee.create({ data: cleanEmployeeData(req.body) }));
  } catch (error) {
    sendError(res, 'EMPLOYEE', error);
  }
});

app.put('/api/employees/:id', allow('employees'), async (req, res) => {
  try {
    const { id } = await findEmployee(prisma, req.params.id);
    res.json(await prisma.employee.update({ where: { id }, data: cleanEmployeeData(req.body) }));
  } catch (error) {
    sendError(res, 'EMPLOYEE', error);
  }
});

app.delete('/api/employees/:id', allow('employees'), async (req, res) => {
  try {
    const { id } = await findEmployee(prisma, req.params.id);
    if (await prisma.salaryPayment.count({ where: { employeeId: id } })) {
      throw new RequestError('Karyawan ini punya riwayat gaji. Ubah statusnya menjadi Nonaktif.');
    }
    await prisma.employee.delete({ where: { id } });
    res.json({ success: true });
  } catch (error) {
    sendError(res, 'EMPLOYEE', error);
  }
});

app.get('/api/salaries', allow('employees', 'finance'), async (req, res) => {
  // Tanpa akses menu Karyawan hanya nominalnya yang terlihat, bukan gaji siapa
  const seeAll = req.isSuperadmin || req.permissions.includes('employees');
  res.json(await prisma.salaryPayment.findMany({
    orderBy: { date: 'desc' },
    ...(seeAll ? {} : { select: { date: true, total: true } })
  }));
});

// Periode gaji dan jumlah pengali gaji pokok, sesuai sistem gaji karyawan
async function salaryPeriod(db, employee, body) {
  if (employee.salaryType !== 'HARIAN') {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(body.period)) throw new RequestError('Bulan gaji tidak valid');
    return { period: body.period, times: 1 };
  }

  const { period, endDate, days } = body; // period = tanggal awal kerja
  if (!isDate(period) || !isDate(endDate) || endDate < period) throw new RequestError('Tanggal kerja tidak valid');
  const maxDays = (new Date(endDate) - new Date(period)) / 86400000 + 1;
  if (!Number.isInteger(days) || days < 1 || days > maxDays) throw new RequestError(`Hari masuk harus 1 sampai ${maxDays}`);

  const overlap = await db.salaryPayment.findFirst({
    where: { employeeId: employee.id, days: { gt: 0 }, period: { lte: endDate }, endDate: { gte: period } }
  });
  if (overlap) throw new RequestError('Sebagian tanggal ini sudah dibayar');
  return { period, endDate, days, times: days };
}

app.post('/api/salaries', allow('employees'), async (req, res) => {
  try {
    const { employeeId, bonus = 0, deduction = 0 } = req.body;
    if (![bonus, deduction].every(n => Number.isInteger(n) && n >= 0)) throw new RequestError('Bonus atau potongan tidak valid');

    const payment = await prisma.$transaction(async (db) => {
      const employee = await findEmployee(db, employeeId);
      const { times, ...period } = await salaryPeriod(db, employee, req.body);
      const { id, baseSalary } = employee;
      const total = baseSalary * times + bonus - deduction;
      if (total <= 0) throw new RequestError('Potongan melebihi gaji');
      const saved = await db.salaryPayment.create({
        data: { employeeId: id, ...period, baseSalary, bonus, deduction, total, note: String(req.body.note || '').trim() }
      });
      await addFinance(db, { expense: total });
      return saved;
    });
    res.json(payment);
  } catch (error) {
    if (error.code === 'P2002') return res.status(400).json({ error: 'Gaji periode ini sudah dibayar' });
    sendError(res, 'SALARY', error);
  }
});

// Batalkan pembayaran gaji yang salah input
app.delete('/api/salaries/:id', allow('employees'), async (req, res) => {
  try {
    await prisma.$transaction(async (db) => {
      const payment = await db.salaryPayment.findUnique({ where: { id: req.params.id } });
      if (!payment) throw new RequestError('Pembayaran gaji tidak ditemukan');
      await db.salaryPayment.delete({ where: { id: payment.id } });
      await addFinance(db, { expense: -payment.total });
    });
    res.json({ success: true });
  } catch (error) {
    sendError(res, 'SALARY', error);
  }
});

// -------------------------------------------------------------
// OPERATIONAL COSTS
// -------------------------------------------------------------
const goodsNote = (product, qty, note) => `${product.name} (${qty} ${product.unit})${note ? ` - ${note}` : ''}`;

// Barang reject atau expired: stok berkurang dan modalnya menjadi biaya, tanpa penjualan.
// Total pengeluaran kas tidak ditambah, karena barangnya sudah tercatat keluar uang saat dibeli.
async function writeOffGoods(db, { category, productId, qty, note, date }) {
  const product = await takeStock(db, productId, qty);
  const cost = await db.operationalCost.create({
    data: { category, amount: product.cost * qty, note: goodsNote(product, qty, note), date, productId, qty }
  });
  return { cost, product };
}

// Barang toko yang dipakai sendiri: stok berkurang, tercatat sebagai penjualan dengan harga jual,
// dan sebagai biaya dengan nominal yang sama. Id biaya = id transaksinya, supaya bisa dihapus bersama.
async function useOwnGoods(db, { productId, qty, note, date, cashier }) {
  const product = await takeStock(db, productId, qty);
  if (product.price <= 0) throw new RequestError(`Harga jual ${product.name} belum diisi`);
  const total = product.price * qty;
  const trx = await db.transaction.create({
    data: {
      reference: await generateNextTransactionRef(date),
      total, method: 'OPERASIONAL', cashier, date,
      items: { create: [{ productId, name: product.name, qty, price: product.price, cost: product.cost }] }
    }
  });
  const cost = await db.operationalCost.create({
    data: { id: trx.id, category: 'BARANG', amount: total, note: goodsNote(product, qty, note), date }
  });
  await addFinance(db, { income: total, expense: total });
  return { cost, product };
}

app.get('/api/costs', allow('finance'), async (req, res) => {
  res.json(await prisma.operationalCost.findMany({ orderBy: { date: 'desc' } }));
});

app.post('/api/costs', allow('finance'), async (req, res) => {
  try {
    const { category, amount, date, productId, qty } = req.body;
    const ownGoods = category === 'BARANG';
    const lostGoods = ['REJECT', 'EXPIRED'].includes(category);
    const note = String(req.body.note || '').trim();
    if (!['LISTRIK', 'AIR', 'WIFI', 'BARANG', 'REJECT', 'EXPIRED', 'LAINNYA'].includes(category)) throw new RequestError('Jenis biaya tidak valid');
    if (ownGoods || lostGoods) {
      if (typeof productId !== 'string' || !productId) throw new RequestError('Pilih barangnya');
      if (!Number.isInteger(qty) || qty <= 0) throw new RequestError('Jumlah barang tidak valid');
    } else if (!Number.isInteger(amount) || amount <= 0) {
      throw new RequestError('Nominal biaya tidak valid');
    }
    if (category === 'LAINNYA' && !note) throw new RequestError('Isi keterangan untuk biaya lainnya');
    if (!isDate(date)) throw new RequestError('Tanggal bayar tidak valid');

    // Hari ini memakai jam sekarang, hari lain memakai jam 12 siang waktu setempat
    const now = new Date();
    let paidAt = new Date(`${date}T12:00:00`);
    if (paidAt.toDateString() === now.toDateString()) paidAt = now;
    if (paidAt > now) throw new RequestError('Tanggal bayar tidak boleh di masa depan');

    const { cost, product } = await prisma.$transaction(async (db) => {
      if (lostGoods) return writeOffGoods(db, { category, productId, qty, note, date: paidAt });
      if (ownGoods) return useOwnGoods(db, { productId, qty, note, date: paidAt, cashier: req.user.name });
      const saved = await db.operationalCost.create({ data: { category, amount, note, date: paidAt } });
      await addFinance(db, { expense: amount });
      return { cost: saved };
    });
    res.json(cost);
    if (product) notifyLowStock([product]).catch(e => console.error('Gagal memproses notifikasi stok:', e.message));
  } catch (error) {
    sendError(res, 'COST', error);
  }
});

app.delete('/api/costs/:id', allow('finance'), async (req, res) => {
  try {
    await prisma.$transaction(async (db) => {
      const cost = await db.operationalCost.findUnique({ where: { id: req.params.id } });
      if (!cost) throw new RequestError('Biaya tidak ditemukan');
      await db.operationalCost.delete({ where: { id: cost.id } });
      if (['REJECT', 'EXPIRED'].includes(cost.category)) {
        await db.product.updateMany({ where: { id: cost.productId }, data: { stock: { increment: cost.qty } } });
        return;
      }
      let income = 0;
      if (cost.category === 'BARANG') {
        // Batalkan juga penjualannya dan kembalikan stoknya
        const trx = await db.transaction.delete({ where: { id: cost.id }, include: { items: true } });
        for (const item of trx.items) {
          await db.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
        }
        income = -trx.total;
      }
      await addFinance(db, { income, expense: -cost.amount });
    });
    res.json({ success: true });
  } catch (error) {
    sendError(res, 'COST', error);
  }
});

// -------------------------------------------------------------
// FINANCE
// -------------------------------------------------------------
app.get('/api/finance', async (req, res) => {
  let finance = await prisma.finance.findFirst();
  if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });
  
  // Dynamic Dashboard Calculation
  const today = new Date();
  today.setHours(0,0,0,0);

  const trxToday = await prisma.transaction.findMany({
    where: { date: { gte: today } },
    include: { items: true }
  });

  let todayIncome = 0;
  let todayProfit = 0;

  for (let trx of trxToday) {
    todayIncome += Math.round(trx.total * cashShare(trx));
    todayProfit += Math.round(calcProfit(trx) * cashShare(trx));
  }

  // Dashboard Executive Alerts
  const lowStock = await prisma.product.findMany({ where: { stock: { lt: 5 } } });
  const topDue = await prisma.topCustomer.findMany({ where: { debt: { gt: 0 } } });

  res.json({
    totalIncome: finance.income,
    totalExpense: finance.expense,
    todayIncome,
    todayProfit,
    lowStock,
    topDue
  });
});


// -------------------------------------------------------------
// SYSTEM SETTINGS API
// -------------------------------------------------------------
// Hanya kunci ini yang boleh dibaca/diubah dari luar (session_secret tidak termasuk)
const SETTING_KEYS = [
  'wa_enabled', 'wa_phone', 'wa_api_key', 'wa_threshold',
  'telegram_enabled', 'telegram_token', 'telegram_chat_id', 'telegram_threshold'
];

app.get('/api/settings', allow('settings'), async (req, res) => {
  const allSettings = await prisma.systemSetting.findMany();
  const result = {};
  allSettings.filter(s => SETTING_KEYS.includes(s.key)).forEach(s => { result[s.key] = s.value; });
  // Return defaults for keys that don't exist yet
  if (!result.wa_enabled) result.wa_enabled = 'false';
  if (!result.wa_phone) result.wa_phone = '';
  if (!result.wa_api_key) result.wa_api_key = '';
  if (!result.wa_threshold) result.wa_threshold = '5';
  
  if (!result.telegram_enabled) result.telegram_enabled = 'false';
  if (!result.telegram_token) result.telegram_token = '';
  if (!result.telegram_chat_id) result.telegram_chat_id = '';
  if (!result.telegram_threshold) result.telegram_threshold = '5';
  res.json(result);
});

app.put('/api/settings', allow('settings'), async (req, res) => {
  const settings = pick(req.body, SETTING_KEYS);
  for (const [key, value] of Object.entries(settings)) {
    await setSetting(key, value);
  }
  res.json({ success: true });
});

app.post('/api/settings/test-wa', allow('settings'), async (req, res) => {
  const apiKey = await getSetting('wa_api_key');
  const phone = await getSetting('wa_phone');
  if (!apiKey || !phone) return res.status(400).json({ error: 'Nomor WA atau API Key belum diisi!' });

  const text = `*Tes Notifikasi DUNSANAK JAYA*%0APesan ini menunjukkan bahwa koneksi WhatsApp Anda berhasil!`;
  const url = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${text}&apikey=${apiKey}`;
  
  try {
    const result = await fetch(url);
    if (result.ok) {
      res.json({ success: true, message: 'Pesan tes berhasil dikirim!' });
    } else {
      res.status(400).json({ error: 'Gagal mengirim. Cek API Key dan Nomor WA Anda.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Koneksi gagal: ' + error.message });
  }
});

app.post('/api/settings/test-tg', allow('settings'), async (req, res) => {
  const token = await getSetting('telegram_token');
  const chatId = await getSetting('telegram_chat_id');
  if (!token || !chatId) return res.status(400).json({ error: 'Token Bot atau Chat ID belum diisi!' });

  const text = `✅ *Tes Notifikasi DUNSANAK JAYA*\n\nPesan ini menunjukkan bahwa koneksi Telegram Anda berhasil!`;
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  
  try {
    const result = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: 'Markdown'
      })
    });
    if (result.ok) {
      res.json({ success: true, message: 'Pesan tes berhasil dikirim!' });
    } else {
      res.status(400).json({ error: 'Gagal mengirim. Cek Token dan Chat ID Anda.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Koneksi gagal: ' + error.message });
  }
});

// -------------------------------------------------------------
// BACKUP
// -------------------------------------------------------------
const backup = createBackup({ prisma, getSetting, setSetting });

app.get('/api/backup/warning', async (req, res) => {
  res.json({ warning: await backup.warning(req.isSuperadmin || req.permissions.includes('settings')) });
});

app.get('/api/backup', allow('settings'), async (req, res) => {
  res.json(await backup.status());
});

app.post('/api/backup', allow('settings'), async (req, res) => {
  await backup.run();
  res.json(await backup.status());
});

// Folder kedua diganti lalu langsung dicoba, supaya salah alamat ketahuan saat itu juga
app.put('/api/backup', allow('settings'), async (req, res) => {
  try {
    await backup.setSecondFolder(req.body?.folder);
    await backup.run();
    res.json(await backup.status());
  } catch (error) {
    sendError(res, 'BACKUP', error);
  }
});

// Kesalahan tak terduga: catat di server, jangan kirim detailnya ke browser
app.use((error, req, res, next) => {
  if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ error: 'Permintaan tidak valid' });
  console.error('SERVER ERROR:', error);
  res.status(500).json({ error: 'Terjadi kesalahan di server' });
});

const PORT = process.env.PORT || 3000;
const listen = (server, port) => new Promise((resolve, reject) => {
  server.listen(port, error => error ? reject(error) : resolve());
});

initDb()
  .then(async () => {
    await listen(app, PORT);
    // Laptop toko: tampilannya dilayani dari sini juga, jadi cukup satu program yang berjalan
    if (process.env.WEB_PORT) {
      await listen(express().use(express.static(path.join(__dirname, '../../pos-frontend'))), process.env.WEB_PORT);
    }
    console.log('Backend server running on http://localhost:' + PORT);
    backup.start();
  })
  .catch(error => {
    console.error('Aplikasi gagal dinyalakan:', error);
    process.exit(1);
  });
