// eslint-disable-next-line
const { PrismaClient } = require('@prisma/client');
// eslint-disable-next-line
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const createSuperUser = async () => {
  const exist = await prisma.user.findUnique({
    where: { email: 'admin@akkukachasma.com' },
  });
  if (!exist) {
    const user = await prisma.user.create({
      data: {
        email: 'admin@akkukachasma.com',
        agree_t_and_c: true,
        name: 'Admin',
        type: 'admin',
        credentials: {
          create: {
            password: bcrypt.hashSync('Admin@123', 10),
          },
        },
      },
    });
    console.log('created super user', user);
    return user;
  } else {
    console.log('super user already exist.');
    return exist;
  }
};

const createDummyData = async (adminUser) => {
  // Create Categories
  const categories = [
    { title: 'Eyeglasses', slug: 'eyeglasses', seo_title: 'Eyeglasses Collection', description: 'Prescription and reading glasses' },
    { title: 'Sunglasses', slug: 'sunglasses', seo_title: 'Sunglasses Collection', description: 'UV protection sunglasses' },
    { title: 'Contact Lenses', slug: 'contact-lenses', seo_title: 'Contact Lenses', description: 'Daily and monthly contact lenses' },
    { title: 'Computer Glasses', slug: 'computer-glasses', seo_title: 'Computer Glasses', description: 'Blue light blocking glasses' },
    { title: 'Reading Glasses', slug: 'reading-glasses', seo_title: 'Reading Glasses', description: 'Presbyopia correction glasses' },
    { title: 'Kids Glasses', slug: 'kids-glasses', seo_title: 'Kids Glasses', description: 'Durable and stylish eyewear designed specifically for children' },
  ];

  const createdCategories = [];
  for (const category of categories) {
    const existing = await prisma.category.findUnique({
      where: { slug: category.slug },
    });
    if (!existing) {
      const created = await prisma.category.create({
        data: {
          ...category,
          user_id: adminUser.id,
        },
      });
      createdCategories.push(created);
      console.log(`Created category: ${category.title}`);
    } else {
      createdCategories.push(existing);
      console.log(`Category already exists: ${category.title}`);
    }
  }

  // Create Shapes
  const shapes = [
    { title: 'Round', slug: 'round', seo_title: 'Round Frames', description: 'Classic round frames' },
    { title: 'Square', slug: 'square', seo_title: 'Square Frames', description: 'Modern square frames' },
    { title: 'Rectangle', slug: 'rectangle', seo_title: 'Rectangle Frames', description: 'Professional rectangle frames' },
    { title: 'Oval', slug: 'oval', seo_title: 'Oval Frames', description: 'Elegant oval frames' },
    { title: 'Cat Eye', slug: 'cat-eye', seo_title: 'Cat Eye Frames', description: 'Trendy cat eye frames' },
    { title: 'Aviator', slug: 'aviator', seo_title: 'Aviator Sunglasses', description: 'Classic aviator style' },
    { title: 'Wayfarer', slug: 'wayfarer', seo_title: 'Wayfarer Sunglasses', description: 'Timeless wayfarer design' },
  ];

  const createdShapes = [];
  for (const shape of shapes) {
    const existing = await prisma.shape.findUnique({
      where: { slug: shape.slug },
    });
    if (!existing) {
      const created = await prisma.shape.create({
        data: {
          ...shape,
          user_id: adminUser.id,
        },
      });
      createdShapes.push(created);
      console.log(`Created shape: ${shape.title}`);
    } else {
      createdShapes.push(existing);
      console.log(`Shape already exists: ${shape.title}`);
    }
  }

  // Create Brands
  const brands = [
    { title: 'Ray-Ban', slug: 'ray-ban', description: 'Premium eyewear brand' },
    { title: 'Vincent Chase', slug: 'vincent-chase', description: 'Affordable quality eyewear' },
    { title: 'John Jacobs', slug: 'john-jacobs', description: 'Contemporary eyewear' },
    { title: 'Lenskart', slug: 'lenskart', description: 'Modern eyewear solutions' },
    { title: 'Fastrack', slug: 'fastrack', description: 'Youthful eyewear brand' },
  ];

  const createdBrands = [];
  for (const brand of brands) {
    const existing = await prisma.brand.findUnique({
      where: { slug: brand.slug },
    });
    if (!existing) {
      const created = await prisma.brand.create({
        data: {
          ...brand,
          user_id: adminUser.id,
        },
      });
      createdBrands.push(created);
      console.log(`Created brand: ${brand.title}`);
    } else {
      createdBrands.push(existing);
      console.log(`Brand already exists: ${brand.title}`);
    }
  }

  // Create Colors
  const colors = [
    { name: 'Black', color: '#000000' },
    { name: 'Brown', color: '#8B4513' },
    { name: 'Gold', color: '#FFD700' },
    { name: 'Silver', color: '#C0C0C0' },
    { name: 'Blue', color: '#0000FF' },
    { name: 'Red', color: '#FF0000' },
    { name: 'Green', color: '#008000' },
    { name: 'Purple', color: '#800080' },
    { name: 'Pink', color: '#FFC0CB' },
    { name: 'Tortoise', color: '#8B4513' },
  ];

  const createdColors = [];
  for (const color of colors) {
    const existing = await prisma.color.findFirst({
      where: { name: color.name },
    });
    if (!existing) {
      const created = await prisma.color.create({
        data: {
          ...color,
          user_id: adminUser.id,
        },
      });
      createdColors.push(created);
      console.log(`Created color: ${color.name}`);
    } else {
      createdColors.push(existing);
      console.log(`Color already exists: ${color.name}`);
    }
  }

  // Create Frame Materials
  const frameMaterials = [
    { title: 'Acetate', description: 'Lightweight and durable' },
    { title: 'Metal', description: 'Classic metal frames' },
    { title: 'Titanium', description: 'Premium lightweight material' },
    { title: 'Plastic', description: 'Affordable plastic frames' },
  ];

  const createdFrameMaterials = [];
  for (const material of frameMaterials) {
    const existing = await prisma.frameMaterial.findFirst({
      where: { title: material.title },
    });
    if (!existing) {
      const created = await prisma.frameMaterial.create({
        data: {
          ...material,
          user_id: adminUser.id,
        },
      });
      createdFrameMaterials.push(created);
      console.log(`Created frame material: ${material.title}`);
    } else {
      createdFrameMaterials.push(existing);
      console.log(`Frame material already exists: ${material.title}`);
    }
  }

  // Create default settings and invoice taxes
  const defaultSetting = await prisma.setting.upsert({
    where: { user_id: adminUser.id },
    update: {},
    create: {
      user_id: adminUser.id,
    },
  });

  // Create default GST tax
  await prisma.invoiceTax.upsert({
    where: { setting_id: defaultSetting.id },
    update: {},
    create: {
      label: "GST",
      description: "Goods and Services Tax",
      type: "GST",
      percentage: 18.0,
      setting_id: defaultSetting.id,
    },
  });

  // Create Power Types
  const powerTypes = [
    { title: 'Single Vision', description: 'For distance or reading' },
    { title: 'Bifocal', description: 'Two focal points' },
    { title: 'Progressive', description: 'Gradual power change' },
    { title: 'Computer', description: 'For digital screens' },
  ];

  const createdPowerTypes = [];
  for (const powerType of powerTypes) {
    const existing = await prisma.powerType.findFirst({
      where: { title: powerType.title },
    });
    if (!existing) {
      const created = await prisma.powerType.create({
        data: {
          ...powerType,
          user_id: adminUser.id,
        },
      });
      createdPowerTypes.push(created);
      console.log(`Created power type: ${powerType.title}`);
    } else {
      createdPowerTypes.push(existing);
      console.log(`Power type already exists: ${powerType.title}`);
    }
  }

  // Create Lens Features
  const lensFeatures = [
    { 
      title: 'Polycarbonate lens', 
      description: 'This is 100% unbreakable, mostly used for frameless or wireless frames.',
      power_type_id: createdPowerTypes[0]?.id // Single Vision
    },
    { 
      title: 'Photochromic lens', 
      description: 'This is used for colour-changing lenses. You can use this lens for outdoor protection from sunlight.',
      power_type_id: createdPowerTypes[0]?.id // Single Vision
    },
    { 
      title: 'Blu cut or Blu Block lens', 
      description: 'This lens comes with ARC that gives transparency from the lens and help reduce eye strain and also with blue cut technology that provides protection from digital screen.',
      power_type_id: createdPowerTypes[2]?.id // Progressive
    },
    { 
      title: 'High Index lens', 
      description: 'Thinner and lighter lenses for higher prescriptions.',
      power_type_id: createdPowerTypes[1]?.id // Bifocal
    },
    { 
      title: 'Anti-Reflective Coating', 
      description: 'Reduces glare and improves vision clarity.',
      power_type_id: createdPowerTypes[3]?.id // Computer
    },
    { 
      title: 'UV Protection lens', 
      description: 'Blocks harmful UV rays to protect your eyes.',
      power_type_id: createdPowerTypes[0]?.id // Single Vision
    }
  ];

  for (const lensFeature of lensFeatures) {
    const existing = await prisma.lensFeature.findFirst({
      where: { title: lensFeature.title },
    });
    if (!existing && lensFeature.power_type_id) {
      const created = await prisma.lensFeature.create({
        data: {
          title: lensFeature.title,
          description: lensFeature.description,
          power_type_id: lensFeature.power_type_id,
          user_id: adminUser.id,
        },
      });
      console.log(`Created lens feature: ${lensFeature.title}`);
    } else if (existing) {
      console.log(`Lens feature already exists: ${lensFeature.title}`);
    } else {
      console.log(`Skipping lens feature: ${lensFeature.title} - no power type available`);
    }
  }

  // Create Lens Details
  const lensDetails = [
    { 
      title: 'Standard Lens', 
      price: 500,
      lens_id: 'LENS001',
      thickness: 1.5,
      power_range: '-6.00 to +6.00',
      warranty_period: 12,
      blue_light_blocker: false,
      crack_resistant: 0,
      hydrophobic: 0,
      anti_reflection: false,
      uv_protection: false
    },
    { 
      title: 'Anti-Glare Lens', 
      price: 800,
      lens_id: 'LENS002',
      thickness: 1.6,
      power_range: '-8.00 to +8.00',
      warranty_period: 18,
      blue_light_blocker: false,
      crack_resistant: 0,
      hydrophobic: 0,
      anti_reflection: true,
      uv_protection: true
    },
    { 
      title: 'Blue Light Filter', 
      price: 1000,
      lens_id: 'LENS003',
      thickness: 1.67,
      power_range: '-10.00 to +10.00',
      warranty_period: 24,
      blue_light_blocker: true,
      crack_resistant: 0,
      hydrophobic: 0,
      anti_reflection: true,
      uv_protection: true
    },
    { 
      title: 'Photochromic Lens', 
      price: 1200,
      lens_id: 'LENS004',
      thickness: 1.74,
      power_range: '-12.00 to +12.00',
      warranty_period: 24,
      blue_light_blocker: false,
      crack_resistant: 0,
      hydrophobic: 0,
      anti_reflection: true,
      uv_protection: true
    },
    { 
      title: 'High Index Lens', 
      price: 1500,
      lens_id: 'LENS005',
      thickness: 1.74,
      power_range: '-15.00 to +15.00',
      warranty_period: 36,
      blue_light_blocker: false,
      crack_resistant: 0,
      hydrophobic: 0,
      anti_reflection: true,
      uv_protection: true
    },
  ];

  const createdLensDetails = [];
  for (const lensDetail of lensDetails) {
    const existing = await prisma.lensDetail.findFirst({
      where: { title: lensDetail.title },
    });
    if (!existing) {
      const created = await prisma.lensDetail.create({
        data: {
          ...lensDetail,
          user_id: adminUser.id,
        },
      });
      createdLensDetails.push(created);
      console.log(`Created lens detail: ${lensDetail.title}`);
    } else {
      createdLensDetails.push(existing);
      console.log(`Lens detail already exists: ${lensDetail.title}`);
    }
  }

  // Create Dummy Products
  const productNames = [
    'Classic Round Eyeglasses',
    'Modern Square Frames',
    'Professional Rectangle Glasses',
    'Elegant Oval Frames',
    'Trendy Cat Eye Glasses',
    'Classic Aviator Sunglasses',
    'Timeless Wayfarer Shades',
    'Blue Light Computer Glasses',
    'Reading Glasses Premium',
    'Sport Sunglasses',
    'Designer Round Frames',
    'Business Square Glasses',
    'Fashion Rectangle Frames',
    'Vintage Oval Glasses',
    'Stylish Cat Eye Frames',
    // Demo products for zoom testing
    'Premium Ray-Ban Aviator',
    'Luxury Gucci Round Frames',
    'Designer Prada Square Glasses',
    'High-End Tom Ford Cat Eye',
    'Exclusive Oakley Sport Sunglasses',
  ];

  const modelNumbers = [
    'RB001', 'RB002', 'RB003', 'RB004', 'RB005',
    'VC001', 'VC002', 'VC003', 'VC004', 'VC005',
    'JJ001', 'JJ002', 'JJ003', 'JJ004', 'JJ005',
    // Demo model numbers
    'DEMO001', 'DEMO002', 'DEMO003', 'DEMO004', 'DEMO005',
  ];

  // High-quality demo images for zoom testing
  const demoImages = [
    // Premium Ray-Ban Aviator - Multiple angles and details
    [
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=center',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=top',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=bottom',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=left',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=right',
    ],
    // Luxury Gucci Round Frames - Different lighting and angles
    [
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=600&fit=crop&crop=center',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=600&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=600&fit=crop&crop=top',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=600&fit=crop&crop=bottom',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=600&fit=crop&crop=left',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=600&fit=crop&crop=right',
    ],
    // Designer Prada Square Glasses - Close-up details
    [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop&crop=center',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop&crop=top',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop&crop=bottom',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop&crop=left',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop&crop=right',
    ],
    // High-End Tom Ford Cat Eye - Elegant angles
    [
      'https://images.unsplash.com/photo-1556306535-0d09d0c3c4e4?w=800&h=600&fit=crop&crop=center',
      'https://images.unsplash.com/photo-1556306535-0d09d0c3c4e4?w=800&h=600&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1556306535-0d09d0c3c4e4?w=800&h=600&fit=crop&crop=top',
      'https://images.unsplash.com/photo-1556306535-0d09d0c3c4e4?w=800&h=600&fit=crop&crop=bottom',
      'https://images.unsplash.com/photo-1556306535-0d09d0c3c4e4?w=800&h=600&fit=crop&crop=left',
      'https://images.unsplash.com/photo-1556306535-0d09d0c3c4e4?w=800&h=600&fit=crop&crop=right',
    ],
    // Exclusive Oakley Sport Sunglasses - Action shots
    [
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=center',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=top',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=bottom',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=left',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&h=600&fit=crop&crop=right',
    ],
  ];

  for (let i = 0; i < productNames.length; i++) {
    const productName = productNames[i];
    const modelNumber = modelNumbers[i];
    const category = createdCategories[i % createdCategories.length];
    const shape = createdShapes[i % createdShapes.length];
    const brand = createdBrands[i % createdBrands.length];
    const frameMaterial = createdFrameMaterials[i % createdFrameMaterials.length];
    const powerType = createdPowerTypes[i % createdPowerTypes.length];

    // Check if product already exists
    const existingProduct = await prisma.product.findFirst({
      where: { model_name: productName },
    });

    if (!existingProduct) {
      const product = await prisma.product.create({
        data: {
          model_name: productName,
          slug: productName.toLowerCase().replace(/\s+/g, '-'),
          seo_title: productName,
          description: i >= productNames.length - 5 
            ? `Premium ${productName} featuring exceptional craftsmanship and high-quality materials. Perfect for testing zoom features with detailed images from multiple angles. This luxury eyewear showcases fine details, premium finishes, and superior comfort.`
            : `High-quality ${productName} with premium materials and excellent craftsmanship.`,
          tags: i >= productNames.length - 5 
            ? ['premium', 'luxury', 'demo', 'zoom-test', 'high-quality']
            : ['premium', 'quality', 'stylish'],
          price: i >= productNames.length - 5 
            ? Math.floor(Math.random() * 8000) + 12000 // 12000-20000 for demo products
            : Math.floor(Math.random() * 5000) + 1000, // 1000-6000 for regular products
          listing_price: i >= productNames.length - 5 
            ? Math.floor(Math.random() * 12000) + 18000 // 18000-30000 for demo products
            : Math.floor(Math.random() * 8000) + 2000, // 2000-10000 for regular products
          frame_width: Math.floor(Math.random() * 20) + 50, // 50-70mm
          lens_width: Math.floor(Math.random() * 10) + 40, // 40-50mm
          lens_height: Math.floor(Math.random() * 10) + 30, // 30-40mm
          frame_size: [['EXTRA_NARROW', 'NARROW', 'MEDIUM', 'WIDE', 'EXTRA_WIDE'][Math.floor(Math.random() * 5)]],
          frame_style: ['FULL_FRAME', 'HALF_FRAME', 'RIMLESS'][Math.floor(Math.random() * 3)],
          gender: ['MALE', 'FEMALE', 'UNISEX'][Math.floor(Math.random() * 3)],
          discount_percent: Math.floor(Math.random() * 40) + 10, // 10-50% discount
          raw_material_sourced_from: 'Imported International',
          lens_material: 'Demo Polycorbonate',
          is_featured: i >= productNames.length - 5 ? true : Math.random() > 0.7, // Demo products are always featured
          user_id: adminUser.id,
          category_id: category.id,
          shape_id: shape.id,
          frame_material_id: frameMaterial.id,
          power_type_ids: [powerType.id],
        },
      });

      // Create product colors with images
      const numColors = Math.floor(Math.random() * 3) + 1; // 1-3 colors per product
      for (let j = 0; j < numColors; j++) {
        const color = createdColors[Math.floor(Math.random() * createdColors.length)];
        
        // Use demo images for demo products (last 5 products)
        let imageUrls = [];
        if (i >= productNames.length - 5) {
          // Use high-quality demo images for the last 5 products
          const demoImageSet = demoImages[i - (productNames.length - 5)];
          imageUrls = demoImageSet.map((url, imgIndex) => ({
            key: `demo-product-image-${i}-${j}-${imgIndex + 1}`,
            url: url,
            fieldname: 'product_image',
          }));
        } else {
          // Use regular images for other products
          imageUrls = [
            {
              key: `product-image-${i}-${j}-1`,
              url: `https://picsum.photos/400/300?random=${i * 10 + j}`,
              fieldname: 'product_image',
            },
            {
              key: `product-image-${i}-${j}-2`,
              url: `https://picsum.photos/400/300?random=${i * 10 + j + 1}`,
              fieldname: 'product_image',
            },
          ];
        }
        
        const productColor = await prisma.productColor.create({
          data: {
            model_number: `${modelNumber}-${j + 1}`,
            stock_quantity: Math.floor(Math.random() * 50) + 10, // 10-60 stock
            product: { connect: { id: product.id } },
            colors: { connect: { id: color.id } },
            images: {
              create: imageUrls,
            },
          },
        });

        console.log(`Created product color: ${productName} - ${color.name}`);
      }

      console.log(`Created product: ${productName}`);
    } else {
      console.log(`Product already exists: ${productName}`);
    }
  }

  // Create some dummy addresses for testing
  const addresses = [
    {
      zip_code: '110001',
      address: 'Connaught Place, New Delhi',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
    },
    {
      zip_code: '400001',
      address: 'Marine Drive, Mumbai',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
    },
    {
      zip_code: '700001',
      address: 'Park Street, Kolkata',
      city: 'Kolkata',
      state: 'West Bengal',
      country: 'India',
    },
  ];

  for (const addressData of addresses) {
    const existing = await prisma.address.findFirst({
      where: { zip_code: addressData.zip_code },
    });
    if (!existing) {
      await prisma.address.create({
        data: addressData,
      });
      console.log(`Created address: ${addressData.city}`);
    } else {
      console.log(`Address already exists: ${addressData.city}`);
    }
  }

  // Create some dummy try-at-home purposes
  const purposes = [
    'General Eyewear Selection',
    'Prescription Glasses',
    'Sunglasses Collection',
    'Computer Glasses',
    'Reading Glasses',
    'Special Occasion',
  ];

  for (const purpose of purposes) {
    const existing = await prisma.tryAtHomePurpose.findFirst({
      where: { label: purpose },
    });
    if (!existing) {
      await prisma.tryAtHomePurpose.create({
        data: { label: purpose },
      });
      console.log(`Created try-at-home purpose: ${purpose}`);
    } else {
      console.log(`Try-at-home purpose already exists: ${purpose}`);
    }
  }

  console.log('✅ All dummy data created successfully!');
};

const main = async () => {
  const adminUser = await createSuperUser();
  await createDummyData(adminUser);
  process.exit(0);
};

try {
  main();
} catch (error) {
  // eslint-disable-next-line
  console.log(error);
  process.exit(1);
} finally {
  prisma.$disconnect();
}
