const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function simpleSeed() {
  try {
    console.log('🌱 Seeding database with basic data...');
    
    // 1. Create Admin User
    console.log('\n1️⃣ Creating admin user...');
    const existingAdmin = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });
    
    let adminUser;
    if (!existingAdmin) {
      adminUser = await prisma.user.create({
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
      adminUser = existingAdmin;
      console.log('✅ Admin user already exists');
    }

    // 2. Create Demo Customer
    console.log('\n2️⃣ Creating demo customer...');
    const existingCustomer = await prisma.user.findFirst({
      where: { email: 'demo@akkukachasma.com' }
    });
    
    if (!existingCustomer) {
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

    // 3. Create Categories
    console.log('\n3️⃣ Creating categories...');
    const categories = [
      { title: 'Eye Glasses', slug: 'eye-glasses', description: 'Prescription eyeglasses for vision correction' },
      { title: 'Sun Glasses', slug: 'sun-glasses', description: 'Sunglasses for UV protection and style' },
      { title: 'Computer Glasses', slug: 'computer-glasses', description: 'Blue light blocking glasses for digital devices' },
      { title: 'Kids Glasses', slug: 'kids-glasses', description: 'Durable and stylish glasses for children' },
      { title: 'Reading Glasses', slug: 'reading-glasses', description: 'Glasses for reading and close-up work' },
    ];

    for (const categoryData of categories) {
      const existing = await prisma.category.findFirst({
        where: { slug: categoryData.slug }
      });
      
      if (!existing) {
        await prisma.category.create({
          data: {
            ...categoryData,
            seo_title: categoryData.title,
            user_id: adminUser.id,
          }
        });
        console.log(`✅ Category created: ${categoryData.title}`);
      } else {
        console.log(`✅ Category already exists: ${categoryData.title}`);
      }
    }

    // 4. Create Brands
    console.log('\n4️⃣ Creating brands...');
    const brands = [
      { name: 'Ray-Ban', slug: 'ray-ban', description: 'Premium eyewear brand' },
      { name: 'Oakley', slug: 'oakley', description: 'Sports and lifestyle eyewear' },
      { name: 'Gucci', slug: 'gucci', description: 'Luxury fashion eyewear' },
      { name: 'Tom Ford', slug: 'tom-ford', description: 'High-end designer eyewear' },
      { name: 'Prada', slug: 'prada', description: 'Italian luxury eyewear' },
      { name: 'Akku Ka Chasma', slug: 'akku-ka-chasma', description: 'Our own premium brand' },
    ];

    for (const brandData of brands) {
      const existing = await prisma.brand.findFirst({
        where: { slug: brandData.slug }
      });
      
      if (!existing) {
        await prisma.brand.create({
          data: {
            ...brandData,
            is_active: true,
          }
        });
        console.log(`✅ Brand created: ${brandData.name}`);
      } else {
        console.log(`✅ Brand already exists: ${brandData.name}`);
      }
    }

    // 5. Create Shapes
    console.log('\n5️⃣ Creating shapes...');
    const shapes = [
      { name: 'Round', slug: 'round', description: 'Classic round frames' },
      { name: 'Square', slug: 'square', description: 'Modern square frames' },
      { name: 'Rectangle', slug: 'rectangle', description: 'Traditional rectangular frames' },
      { name: 'Oval', slug: 'oval', description: 'Elegant oval frames' },
      { name: 'Cat Eye', slug: 'cat-eye', description: 'Stylish cat eye frames' },
      { name: 'Aviator', slug: 'aviator', description: 'Classic aviator frames' },
    ];

    for (const shapeData of shapes) {
      const existing = await prisma.shape.findFirst({
        where: { slug: shapeData.slug }
      });
      
      if (!existing) {
        await prisma.shape.create({
          data: {
            ...shapeData,
            is_active: true,
          }
        });
        console.log(`✅ Shape created: ${shapeData.name}`);
      } else {
        console.log(`✅ Shape already exists: ${shapeData.name}`);
      }
    }

    // 6. Create Colors
    console.log('\n6️⃣ Creating colors...');
    const colors = [
      { name: 'Black', slug: 'black', hex_code: '#000000' },
      { name: 'Brown', slug: 'brown', hex_code: '#8B4513' },
      { name: 'Gold', slug: 'gold', hex_code: '#FFD700' },
      { name: 'Silver', slug: 'silver', hex_code: '#C0C0C0' },
      { name: 'Blue', slug: 'blue', hex_code: '#0000FF' },
      { name: 'Red', slug: 'red', hex_code: '#FF0000' },
    ];

    for (const colorData of colors) {
      const existing = await prisma.color.findFirst({
        where: { slug: colorData.slug }
      });
      
      if (!existing) {
        await prisma.color.create({
          data: {
            ...colorData,
            is_active: true,
          }
        });
        console.log(`✅ Color created: ${colorData.name}`);
      } else {
        console.log(`✅ Color already exists: ${colorData.name}`);
      }
    }

    // 7. Create Frame Materials
    console.log('\n7️⃣ Creating frame materials...');
    const materials = [
      { name: 'Acetate', slug: 'acetate', description: 'Lightweight and durable acetate frames' },
      { name: 'Metal', slug: 'metal', description: 'Classic metal frames' },
      { name: 'Titanium', slug: 'titanium', description: 'Lightweight and strong titanium frames' },
      { name: 'Plastic', slug: 'plastic', description: 'Affordable plastic frames' },
    ];

    for (const materialData of materials) {
      const existing = await prisma.frameMaterial.findFirst({
        where: { slug: materialData.slug }
      });
      
      if (!existing) {
        await prisma.frameMaterial.create({
          data: {
            ...materialData,
            is_active: true,
          }
        });
        console.log(`✅ Frame material created: ${materialData.name}`);
      } else {
        console.log(`✅ Frame material already exists: ${materialData.name}`);
      }
    }

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('Admin: admin@akkukachasma.com / Admin@123');
    console.log('Customer: demo@akkukachasma.com / Demo@123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

simpleSeed(); 