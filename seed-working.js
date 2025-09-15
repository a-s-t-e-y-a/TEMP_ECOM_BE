const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function seedWorking() {
  try {
    console.log('🌱 Seeding working data...');
    
    // Create admin user
    const adminUser = await prisma.user.upsert({
      where: { email: 'admin@akkukachasma.com' },
      update: {},
      create: {
        email: 'admin@akkukachasma.com',
        name: 'Admin',
        type: 'admin',
        phone_number: '9999999999',
        agree_t_and_c: true,
      }
    });

    // Create admin credentials
    await prisma.credential.upsert({
      where: { user_id: adminUser.id },
      update: {},
      create: {
        password: await bcrypt.hash('Admin@123', 10),
        user_id: adminUser.id,
      }
    });

    // Create demo customer
    const demoCustomer = await prisma.user.upsert({
      where: { email: 'demo@akkukachasma.com' },
      update: {},
      create: {
        email: 'demo@akkukachasma.com',
        name: 'Demo Customer',
        type: 'customer',
        phone_number: '9876543210',
        agree_t_and_c: true,
      }
    });

    // Create demo customer credentials
    await prisma.credential.upsert({
      where: { user_id: demoCustomer.id },
      update: {},
      create: {
        password: await bcrypt.hash('Demo@123', 10),
        user_id: demoCustomer.id,
      }
    });

    console.log('✅ Users created');

    // Create one category (due to unique constraint)
    const category = await prisma.category.upsert({
      where: { slug: 'eye-glasses' },
      update: {},
      create: {
        title: 'Eye Glasses',
        slug: 'eye-glasses',
        description: 'Prescription eyeglasses for vision correction',
        seo_title: 'Eye Glasses',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Category: Eye Glasses');

    // Create one brand (due to unique constraint)
    const brand = await prisma.brand.upsert({
      where: { slug: 'ray-ban' },
      update: {},
      create: {
        title: 'Ray-Ban',
        slug: 'ray-ban',
        description: 'Premium eyewear brand',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Brand: Ray-Ban');

    // Create one shape (due to unique constraint)
    const shape = await prisma.shape.upsert({
      where: { slug: 'round' },
      update: {},
      create: {
        title: 'Round',
        slug: 'round',
        seo_title: 'Round Frames',
        description: 'Classic round frame style',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Shape: Round');

    // Create one frame material (due to unique constraint)
    const material = await prisma.frameMaterial.upsert({
      where: { user_id: adminUser.id },
      update: {},
      create: {
        title: 'Plastic',
        description: 'Lightweight plastic frames',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Material: Plastic');

    // Create one color (due to unique constraint on user_id)
    const color = await prisma.color.upsert({
      where: { user_id: adminUser.id },
      update: {},
      create: {
        color: 'Black',
        name: 'Black',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Color: Black');
    const createdColors = [color];

    // Create one power type (due to unique constraint on user_id)
    const powerType = await prisma.powerType.upsert({
      where: { user_id: adminUser.id },
      update: {},
      create: {
        title: 'Single Vision',
        description: 'Single vision lens type',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Power Type: Single Vision');
    const createdPowerTypes = [powerType];

    // Create one lens feature (due to unique constraint on user_id)
    const lensFeature = await prisma.lensFeature.upsert({
      where: { user_id: adminUser.id },
      update: {},
      create: {
        title: 'Anti-Reflective',
        description: 'Anti-reflective lens feature',
        user_id: adminUser.id,
      }
    });
    console.log('✅ Lens Feature: Anti-Reflective');
    const createdLensFeatures = [lensFeature];

    // Create one lens detail (due to unique constraint on user_id)
    const lensDetail = await prisma.lensDetail.upsert({
      where: { user_id: adminUser.id },
      update: {},
      create: {
        lens_id: 'LENS001',
        title: 'Polycarbonate',
        price: 500.0,
        thickness: 1.59,
        power_range: '-6.00 to +6.00',
        warranty_period: 12,
        blue_light_blocker: true,
        crack_resistant: 0.8,
        hydrophobic: 0.7,
        anti_reflection: true,
        uv_protection: true,
        stock_quantity: 100,
        user_id: adminUser.id,
      }
    });
    console.log('✅ Lens Detail: Polycarbonate');
    const createdLensDetails = [lensDetail];

    // Create products (15 products)
    console.log('\nCreating 15 products...');
    let productCounter = 0;

    for (let i = 1; i <= 15; i++) {
      const productNumber = 1001 + i;
      const color = createdColors[Math.floor(Math.random() * createdColors.length)];
      const powerType = createdPowerTypes[Math.floor(Math.random() * createdPowerTypes.length)];

      const basePrice = 500 + (Math.random() * 2000);
      const listingPrice = basePrice + (Math.random() * 500);
      const price = basePrice;
      const discountPercent = ((listingPrice - price) / listingPrice) * 100;

      try {
        const product = await prisma.product.create({
          data: {
            model_name: `Eye Glasses Product ${i}`,
            model_number: productNumber,
            slug: `eye-glasses-product-${i}`,
            description: `Premium eye glasses - Product ${i}`,
            seo_title: `Eye Glasses Product ${i} - Akku Ka Chasma`,
            listing_price: listingPrice,
            price: price,
            discount_percent: discountPercent,
            gender: 'UNISEX',
            lens_width: 50 + Math.floor(Math.random() * 10),
            lens_height: 35 + Math.floor(Math.random() * 10),
            frame_width: 130 + Math.floor(Math.random() * 20),
            frame_style: ['FULL_FRAME', 'HALF_FRAME', 'RIMLESS'][Math.floor(Math.random() * 3)],
            frame_size: ['MEDIUM'],
            tags: ['eye-glasses', 'round', 'plastic'],
            category_id: category.id,
            shape_id: shape.id,
            frame_material_id: material.id,
            user_id: adminUser.id,
            power_type_ids: [powerType.id],
          }
        });

        await prisma.productColor.create({
          data: {
            product_id: product.id,
            color_ids: [color.id],
          }
        });

        productCounter++;
        console.log(`✅ Product ${productCounter}: ${product.model_name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          // Product already exists, skip
          productCounter++;
        } else {
          throw error;
        }
      }
    }

    // Create demo order
    const demoAddress = await prisma.address.create({
      data: {
        user_id: demoCustomer.id,
        address: '123 Demo Street, Demo City',
        city: 'Mumbai',
        state: 'Maharashtra',
        zip_code: '400001',
        country: 'India',
        label: 'home',
      }
    });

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
        estimated_delivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      }
    });

    await prisma.orderPricing.upsert({
      where: { order_id: demoOrder.id },
      update: {},
      create: {
        order_id: demoOrder.id,
        base_subtotal: 1098.9,
        subtotal: 999,
        discount_on_mrp: 99.9,
        lens_detail_price: 500,
        shipping_price: 0,
        total: 1098.9,
      }
    });

    await prisma.orderPayment.upsert({
      where: { order_id: demoOrder.id },
      update: {},
      create: {
        order_id: demoOrder.id,
        status: 'completed',
        mode: 'online',
        transaction_id: 'TXN' + Date.now(),
        provider: 'razorpay',
        paid_at: new Date(),
      }
    });

    console.log('\n🎉 SEEDING COMPLETED!');
    console.log('\n📊 Database Summary:');
    console.log('✅ 1 Category (Eye Glasses)');
    console.log('✅ 1 Brand (Ray-Ban)');
    console.log('✅ 1 Shape (Round)');
    console.log('✅ 1 Frame Material (Plastic)');
    console.log(`✅ ${createdColors.length} Colors`);
    console.log(`✅ ${createdPowerTypes.length} Power Types`);
    console.log(`✅ ${createdLensFeatures.length} Lens Features`);
    console.log(`✅ ${createdLensDetails.length} Lens Details`);
    console.log(`✅ ${productCounter} Products`);
    console.log('✅ 2 Users (Admin + Demo Customer)');
    console.log('✅ 1 Demo Order with Delhivery Integration');
    
    console.log('\n🔑 Login: admin@akkukachasma.com / Admin@123');
    console.log('🧪 Test: http://localhost:3000/track-order (Order ID: 68a3b6f7725408f429688e17)');
    console.log('\n📝 Note: Due to schema constraints, only one record per user is allowed for categories, brands, shapes, and materials.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedWorking(); 