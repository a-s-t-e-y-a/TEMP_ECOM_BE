const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addMoreData() {
  try {
    console.log('🌱 Adding more essential data...');
    
    // Get admin user
    const adminUser = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });

    if (!adminUser) {
      console.log('❌ Admin user not found. Run minimal-seed.js first.');
      return;
    }

    // Add more categories
    const categories = [
      { title: 'Sun Glasses', slug: 'sun-glasses', description: 'Sunglasses for UV protection and style' },
      { title: 'Computer Glasses', slug: 'computer-glasses', description: 'Blue light blocking glasses for digital devices' },
      { title: 'Kids Glasses', slug: 'kids-glasses', description: 'Durable and stylish glasses for children' },
      { title: 'Reading Glasses', slug: 'reading-glasses', description: 'Glasses for reading and close-up work' },
    ];

    for (const cat of categories) {
      const existing = await prisma.category.findFirst({
        where: { slug: cat.slug }
      });
      
      if (!existing) {
        try {
          await prisma.category.create({
            data: {
              title: cat.title,
              slug: cat.slug,
              description: cat.description,
              seo_title: cat.title,
              user_id: adminUser.id,
            }
          });
          console.log(`✅ Category added: ${cat.title}`);
        } catch (error) {
          console.log(`⚠️  Could not add category ${cat.title}: ${error.message}`);
        }
      } else {
        console.log(`✅ Category already exists: ${cat.title}`);
      }
    }

    // Add brands
    const brands = [
      { name: 'Ray-Ban', slug: 'ray-ban', description: 'Premium eyewear brand' },
      { name: 'Oakley', slug: 'oakley', description: 'Sports and lifestyle eyewear' },
      { name: 'Gucci', slug: 'gucci', description: 'Luxury fashion eyewear' },
      { name: 'Tom Ford', slug: 'tom-ford', description: 'High-end designer eyewear' },
      { name: 'Prada', slug: 'prada', description: 'Italian luxury eyewear' },
      { name: 'Akku Ka Chasma', slug: 'akku-ka-chasma', description: 'Our own premium brand' },
    ];

    for (const brand of brands) {
      const existing = await prisma.brand.findFirst({
        where: { slug: brand.slug }
      });
      
      if (!existing) {
        try {
          await prisma.brand.create({
            data: {
              name: brand.name,
              slug: brand.slug,
              description: brand.description,
              is_active: true,
            }
          });
          console.log(`✅ Brand added: ${brand.name}`);
        } catch (error) {
          console.log(`⚠️  Could not add brand ${brand.name}: ${error.message}`);
        }
      } else {
        console.log(`✅ Brand already exists: ${brand.name}`);
      }
    }

    // Add shapes
    const shapes = [
      { name: 'Round', slug: 'round', description: 'Classic round frames' },
      { name: 'Square', slug: 'square', description: 'Modern square frames' },
      { name: 'Rectangle', slug: 'rectangle', description: 'Traditional rectangular frames' },
      { name: 'Oval', slug: 'oval', description: 'Elegant oval frames' },
      { name: 'Cat Eye', slug: 'cat-eye', description: 'Stylish cat eye frames' },
      { name: 'Aviator', slug: 'aviator', description: 'Classic aviator frames' },
    ];

    for (const shape of shapes) {
      const existing = await prisma.shape.findFirst({
        where: { slug: shape.slug }
      });
      
      if (!existing) {
        try {
          await prisma.shape.create({
            data: {
              name: shape.name,
              slug: shape.slug,
              description: shape.description,
              is_active: true,
            }
          });
          console.log(`✅ Shape added: ${shape.name}`);
        } catch (error) {
          console.log(`⚠️  Could not add shape ${shape.name}: ${error.message}`);
        }
      } else {
        console.log(`✅ Shape already exists: ${shape.name}`);
      }
    }

    // Add colors
    const colors = [
      { name: 'Black', slug: 'black', hex_code: '#000000' },
      { name: 'Brown', slug: 'brown', hex_code: '#8B4513' },
      { name: 'Gold', slug: 'gold', hex_code: '#FFD700' },
      { name: 'Silver', slug: 'silver', hex_code: '#C0C0C0' },
      { name: 'Blue', slug: 'blue', hex_code: '#0000FF' },
      { name: 'Red', slug: 'red', hex_code: '#FF0000' },
    ];

    for (const color of colors) {
      const existing = await prisma.color.findFirst({
        where: { slug: color.slug }
      });
      
      if (!existing) {
        try {
          await prisma.color.create({
            data: {
              name: color.name,
              slug: color.slug,
              hex_code: color.hex_code,
              is_active: true,
            }
          });
          console.log(`✅ Color added: ${color.name}`);
        } catch (error) {
          console.log(`⚠️  Could not add color ${color.name}: ${error.message}`);
        }
      } else {
        console.log(`✅ Color already exists: ${color.name}`);
      }
    }

    console.log('\n🎉 Data addition completed!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

addMoreData(); 