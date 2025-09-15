const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestAddresses() {
  try {
    // Find admin user
    const adminUser = await prisma.user.findFirst({ 
      where: { type: 'admin' } 
    });

    if (!adminUser) {
      console.log('❌ No admin user found');
      return;
    }

    console.log('✅ Found admin user:', adminUser.email);

    // Create test addresses
    const addresses = [
      {
        label: 'home',
        address: '123 Main Street, Apartment 4B',
        city: 'Mumbai',
        state: 'Maharashtra',
        zip_code: '400001',
        country: 'India',
        notes: 'Near Central Station',
        user_id: adminUser.id
      },
      {
        label: 'work',
        address: '456 Business Park, Floor 8',
        city: 'Delhi',
        state: 'Delhi',
        zip_code: '110001',
        country: 'India',
        notes: 'Office address',
        user_id: adminUser.id
      },
      {
        label: 'other',
        address: '789 Residential Complex, Block C',
        city: 'Bangalore',
        state: 'Karnataka',
        zip_code: '560001',
        country: 'India',
        notes: 'Weekend address',
        user_id: adminUser.id
      }
    ];

    for (const addressData of addresses) {
      const address = await prisma.address.create({
        data: addressData
      });
      console.log(`✅ Created address: ${address.id} - ${address.label}`);
    }

    // Update some orders to have addresses
    const orders = await prisma.order.findMany({
      where: { address_id: null },
      take: 5
    });

    const createdAddresses = await prisma.address.findMany({
      where: { user_id: adminUser.id }
    });

    for (let i = 0; i < orders.length && i < createdAddresses.length; i++) {
      const order = orders[i];
      const address = createdAddresses[i];
      
      await prisma.order.update({
        where: { id: order.id },
        data: { address_id: address.id }
      });
      
      console.log(`✅ Updated order ${order.id} with address ${address.id}`);
    }

    console.log('✅ Test addresses created and assigned to orders');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestAddresses(); 