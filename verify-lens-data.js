const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function verifyLensData() {
  try {
    console.log('🔍 Verifying lens details data...');

    // Get admin user
    const adminUser = await prisma.user.findFirst({ 
      where: { type: 'admin' } 
    });

    if (!adminUser) {
      console.log('❌ No admin user found');
      return;
    }

    console.log('✅ Found admin user:', adminUser.email);

    // 1. Check Power Types
    console.log('\n📊 Power Types:');
    const powerTypes = await prisma.powerType.findMany({
      where: { user_id: adminUser.id },
      include: {
        lens_features: true
      }
    });

    powerTypes.forEach(pt => {
      console.log(`  • ${pt.title} - ${pt.description}`);
      if (pt.lens_features.length > 0) {
        console.log(`    Features: ${pt.lens_features.map(lf => lf.title).join(', ')}`);
      }
    });

    // 2. Check Lens Features
    console.log('\n🔧 Lens Features:');
    const lensFeatures = await prisma.lensFeature.findMany({
      where: { user_id: adminUser.id },
      include: {
        power_type: true,
        lens_details: true
      }
    });

    lensFeatures.forEach(lf => {
      console.log(`  • ${lf.title} - ${lf.description}`);
      if (lf.power_type) {
        console.log(`    Power Type: ${lf.power_type.title}`);
      }
      if (lf.lens_details.length > 0) {
        console.log(`    Lens Details: ${lf.lens_details.map(ld => ld.title).join(', ')}`);
      }
    });

    // 3. Check Lens Details
    console.log('\n🔍 Lens Details:');
    const lensDetails = await prisma.lensDetail.findMany({
      where: { user_id: adminUser.id },
      include: {
        lens_feature: true
      }
    });

    lensDetails.forEach(ld => {
      console.log(`  • ${ld.title} (${ld.lens_id})`);
      console.log(`    Price: ₹${ld.price}, Thickness: ${ld.thickness}`);
      console.log(`    Power Range: ${ld.power_range}, Stock: ${ld.stock_quantity}`);
      console.log(`    UV Protection: ${ld.uv_protection}, Anti-Reflection: ${ld.anti_reflection}`);
      if (ld.lens_feature) {
        console.log(`    Feature: ${ld.lens_feature.title}`);
      }
    });

    // 4. Summary
    console.log('\n📈 Summary:');
    console.log(`  • Power Types: ${powerTypes.length}`);
    console.log(`  • Lens Features: ${lensFeatures.length}`);
    console.log(`  • Lens Details: ${lensDetails.length}`);

    // 5. Check relationships
    const powerTypesWithFeatures = powerTypes.filter(pt => pt.lens_features.length > 0);
    const lensFeaturesWithPowerType = lensFeatures.filter(lf => lf.power_type);
    const lensDetailsWithFeature = lensDetails.filter(ld => ld.lens_feature);

    console.log(`  • Power Types with Features: ${powerTypesWithFeatures.length}`);
    console.log(`  • Lens Features with Power Type: ${lensFeaturesWithPowerType.length}`);
    console.log(`  • Lens Details with Feature: ${lensDetailsWithFeature.length}`);

    console.log('\n✅ Lens data verification completed!');

  } catch (error) {
    console.error('❌ Error verifying lens data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the verification function
verifyLensData(); 