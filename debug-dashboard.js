const { PrismaClient } = require('@prisma/client');
const dayjs = require('dayjs');

const prisma = new PrismaClient();

async function debugDashboard() {
  try {
    console.log('Debugging Dashboard Stats...\n');

    // Get all orders
    const allOrders = await prisma.order.findMany({
      include: {
        pricing: true,
        payment: true
      }
    });

    console.log(`Total orders in database: ${allOrders.length}`);
    
    allOrders.forEach((order, index) => {
      console.log(`Order ${index + 1}:`);
      console.log(`  ID: ${order.id}`);
      console.log(`  Status: ${order.status}`);
      console.log(`  Created: ${order.created_at}`);
      console.log(`  Payment Status: ${order.payment?.status}`);
      console.log(`  Total: ₹${order.pricing?.total || 0}`);
      console.log('');
    });

    // Test date filtering
    const today = dayjs().startOf('day');
    const thisMonth = dayjs().startOf('month');
    
    console.log(`Today start: ${today.toDate()}`);
    console.log(`This month start: ${thisMonth.toDate()}`);

    const todayOrders = await prisma.order.count({
      where: {
        created_at: {
          gte: today.toDate(),
        },
        deleted_at: null,
      },
    });

    const monthOrders = await prisma.order.count({
      where: {
        created_at: {
          gte: thisMonth.toDate(),
        },
        deleted_at: null,
      },
    });

    console.log(`Orders created today: ${todayOrders}`);
    console.log(`Orders created this month: ${monthOrders}`);

    // Check completed orders
    const completedOrders = await prisma.order.findMany({
      where: {
        deleted_at: null,
        payment: {
          status: 'completed',
        },
      },
      include: {
        pricing: true,
      },
    });

    console.log(`\nCompleted orders: ${completedOrders.length}`);
    completedOrders.forEach((order, index) => {
      console.log(`  Order ${index + 1}: ₹${order.pricing?.total || 0} (${order.created_at})`);
    });

    const totalRevenue = completedOrders.reduce((sum, order) => sum + (order.pricing?.total || 0), 0);
    console.log(`\nTotal revenue from completed orders: ₹${totalRevenue}`);

  } catch (error) {
    console.error('Error debugging dashboard:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugDashboard(); 