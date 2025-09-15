const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixUserTypes() {
  try {
    console.log('Fixing user types in database...');
    
    // First, let's see what types exist in the database
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        type: true,
        created_at: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
    
    console.log('\nAll users and their types:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.name}) - Type: ${user.type || 'null'} - Created: ${user.created_at}`);
    });
    
    // Update any invalid types to 'customer'
    console.log('\nUpdating invalid user types...');
    
    // Update null types to customer
    const nullTypeUpdate = await prisma.user.updateMany({
      where: { type: null },
      data: { type: 'customer' },
    });
    console.log(`Updated ${nullTypeUpdate.count} users with null type to customer`);
    
    // Update any other invalid types to customer
    // We'll need to use raw SQL for this since Prisma doesn't allow invalid enum values
    const result = await prisma.$executeRaw`
      UPDATE "User" 
      SET type = 'customer' 
      WHERE type NOT IN ('customer', 'admin') OR type IS NULL
    `;
    console.log(`Updated users with invalid types to customer`);
    
    // Verify the fix
    const updatedUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        type: true,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
    
    console.log('\nUsers after fix:');
    updatedUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.name}) - Type: ${user.type || 'null'}`);
    });
    
    // Count by type
    const customerCount = await prisma.user.count({
      where: { type: 'customer' },
    });
    
    const adminCount = await prisma.user.count({
      where: { type: 'admin' },
    });
    
    const nullTypeCount = await prisma.user.count({
      where: { type: null },
    });
    
    console.log('\nFinal user type distribution:');
    console.log(`- Customer: ${customerCount}`);
    console.log(`- Admin: ${adminCount}`);
    console.log(`- Null type: ${nullTypeCount}`);
    
  } catch (error) {
    console.error('Error fixing user types:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixUserTypes(); 