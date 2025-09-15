const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function minimalSeed() {
  try {
    console.log('🌱 Seeding minimal data...');
    
    // Check if admin user exists
    const adminExists = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });
    
    if (!adminExists) {
      console.log('Creating admin user...');
      await prisma.user.create({
        data: {
          email: 'admin@akkukachasma.com',
          password: await bcrypt.hash('Admin@123', 10),
          name: 'Admin',
          type: 'admin',
          phone_number: '9999999999',
          agree_t_and_c: true,
        }
      });
      console.log('✅ Admin user created');
    } else {
      console.log('✅ Admin user already exists');
    }

    // Check if demo customer exists
    const customerExists = await prisma.user.findFirst({
      where: { email: 'demo@akkukachasma.com' }
    });
    
    if (!customerExists) {
      console.log('Creating demo customer...');
      await prisma.user.create({
        data: {
          email: 'demo@akkukachasma.com',
          password: await bcrypt.hash('Demo@123', 10),
          name: 'Demo Customer',
          type: 'customer',
          phone_number: '9876543210',
          agree_t_and_c: true,
        }
      });
      console.log('✅ Demo customer created');
    } else {
      console.log('✅ Demo customer already exists');
    }

    console.log('\n🎉 Minimal seeding completed!');
    console.log('\n📋 Login Credentials:');
    console.log('Admin: admin@akkukachasma.com / Admin@123');
    console.log('Customer: demo@akkukachasma.com / Demo@123');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

minimalSeed(); 