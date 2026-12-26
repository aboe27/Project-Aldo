// Ganti SEMUA data toko dengan data dummy 6 bulan terakhir, supaya dashboard dan laporan terisi.
//   Jalankan: node scripts/dummy-lengkap.js ganti
// Yang dihapus : barang, member, pelanggan TOP, transaksi, supplier, pembelian, karyawan, gaji, biaya.
// Yang tetap   : akun login, hak akses, dan pengaturan (WhatsApp/Telegram).
// Database lama disalin dulu ke prisma/cadangan-<waktu>.db. Berkas itu berisi data login: jangan dibagikan.
// "Hari ini" dihitung saat skrip dijalankan. Jalankan ulang kalau ingin penjualan hari ini terisi lagi.
const path = require('path');
const { randomUUID } = require('crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const MONTHS = 6;

// Angka acak yang urutannya selalu sama, supaya hasilnya bisa diulang
let seed = 20260701;
function random() {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (min, max) => min + Math.floor(random() * (max - min + 1));
const chance = probability => random() < probability;
const pickOne = list => list[between(0, list.length - 1)];
function pickWeighted(list) {
  let point = random() * list.reduce((sum, item) => sum + item.weight, 0);
  return list.find(item => (point -= item.weight) < 0) || list[list.length - 1];
}

// Nama, isi per dus, satuan dus, [modal, jual] per dus, [modal, jual] ecer, laris (1-5), supplier
const PRODUCTS = [
  ['PE Bawang 10x20', 5, 'Pak', [38600, 43000], [7720, 9000], 5, 0],
  ['PE Bawang 12x25', 5, 'Pak', [38600, 43000], [7720, 9000], 4, 0],
  ['PE Bawang 15x30', 5, 'Pak', [38600, 43000], [7720, 9000], 5, 0],
  ['PE Bawang 20x35', 5, 'Pak', [38600, 43000], [7720, 9000], 3, 0],
  ['HD Guava 250 gram', 5, 'Pak', [46250, 60000], [9250, 13000], 5, 0],
  ['HD Guava 500 gram', 5, 'Pak', [90000, 110000], [18000, 23000], 4, 0],
  ['Gelas 16 oz Tulip', 40, 'Dus', [340000, 365000], [8500, 10000], 4, 1],
  ['Gelas 22 Oval Lolipop', 20, 'Dus', [360000, 385000], [18000, 20000], 3, 1],
  ['Gelas 22 Oval Tigon', 20, 'Dus', [340000, 362000], [17000, 19000], 2, 1],
  ['Paper Cup Motif Sukawa', 20, 'Dus', [190000, 220000], [9500, 15000], 4, 1],
  ['Thinwall Freshware 1000 ml', 20, 'Dus', [580000, 625000], [29000, 35000], 3, 1],
  ['Thinwall Klir 150 ml', 40, 'Dus', [416000, 450000], [10400, 14000], 3, 1],
  ['Sendok Primo', 30, 'Dus', [220000, 242000], [7333, 10000], 3, 1],
  ['Dus Putih 18x18', 50, 'Ikat', [41650, 55000], [833, 1300], 4, 2],
  ['Dus Putih 20x20', 50, 'Ikat', [51450, 63000], [1029, 1500], 4, 2],
  ['Mika Dus 18x18', 50, 'Ikat', [7850, 10000], [157, 250], 2, 2],
  ['Mika Dus 20x20', 50, 'Ikat', [9000, 12000], [180, 300], 2, 2],
  ['Dus Martabak', 100, 'Ikat', [69580, 85000], [696, 1000], 5, 2],
  ['Kertas Nasi Gajah Merah', 5, 'Dus', [151000, 161000], [30200, 33000], 4, 2],
  ['Tisu Cassie 250', 48, 'Dus', [320000, 345000], [6667, 8000], 3, 2],
  ['Minyak Goreng Granco 2 liter', 6, 'Dus', [243000, 255000], [40500, 43000], 4, 3],
  ['Terigu Segitiga 1 kg', 12, 'Dus', [125500, 133000], [10458, 12000], 4, 3],
  ['Terigu Cakra Premium 1 kg', 12, 'Dus', [143985, 152000], [11999, 14000], 2, 3],
  ['Tepung Beras', 20, 'Dus', [165000, 175000], [8250, 10000], 2, 3],
  ['Tapioka Tani 500 gram', 20, 'Dus', [185000, 197000], [9250, 11000], 2, 3],
  ['Gula Merah', 10, 'Dus', [168000, 177000], [16800, 19000], 2, 3],
  ['Mamayo 1 kg', 12, 'Dus', [255500, 268000], [21292, 24000], 3, 3],
  ['SKM 3 Sapi 490 gram', 48, 'Dus', [590450, 620000], [12301, 14000], 2, 3],
  ['Cokelat Bubuk Van Houten 80 gram', 24, 'Dus', [576000, 612000], [24000, 28000], 1, 3],
  ['Keju Procheez Potongan', 8, 'Dus', [103125, 112000], [12891, 15000], 2, 3],
  ['Wijen 250 gram', 4, 'Pak', [39400, 45000], [9850, 13000], 1, 3],
  ['Fermipan Sachet', 4, 'Pak', [17500, 21000], [4375, 6000], 2, 3],
  ['Kopi Kapal Api Mix', 12, 'Dus', [193000, 201000], [16083, 18000], 3, 4],
  ['Kopi Good Day Vanilla Latte', 12, 'Dus', [165000, 173000], [13750, 15500], 2, 4],
  ['Nutrisari Semua Rasa', 4, 'Pak', [53813, 57500], [13453, 15000], 2, 4],
  ['Top Ice', 12, 'Pak', [37163, 42000], [3097, 4000], 3, 4],
  ['Pop Ice', 5, 'Pak', [54668, 59500], [10934, 12500], 3, 4],
  ['Nutrijell Cokelat', 12, 'Pak', [29150, 32500], [2429, 3000], 2, 4],
  ['Puding Susu Cokelat', 36, 'Dus', [295985, 318000], [8222, 10000], 2, 4],
  ['Indomie Kari Ayam', 40, 'Dus', [112000, 118500], [2800, 3500], 3, 4]
];
const SUPPLIERS = [
  ['CV Sinar Plastik Jaya', 'Kawasan Industri Blok A2'],
  ['PT Kemasan Prima Nusantara', 'Jl. Raya Industri No. 18'],
  ['UD Karton Makmur', 'Jl. Pergudangan No. 7'],
  ['Toko Grosir Berkah Pangan', 'Pasar Induk Blok C5'],
  ['CV Distribusi Rasa Abadi', 'Jl. Gudang Baru No. 21']
];
const MEMBERS = ['Warung Bu Tini', 'Bakso Pak Slamet', 'Kedai Kopi Senja', 'Rina Marlina', 'Toko Kue Melati', 'Ayam Geprek Mbak Yuni',
  'Agus Setiawan', 'Es Teh Poci Pojok', 'Katering Ibu Ratna', 'Nasi Uduk Bang Udin', 'Fitri Handayani', 'Jajanan Pasar Bu Sri',
  'Seblak Teh Neng', 'Hendra Gunawan', 'Dapur Mama Lia'];
// Nama, jenis tagihan, limit, dan apakah semua kasbonnya sudah lunas
const TOP_CUSTOMERS = [
  ['Martabak Bangka Jaya', 'Mingguan', 5000000, false],
  ['Rumah Makan Sederhana Raya', 'Mingguan', 6000000, false],
  ['Kantin Sekolah Harapan', 'Harian', 1500000, false],
  ['Toko Sembako Pak Jaya', 'Mingguan', 4000000, false],
  ['Gorengan Mas Bejo', 'Harian', 1000000, true],
  ['Katering Dapur Nusantara', 'Mingguan', 7000000, true]
];
const EMPLOYEES = [
  ['Budi Santoso', 'Kepala Toko', 'BULANAN', 3500000, '2024-02-01'],
  ['Siti Rahma', 'Kasir', 'BULANAN', 2500000, '2024-06-10'],
  ['Andi Pratama', 'Staf Gudang', 'BULANAN', 2300000, '2025-01-15'],
  ['Joko Susilo', 'Bongkar Muat', 'HARIAN', 100000, '2025-10-01']
];
// Ramai-sepinya toko per bulan, dari yang terlama; bulan ke-4 sengaja sepi dan biayanya tinggi
const SEASON = [0.86, 0.95, 1.04, 0.72, 1.12, 1.3];
const REPAIR_MONTH = 3;

const pad = (number, length = 2) => String(number).padStart(length, '0');
const toDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, days, hour = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour);
const sum = (list, value) => list.reduce((total, item) => total + value(item), 0);
const phone = number => '0800' + pad(number, 8); // bukan nomor asli

function buildData(now) {
  const today = addDays(now, 0);
  const start = new Date(now.getFullYear(), now.getMonth() - MONTHS + 1, 1);
  const data = {
    product: [], member: [], topCustomer: [], topUnpaidItem: [], transaction: [], transactionItem: [],
    supplier: [], supplierPurchase: [], supplierPurchaseItem: [], supplierPayment: [],
    employee: [], salaryPayment: [], operationalCost: []
  };
  let income = 0;
  let expense = 0;

  data.supplier = SUPPLIERS.map(([name, address], i) => ({ id: randomUUID(), name, address, phone: phone(100 + i) }));
  data.member = MEMBERS.map((name, i) => ({ id: randomUUID(), name, phone: phone(200 + i), points: 0, createdAt: addDays(start, i * 5, 10) }));
  data.topCustomer = TOP_CUSTOMERS.map(([name, type, limit], i) => ({ id: randomUUID(), name, type, limit, phone: phone(300 + i), debt: 0, createdAt: start }));
  data.employee = EMPLOYEES.map(([name, position, salaryType, baseSalary, joinDate], i) =>
    ({ id: randomUUID(), name, position, salaryType, baseSalary, joinDate, phone: phone(400 + i) }));

  const goods = PRODUCTS.map(([name, content, unit, box, piece, weight, supplier], i) => {
    const product = (label, itemUnit, [cost, price], stock, number) =>
      ({ id: randomUUID(), code: `BRG-${pad(number, 3)}`, name: `${name} (${label})`, unit: itemUnit, cost, price, stock, createdAt: start });
    const target = box[0] > 250000 ? 4 + weight : 8 + weight * 3;
    const goodsItem = {
      weight, content, supplier, target, reorder: Math.ceil(target * 0.45),
      box: product('Grosir', unit, box, target, i * 2 + 1),
      piece: product('Ecer', 'Pcs', piece, content + 10, i * 2 + 2)
    };
    data.product.push(goodsItem.box, goodsItem.piece);
    return goodsItem;
  });

  const debts = []; // hutang supplier yang akan dibayar
  const kasbon = new Map(data.topCustomer.map(c => [c.id, { total: 0, profit: 0 }]));

  function addTransaction(date, prefix, fields, items) {
    const id = randomUUID();
    data.transaction.push({
      id, date, reference: `${prefix}-${toDay(date).replace(/-/g, '')}-${pad(data.transaction.length + 1, 4)}`,
      discount: 0, memberId: null, pointsUsed: 0, pointsEarned: 0, isTop: false, ...fields
    });
    items.forEach(item => data.transactionItem.push({ id: randomUUID(), transactionId: id, ...item }));
    if (fields.method !== 'KASBON') income += fields.total;
  }

  function restock(day) {
    data.supplier.forEach((supplier, index) => {
      const items = goods.filter(g => g.supplier === index && g.box.stock <= g.reorder).map(g => {
        const qty = g.target - g.box.stock + between(0, 2);
        g.box.stock += qty;
        return { productId: g.box.id, name: g.box.name, qty, cost: g.box.cost };
      });
      if (!items.length) return;
      const id = randomUUID();
      const date = addDays(day, 0, 7);
      const totalAmount = sum(items, i => i.qty * i.cost);
      const method = chance(0.35) ? 'HUTANG' : 'CASH';
      data.supplierPurchase.push({ id, supplierName: supplier.name, date, totalAmount, method });
      items.forEach(item => data.supplierPurchaseItem.push({ id: randomUUID(), supplierPurchaseId: id, ...item }));
      if (method === 'CASH') expense += totalAmount;
      else {
        // Separuh dibayar setelah 10 hari, sisanya setelah 24 hari
        const half = Math.round(totalAmount / 2);
        debts.push({ id, date: addDays(day, 10, 11), amount: half }, { id, date: addDays(day, 24, 11), amount: totalAmount - half });
      }
    });
  }

  function chooseItems(wholesale) {
    const chosen = new Set();
    for (let i = between(1, wholesale ? 3 : 4); i > 0; i--) chosen.add(pickWeighted(goods));
    return [...chosen].map(g => {
      if (!wholesale && g.piece.stock < 10 && g.box.stock > 0) { // buka satu dus untuk dijual ecer
        g.box.stock -= 1;
        g.piece.stock += g.content;
      }
      const product = wholesale ? g.box : g.piece;
      const most = wholesale ? (product.cost > 250000 ? 1 : 4) : (product.price < 2000 ? 25 : 5);
      const qty = Math.min(between(1, most), product.stock);
      product.stock -= qty;
      return { productId: product.id, name: product.name, qty, price: product.price, cost: product.cost };
    }).filter(item => item.qty > 0);
  }

  function sell(date) {
    const wholesale = chance(0.42);
    const items = chooseItems(wholesale);
    if (!items.length) return;
    const subtotal = sum(items, i => i.qty * i.price);

    if (wholesale && chance(0.17)) {
      const customer = pickOne(data.topCustomer);
      if (customer.debt + subtotal <= customer.limit) {
        customer.debt += subtotal;
        const history = kasbon.get(customer.id);
        history.total += subtotal;
        history.profit += subtotal - sum(items, i => i.qty * i.cost);
        items.forEach(({ name, qty, price }) => data.topUnpaidItem.push({ id: randomUUID(), topCustomerId: customer.id, name, qty, price, date }));
        return addTransaction(date, 'INV', { total: subtotal, method: 'KASBON', memberId: customer.id, isTop: true }, items);
      }
    }

    const method = chance(0.38) ? 'QRIS' : 'CASH';
    const member = chance(0.35) ? pickOne(data.member) : null;
    const discount = wholesale && subtotal > 400000 && chance(0.12) ? Math.round(subtotal * 0.01) : 0;
    let pointsUsed = 0;
    let pointsEarned = 0;
    if (member) {
      if (subtotal >= 100000 && member.points >= 5000 && chance(0.25)) pointsUsed = Math.floor(member.points / 100) * 100;
      pointsUsed = Math.min(pointsUsed, Math.floor((subtotal - discount) / 100) * 100);
      const paid = subtotal - discount - pointsUsed;
      pointsEarned = paid >= 100000 ? Math.floor(paid * 0.005) : 0; // aturan poin yang sama dengan kasir
      member.points += pointsEarned - pointsUsed;
    }
    addTransaction(date, 'INV', { total: subtotal - discount - pointsUsed, discount, method, memberId: member?.id || null, pointsUsed, pointsEarned }, items);
  }

  function settle(customer, date, amount) {
    const { total, profit } = kasbon.get(customer.id);
    customer.debt -= amount;
    if (customer.debt === 0) data.topUnpaidItem = data.topUnpaidItem.filter(item => item.topCustomerId !== customer.id);
    addTransaction(date, 'LNS', { total: amount, method: 'PELUNASAN', memberId: customer.id, isTop: true },
      [{ productId: 'LUNAS', name: 'Pelunasan Kasbon', qty: 1, price: amount, cost: Math.round(amount * (1 - profit / total)) }]);
  }

  function addCost(day, category, amount, note) {
    data.operationalCost.push({ id: randomUUID(), category, amount, note, date: addDays(day, 0, 9) });
    expense += amount;
  }

  function paySalary(employee, day, period, { endDate = '', days = 0, bonus = 0, deduction = 0, note = '' }) {
    const total = employee.baseSalary * (days || 1) + bonus - deduction;
    data.salaryPayment.push({ id: randomUUID(), employeeId: employee.id, period, endDate, days, baseSalary: employee.baseSalary, bonus, deduction, total, note, date: addDays(day, 0, 16) });
    expense += total;
  }

  for (let day = start; day <= today; day = addDays(day, 1)) {
    const isToday = day.getTime() === today.getTime();
    const past = hour => !isToday || now.getHours() >= hour; // kejadian hari ini yang jamnya belum lewat tidak dibuat
    const month = (day.getFullYear() - start.getFullYear()) * 12 + day.getMonth() - start.getMonth();
    const date = day.getDate();
    const weekday = day.getDay();

    // Belanja stok tiap Senin dan Kamis
    if ((weekday === 1 || weekday === 4) && past(7)) restock(day);
    if (past(11)) {
      debts.filter(debt => toDay(debt.date) === toDay(day)).forEach(debt => {
        data.supplierPayment.push({ id: randomUUID(), supplierPurchaseId: debt.id, amount: debt.amount, date: debt.date });
        expense += debt.amount;
      });
    }

    const crowd = weekday === 0 ? 0.75 : weekday === 6 ? 1.3 : 1;
    const count = Math.max(isToday ? 12 : 3, Math.round(between(15, 21) * SEASON[month] * crowd));
    const open = addDays(day, 0, 8).getTime();
    const close = isToday ? now.getTime() : addDays(day, 0, 20).getTime();
    const from = close > open ? open : day.getTime();
    Array.from({ length: count }, () => new Date(from + random() * (close - from)))
      .sort((a, b) => a - b).forEach(sell);

    // Harian dilunasi tiap 3 hari, mingguan tiap Jumat; yang terakhir sebagian masih menunggak
    if (!isToday) data.topCustomer.forEach((customer, i) => {
      if (!customer.debt) return;
      const [, type, , paidOff] = TOP_CUSTOMERS[i];
      const daysLeft = Math.round((today - day) / 86400000);
      const due = type === 'Harian' ? date % 3 === 0 : weekday === 5;
      if (paidOff ? due || daysLeft === 1 : due && daysLeft > 9) settle(customer, addDays(day, 0, 20), customer.debt);
    });

    if (past(9)) {
      if (date === 3) addCost(day, 'LAINNYA', 1500000, 'Sewa toko');
      if (date === 5) addCost(day, 'WIFI', 350000, 'Internet bulanan');
      if (date === 10) addCost(day, 'LISTRIK', between(48, 62) * 10000, 'Tagihan listrik');
      if (date === 12) addCost(day, 'AIR', between(11, 16) * 10000, 'Tagihan air');
      if (date === 8 || date === 22) addCost(day, 'LAINNYA', between(15, 22) * 10000, 'Bensin kurir');
      if (date === 16 && month === REPAIR_MONTH) addCost(day, 'LAINNYA', 2750000, 'Perbaikan atap gudang');
    }
    if (past(16)) {
      data.employee.forEach((employee, i) => {
        if (employee.salaryType === 'HARIAN') {
          // Dibayar tiap Sabtu untuk hari kerja Senin-Sabtu
          if (weekday === 6) paySalary(employee, day, toDay(addDays(day, -5)), { endDate: toDay(day), days: between(4, 6) });
        } else if (date === 25) {
          const extra = i === 0 && SEASON[month] > 1 ? { bonus: 300000, note: 'Bonus target penjualan' }
            : chance(0.15) ? { deduction: 100000, note: 'Tidak masuk 1 hari' } : {};
          paySalary(employee, day, toDay(day).slice(0, 7), extra);
        }
      });
    }
  }
  return { data, income, expense };
}

async function main() {
  if (process.argv[2] !== 'ganti') {
    console.log('Skrip ini MENGHAPUS semua data toko dan menggantinya dengan data dummy.');
    console.log('Kalau yakin, jalankan: node scripts/dummy-lengkap.js ganti');
    return;
  }

  const now = new Date();
  const [{ file }] = await prisma.$queryRawUnsafe('PRAGMA database_list');
  const backup = path.join(path.dirname(file), `cadangan-${toDay(now)}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.db`);
  await prisma.$executeRawUnsafe(`VACUUM INTO '${backup.replace(/'/g, "''")}'`);
  console.log('Cadangan data lama:', backup);

  const { data, income, expense } = buildData(now);
  const tables = Object.keys(data);
  // Semua berhasil bersama, atau data lama tetap utuh
  await prisma.$transaction(async (db) => {
    for (const table of [...tables].reverse()) await db[table].deleteMany();
    await db.finance.deleteMany();
    await db.finance.create({ data: { income, expense } });
    for (const table of tables) {
      for (let i = 0; i < data[table].length; i += 500) await db[table].createMany({ data: data[table].slice(i, i + 500) });
    }
  }, { timeout: 60000 });
  tables.forEach(table => console.log(`${table}: ${data[table].length}`));
}

main()
  .catch(error => { console.error('Gagal:', error.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
