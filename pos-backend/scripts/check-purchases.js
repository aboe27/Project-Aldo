const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const purchases = await prisma.supplierPurchase.findMany({
    include: { items: true }
  });
  console.log(JSON.stringify(purchases, null, 2));
  await prisma.$disconnect();
}
check();
