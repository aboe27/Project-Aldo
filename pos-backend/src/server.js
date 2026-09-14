const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Default admin check on start
async function initDb() {
  const superadminRole = await prisma.role.findUnique({ where: { name: 'Superadmin' } });
  
  if (!superadminRole) return; // Wait for migration

  const admin = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (!admin) {
    await prisma.user.create({
      data: {
        name: 'Admin Utama',
        username: 'admin',
        password: 'admin',
        roleId: superadminRole.id,
        status: 'Aktif'
      }
    });
  } else if (admin.password === '') {
    await prisma.user.update({
      where: { username: 'admin' },
      data: { password: 'admin' }
    });
  }
}
initDb();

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
// WHATSAPP NOTIFICATION
// -------------------------------------------------------------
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
// AUTH
// -------------------------------------------------------------
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await prisma.user.findUnique({ 
    where: { username },
    include: { role: true } 
  });
  
  if (!user) return res.status(401).json({ error: 'User not found' });
  if (user.status === 'Nonaktif') return res.status(403).json({ error: 'Account disabled' });
  
  if (user.password && user.password !== password) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  res.json({ id: user.id, name: user.name, username: user.username, role: user.role });
});

// -------------------------------------------------------------
// USERS
// -------------------------------------------------------------
app.get('/api/users', async (req, res) => {
  const users = await prisma.user.findMany({ include: { role: true } });
  res.json(users);
});

app.post('/api/users', async (req, res) => {
  try {
    const user = await prisma.user.create({ data: req.body });
    res.json(user);
  } catch(e) {
    res.status(400).json({ error: 'Username may already exist' });
  }
});

app.put('/api/users/:id', async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: req.body
  });
  res.json(user);
});

app.delete('/api/users/:id', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (user && user.username === 'admin') {
    return res.status(400).json({ error: 'Cannot delete default admin' });
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

// -------------------------------------------------------------
// ROLES
// -------------------------------------------------------------
app.get('/api/roles', async (req, res) => {
  const roles = await prisma.role.findMany();
  res.json(roles);
});

app.post('/api/roles', async (req, res) => {
  try {
    const role = await prisma.role.create({ data: req.body });
    res.json(role);
  } catch (e) {
    res.status(400).json({ error: 'Role may already exist' });
  }
});

app.put('/api/roles/:id', async (req, res) => {
  const role = await prisma.role.update({
    where: { id: req.params.id },
    data: req.body
  });
  res.json(role);
});

app.delete('/api/roles/:id', async (req, res) => {
  const role = await prisma.role.findUnique({ where: { id: req.params.id } });
  if (role && role.name === 'Superadmin') {
    return res.status(400).json({ error: 'Cannot delete Superadmin role' });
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

app.get('/api/inventory', async (req, res) => {
  const items = await prisma.product.findMany({ orderBy: { code: 'asc' } });
  res.json(items);
});

app.post('/api/inventory', async (req, res) => {
  const data = { ...req.body, code: await generateNextProductCode() };
  const item = await prisma.product.create({ data });
  const addedCost = item.stock * item.cost;
  let finance = await prisma.finance.findFirst();
  if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });
  await prisma.finance.update({
    where: { id: finance.id },
    data: { expense: finance.expense + addedCost }
  });
  res.json(item);
});

app.put('/api/inventory/:id', async (req, res) => {
  const oldItem = await prisma.product.findUnique({ where: { id: req.params.id } });
  const item = await prisma.product.update({
    where: { id: req.params.id },
    data: req.body
  });
  
  if (oldItem && req.body.stock > oldItem.stock) {
    const diff = req.body.stock - oldItem.stock;
    const addedCost = diff * item.cost;
    let finance = await prisma.finance.findFirst();
    if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });
    await prisma.finance.update({
      where: { id: finance.id },
      data: { expense: finance.expense + addedCost }
    });
  }

  res.json(item);
});

// Unit splitting
app.post('/api/inventory/split', async (req, res) => {
  const { sourceId, targetName, targetCost, targetPrice, conversionRate } = req.body;
  
  const source = await prisma.product.findUnique({ where: { id: sourceId } });
  if (!source || source.stock < 1) return res.status(400).json({ error: 'Invalid stock' });

  // Update source
  await prisma.product.update({
    where: { id: sourceId },
    data: { stock: source.stock - 1 }
  });

  // Check target
  const target = await prisma.product.findFirst({
    where: { name: targetName, unit: 'Pcs' }
  });

  if (target) {
    await prisma.product.update({
      where: { id: target.id },
      data: { stock: target.stock + conversionRate }
    });
  } else {
    await prisma.product.create({
      data: {
        code: await generateNextProductCode(),
        name: targetName,
        stock: conversionRate,
        cost: targetCost,
        price: targetPrice,
        unit: 'Pcs'
      }
    });
  }
  res.json({ success: true });
});

// -------------------------------------------------------------
// MEMBERS
// -------------------------------------------------------------
app.get('/api/members', async (req, res) => {
  const items = await prisma.member.findMany();
  res.json(items);
});

app.post('/api/members', async (req, res) => {
  try {
    const item = await prisma.member.create({ data: req.body });
    res.json(item);
  } catch(e) {
    res.status(400).json({ error: 'Phone number already exists' });
  }
});

app.put('/api/members/:id', async (req, res) => {
  const item = await prisma.member.update({
    where: { id: req.params.id },
    data: req.body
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

app.post('/api/top', async (req, res) => {
  const item = await prisma.topCustomer.create({ data: req.body });
  res.json(item);
});

app.post('/api/top/:id/settle', async (req, res) => {
  const { amount } = req.body;
  const cust = await prisma.topCustomer.findUnique({ where: { id: req.params.id } });
  if (!cust || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  let newDebt = cust.debt - amount;
  if (newDebt <= 0) {
    newDebt = 0;
    // Clear unpaid items
    await prisma.topUnpaidItem.deleteMany({ where: { topCustomerId: cust.id } });
  }
  
  await prisma.topCustomer.update({
    where: { id: cust.id },
    data: { debt: newDebt }
  });

  // Calculate historical margin for this customer's KASBON to find estimated cost
  const kasbons = await prisma.transaction.findMany({
      where: { memberId: cust.id, method: 'KASBON' },
      include: { items: true }
  });
  let totalKasbonPrice = 0;
  let totalKasbonCost = 0;
  kasbons.forEach(k => {
      k.items.forEach(i => {
          totalKasbonPrice += (i.price * i.qty);
          totalKasbonCost += (i.cost * i.qty);
      });
  });
  let marginRatio = 0.2; // default 20% if no history
  if (totalKasbonPrice > 0) {
      marginRatio = (totalKasbonPrice - totalKasbonCost) / totalKasbonPrice;
  }
  const estimatedCost = Math.round(amount * (1 - marginRatio));

  // Create PELUNASAN transaction so it shows up in Finance
  await prisma.transaction.create({
    data: {
      reference: `LNS-${Date.now().toString().substring(5)}`,
      total: amount,
      discount: 0,
      method: 'PELUNASAN',
      memberId: cust.id,
      isTop: true,
      items: {
         create: [
             {
                 productId: 'LUNAS',
                 name: 'Pelunasan Kasbon',
                 qty: 1,
                 price: amount,
                 cost: estimatedCost
             }
         ]
      }
    }
  });

  // Add income to Finance
  let finance = await prisma.finance.findFirst();
  if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });
  await prisma.finance.update({
    where: { id: finance.id },
    data: { income: finance.income + amount }
  });

  res.json({ success: true });
});

// -------------------------------------------------------------
// TRANSACTIONS
// -------------------------------------------------------------
async function generateNextTransactionRef() {
  const date = new Date();
  const yyyymmdd = date.getFullYear().toString() + 
                   (date.getMonth() + 1).toString().padStart(2, '0') + 
                   date.getDate().toString().padStart(2, '0');
  // Generate 4 random uppercase alphanumeric characters
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `INV-${yyyymmdd}-${randomStr}`;
}

app.get('/api/transactions', async (req, res) => {
  const trx = await prisma.transaction.findMany({
    include: { items: true },
    orderBy: { date: 'desc' }
  });
  res.json(trx);
});

app.post('/api/transactions', async (req, res) => {
  try {
      const { total, discount, method, memberId, pointsUsed, pointsEarned, isTop, items } = req.body;
      
      // 1. Reduce Stock and Check Threshold
      const thresholdStr = await getSetting('wa_threshold', '5');
      const threshold = parseInt(thresholdStr) || 5;
      for (let item of items) {
        const updatedProduct = await prisma.product.update({
          where: { id: item.id },
          data: { stock: { decrement: item.qty } }
        });
        
        // Trigger WA Notification if stock drops below threshold
        if (updatedProduct.stock <= threshold && (updatedProduct.stock + item.qty) > threshold) {
          // Fire and forget (don't await) so it doesn't block transaction response
          sendWhatsAppNotification(updatedProduct.name, updatedProduct.stock);
        }
      }

      let finance = await prisma.finance.findFirst();
      if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });

      // 2. Members points
      if (memberId && !isTop) {
        const netPoints = (pointsEarned || 0) - (pointsUsed || 0);
        await prisma.member.update({
          where: { id: memberId },
          data: {
            points: { increment: netPoints }
          }
        });
      }

      // 3. TOP Kasbon
      if (isTop && method === 'KASBON') {
        await prisma.topCustomer.update({
          where: { id: memberId },
          data: { debt: { increment: total } }
        });
        // Add unpaid items
        for (let item of items) {
          await prisma.topUnpaidItem.create({
            data: {
              topCustomerId: memberId,
              name: item.name,
              qty: item.qty,
              price: item.price
            }
          });
        }
      } else {
        // 4. Update Finance Income (if not Kasbon)
        await prisma.finance.update({
          where: { id: finance.id },
          data: { income: finance.income + total }
        });
      }

      // 5. Fetch costs for accurate margin history
      const itemsWithCost = await Promise.all(items.map(async i => {
        const prod = await prisma.product.findUnique({ where: { id: i.id } });
        return { productId: i.id, name: i.name, qty: i.qty, price: i.price, cost: prod ? prod.cost : 0 };
      }));

      // 6. Save Transaction
      const trx = await prisma.transaction.create({
        data: {
          reference: await generateNextTransactionRef(),
          total, 
          discount: discount || 0, 
          method, 
          memberId, 
          pointsUsed: pointsUsed || 0, 
          pointsEarned: pointsEarned || 0, 
          isTop: isTop || false,
          items: {
            create: itemsWithCost
          }
        }
      });

      res.json(trx);
  } catch (error) {
      console.error("TRANSACTION ERROR:", error);
      res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

// -------------------------------------------------------------
// SUPPLIERS & PURCHASES
// -------------------------------------------------------------
app.get('/api/suppliers', async (req, res) => {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: 'asc' }
  });
  res.json(suppliers);
});

app.post('/api/suppliers', async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const supplier = await prisma.supplier.create({
      data: { name, phone, address }
    });
    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
});

app.get('/api/purchases', async (req, res) => {
  const purchases = await prisma.supplierPurchase.findMany({
    include: { items: true },
    orderBy: { date: 'desc' }
  });
  res.json(purchases);
});

app.post('/api/purchases', async (req, res) => {
  try {
    const { supplierName, totalAmount, items } = req.body;
    
    // 1. Save Purchase Record
    const purchase = await prisma.supplierPurchase.create({
      data: {
        supplierName,
        totalAmount,
        items: {
          create: items.map(i => ({
            productId: i.id,
            name: i.name,
            qty: i.qty,
            cost: i.cost
          }))
        }
      }
    });

    // 2. Update Stock and Cost
    for (let item of items) {
      await prisma.product.update({
        where: { id: item.id },
        data: { 
          stock: { increment: item.qty },
          cost: item.cost // Update HPP
        }
      });
    }

    // 3. Update Finance Expense
    let finance = await prisma.finance.findFirst();
    if (!finance) finance = await prisma.finance.create({ data: { income: 0, expense: 0 } });
    await prisma.finance.update({
      where: { id: finance.id },
      data: { expense: finance.expense + totalAmount }
    });

    res.json(purchase);
  } catch (error) {
    console.error("PURCHASE ERROR:", error);
    res.status(500).json({ error: error.message || 'Internal Server Error' });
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
    todayIncome += trx.total;
    let profit = 0;
    for (let item of trx.items) {
      profit += (item.price - item.cost) * item.qty;
    }
    todayProfit += (profit - trx.discount);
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
app.get('/api/settings', async (req, res) => {
  const allSettings = await prisma.systemSetting.findMany();
  const result = {};
  allSettings.forEach(s => { result[s.key] = s.value; });
  // Return defaults for keys that don't exist yet
  if (!result.wa_enabled) result.wa_enabled = 'false';
  if (!result.wa_phone) result.wa_phone = '';
  if (!result.wa_api_key) result.wa_api_key = '';
  if (!result.wa_threshold) result.wa_threshold = '5';
  res.json(result);
});

app.put('/api/settings', async (req, res) => {
  const settings = req.body; // { key: value, key: value, ... }
  for (const [key, value] of Object.entries(settings)) {
    await setSetting(key, value);
  }
  res.json({ success: true });
});

app.post('/api/settings/test-wa', async (req, res) => {
  const apiKey = await getSetting('wa_api_key');
  const phone = await getSetting('wa_phone');
  if (!apiKey || !phone) return res.status(400).json({ error: 'Nomor WA atau API Key belum diisi!' });

  const text = `*Tes Notifikasi ALDO PLASTIK*%0APesan ini menunjukkan bahwa koneksi WhatsApp Anda berhasil!`;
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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Backend server running on http://localhost:' + PORT);
});
