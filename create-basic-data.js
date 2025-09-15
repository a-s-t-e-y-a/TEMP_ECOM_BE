const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createBasicData() {
  try {
    console.log('🔧 Creating basic data for frontend...');
    
    // Create admin user if not exists
    const existingAdmin = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });
    
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('Admin@123', 10);
      await prisma.user.create({
        data: {
          email: 'admin@akkukachasma.com',
          password: hashedPassword,
          name: 'Admin',
          type: 'admin',
          phone_number: '9999999999',
        }
      });
      console.log('✅ Admin user created');
    } else {
      console.log('✅ Admin user already exists');
    }

    // Create demo customer if not exists
    const existingCustomer = await prisma.user.findFirst({
      where: { email: 'demo@akkukachasma.com' }
    });
    
    if (!existingCustomer) {
      const hashedPassword = await bcrypt.hash('Demo@123', 10);
      await prisma.user.create({
        data: {
          email: 'demo@akkukachasma.com',
          password: hashedPassword,
          name: 'Demo Customer',
          type: 'customer',
          phone_number: '9876543210',
        }
      });
      console.log('✅ Demo customer created');
    } else {
      console.log('✅ Demo customer already exists');
    }

    // Create basic categories
    const categories = [
      { name: 'Eye Glasses', slug: 'eye-glasses', description: 'Prescription eyeglasses' },
      { name: 'Sun Glasses', slug: 'sun-glasses', description: 'Sunglasses for UV protection' },
      { name: 'Computer Glasses', slug: 'computer-glasses', description: 'Glasses for computer use' },
      { name: 'Kids Glasses', slug: 'kids-glasses', description: 'Glasses for children' },
    ];

    for (const category of categories) {
      const existing = await prisma.category.findFirst({
        where: { slug: category.slug }
      });
      
      if (!existing) {
        const adminUser = await prisma.user.findFirst({
          where: { email: 'admin@akkukachasma.com' }
        });
        
        await prisma.category.create({
          data: {
            title: category.name,
            slug: category.slug,
            description: category.description,
            seo_title: category.name,
            user_id: adminUser.id,
          }
        });
        console.log(`✅ Category created: ${category.name}`);
      } else {
        console.log(`✅ Category already exists: ${category.name}`);
      }
    }

    // Create basic shapes
    const shapes = [
      { name: 'Round', slug: 'round' },
      { name: 'Square', slug: 'square' },
      { name: 'Rectangle', slug: 'rectangle' },
      { name: 'Oval', slug: 'oval' },
      { name: 'Cat Eye', slug: 'cat-eye' },
    ];

    for (const shape of shapes) {
      const existing = await prisma.shape.findFirst({
        where: { slug: shape.slug }
      });
      
      if (!existing) {
        await prisma.shape.create({
          data: {
            name: shape.name,
            slug: shape.slug,
            is_active: true,
          }
        });
        console.log(`✅ Shape created: ${shape.name}`);
      } else {
        console.log(`✅ Shape already exists: ${shape.name}`);
      }
    }

    // Create basic frame materials
    const materials = [
      { name: 'Plastic', slug: 'plastic' },
      { name: 'Metal', slug: 'metal' },
      { name: 'Titanium', slug: 'titanium' },
      { name: 'Acetate', slug: 'acetate' },
    ];

    for (const material of materials) {
      const existing = await prisma.frameMaterial.findFirst({
        where: { slug: material.slug }
      });
      
      if (!existing) {
        await prisma.frameMaterial.create({
          data: {
            name: material.name,
            slug: material.slug,
            is_active: true,
          }
        });
        console.log(`✅ Frame material created: ${material.name}`);
      } else {
        console.log(`✅ Frame material already exists: ${material.name}`);
      }
    }

    // Create basic colors
    const colors = [
      { name: 'Black', hex_code: '#000000' },
      { name: 'Brown', hex_code: '#8B4513' },
      { name: 'Blue', hex_code: '#0000FF' },
      { name: 'Red', hex_code: '#FF0000' },
      { name: 'Green', hex_code: '#008000' },
    ];

    for (const color of colors) {
      const existing = await prisma.color.findFirst({
        where: { name: color.name }
      });
      
      if (!existing) {
        await prisma.color.create({
          data: {
            name: color.name,
            hex_code: color.hex_code,
            is_active: true,
          }
        });
        console.log(`✅ Color created: ${color.name}`);
      } else {
        console.log(`✅ Color already exists: ${color.name}`);
      }
    }

    // Create demo products
    const products = [
      {
        name: 'Classic Round Eyeglasses',
        description: 'Timeless round frame eyeglasses',
        price: 999,
        category_slug: 'eye-glasses',
        shape_slug: 'round',
        material_slug: 'plastic',
        color_name: 'Black',
      },
      {
        name: 'Modern Square Sunglasses',
        description: 'Contemporary square frame sunglasses',
        price: 1499,
        category_slug: 'sun-glasses',
        shape_slug: 'square',
        material_slug: 'metal',
        color_name: 'Brown',
      },
      {
        name: 'Computer Glasses Blue Light',
        description: 'Blue light blocking computer glasses',
        price: 1299,
        category_slug: 'computer-glasses',
        shape_slug: 'rectangle',
        material_slug: 'titanium',
        color_name: 'Blue',
      },
    ];

    for (const product of products) {
      const existing = await prisma.product.findFirst({
        where: { name: product.name }
      });
      
      if (!existing) {
        const category = await prisma.category.findFirst({
          where: { slug: product.category_slug }
        });
        
        const shape = await prisma.shape.findFirst({
          where: { slug: product.shape_slug }
        });
        
        const material = await prisma.frameMaterial.findFirst({
          where: { slug: product.material_slug }
        });
        
        const color = await prisma.color.findFirst({
          where: { name: product.color_name }
        });

        if (category && shape && material && color) {
          const createdProduct = await prisma.product.create({
            data: {
              name: product.name,
              description: product.description,
              price: product.price,
              category_id: category.id,
              shape_id: shape.id,
              frame_material_id: material.id,
              is_active: true,
            }
          });

          // Add color to product
          await prisma.productColor.create({
            data: {
              product_id: createdProduct.id,
              color_id: color.id,
            }
          });

          console.log(`✅ Product created: ${product.name}`);
        }
      } else {
        console.log(`✅ Product already exists: ${product.name}`);
      }
    }

    console.log('\n🎉 Basic data created successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Clear browser cache completely');
    console.log('2. Visit http://localhost:3000');
    console.log('3. Login with admin@akkukachasma.com / Admin@123');
    console.log('4. Products should now display');
    
  } catch (error) {
    console.error('❌ Error creating basic data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createBasicData(); 