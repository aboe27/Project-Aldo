const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrate() {
    console.log('Fetching all transactions...');
    const transactions = await prisma.transaction.findMany({
        orderBy: { date: 'asc' }
    });

    console.log(`Found ${transactions.length} transactions. Generating references...`);

    let index = 1;
    for (const trx of transactions) {
        if (!trx.reference) {
            const ref = `INV-${index.toString().padStart(5, '0')}`;
            await prisma.transaction.update({
                where: { id: trx.id },
                data: { reference: ref }
            });
            console.log(`Updated Transaction ${trx.id} -> ${ref}`);
        }
        index++;
    }

    console.log('Migration complete!');
}

migrate()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
