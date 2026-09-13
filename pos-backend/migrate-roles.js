const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrate() {
    console.log('Seeding default roles...');
    
    // Define default roles and their permissions
    const defaultRoles = [
        { name: 'Superadmin', permissions: JSON.stringify(['dashboard', 'pos', 'inventory', 'members', 'top', 'finance', 'users']) },
        { name: 'Kasir', permissions: JSON.stringify(['dashboard', 'pos', 'members']) },
        { name: 'Admin Gudang', permissions: JSON.stringify(['dashboard', 'inventory']) }
    ];

    for (const r of defaultRoles) {
        await prisma.role.upsert({
            where: { name: r.name },
            update: {},
            create: r
        });
    }

    const superadminRole = await prisma.role.findUnique({ where: { name: 'Superadmin' } });

    console.log('Updating existing users to Superadmin (fallback)...');
    
    const users = await prisma.user.findMany();
    for (const user of users) {
        if (!user.roleId) {
            await prisma.user.update({
                where: { id: user.id },
                data: { roleId: superadminRole.id }
            });
            console.log(`Updated User ${user.username} to Superadmin`);
        }
    }

    console.log('Migration complete!');
}

migrate()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
