// eslint-disable-next-line
const { PrismaClient } = require('@prisma/client');
// eslint-disable-next-line
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const createAdminOnly = async () => {
  try {
    console.log('Checking for existing admin user...');
    
    const existingAdmin = await prisma.user.findUnique({
      where: { email: 'admin@akkukachasma.com' },
    });
    
    if (existingAdmin) {
      console.log('✅ Admin user already exists:', existingAdmin.email);
      console.log('Admin ID:', existingAdmin.id);
      console.log('Admin Type:', existingAdmin.type);
      return existingAdmin;
    }
    
    console.log('Creating admin user...');
    
    const adminUser = await prisma.user.create({
      data: {
        email: 'admin@akkukachasma.com',
        agree_t_and_c: true,
        name: 'Admin',
        type: 'admin',
        credentials: {
          create: {
            password: bcrypt.hashSync('Admin@123', 10),
          },
        },
      },
    });
    
    console.log('✅ Admin user created successfully!');
    console.log('Email:', adminUser.email);
    console.log('Admin ID:', adminUser.id);
    console.log('Admin Type:', adminUser.type);
    console.log('Password: Admin@123');
    
    return adminUser;
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    throw error;
  }
};

const main = async () => {
  try {
    console.log('🚀 Starting admin-only creation script...');
    console.log('This script will ONLY create an admin user if it doesn\'t exist.');
    console.log('It will NOT create any dummy data or modify existing data.\n');
    
    await createAdminOnly();
    
    console.log('\n✅ Script completed successfully!');
    console.log('You can now login to admin panel with:');
    console.log('Email: admin@akkukachasma.com');
    console.log('Password: Admin@123');
    
  } catch (error) {
    console.error('\n❌ Script failed:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

main(); 