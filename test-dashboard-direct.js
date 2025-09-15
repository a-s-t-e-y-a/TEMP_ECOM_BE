const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const testDashboardDirect = async () => {
  try {
    console.log('Testing dashboard service directly...');
    
    // Get total orders
    const totalOrders = await prisma.order.count();
    console.log(`📊 Total Orders: ${totalOrders}`);
    
    // Get total products
    const totalProducts = await prisma.product.count();
    console.log(`📦 Total Products: ${totalProducts}`);
    
    // Get total categories
    const totalCategories = await prisma.category.count();
    console.log(`🏷️ Total Categories: ${totalCategories}`);
    
    // Calculate today's orders using UTC
    const today = new Date();
    const todayStart = new Date(today.toISOString().split('T')[0] + 'T00:00:00.000Z');
    const todayOrders = await prisma.order.count({
      where: {
        created_at: {
          gte: todayStart,
        },
      },
    });
    console.log(`📈 Today's Orders: ${todayOrders}`);
    
    // Calculate this month's orders using UTC
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisMonthOrders = await prisma.order.count({
      where: {
        created_at: {
          gte: thisMonthStart,
        },
      },
    });
    console.log(`📅 This Month's Orders: ${thisMonthOrders}`);
    
    // Calculate revenue
    const ordersWithPricing = await prisma.order.findMany({
      include: {
        pricing: true,
        payment: true,
      },
    });
    
    const totalRevenue = ordersWithPricing.reduce((sum, order) => {
      return sum + (order.pricing?.total || 0);
    }, 0);
    
    const todayRevenue = ordersWithPricing
      .filter(order => {
        const orderDate = new Date(order.created_at);
        return orderDate.toISOString().split('T')[0] === today.toISOString().split('T')[0];
      })
      .reduce((sum, order) => sum + (order.pricing?.total || 0), 0);
    
    const thisMonthRevenue = ordersWithPricing
      .filter(order => {
        const orderDate = new Date(order.created_at);
        return orderDate.getFullYear() === today.getFullYear() && orderDate.getMonth() === today.getMonth();
      })
      .reduce((sum, order) => sum + (order.pricing?.total || 0), 0);
    
    console.log(`💰 Total Revenue: ₹${totalRevenue}`);
    console.log(`💰 Today's Revenue: ₹${todayRevenue}`);
    console.log(`💰 This Month's Revenue: ₹${thisMonthRevenue}`);
    
    // Get order trends (first 5 orders)
    const orderTrends = await prisma.order.findMany({
      take: 5,
      orderBy: {
        created_at: 'desc',
      },
      include: {
        pricing: true,
        payment: true,
      },
    });
    
    console.log('\n📊 Order Trends (Last 5 Orders):');
    orderTrends.forEach((order, index) => {
      const orderDate = new Date(order.created_at);
      console.log(`  ${index + 1}. Order ${order.id.slice(-8)} - ₹${order.pricing?.total || 0} - ${order.status} - ${orderDate.toISOString().split('T')[0]}`);
    });
    
    // Get category trends
    const categoryOrders = await prisma.order.findMany({
      include: {
        order_items: {
          include: {
            product_color: {
              include: {
                product: {
                  include: {
                    category: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    
    const categoryCounts = {};
    categoryOrders.forEach(order => {
      order.order_items.forEach(item => {
        const categoryName = item.product_color?.product?.category?.title || 'Unknown';
        categoryCounts[categoryName] = (categoryCounts[categoryName] || 0) + 1;
      });
    });
    
    console.log('\n🏷️ Category Trends:');
    Object.entries(categoryCounts)
      .sort(([,a], [,b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`  ${category}: ${count} orders`);
      });
    
    console.log('\n✅ Dashboard test completed successfully!');
    console.log('🎯 The admin dashboard should now display this data.');
    
  } catch (error) {
    console.error('❌ Error testing dashboard:', error);
  } finally {
    await prisma.$disconnect();
  }
};

testDashboardDirect(); 