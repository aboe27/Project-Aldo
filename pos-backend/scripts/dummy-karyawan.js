// Data contoh karyawan & gaji.
//   Tambah: node scripts/dummy-karyawan.js
//   Hapus : node scripts/dummy-karyawan.js hapus
// Semua nama berakhiran "(Contoh)", dan hanya data itu yang dihapus.
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const MARK = '(Contoh)';
const EMPLOYEES = [
  { name: 'Budi Santoso', position: 'Kepala Toko', phone: '080000000001', baseSalary: 3500000, joinDate: '2024-02-01' },
  { name: 'Siti Rahma', position: 'Kasir', phone: '080000000002', baseSalary: 2500000, joinDate: '2024-06-10' },
  { name: 'Andi Pratama', position: 'Staf Gudang', phone: '080000000003', baseSalary: 2300000, joinDate: '2025-01-15' },
  { name: 'Dewi Lestari', position: 'Admin', phone: '080000000004', baseSalary: 2700000, joinDate: '2025-03-03' },
  { name: 'Rudi Hartono', position: 'Kurir', phone: '080000000005', baseSalary: 2200000, joinDate: '2025-08-20' },
  { name: 'Joko Susilo', position: 'Bongkar Muat', phone: '080000000006', salaryType: 'HARIAN', baseSalary: 100000, joinDate: '2025-10-01' }
];
// Bulan lalu semua sudah digaji; bulan ini baru dua orang, sisanya untuk dicoba
const LAST_MONTH = [
  { bonus: 300000 },
  { bonus: 150000 },
  { deduction: 100000, note: 'Tidak masuk 1 hari' },
  {},
  { bonus: 200000, deduction: 50000, note: 'Bonus kirim, potong terlambat' }
];
const THIS_MONTH = [{ bonus: 500000, note: 'Bonus akhir bulan' }, {}];

const toPeriod = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

async function changeExpense(db, amount) {
  const finance = await db.finance.findFirst() || await db.finance.create({ data: {} });
  await db.finance.update({ where: { id: finance.id }, data: { expense: { increment: amount } } });
}

async function add() {
  // Karyawan contoh yang sudah ada tidak dibuat ulang
  const existing = (await prisma.employee.findMany({ where: { name: { endsWith: MARK } } })).map(e => e.name);
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 16); // hari terakhir bulan lalu

  await prisma.$transaction(async (db) => {
    let total = 0;
    let created = 0;
    for (const [i, data] of EMPLOYEES.entries()) {
      const name = `${data.name} ${MARK}`;
      if (existing.includes(name)) continue;
      const employee = await db.employee.create({ data: { ...data, name } });
      created += 1;

      if (employee.salaryType === 'HARIAN') {
        // Enam hari kerja yang berakhir kemarin
        const day = offset => {
          const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
          return `${toPeriod(d)}-${String(d.getDate()).padStart(2, '0')}`;
        };
        const pay = employee.baseSalary * 6;
        await db.salaryPayment.create({
          data: { employeeId: employee.id, period: day(-6), endDate: day(-1), days: 6, baseSalary: employee.baseSalary, total: pay, date: now }
        });
        total += pay;
        continue;
      }

      for (const [extra, date] of [[LAST_MONTH[i], lastMonth], [THIS_MONTH[i], now]]) {
        if (!extra) continue;
        const { bonus = 0, deduction = 0, note = '' } = extra;
        const pay = employee.baseSalary + bonus - deduction;
        await db.salaryPayment.create({
          data: { employeeId: employee.id, period: toPeriod(date), baseSalary: employee.baseSalary, bonus, deduction, total: pay, note, date }
        });
        total += pay;
      }
    }
    if (total) await changeExpense(db, total);
    console.log(`Dibuat: ${created} karyawan contoh, gaji dibayar Rp ${total.toLocaleString('id-ID')}`);
  });
}

async function remove() {
  await prisma.$transaction(async (db) => {
    const employees = await db.employee.findMany({ where: { name: { endsWith: MARK } }, include: { salaries: true } });
    const total = employees.flatMap(e => e.salaries).reduce((sum, s) => sum + s.total, 0);
    const ids = employees.map(e => e.id);
    await db.salaryPayment.deleteMany({ where: { employeeId: { in: ids } } });
    await db.employee.deleteMany({ where: { id: { in: ids } } });
    if (total) await changeExpense(db, -total);
    console.log(`Dihapus: ${ids.length} karyawan contoh, gaji Rp ${total.toLocaleString('id-ID')}`);
  });
}

(process.argv[2] === 'hapus' ? remove() : add())
  .catch(error => { console.error('Gagal:', error.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
