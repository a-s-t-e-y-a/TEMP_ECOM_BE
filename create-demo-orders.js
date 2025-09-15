const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createDemoOrders() {
  try {
    console.log('Creating demo orders for Delhivery integration testing...');

    // Get existing user and address
    const users = await prisma.user.findMany({ take: 1 });
    const addresses = await prisma.address.findMany({ take: 1 });

    if (users.length === 0 || addresses.length === 0) {
      console.log('❌ No users or addresses found. Please create some data first.');
      return;
    }

    const existingUser = users[0];
    const existingAddress = addresses[0];

    console.log('✅ Using existing user:', existingUser.email);
    console.log('✅ Using existing address:', existingAddress.address);

    // Create demo order 1 (confirmed status)
    const demoOrder1 = await prisma.order.create({
      data: {
        status: 'confirmed',
        user_id: existingUser.id,
        address_id: existingAddress.id,
        confirmed_at: new Date(),
        waybill_number: 'DLV' + Date.now() + 'DEMO1',
        tracking_url: 'https://track.delhivery.com/api/v1/packages/json/?waybill=DLV' + Date.now() + 'DEMO1&ref_ids=demo-order-1',
        delivery_partner: 'Delhivery',
        estimated_delivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      },
    });

    // Create demo order 2 (picked status)
    const demoOrder2 = await prisma.order.create({
      data: {
        status: 'picked',
        user_id: existingUser.id,
        address_id: existingAddress.id,
        confirmed_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        picked_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        waybill_number: 'DLV' + (Date.now() + 1000) + 'DEMO2',
        tracking_url: 'https://track.delhivery.com/api/v1/packages/json/?waybill=DLV' + (Date.now() + 1000) + 'DEMO2&ref_ids=demo-order-2',
        delivery_partner: 'Delhivery',
        estimated_delivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      },
    });

    // Create order pricing for order 1
    await prisma.orderPricing.create({
      data: {
        order_id: demoOrder1.id,
        base_subtotal: 1500,
        subtotal: 1500,
        discount_on_mrp: 0,
        lens_detail_price: 0,
        shipping_price: 0,
        total: 1500,
      },
    });

    // Create order pricing for order 2
    await prisma.orderPricing.create({
      data: {
        order_id: demoOrder2.id,
        base_subtotal: 2000,
        subtotal: 2000,
        discount_on_mrp: 0,
        lens_detail_price: 0,
        shipping_price: 0,
        total: 2000,
      },
    });

    // Create order payment for order 1
    await prisma.orderPayment.create({
      data: {
        order_id: demoOrder1.id,
        status: 'completed',
        mode: 'online',
        transaction_id: 'DEMO_TXN_1_' + Date.now(),
        provider: 'razorpay',
        paid_at: new Date(),
      },
    });

    // Create order payment for order 2
    await prisma.orderPayment.create({
      data: {
        order_id: demoOrder2.id,
        status: 'completed',
        mode: 'online',
        transaction_id: 'DEMO_TXN_2_' + Date.now(),
        provider: 'razorpay',
        paid_at: new Date(),
      },
    });

    // Create status history for order 1
    await prisma.orderStatusHistory.create({
      data: {
        order_id: demoOrder1.id,
        status: 'confirmed',
        remark: 'Demo order confirmed for testing',
        changed_by_id: existingUser.id,
      },
    });

    // Create status history for order 2
    await prisma.orderStatusHistory.create({
      data: {
        order_id: demoOrder2.id,
        status: 'confirmed',
        remark: 'Demo order confirmed for testing',
        changed_by_id: existingUser.id,
      },
    });

    await prisma.orderStatusHistory.create({
      data: {
        order_id: demoOrder2.id,
        status: 'picked',
        remark: 'Demo order picked for delivery',
        changed_by_id: existingUser.id,
      },
    });

    console.log('\n🎉 Demo orders created successfully!');
    console.log('\n📋 Test Data Summary:');
    console.log('User Email:', existingUser.email);
    console.log('Order 1 ID:', demoOrder1.id);
    console.log('Order 1 Waybill:', demoOrder1.waybill_number);
    console.log('Order 2 ID:', demoOrder2.id);
    console.log('Order 2 Waybill:', demoOrder2.waybill_number);

    console.log('\n🧪 Testing Instructions:');
    console.log('1. Start the backend server: npm run start:dev');
    console.log('2. Test order tracking: GET /api/orders/track/' + demoOrder1.id);
    console.log('3. Test order tracking: GET /api/orders/track/' + demoOrder2.id);
    console.log('4. Visit frontend: http://localhost:3001/track-order');
    console.log('5. Enter order ID:', demoOrder1.id, 'or', demoOrder2.id);

  } catch (error) {
    console.error('❌ Error creating demo orders:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createDemoOrders(); 