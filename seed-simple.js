const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function seedSimple() {
  try {
    console.log('🌱 Seeding simple comprehensive data...');
    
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

    // Create categories (one per user to avoid unique constraint)
    const categories = [
      { title: 'Eye Glasses', slug: 'eye-glasses' },
      { title: 'Sun Glasses', slug: 'sun-glasses' },
      { title: 'Computer Glasses', slug: 'computer-glasses' },
      { title: 'Kids Glasses', slug: 'kids-glasses' },
      { title: 'Reading Glasses', slug: 'reading-glasses' },
    ];

    const createdCategories = [];
    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i];
      try {
        const category = await prisma.category.create({
          data: {
            title: cat.title,
            slug: cat.slug,
            description: `${cat.title} for all your needs`,
            seo_title: cat.title,
            user_id: adminUser.id,
          }
        });
        createdCategories.push(category);
        console.log(`✅ Category: ${category.title}`);
      } catch (error) {
        if (error.code === 'P2002') {
          // Category already exists, find it
          const existingCategory = await prisma.category.findFirst({
            where: { slug: cat.slug }
          });
          if (existingCategory) {
            createdCategories.push(existingCategory);
            console.log(`✅ Category exists: ${existingCategory.title}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create brands
    const brands = [
      'Ray-Ban', 'Oakley', 'Gucci', 'Tom Ford', 'Prada', 
      'Versace', 'Dolce & Gabbana', 'Bvlgari', 'Cartier', 'Akku Ka Chasma'
    ];

    const createdBrands = [];
    for (const brandName of brands) {
      try {
                 const brand = await prisma.brand.create({
           data: {
             title: brandName,
             slug: brandName.toLowerCase().replace(/\s+/g, '-'),
             description: `${brandName} premium eyewear`,
             user_id: adminUser.id,
           }
         });
                 createdBrands.push(brand);
         console.log(`✅ Brand: ${brand.title}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingBrand = await prisma.brand.findFirst({
            where: { slug: brandName.toLowerCase().replace(/\s+/g, '-') }
          });
                     if (existingBrand) {
             createdBrands.push(existingBrand);
             console.log(`✅ Brand exists: ${existingBrand.title}`);
           }
        } else {
          throw error;
        }
      }
    }

    // Create shapes
    const shapes = [
      'Round', 'Square', 'Rectangle', 'Oval', 'Cat Eye',
      'Wayfarer', 'Aviator', 'Geometric', 'Butterfly', 'Half Frame'
    ];

    const createdShapes = [];
    for (const shapeName of shapes) {
      try {
        const shape = await prisma.shape.create({
          data: {
            name: shapeName,
            slug: shapeName.toLowerCase().replace(/\s+/g, '-'),
            description: `${shapeName} frame style`,
            is_active: true,
          }
        });
        createdShapes.push(shape);
        console.log(`✅ Shape: ${shape.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingShape = await prisma.shape.findFirst({
            where: { slug: shapeName.toLowerCase().replace(/\s+/g, '-') }
          });
          if (existingShape) {
            createdShapes.push(existingShape);
            console.log(`✅ Shape exists: ${existingShape.name}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create materials
    const materials = [
      'Plastic', 'Metal', 'Titanium', 'Acetate', 'Carbon Fiber',
      'Stainless Steel', 'Gold Plated', 'Silver Plated'
    ];

    const createdMaterials = [];
    for (const materialName of materials) {
      try {
        const material = await prisma.frameMaterial.create({
          data: {
            name: materialName,
            slug: materialName.toLowerCase().replace(/\s+/g, '-'),
            description: `${materialName} frame material`,
            is_active: true,
          }
        });
        createdMaterials.push(material);
        console.log(`✅ Material: ${material.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingMaterial = await prisma.frameMaterial.findFirst({
            where: { slug: materialName.toLowerCase().replace(/\s+/g, '-') }
          });
          if (existingMaterial) {
            createdMaterials.push(existingMaterial);
            console.log(`✅ Material exists: ${existingMaterial.name}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create colors
    const colors = [
      { name: 'Black', hex: '#000000' },
      { name: 'Brown', hex: '#8B4513' },
      { name: 'Blue', hex: '#0000FF' },
      { name: 'Red', hex: '#FF0000' },
      { name: 'Green', hex: '#008000' },
      { name: 'Purple', hex: '#800080' },
      { name: 'Pink', hex: '#FFC0CB' },
      { name: 'Gold', hex: '#FFD700' },
      { name: 'Silver', hex: '#C0C0C0' },
      { name: 'Tortoise', hex: '#8B4513' },
      { name: 'Clear', hex: '#FFFFFF' },
      { name: 'Gradient', hex: '#FF6B6B' },
    ];

    const createdColors = [];
    for (const colorData of colors) {
      try {
        const color = await prisma.color.create({
          data: {
            name: colorData.name,
            hex_code: colorData.hex,
            description: `${colorData.name} color option`,
            is_active: true,
          }
        });
        createdColors.push(color);
        console.log(`✅ Color: ${color.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingColor = await prisma.color.findFirst({
            where: { name: colorData.name }
          });
          if (existingColor) {
            createdColors.push(existingColor);
            console.log(`✅ Color exists: ${existingColor.name}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create power types
    const powerTypes = [
      'Single Vision', 'Bifocal', 'Progressive', 'Computer',
      'Reading', 'Distance', 'Blue Light', 'Photochromic'
    ];

    const createdPowerTypes = [];
    for (const powerTypeName of powerTypes) {
      try {
        const powerType = await prisma.powerType.create({
          data: {
            name: powerTypeName,
            slug: powerTypeName.toLowerCase().replace(/\s+/g, '-'),
            description: `${powerTypeName} lens type`,
            is_active: true,
          }
        });
        createdPowerTypes.push(powerType);
        console.log(`✅ Power Type: ${powerType.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingPowerType = await prisma.powerType.findFirst({
            where: { slug: powerTypeName.toLowerCase().replace(/\s+/g, '-') }
          });
          if (existingPowerType) {
            createdPowerTypes.push(existingPowerType);
            console.log(`✅ Power Type exists: ${existingPowerType.name}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create lens features
    const lensFeatures = [
      'Anti-Reflective', 'Blue Light Blocking', 'Photochromic',
      'Polarized', 'Scratch Resistant', 'UV Protection',
      'High Index', 'Transition'
    ];

    const createdLensFeatures = [];
    for (const featureName of lensFeatures) {
      try {
        const feature = await prisma.lensFeature.create({
          data: {
            name: featureName,
            slug: featureName.toLowerCase().replace(/\s+/g, '-'),
            description: `${featureName} lens feature`,
            is_active: true,
          }
        });
        createdLensFeatures.push(feature);
        console.log(`✅ Lens Feature: ${feature.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingFeature = await prisma.lensFeature.findFirst({
            where: { slug: featureName.toLowerCase().replace(/\s+/g, '-') }
          });
          if (existingFeature) {
            createdLensFeatures.push(existingFeature);
            console.log(`✅ Lens Feature exists: ${existingFeature.name}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create lens details
    const lensDetails = [
      'Polycarbonate', 'High Index 1.67', 'High Index 1.74',
      'CR-39', 'Trivex', 'Glass'
    ];

    const createdLensDetails = [];
    for (const detailName of lensDetails) {
      try {
        const detail = await prisma.lensDetail.create({
          data: {
            name: detailName,
            slug: detailName.toLowerCase().replace(/\s+/g, '-'),
            description: `${detailName} lens material`,
            is_active: true,
          }
        });
        createdLensDetails.push(detail);
        console.log(`✅ Lens Detail: ${detail.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          const existingDetail = await prisma.lensDetail.findFirst({
            where: { slug: detailName.toLowerCase().replace(/\s+/g, '-') }
          });
          if (existingDetail) {
            createdLensDetails.push(existingDetail);
            console.log(`✅ Lens Detail exists: ${existingDetail.name}`);
          }
        } else {
          throw error;
        }
      }
    }

    // Create products (15 per category = 75 total)
    console.log('\nCreating 75 products (15 per category)...');
    let productCounter = 0;

    for (const category of createdCategories) {
      for (let i = 1; i <= 15; i++) {
        const productNumber = productCounter + 1001;
        const shape = createdShapes[Math.floor(Math.random() * createdShapes.length)];
        const material = createdMaterials[Math.floor(Math.random() * createdMaterials.length)];
        const brand = createdBrands[Math.floor(Math.random() * createdBrands.length)];
        const color = createdColors[Math.floor(Math.random() * createdColors.length)];
        const powerType = createdPowerTypes[Math.floor(Math.random() * createdPowerTypes.length)];

        const basePrice = 500 + (Math.random() * 2000);
        const listingPrice = basePrice + (Math.random() * 500);
        const price = basePrice;
        const discountPercent = ((listingPrice - price) / listingPrice) * 100;

        try {
          const product = await prisma.product.create({
            data: {
              model_name: `${category.title} Product ${i}`,
              model_number: productNumber,
              slug: `${category.slug}-product-${i}`,
              description: `Premium ${category.title.toLowerCase()} - Product ${i}`,
              seo_title: `${category.title} Product ${i} - Akku Ka Chasma`,
              listing_price: listingPrice,
              price: price,
              discount_percent: discountPercent,
              gender: 'UNISEX',
              lens_width: 50 + Math.floor(Math.random() * 10),
              lens_height: 35 + Math.floor(Math.random() * 10),
              frame_width: 130 + Math.floor(Math.random() * 20),
              frame_style: ['FULL_FRAME', 'HALF_FRAME', 'RIMLESS'][Math.floor(Math.random() * 3)],
              frame_size: ['MEDIUM'],
              tags: [category.slug, shape.slug, material.slug],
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
          if (productCounter % 15 === 0) {
            console.log(`✅ Created ${productCounter} products`);
          }
        } catch (error) {
          if (error.code === 'P2002') {
            // Product already exists, skip
            productCounter++;
          } else {
            throw error;
          }
        }
      }
    }

    // Create demo order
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
    console.log('✅ 1 Demo Order with Delhivery Integration');
    
    console.log('\n🔑 Login: admin@akkukachasma.com / Admin@123');
    console.log('🧪 Test: http://localhost:3000/track-order (Order ID: 68a3b6f7725408f429688e17)');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedSimple(); 