const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedLensDetails() {
  try {
    console.log('🌱 Starting lens details seeding...');

    // First, get an admin user for the user_id field
    const adminUser = await prisma.user.findFirst({ 
      where: { type: 'admin' } 
    });

    if (!adminUser) {
      console.log('❌ No admin user found. Please create an admin user first.');
      return;
    }

    console.log('✅ Found admin user:', adminUser.email);

    // 1. Create Power Types
    console.log('📊 Creating Power Types...');
    const powerTypes = [
      {
        title: 'Single Vision',
        description: 'Standard single vision lenses for distance or reading'
      },
      {
        title: 'Bifocal',
        description: 'Lenses with two distinct optical powers for distance and near vision'
      },
      {
        title: 'Progressive',
        description: 'Multifocal lenses with seamless transition between distance, intermediate, and near vision'
      },
      {
        title: 'Computer Vision',
        description: 'Specialized lenses optimized for computer and digital device use'
      },
      {
        title: 'Reading Glasses',
        description: 'Single vision lenses designed specifically for close-up reading'
      }
    ];

    const createdPowerTypes = [];
    for (const powerType of powerTypes) {
      // Check if power type already exists for this user
      const existing = await prisma.powerType.findFirst({
        where: { 
          title: powerType.title,
          user_id: adminUser.id 
        }
      });
      
      let created;
      if (existing) {
        created = await prisma.powerType.update({
          where: { id: existing.id },
          data: powerType
        });
        console.log(`✅ Updated Power Type: ${created.title}`);
      } else {
        created = await prisma.powerType.create({
          data: { ...powerType, user_id: adminUser.id }
        });
        console.log(`✅ Created Power Type: ${created.title}`);
      }
      createdPowerTypes.push(created);
    }

    // 2. Create Lens Features
    console.log('🔧 Creating Lens Features...');
    const lensFeatures = [
      {
        title: 'Anti-Reflective Coating',
        description: 'Reduces glare and reflections for clearer vision'
      },
      {
        title: 'Blue Light Filter',
        description: 'Blocks harmful blue light from digital screens'
      },
      {
        title: 'Photochromic',
        description: 'Lenses that darken in sunlight and lighten indoors'
      },
      {
        title: 'Scratch Resistant',
        description: 'Enhanced scratch resistance for durability'
      },
      {
        title: 'UV Protection',
        description: '100% UV protection for eye health'
      },
      {
        title: 'Polarized',
        description: 'Eliminates glare from reflective surfaces'
      },
      {
        title: 'High Index',
        description: 'Thinner, lighter lenses for higher prescriptions'
      },
      {
        title: 'Transitions',
        description: 'Premium photochromic technology'
      }
    ];

    const createdLensFeatures = [];
    for (const lensFeature of lensFeatures) {
      // Check if lens feature already exists for this user
      const existing = await prisma.lensFeature.findFirst({
        where: { 
          title: lensFeature.title,
          user_id: adminUser.id 
        }
      });
      
      let created;
      if (existing) {
        created = await prisma.lensFeature.update({
          where: { id: existing.id },
          data: lensFeature
        });
        console.log(`✅ Updated Lens Feature: ${created.title}`);
      } else {
        created = await prisma.lensFeature.create({
          data: { ...lensFeature, user_id: adminUser.id }
        });
        console.log(`✅ Created Lens Feature: ${created.title}`);
      }
      createdLensFeatures.push(created);
    }

    // 3. Create Lens Details
    console.log('🔍 Creating Lens Details...');
    const lensDetails = [
      {
        lens_id: 'CR39-001',
        title: 'CR-39 Plastic',
        price: 800,
        thickness: 1.50,
        power_range: '-6.00 to +6.00',
        warranty_period: 12,
        blue_light_blocker: false,
        crack_resistant: 0,
        hydrophobic: 0,
        anti_reflection: false,
        uv_protection: true,
        stock_quantity: 100
      },
      {
        lens_id: 'POLY-001',
        title: 'Polycarbonate',
        price: 1200,
        thickness: 1.59,
        power_range: '-8.00 to +8.00',
        warranty_period: 24,
        blue_light_blocker: false,
        crack_resistant: 1,
        hydrophobic: 0,
        anti_reflection: false,
        uv_protection: true,
        stock_quantity: 80
      },
      {
        lens_id: 'HI67-001',
        title: 'High Index 1.67',
        price: 1800,
        thickness: 1.67,
        power_range: '-10.00 to +10.00',
        warranty_period: 24,
        blue_light_blocker: false,
        crack_resistant: 1,
        hydrophobic: 0,
        anti_reflection: false,
        uv_protection: true,
        stock_quantity: 60
      },
      {
        lens_id: 'HI74-001',
        title: 'High Index 1.74',
        price: 2500,
        thickness: 1.74,
        power_range: '-12.00 to +12.00',
        warranty_period: 24,
        blue_light_blocker: false,
        crack_resistant: 1,
        hydrophobic: 0,
        anti_reflection: false,
        uv_protection: true,
        stock_quantity: 40
      },
      {
        lens_id: 'TRIVEX-001',
        title: 'Trivex',
        price: 1500,
        thickness: 1.53,
        power_range: '-6.00 to +6.00',
        warranty_period: 24,
        blue_light_blocker: false,
        crack_resistant: 1,
        hydrophobic: 0,
        anti_reflection: false,
        uv_protection: true,
        stock_quantity: 70
      },
      {
        lens_id: 'GLASS-001',
        title: 'Glass',
        price: 1000,
        thickness: 1.52,
        power_range: '-8.00 to +8.00',
        warranty_period: 12,
        blue_light_blocker: false,
        crack_resistant: 0,
        hydrophobic: 0,
        anti_reflection: false,
        uv_protection: true,
        stock_quantity: 50
      }
    ];

    const createdLensDetails = [];
    for (const lensDetail of lensDetails) {
      // Check if lens detail already exists for this user
      const existing = await prisma.lensDetail.findFirst({
        where: { 
          lens_id: lensDetail.lens_id,
          user_id: adminUser.id 
        }
      });
      
      let created;
      if (existing) {
        created = await prisma.lensDetail.update({
          where: { id: existing.id },
          data: lensDetail
        });
        console.log(`✅ Updated Lens Detail: ${created.title}`);
      } else {
        created = await prisma.lensDetail.create({
          data: { ...lensDetail, user_id: adminUser.id }
        });
        console.log(`✅ Created Lens Detail: ${created.title}`);
      }
      createdLensDetails.push(created);
    }

    // 4. Create some relationships between Power Types and Lens Features
    console.log('🔗 Creating Power Type - Lens Feature relationships...');
    
    // Assign some lens features to power types
    const singleVision = createdPowerTypes.find(pt => pt.title === 'Single Vision');
    const antiReflective = createdLensFeatures.find(lf => lf.title === 'Anti-Reflective Coating');
    
    if (singleVision && antiReflective) {
      await prisma.lensFeature.update({
        where: { id: antiReflective.id },
        data: { power_type_id: singleVision.id }
      });
      console.log(`✅ Linked Anti-Reflective Coating to Single Vision`);
    }

    // Assign Blue Light Filter to Computer Vision
    const computerVision = createdPowerTypes.find(pt => pt.title === 'Computer Vision');
    const blueLightFilter = createdLensFeatures.find(lf => lf.title === 'Blue Light Filter');
    
    if (computerVision && blueLightFilter) {
      await prisma.lensFeature.update({
        where: { id: blueLightFilter.id },
        data: { power_type_id: computerVision.id }
      });
      console.log(`✅ Linked Blue Light Filter to Computer Vision`);
    }

    // 5. Create some relationships between Lens Features and Lens Details
    console.log('🔗 Creating Lens Feature - Lens Detail relationships...');
    
    // Assign some lens details to lens features
    const polycarbonate = createdLensDetails.find(ld => ld.title === 'Polycarbonate');
    const scratchResistant = createdLensFeatures.find(lf => lf.title === 'Scratch Resistant');
    
    if (polycarbonate && scratchResistant) {
      await prisma.lensDetail.update({
        where: { id: polycarbonate.id },
        data: { lens_feature_id: scratchResistant.id }
      });
      console.log(`✅ Linked Polycarbonate to Scratch Resistant feature`);
    }

    console.log('✅ Lens details seeding completed successfully!');
    console.log(`📊 Created ${createdPowerTypes.length} Power Types`);
    console.log(`🔧 Created ${createdLensFeatures.length} Lens Features`);
    console.log(`🔍 Created ${createdLensDetails.length} Lens Details`);

  } catch (error) {
    console.error('❌ Error seeding lens details:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeding function
seedLensDetails(); 