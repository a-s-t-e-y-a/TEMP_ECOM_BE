const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const createDemoUser = async () => {
  try {
    // Check if demo user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: 'demo@akkukachasma.com' },
    });

    if (existingUser) {
      console.log('Demo user already exists:', existingUser.email);
      return existingUser;
    }

    // Create demo user
    const demoUser = await prisma.user.create({
      data: {
        email: 'demo@akkukachasma.com',
        name: 'Demo User',
        type: 'customer',
        agree_t_and_c: true,
        credentials: {
          create: {
            password: bcrypt.hashSync('Demo@123', 10),
          },
        },
      },
    });

    console.log('Demo user created successfully:', demoUser.email);
    return demoUser;
  } catch (error) {
    console.error('Error creating demo user:', error);
    throw error;
  }
};

const main = async () => {
  try {
    await createDemoUser();
    console.log('Demo user setup completed');
  } catch (error) {
    console.error('Failed to setup demo user:', error);
  } finally {
    await prisma.$disconnect();
  }
};

main(); 