const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createMoreCustomers() {
  try {
    console.log('🔧 Creating additional customer accounts...\n');

    const customers = [
      {
        name: 'John Doe',
        email: 'john@test.com',
        phone_number: '+91 9876543211',
        password: 'john123'
      },
      {
        name: 'Jane Smith',
        email: 'jane@test.com',
        phone_number: '+91 9876543212',
        password: 'jane123'
      },
      {
        name: 'Mike Johnson',
        email: 'mike@test.com',
        phone_number: '+91 9876543213',
        password: 'mike123'
      }
    ];

    for (const customerData of customers) {
      // Check if customer already exists
      const existingCustomer = await prisma.user.findFirst({
        where: {
          email: customerData.email
        }
      });

      if (existingCustomer) {
        console.log(`✅ Customer already exists: ${customerData.email}`);
        continue;
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(customerData.password, 10);

      // Create customer user
      const customer = await prisma.user.create({
        data: {
          name: customerData.name,
          email: customerData.email,
          phone_number: customerData.phone_number,
          agree_t_and_c: true,
          type: 'customer',
          credentials: {
            create: {
              password: hashedPassword
            }
          }
        }
      });

      console.log(`✅ Created customer: ${customer.name} (${customer.email})`);
    }

    console.log('\n📋 All Customer Accounts:');
    const allCustomers = await prisma.user.findMany({
      where: {
        type: 'customer'
      },
      select: {
        name: true,
        email: true,
        phone_number: true
      }
    });

    allCustomers.forEach((customer, index) => {
      console.log(`${index + 1}. ${customer.name} - ${customer.email} - ${customer.phone_number}`);
    });

    console.log('\n🔑 Login Credentials Summary:');
    console.log('1. customer@test.com / customer123');
    console.log('2. john@test.com / john123');
    console.log('3. jane@test.com / jane123');
    console.log('4. mike@test.com / mike123');

  } catch (error) {
    console.error('❌ Error creating customers:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createMoreCustomers(); 