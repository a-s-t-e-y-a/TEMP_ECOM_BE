const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createSimpleProducts() {
  try {
    console.log('🔧 Creating simple products...');
    
    // Get existing category and admin user
    const category = await prisma.category.findFirst({
      where: { slug: 'eye-glasses' }
    });
    
    const adminUser = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });
    
    if (!category || !adminUser) {
      console.log('❌ Missing category or admin user');
      return;
    }
    
    // Create simple products
    const products = [
      {
        model_name: 'Classic Round Eyeglasses',
        model_number: 1001,
        slug: 'classic-round-eyeglasses',
        description: 'Timeless round frame eyeglasses for everyday use',
        seo_title: 'Classic Round Eyeglasses - Akku Ka Chasma',
        listing_price: 1299,
        price: 999,
        discount_percent: 23.1,
        gender: 'UNISEX',
        lens_width: 50,
        lens_height: 40,
        frame_width: 135,
        frame_style: 'FULL_FRAME',
        frame_size: ['MEDIUM'],
        tags: ['round', 'classic', 'eyeglasses'],
      },
      {
        model_name: 'Modern Square Sunglasses',
        model_number: 1002,
        slug: 'modern-square-sunglasses',
        description: 'Contemporary square frame sunglasses with UV protection',
        seo_title: 'Modern Square Sunglasses - Akku Ka Chasma',
        listing_price: 1999,
        price: 1499,
        discount_percent: 25.0,
        gender: 'UNISEX',
        lens_width: 55,
        lens_height: 45,
        frame_width: 140,
        frame_style: 'FULL_FRAME',
        frame_size: ['MEDIUM'],
        tags: ['square', 'modern', 'sunglasses'],
      },
      {
        model_name: 'Computer Glasses Blue Light',
        model_number: 1003,
        slug: 'computer-glasses-blue-light',
        description: 'Blue light blocking computer glasses for digital eye strain',
        seo_title: 'Computer Glasses Blue Light - Akku Ka Chasma',
        listing_price: 1599,
        price: 1299,
        discount_percent: 18.8,
        gender: 'UNISEX',
        lens_width: 52,
        lens_height: 42,
        frame_width: 138,
        frame_style: 'HALF_FRAME',
        frame_size: ['MEDIUM'],
        tags: ['computer', 'blue-light', 'digital'],
      },
    ];
    
    for (const productData of products) {
      const existing = await prisma.product.findFirst({
        where: { slug: productData.slug }
      });
      
      if (!existing) {
        await prisma.product.create({
          data: {
            ...productData,
            category_id: category.id,
            user_id: adminUser.id,
            power_type_ids: [],
          }
        });
        console.log(`✅ Product created: ${productData.model_name}`);
      } else {
        console.log(`✅ Product already exists: ${productData.model_name}`);
      }
    }
    
    console.log('\n🎉 Products created successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Clear browser cache completely');
    console.log('2. Visit http://localhost:3000');
    console.log('3. Products should now display on the homepage');
    
  } catch (error) {
    console.error('❌ Error creating products:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createSimpleProducts(); 