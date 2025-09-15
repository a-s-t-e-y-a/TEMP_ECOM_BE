const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const testDashboard = async () => {
  try {
    console.log('Testing dashboard functionality...');
    
    // Check if we have any orders
    const orderCount = await prisma.order.count();
    console.log(`Total orders in database: ${orderCount}`);
    
    if (orderCount === 0) {
      console.log('Creating test orders...');
      
      // Get admin user
      const adminUser = await prisma.user.findFirst({
        where: { type: 'admin' }
      });
      
      if (!adminUser) {
        console.log('❌ No admin user found');
        return;
      }
      
      // Get a product
      const product = await prisma.product.findFirst({
        include: {
          product_colors: {
            take: 1
          }
        }
      });
      
      if (!product || !product.product_colors.length) {
        console.log('❌ No products found');
        return;
      }
      
      const productColor = product.product_colors[0];
      
      // Create orders for different dates
      const dates = [
        new Date(), // today
        new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
        new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 1 month ago
      ];
      
      for (let i = 0; i < dates.length; i++) {
        const orderDate = dates[i];
        const order = await prisma.order.create({
          data: {
            user_id: adminUser.id,
            status: i % 2 === 0 ? 'confirmed' : 'delivered',
            created_at: orderDate,
            updated_at: orderDate,
            pricing: {
              create: {
                subtotal: 1000 + (i * 200),
                total: 1100 + (i * 200),
                base_subtotal: 1200 + (i * 200),
                discount_on_mrp: 200
              }
            },
            payment: {
              create: {
                mode: i % 2 === 0 ? 'cod' : 'online',
                status: 'completed'
              }
            },
            order_items: {
              create: {
                product_color: {
                  id: productColor.id,
                  model_number: productColor.model_number,
                  colors: productColor.colors || []
                },
                quantity: 1,
                price: product.price,
                frame_only: false,
                lens_detail: {},
                lens_feature: {},
                power_type: {},
                prescription: {}
              }
            }
          }
        });
        
        console.log(`✅ Created order: ${order.id} for ${orderDate.toISOString().split('T')[0]}`);
      }
    }
    
    // Test dashboard stats
    console.log('\n🔍 Testing dashboard stats...');
    
    const today = new Date();
    const todayStart = new Date(today.toISOString().split('T')[0] + 'T00:00:00.000Z');
    const todayEnd = new Date(today.toISOString().split('T')[0] + 'T23:59:59.999Z');
    
    const todayOrders = await prisma.order.count({
      where: {
        created_at: {
          gte: todayStart,
          lte: todayEnd
        }
      }
    });
    
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const thisMonthOrders = await prisma.order.count({
      where: {
        created_at: {
          gte: thisMonthStart
        }
      }
    });
    
    const totalOrders = await prisma.order.count();
    const totalRevenue = await prisma.order.aggregate({
      _sum: {
        total: true
      }
    });
    
    console.log(`📈 Today's Orders: ${todayOrders}`);
    console.log(`📈 This Month's Orders: ${thisMonthOrders}`);
    console.log(`📈 Total Orders: ${totalOrders}`);
    console.log(`💰 Total Revenue: ₹${totalRevenue._sum.total || 0}`);
    
    console.log('\n✅ Dashboard test completed!');
    
  } catch (error) {
    console.error('❌ Error testing dashboard:', error);
  } finally {
    await prisma.$disconnect();
  }
};

testDashboard(); 