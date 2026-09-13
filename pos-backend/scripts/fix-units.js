const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixUnits() {
  try {
    const result = await prisma.product.updateMany({
      where: {
        unit: 'Pak/Dus'
      },
      data: {
        unit: 'Dus'
      }
    });
    console.log(`Successfully updated ${result.count} products from "Pak/Dus" to "Dus".`);
  } catch (error) {
    console.error('Error updating units:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixUnits();
