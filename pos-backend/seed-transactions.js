const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedTransactions() {
    console.log('Fetching products...');
    const products = await prisma.product.findMany({ take: 5 });
    
    if (products.length === 0) {
        console.log('No products found to create transactions.');
        return;
    }

    const now = new Date();
    
    const sampleDates = [
        // Today
        new Date(now.getTime() - 2 * 60 * 60 * 1000), 
        // 3 Days ago (This week/Last week depending on day)
        new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000), 
        // 15 Days ago (This month / Last month)
        new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000), 
        // Last month exactly
        new Date(now.getFullYear(), now.getMonth() - 1, 15),
        // Two months ago
        new Date(now.getFullYear(), now.getMonth() - 2, 10),
        // Last Year
        new Date(now.getFullYear() - 1, 5, 20)
    ];

    console.log('Generating dummy transactions...');

    for (let i = 0; i < sampleDates.length; i++) {
        const date = sampleDates[i];
        
        // Pick 2 random products for this transaction
        const item1 = products[i % products.length];
        const item2 = products[(i + 1) % products.length];
        
        const qty1 = Math.floor(Math.random() * 3) + 1;
        const qty2 = Math.floor(Math.random() * 2) + 1;
        
        const total = (item1.price * qty1) + (item2.price * qty2);
        
        await prisma.transaction.create({
            data: {
                total: total,
                discount: 0,
                method: i % 2 === 0 ? 'CASH' : 'QRIS',
                date: date,
                items: {
                    create: [
                        {
                            productId: item1.id,
                            name: item1.name,
                            qty: qty1,
                            price: item1.price,
                            cost: item1.cost
                        },
                        {
                            productId: item2.id,
                            name: item2.name,
                            qty: qty2,
                            price: item2.price,
                            cost: item2.cost
                        }
                    ]
                }
            }
        });
        
        console.log(`Created transaction for date: ${date.toLocaleString('id-ID')} with total Rp${total}`);
    }

    console.log('Dummy transactions seeded successfully!');
}

seedTransactions()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
