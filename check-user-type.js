const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserTypes() {
  try {
    console.log('Checking user types in database...');
    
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
      take: 10, // Show last 10 users
    });
    
    console.log('\nRecent users:');
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email} (${user.name}) - Type: ${user.type || 'null'} - Created: ${user.created_at}`);
    });
    
    // Count users by type
    const customerCount = await prisma.user.count({
      where: { type: 'customer' },
    });
    
    const adminCount = await prisma.user.count({
      where: { type: 'admin' },
    });
    
    const nullTypeCount = await prisma.user.count({
      where: { type: null },
    });
    
    console.log('\nUser type distribution:');
    console.log(`- Customer: ${customerCount}`);
    console.log(`- Admin: ${adminCount}`);
    console.log(`- Null type: ${nullTypeCount}`);
    
    // Check if there are users with null type and update them
    if (nullTypeCount > 0) {
      console.log('\nUpdating users with null type to customer...');
      const updatedUsers = await prisma.user.updateMany({
        where: { type: null },
        data: { type: 'customer' },
      });
      console.log(`Updated ${updatedUsers.count} users to customer type`);
    }
    
  } catch (error) {
    console.error('Error checking user types:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserTypes(); 