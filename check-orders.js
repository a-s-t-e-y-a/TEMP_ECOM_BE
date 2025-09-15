const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkOrders() {
  try {
    console.log('Checking existing orders...');

    // Get all orders with delivery tracking info
    const orders = await prisma.order.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true,
            phone_number: true,
          },
        },
        address: {
          select: {
            address: true,
            city: true,
            state: true,
            zip_code: true,
          },
        },
        pricing: true,
        payment: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    console.log(`Found ${orders.length} orders:`);
    
    orders.forEach((order, index) => {
      console.log(`\n${index + 1}. Order ID: ${order.id}`);
      console.log(`   Status: ${order.status}`);
      console.log(`   Waybill: ${order.waybill_number || 'N/A'}`);
      console.log(`   Delivery Partner: ${order.delivery_partner || 'N/A'}`);
      console.log(`   Customer: ${order.user.name} (${order.user.email})`);
      console.log(`   Address: ${order.address?.address || 'N/A'}`);
      console.log(`   Created: ${order.created_at}`);
      console.log(`   Confirmed: ${order.confirmed_at || 'N/A'}`);
      console.log(`   Picked: ${order.picked_at || 'N/A'}`);
      console.log(`   Estimated Delivery: ${order.estimated_delivery || 'N/A'}`);
    });

    if (orders.length > 0) {
      console.log('\n🧪 Testing Instructions:');
      console.log('1. Start the backend server: npm run start:dev');
      console.log('2. Test order tracking with these IDs:');
      orders.forEach((order, index) => {
        console.log(`   - Order ${index + 1}: ${order.id}`);
      });
      console.log('3. Visit frontend: http://localhost:3001/track-order');
      console.log('4. Enter any of the order IDs above to test tracking');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkOrders(); 