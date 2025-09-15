const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function seedAllModules() {
  try {
    console.log('🌱 Seeding all modules with comprehensive data...');
    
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
      { title: 'Eye Glasses', slug: 'eye-glasses', description: 'Prescription eyeglasses for vision correction' },
      { title: 'Sun Glasses', slug: 'sun-glasses', description: 'Sunglasses for UV protection and style' },
      { title: 'Computer Glasses', slug: 'computer-glasses', description: 'Blue light blocking glasses for digital devices' },
      { title: 'Kids Glasses', slug: 'kids-glasses', description: 'Durable and stylish glasses for children' },
      { title: 'Reading Glasses', slug: 'reading-glasses', description: 'Glasses for reading and close-up work' },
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

    // 4. Create Brands
    console.log('\n4️⃣ Creating brands...');
    const brands = [
      { name: 'Ray-Ban', slug: 'ray-ban', description: 'Premium eyewear brand' },
      { name: 'Oakley', slug: 'oakley', description: 'Sports and lifestyle eyewear' },
      { name: 'Gucci', slug: 'gucci', description: 'Luxury fashion eyewear' },
      { name: 'Tom Ford', slug: 'tom-ford', description: 'High-end designer eyewear' },
      { name: 'Prada', slug: 'prada', description: 'Italian luxury eyewear' },
      { name: 'Versace', slug: 'versace', description: 'Fashion-forward eyewear' },
      { name: 'Dolce & Gabbana', slug: 'dolce-gabbana', description: 'Italian luxury brand' },
      { name: 'Bvlgari', slug: 'bvlgari', description: 'Luxury Italian brand' },
      { name: 'Cartier', slug: 'cartier', description: 'Premium French brand' },
      { name: 'Akku Ka Chasma', slug: 'akku-ka-chasma', description: 'Our own premium brand' },
    ];

    const createdBrands = [];
    for (const brandData of brands) {
      const brand = await prisma.brand.upsert({
        where: { slug: brandData.slug },
        update: {},
        create: {
          ...brandData,
          is_active: true,
        }
      });
      createdBrands.push(brand);
      console.log(`✅ Brand: ${brand.name}`);
    }

    // 5. Create Shapes
    console.log('\n5️⃣ Creating shapes...');
    const shapes = [
      { name: 'Round', slug: 'round', description: 'Classic round frames' },
      { name: 'Square', slug: 'square', description: 'Modern square frames' },
      { name: 'Rectangle', slug: 'rectangle', description: 'Traditional rectangular frames' },
      { name: 'Oval', slug: 'oval', description: 'Elegant oval frames' },
      { name: 'Cat Eye', slug: 'cat-eye', description: 'Fashionable cat-eye frames' },
      { name: 'Wayfarer', slug: 'wayfarer', description: 'Classic wayfarer style' },
      { name: 'Aviator', slug: 'aviator', description: 'Pilot-style aviator frames' },
      { name: 'Geometric', slug: 'geometric', description: 'Modern geometric shapes' },
      { name: 'Butterfly', slug: 'butterfly', description: 'Butterfly wing inspired frames' },
      { name: 'Half Frame', slug: 'half-frame', description: 'Minimalist half-frame design' },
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

    // 6. Create Frame Materials
    console.log('\n6️⃣ Creating frame materials...');
    const materials = [
      { name: 'Plastic', slug: 'plastic', description: 'Lightweight plastic frames' },
      { name: 'Metal', slug: 'metal', description: 'Durable metal frames' },
      { name: 'Titanium', slug: 'titanium', description: 'Premium titanium frames' },
      { name: 'Acetate', slug: 'acetate', description: 'High-quality acetate frames' },
      { name: 'Carbon Fiber', slug: 'carbon-fiber', description: 'Ultra-lightweight carbon fiber' },
      { name: 'Stainless Steel', slug: 'stainless-steel', description: 'Corrosion-resistant steel' },
      { name: 'Gold Plated', slug: 'gold-plated', description: 'Luxury gold-plated frames' },
      { name: 'Silver Plated', slug: 'silver-plated', description: 'Elegant silver-plated frames' },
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

    // 7. Create Colors
    console.log('\n7️⃣ Creating colors...');
    const colors = [
      { name: 'Black', hex_code: '#000000', description: 'Classic black' },
      { name: 'Brown', hex_code: '#8B4513', description: 'Warm brown' },
      { name: 'Blue', hex_code: '#0000FF', description: 'Navy blue' },
      { name: 'Red', hex_code: '#FF0000', description: 'Bold red' },
      { name: 'Green', hex_code: '#008000', description: 'Forest green' },
      { name: 'Purple', hex_code: '#800080', description: 'Royal purple' },
      { name: 'Pink', hex_code: '#FFC0CB', description: 'Soft pink' },
      { name: 'Gold', hex_code: '#FFD700', description: 'Luxury gold' },
      { name: 'Silver', hex_code: '#C0C0C0', description: 'Elegant silver' },
      { name: 'Tortoise', hex_code: '#8B4513', description: 'Classic tortoise shell' },
      { name: 'Clear', hex_code: '#FFFFFF', description: 'Transparent clear' },
      { name: 'Gradient', hex_code: '#FF6B6B', description: 'Multi-color gradient' },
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

    // 8. Create Power Types
    console.log('\n8️⃣ Creating power types...');
    const powerTypes = [
      { name: 'Single Vision', slug: 'single-vision', description: 'Single vision lenses' },
      { name: 'Bifocal', slug: 'bifocal', description: 'Bifocal lenses' },
      { name: 'Progressive', slug: 'progressive', description: 'Progressive lenses' },
      { name: 'Computer', slug: 'computer', description: 'Computer-specific lenses' },
      { name: 'Reading', slug: 'reading', description: 'Reading glasses' },
      { name: 'Distance', slug: 'distance', description: 'Distance vision lenses' },
      { name: 'Blue Light', slug: 'blue-light', description: 'Blue light blocking' },
      { name: 'Photochromic', slug: 'photochromic', description: 'Light-sensitive lenses' },
    ];

    const createdPowerTypes = [];
    for (const powerTypeData of powerTypes) {
      const powerType = await prisma.powerType.upsert({
        where: { slug: powerTypeData.slug },
        update: {},
        create: {
          ...powerTypeData,
          is_active: true,
        }
      });
      createdPowerTypes.push(powerType);
      console.log(`✅ Power Type: ${powerType.name}`);
    }

    // 9. Create Lens Features
    console.log('\n9️⃣ Creating lens features...');
    const lensFeatures = [
      { name: 'Anti-Reflective', slug: 'anti-reflective', description: 'Reduces glare and reflections' },
      { name: 'Blue Light Blocking', slug: 'blue-light-blocking', description: 'Blocks harmful blue light' },
      { name: 'Photochromic', slug: 'photochromic', description: 'Darkens in sunlight' },
      { name: 'Polarized', slug: 'polarized', description: 'Reduces glare from surfaces' },
      { name: 'Scratch Resistant', slug: 'scratch-resistant', description: 'Enhanced durability' },
      { name: 'UV Protection', slug: 'uv-protection', description: '100% UV protection' },
      { name: 'High Index', slug: 'high-index', description: 'Thinner, lighter lenses' },
      { name: 'Transition', slug: 'transition', description: 'Adaptive light transmission' },
    ];

    const createdLensFeatures = [];
    for (const featureData of lensFeatures) {
      const feature = await prisma.lensFeature.upsert({
        where: { slug: featureData.slug },
        update: {},
        create: {
          ...featureData,
          is_active: true,
        }
      });
      createdLensFeatures.push(feature);
      console.log(`✅ Lens Feature: ${feature.name}`);
    }

    // 10. Create Lens Details
    console.log('\n🔟 Creating lens details...');
    const lensDetails = [
      { name: 'Polycarbonate', slug: 'polycarbonate', description: 'Impact-resistant material' },
      { name: 'High Index 1.67', slug: 'high-index-1-67', description: 'Thin, lightweight lenses' },
      { name: 'High Index 1.74', slug: 'high-index-1-74', description: 'Ultra-thin lenses' },
      { name: 'CR-39', slug: 'cr-39', description: 'Standard plastic lenses' },
      { name: 'Trivex', slug: 'trivex', description: 'Premium impact-resistant material' },
      { name: 'Glass', slug: 'glass', description: 'Traditional glass lenses' },
    ];

    const createdLensDetails = [];
    for (const detailData of lensDetails) {
      const detail = await prisma.lensDetail.upsert({
        where: { slug: detailData.slug },
        update: {},
        create: {
          ...detailData,
          is_active: true,
        }
      });
      createdLensDetails.push(detail);
      console.log(`✅ Lens Detail: ${detail.name}`);
    }

    // 11. Create Products (15 per category = 75 total)
    console.log('\n1️⃣1️⃣ Creating products (15 per category)...');
    
    const productTemplates = {
      'eye-glasses': [
        { name: 'Classic Round Prescription', basePrice: 999, style: 'FULL_FRAME' },
        { name: 'Modern Square Frames', basePrice: 1299, style: 'FULL_FRAME' },
        { name: 'Elegant Oval Glasses', basePrice: 1199, style: 'FULL_FRAME' },
        { name: 'Professional Rectangle', basePrice: 1399, style: 'HALF_FRAME' },
        { name: 'Trendy Cat Eye', basePrice: 1499, style: 'FULL_FRAME' },
        { name: 'Minimalist Round', basePrice: 899, style: 'RIMLESS' },
        { name: 'Bold Square Frames', basePrice: 1599, style: 'FULL_FRAME' },
        { name: 'Sophisticated Oval', basePrice: 1699, style: 'HALF_FRAME' },
        { name: 'Contemporary Rectangle', basePrice: 1799, style: 'FULL_FRAME' },
        { name: 'Fashion Cat Eye', basePrice: 1899, style: 'FULL_FRAME' },
        { name: 'Lightweight Round', basePrice: 1099, style: 'RIMLESS' },
        { name: 'Classic Square', basePrice: 1299, style: 'HALF_FRAME' },
        { name: 'Elegant Oval', basePrice: 1399, style: 'FULL_FRAME' },
        { name: 'Modern Rectangle', basePrice: 1499, style: 'HALF_FRAME' },
        { name: 'Stylish Cat Eye', basePrice: 1599, style: 'FULL_FRAME' },
      ],
      'sun-glasses': [
        { name: 'Aviator Classic', basePrice: 1999, style: 'FULL_FRAME' },
        { name: 'Wayfarer Retro', basePrice: 1799, style: 'FULL_FRAME' },
        { name: 'Round Vintage', basePrice: 1899, style: 'FULL_FRAME' },
        { name: 'Square Modern', basePrice: 2099, style: 'FULL_FRAME' },
        { name: 'Cat Eye Fashion', basePrice: 2199, style: 'FULL_FRAME' },
        { name: 'Oval Elegant', basePrice: 1999, style: 'HALF_FRAME' },
        { name: 'Rectangle Sport', basePrice: 1899, style: 'FULL_FRAME' },
        { name: 'Geometric Bold', basePrice: 2299, style: 'FULL_FRAME' },
        { name: 'Butterfly Wings', basePrice: 2399, style: 'FULL_FRAME' },
        { name: 'Pilot Classic', basePrice: 2499, style: 'FULL_FRAME' },
        { name: 'Round Polarized', basePrice: 2599, style: 'FULL_FRAME' },
        { name: 'Square Luxury', basePrice: 2699, style: 'FULL_FRAME' },
        { name: 'Cat Eye Premium', basePrice: 2799, style: 'FULL_FRAME' },
        { name: 'Oval Designer', basePrice: 2899, style: 'HALF_FRAME' },
        { name: 'Rectangle Elite', basePrice: 2999, style: 'FULL_FRAME' },
      ],
      'computer-glasses': [
        { name: 'Blue Light Shield', basePrice: 899, style: 'FULL_FRAME' },
        { name: 'Digital Eye Care', basePrice: 999, style: 'HALF_FRAME' },
        { name: 'Screen Time Pro', basePrice: 1099, style: 'FULL_FRAME' },
        { name: 'Computer Vision', basePrice: 1199, style: 'RIMLESS' },
        { name: 'Digital Defender', basePrice: 1299, style: 'FULL_FRAME' },
        { name: 'Blue Block Plus', basePrice: 1399, style: 'HALF_FRAME' },
        { name: 'Screen Guard', basePrice: 1499, style: 'FULL_FRAME' },
        { name: 'Digital Comfort', basePrice: 1599, style: 'FULL_FRAME' },
        { name: 'Eye Strain Relief', basePrice: 1699, style: 'HALF_FRAME' },
        { name: 'Computer Pro', basePrice: 1799, style: 'FULL_FRAME' },
        { name: 'Digital Shield', basePrice: 1899, style: 'RIMLESS' },
        { name: 'Blue Light Pro', basePrice: 1999, style: 'FULL_FRAME' },
        { name: 'Screen Time Elite', basePrice: 2099, style: 'HALF_FRAME' },
        { name: 'Digital Eye Elite', basePrice: 2199, style: 'FULL_FRAME' },
        { name: 'Computer Vision Pro', basePrice: 2299, style: 'FULL_FRAME' },
      ],
      'kids-glasses': [
        { name: 'Kids Round Fun', basePrice: 599, style: 'FULL_FRAME' },
        { name: 'Children Square', basePrice: 699, style: 'FULL_FRAME' },
        { name: 'Junior Oval', basePrice: 799, style: 'FULL_FRAME' },
        { name: 'Kids Rectangle', basePrice: 899, style: 'HALF_FRAME' },
        { name: 'Children Cat Eye', basePrice: 999, style: 'FULL_FRAME' },
        { name: 'Junior Round', basePrice: 1099, style: 'FULL_FRAME' },
        { name: 'Kids Square', basePrice: 1199, style: 'HALF_FRAME' },
        { name: 'Children Oval', basePrice: 1299, style: 'FULL_FRAME' },
        { name: 'Junior Rectangle', basePrice: 1399, style: 'FULL_FRAME' },
        { name: 'Kids Cat Eye', basePrice: 1499, style: 'FULL_FRAME' },
        { name: 'Children Round', basePrice: 1599, style: 'HALF_FRAME' },
        { name: 'Junior Square', basePrice: 1699, style: 'FULL_FRAME' },
        { name: 'Kids Oval', basePrice: 1799, style: 'FULL_FRAME' },
        { name: 'Children Rectangle', basePrice: 1899, style: 'HALF_FRAME' },
        { name: 'Junior Cat Eye', basePrice: 1999, style: 'FULL_FRAME' },
      ],
      'reading-glasses': [
        { name: 'Reading Round', basePrice: 399, style: 'FULL_FRAME' },
        { name: 'Reading Square', basePrice: 499, style: 'FULL_FRAME' },
        { name: 'Reading Oval', basePrice: 599, style: 'HALF_FRAME' },
        { name: 'Reading Rectangle', basePrice: 699, style: 'FULL_FRAME' },
        { name: 'Reading Cat Eye', basePrice: 799, style: 'FULL_FRAME' },
        { name: 'Reading Round Plus', basePrice: 899, style: 'RIMLESS' },
        { name: 'Reading Square Plus', basePrice: 999, style: 'HALF_FRAME' },
        { name: 'Reading Oval Plus', basePrice: 1099, style: 'FULL_FRAME' },
        { name: 'Reading Rectangle Plus', basePrice: 1199, style: 'FULL_FRAME' },
        { name: 'Reading Cat Eye Plus', basePrice: 1299, style: 'HALF_FRAME' },
        { name: 'Reading Round Pro', basePrice: 1399, style: 'FULL_FRAME' },
        { name: 'Reading Square Pro', basePrice: 1499, style: 'RIMLESS' },
        { name: 'Reading Oval Pro', basePrice: 1599, style: 'FULL_FRAME' },
        { name: 'Reading Rectangle Pro', basePrice: 1699, style: 'HALF_FRAME' },
        { name: 'Reading Cat Eye Pro', basePrice: 1799, style: 'FULL_FRAME' },
      ],
    };

    let productCounter = 0;
    for (const category of createdCategories) {
      const templates = productTemplates[category.slug];
      if (templates) {
        for (let i = 0; i < templates.length; i++) {
          const template = templates[i];
          const productNumber = productCounter + 1001;
          
          // Randomize some properties
          const shape = createdShapes[Math.floor(Math.random() * createdShapes.length)];
          const material = createdMaterials[Math.floor(Math.random() * createdMaterials.length)];
          const brand = createdBrands[Math.floor(Math.random() * createdBrands.length)];
          const color = createdColors[Math.floor(Math.random() * createdColors.length)];
          const powerType = createdPowerTypes[Math.floor(Math.random() * createdPowerTypes.length)];
          
          const listingPrice = template.basePrice + Math.floor(Math.random() * 500);
          const price = template.basePrice;
          const discountPercent = ((listingPrice - price) / listingPrice) * 100;

          const product = await prisma.product.upsert({
            where: { slug: `${category.slug}-${template.name.toLowerCase().replace(/\s+/g, '-')}-${i + 1}` },
            update: {},
            create: {
              model_name: `${template.name} ${i + 1}`,
              model_number: productNumber,
              slug: `${category.slug}-${template.name.toLowerCase().replace(/\s+/g, '-')}-${i + 1}`,
              description: `${template.name} - Perfect for ${category.title.toLowerCase()}`,
              seo_title: `${template.name} - ${category.title} - Akku Ka Chasma`,
              listing_price: listingPrice,
              price: price,
              discount_percent: discountPercent,
              gender: 'UNISEX',
              lens_width: 50 + Math.floor(Math.random() * 10),
              lens_height: 35 + Math.floor(Math.random() * 10),
              frame_width: 130 + Math.floor(Math.random() * 20),
              frame_style: template.style,
              frame_size: ['MEDIUM'],
              tags: [category.slug, shape.slug, material.slug],
              category_id: category.id,
              shape_id: shape.id,
              frame_material_id: material.id,
              user_id: adminUser.id,
              power_type_ids: [powerType.id],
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

          productCounter++;
          console.log(`✅ Product ${productCounter}: ${product.model_name}`);
        }
      }
    }

    // 12. Create Demo Address and Order
    console.log('\n1️⃣2️⃣ Creating demo address and order...');
    const demoAddress = await prisma.address.upsert({
      where: { user_id: demoCustomer.id },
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
        subtotal: 999,
        tax: 99.9,
        shipping: 0,
        discount: 0,
        total: 1098.9,
      }
    });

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

    await prisma.orderStatusHistory.upsert({
      where: { order_id: demoOrder.id, status: 'confirmed' },
      update: {},
      create: {
        order_id: demoOrder.id,
        status: 'confirmed',
        timestamp: new Date(),
        notes: 'Order confirmed and waybill generated',
      }
    });

    console.log('✅ Demo order with Delhivery created');

    console.log('\n🎉 COMPREHENSIVE SEEDING COMPLETED!');
    console.log('\n📊 Database Summary:');
    console.log(`✅ ${createdCategories.length} Categories`);
    console.log(`✅ ${createdBrands.length} Brands`);
    console.log(`✅ ${createdShapes.length} Shapes`);
    console.log(`✅ ${createdMaterials.length} Frame Materials`);
    console.log(`✅ ${createdColors.length} Colors`);
    console.log(`✅ ${createdPowerTypes.length} Power Types`);
    console.log(`✅ ${createdLensFeatures.length} Lens Features`);
    console.log(`✅ ${createdLensDetails.length} Lens Details`);
    console.log(`✅ ${productCounter} Products (15 per category)`);
    console.log('✅ 2 Users (Admin + Demo Customer)');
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
    console.error('❌ Error seeding data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedAllModules(); 