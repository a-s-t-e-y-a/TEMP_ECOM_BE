const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testNewsletter() {
  console.log('🔍 Testing Newsletter Functionality...\n');

  try {
    // 1. Test database connection
    console.log('1. Testing database connection...');
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // 2. Test creating a newsletter subscription
    console.log('\n2. Testing newsletter creation...');
    const testNumber = '+91 8188881661';
    
    try {
      const newsletter = await prisma.newsletter.create({
        data: {
          whatsapp_number: testNumber,
        },
      });
      console.log('✅ Newsletter created successfully:', newsletter);
      
      // 3. Test finding the newsletter
      console.log('\n3. Testing newsletter retrieval...');
      const foundNewsletter = await prisma.newsletter.findUnique({
        where: { whatsapp_number: testNumber },
      });
      console.log('✅ Newsletter found:', foundNewsletter);
      
      // 4. Test duplicate creation (should fail)
      console.log('\n4. Testing duplicate newsletter creation...');
      try {
        await prisma.newsletter.create({
          data: {
            whatsapp_number: testNumber,
          },
        });
        console.log('❌ Should have failed - duplicate created');
      } catch (error) {
        console.log('✅ Correctly failed on duplicate:', error.message);
      }
      
      // 5. Test upsert functionality
      console.log('\n5. Testing upsert functionality...');
      const upsertResult = await prisma.newsletter.upsert({
        where: { whatsapp_number: testNumber },
        update: { updated_at: new Date() },
        create: { whatsapp_number: testNumber },
      });
      console.log('✅ Upsert successful:', upsertResult);
      
      // 6. Clean up test data
      console.log('\n6. Cleaning up test data...');
      await prisma.newsletter.delete({
        where: { whatsapp_number: testNumber },
      });
      console.log('✅ Test data cleaned up');
      
    } catch (error) {
      console.log('❌ Error with newsletter operations:', error.message);
      console.log('Error details:', error);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testNewsletter(); 