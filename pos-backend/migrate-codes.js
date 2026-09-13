const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrate() {
    console.log('Fetching all products...');
    const products = await prisma.product.findMany({
        orderBy: { createdAt: 'asc' }
    });

    console.log(`Found ${products.length} products. Generating codes...`);

    let index = 1;
    for (const product of products) {
        if (!product.code) {
            const code = `BRG-${index.toString().padStart(3, '0')}`;
            await prisma.product.update({
                where: { id: product.id },
                data: { code }
            });
            console.log(`Updated ${product.name} -> ${code}`);
        }
        index++;
    }

    console.log('Migration complete!');
}

migrate()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
