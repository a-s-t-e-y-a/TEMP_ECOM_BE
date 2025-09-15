const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function createCompleteDemoData() {
  try {
    console.log('🔧 Creating complete demo data for local development...');
    
    // 1. Create Admin User
    console.log('\n1️⃣ Creating admin user...');
    const adminUser = await prisma.user.upsert({
      where: { email: 'admin@akkukachasma.com' },
      update: {},
      create: {
        email: 'admin@akkukachasma.com',
        password: await bcrypt.hash('Admin@123', 10),
        name: 'Admin',
        type: 'admin',
        phone_number: '9999999999',
      }
    });
    console.log('✅ Admin user ready');

    // 2. Create Demo Customer
    console.log('\n2️⃣ Creating demo customer...');
    const demoCustomer = await prisma.user.upsert({
      where: { email: 'demo@akkukachasma.com' },
      update: {},
      create: {
        email: 'demo@akkukachasma.com',
        password: await bcrypt.hash('Demo@123', 10),
        name: 'Demo Customer',
        type: 'customer',
        phone_number: '9876543210',
      }
    });
    console.log('✅ Demo customer ready');

    // 3. Create Categories
    console.log('\n3️⃣ Creating categories...');
    const categories = [
      { title: 'Eye Glasses', slug: 'eye-glasses', description: 'Prescription eyeglasses' },
      { title: 'Sun Glasses', slug: 'sun-glasses', description: 'Sunglasses for UV protection' },
      { title: 'Computer Glasses', slug: 'computer-glasses', description: 'Glasses for computer use' },
      { title: 'Kids Glasses', slug: 'kids-glasses', description: 'Glasses for children' },
    ];

    const createdCategories = [];
    for (const categoryData of categories) {
      const category = await prisma.category.upsert({
        where: { slug: categoryData.slug },
        update: {},
        create: {
          ...categoryData,
          seo_title: categoryData.title,
          user_id: adminUser.id,
        }
      });
      createdCategories.push(category);
      console.log(`✅ Category: ${category.title}`);
    }

    // 4. Create Shapes
    console.log('\n4️⃣ Creating shapes...');
    const shapes = [
      { name: 'Round', slug: 'round' },
      { name: 'Square', slug: 'square' },
      { name: 'Rectangle', slug: 'rectangle' },
      { name: 'Oval', slug: 'oval' },
      { name: 'Cat Eye', slug: 'cat-eye' },
    ];

    const createdShapes = [];
    for (const shapeData of shapes) {
      const shape = await prisma.shape.upsert({
        where: { slug: shapeData.slug },
        update: {},
        create: {
          ...shapeData,
          is_active: true,
        }
      });
      createdShapes.push(shape);
      console.log(`✅ Shape: ${shape.name}`);
    }

    // 5. Create Frame Materials
    console.log('\n5️⃣ Creating frame materials...');
    const materials = [
      { name: 'Plastic', slug: 'plastic' },
      { name: 'Metal', slug: 'metal' },
      { name: 'Titanium', slug: 'titanium' },
      { name: 'Acetate', slug: 'acetate' },
    ];

    const createdMaterials = [];
    for (const materialData of materials) {
      const material = await prisma.frameMaterial.upsert({
        where: { slug: materialData.slug },
        update: {},
        create: {
          ...materialData,
          is_active: true,
        }
      });
      createdMaterials.push(material);
      console.log(`✅ Material: ${material.name}`);
    }

    // 6. Create Colors
    console.log('\n6️⃣ Creating colors...');
    const colors = [
      { name: 'Black', hex_code: '#000000' },
      { name: 'Brown', hex_code: '#8B4513' },
      { name: 'Blue', hex_code: '#0000FF' },
      { name: 'Red', hex_code: '#FF0000' },
      { name: 'Green', hex_code: '#008000' },
    ];

    const createdColors = [];
    for (const colorData of colors) {
      const color = await prisma.color.upsert({
        where: { name: colorData.name },
        update: {},
        create: {
          ...colorData,
          is_active: true,
        }
      });
      createdColors.push(color);
      console.log(`✅ Color: ${color.name}`);
    }

    // 7. Create Products
    console.log('\n7️⃣ Creating products...');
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
        category_slug: 'eye-glasses',
        shape_slug: 'round',
        material_slug: 'plastic',
        color_name: 'Black',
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
        category_slug: 'sun-glasses',
        shape_slug: 'square',
        material_slug: 'metal',
        color_name: 'Brown',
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
        category_slug: 'computer-glasses',
        shape_slug: 'rectangle',
        material_slug: 'titanium',
        color_name: 'Blue',
      },
    ];

    for (const productData of products) {
      const category = createdCategories.find(c => c.slug === productData.category_slug);
      const shape = createdShapes.find(s => s.slug === productData.shape_slug);
      const material = createdMaterials.find(m => m.slug === productData.material_slug);
      const color = createdColors.find(c => c.name === productData.color_name);

      if (category && shape && material && color) {
        const product = await prisma.product.upsert({
          where: { slug: productData.slug },
          update: {},
          create: {
            model_name: productData.model_name,
            model_number: productData.model_number,
            slug: productData.slug,
            description: productData.description,
            seo_title: productData.seo_title,
            listing_price: productData.listing_price,
            price: productData.price,
            discount_percent: productData.discount_percent,
            gender: productData.gender,
            lens_width: productData.lens_width,
            lens_height: productData.lens_height,
            frame_width: productData.frame_width,
            frame_style: productData.frame_style,
            frame_size: productData.frame_size,
            tags: productData.tags,
            category_id: category.id,
            shape_id: shape.id,
            frame_material_id: material.id,
            user_id: adminUser.id,
            power_type_ids: [],
          }
        });

        // Add color to product
        await prisma.productColor.upsert({
          where: { product_id: product.id },
          update: {},
          create: {
            product_id: product.id,
            color_ids: [color.id],
          }
        });

        console.log(`✅ Product: ${product.model_name}`);
      }
    }

    // 8. Create Demo Address
    console.log('\n8️⃣ Creating demo address...');
    const demoAddress = await prisma.address.upsert({
      where: { 
        user_id: demoCustomer.id 
      },
      update: {},
      create: {
        user_id: demoCustomer.id,
        address: '123 Demo Street, Demo City',
        city: 'Mumbai',
        state: 'Maharashtra',
        zip_code: '400001',
        country: 'India',
        is_default: true,
      }
    });
    console.log('✅ Demo address created');

    // 9. Create Demo Order with Delhivery Integration
    console.log('\n9️⃣ Creating demo order with Delhivery...');
    const demoOrder = await prisma.order.upsert({
      where: { id: '68a3b6f7725408f429688e17' },
      update: {},
      create: {
        id: '68a3b6f7725408f429688e17',
        status: 'confirmed',
        user_id: demoCustomer.id,
        address_id: demoAddress.id,
        confirmed_at: new Date(),
        waybill_number: 'DLV' + Date.now() + 'DEMO1',
        tracking_url: 'https://track.delhivery.com/track/DLV' + Date.now() + 'DEMO1',
        delivery_partner: 'Delhivery',
        estimated_delivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      }
    });

    // Create order pricing
    await prisma.orderPricing.upsert({
      where: { order_id: demoOrder.id },
      update: {},
      create: {
        order_id: demoOrder.id,
        subtotal: 999,
        tax: 99.9,
        shipping: 0,
        discount: 0,
        total: 1098.9,
      }
    });

    // Create order payment
    await prisma.orderPayment.upsert({
      where: { order_id: demoOrder.id },
      update: {},
      create: {
        order_id: demoOrder.id,
        method: 'online',
        status: 'completed',
        amount: 1098.9,
        transaction_id: 'TXN' + Date.now(),
      }
    });

    // Create order status history
    await prisma.orderStatusHistory.upsert({
      where: { 
        order_id: demoOrder.id,
        status: 'confirmed'
      },
      update: {},
      create: {
        order_id: demoOrder.id,
        status: 'confirmed',
        timestamp: new Date(),
        notes: 'Order confirmed and waybill generated',
      }
    });

    console.log('✅ Demo order with Delhivery created');

    console.log('\n🎉 COMPLETE DEMO DATA CREATED SUCCESSFULLY!');
    console.log('\n📋 Database now contains:');
    console.log('✅ 2 Users (Admin + Demo Customer)');
    console.log('✅ 4 Categories');
    console.log('✅ 5 Shapes');
    console.log('✅ 4 Frame Materials');
    console.log('✅ 5 Colors');
    console.log('✅ 3 Products');
    console.log('✅ 1 Demo Address');
    console.log('✅ 1 Demo Order with Delhivery Integration');
    
    console.log('\n🔑 Login Credentials:');
    console.log('Admin: admin@akkukachasma.com / Admin@123');
    console.log('Customer: demo@akkukachasma.com / Demo@123');
    
    console.log('\n🧪 Test Instructions:');
    console.log('1. Clear browser cache completely');
    console.log('2. Visit http://localhost:3000');
    console.log('3. Products should now display on homepage');
    console.log('4. Test Delhivery: http://localhost:3000/track-order');
    console.log('5. Use order ID: 68a3b6f7725408f429688e17');
    
  } catch (error) {
    console.error('❌ Error creating demo data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createCompleteDemoData(); 