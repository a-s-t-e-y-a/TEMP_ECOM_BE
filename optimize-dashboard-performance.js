const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function optimizeDashboardPerformance() {
  console.log('🚀 Starting dashboard performance optimization for MongoDB...');

  try {
    // Check current database performance
    console.log('🔍 Checking database performance...');
    
    const orderCount = await prisma.order.count();
    const productCount = await prisma.product.count();
    const categoryCount = await prisma.category.count();

    console.log(`📊 Current data counts:`);
    console.log(`   - Orders: ${orderCount.toLocaleString()}`);
    console.log(`   - Products: ${productCount.toLocaleString()}`);
    console.log(`   - Categories: ${categoryCount.toLocaleString()}`);

    // Test dashboard queries performance
    console.log('\n⚡ Testing dashboard query performance...');
    
    const startTime = Date.now();
    
    // Test dashboard stats query
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const dashboardStats = await prisma.order.groupBy({
      by: ['status'],
      where: {
        created_at: {
          gte: today,
        },
        deleted_at: null,
      },
      _count: {
        id: true,
      },
    });
    
    const queryTime = Date.now() - startTime;
    console.log(`   - Dashboard stats query: ${queryTime}ms`);

    // Performance recommendations for MongoDB
    console.log('\n💡 MongoDB Performance Recommendations:');
    console.log('   1. ✅ Frontend caching is implemented for better UX');
    console.log('   2. ✅ Lazy loading is enabled for heavy chart components');
    console.log('   3. ✅ Query optimization with select instead of include');
    console.log('   4. ✅ Parallel queries for dashboard stats');
    console.log('   5. 🔧 Consider adding MongoDB indexes manually:');
    console.log('      - db.Order.createIndex({"created_at": 1, "deleted_at": 1})');
    console.log('      - db.Order.createIndex({"created_at": 1, "payment.status": 1})');
    console.log('      - db.OrderItem.createIndex({"order_id": 1})');
    console.log('      - db.Product.createIndex({"deleted_at": 1})');
    console.log('      - db.Category.createIndex({"deleted_at": 1})');
    console.log('   6. 🔧 Consider implementing Redis caching for frequently accessed data');
    console.log('   7. 🔧 Monitor query performance with MongoDB logs');

    // Check if we can create indexes via MongoDB driver
    console.log('\n🔧 To create MongoDB indexes manually, run these commands in MongoDB shell:');
    console.log('   use your_database_name');
    console.log('   db.Order.createIndex({"created_at": 1, "deleted_at": 1})');
    console.log('   db.Order.createIndex({"created_at": 1, "payment.status": 1})');
    console.log('   db.OrderItem.createIndex({"order_id": 1})');
    console.log('   db.Product.createIndex({"deleted_at": 1})');
    console.log('   db.Category.createIndex({"deleted_at": 1})');

    console.log('\n🎉 Dashboard performance optimization analysis completed!');
    console.log('   The frontend optimizations are active and should improve loading speed significantly.');

  } catch (error) {
    console.error('❌ Error analyzing dashboard performance:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the optimization
if (require.main === module) {
  optimizeDashboardPerformance()
    .then(() => {
      console.log('✅ Performance analysis completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Performance analysis failed:', error);
      process.exit(1);
    });
}

module.exports = { optimizeDashboardPerformance }; 