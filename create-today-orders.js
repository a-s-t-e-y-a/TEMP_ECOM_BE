const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const createTodayOrders = async () => {
  try {
    console.log('Creating orders for today...');
    
    // Get admin user
    const adminUser = await prisma.user.findFirst({
      where: { type: 'admin' }
    });
    
    if (!adminUser) {
      console.log('❌ No admin user found');
      return;
    }
    
    console.log('Using admin user ID:', adminUser.id);
    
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
    console.log('Using product:', product.name, 'with color ID:', productColor.id);
    
    // Create orders for today
    const today = new Date();
    const orderData = [
      {
        status: 'confirmed',
        pricing: { subtotal: 1500, total: 1650, base_subtotal: 2000, discount_on_mrp: 500 },
        payment: { method: 'COD', status: 'completed' }
      },
      {
        status: 'delivered',
        pricing: { subtotal: 2000, total: 2200, base_subtotal: 2500, discount_on_mrp: 500 },
        payment: { method: 'online', status: 'completed' }
      },
      {
        status: 'initiated',
        pricing: { subtotal: 1200, total: 1320, base_subtotal: 1500, discount_on_mrp: 300 },
        payment: { method: 'COD', status: 'pending' }
      }
    ];
    
    for (let i = 0; i < orderData.length; i++) {
      const data = orderData[i];
      
      const order = await prisma.order.create({
        data: {
          user_id: adminUser.id,
          status: data.status,
          created_at: today,
          updated_at: today,
          pricing: {
            create: {
              subtotal: data.pricing.subtotal,
              total: data.pricing.total,
              base_subtotal: data.pricing.base_subtotal,
              discount_on_mrp: data.pricing.discount_on_mrp
            }
          },
          payment: {
            create: {
              mode: data.payment.method === 'COD' ? 'cod' : 'online',
              status: data.payment.status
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
      
      console.log(`✅ Created today's order: ${order.id} with status: ${data.status}, amount: ₹${data.pricing.total}`);
    }
    
    // Test dashboard stats
    console.log('\n🔍 Testing dashboard stats...');
    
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
    
    const todayRevenue = await prisma.order.aggregate({
      where: {
        created_at: {
          gte: todayStart,
          lte: todayEnd
        }
      },
      _sum: {
        total: true
      }
    });
    
    console.log(`📈 Today's Orders: ${todayOrders}`);
    console.log(`💰 Today's Revenue: ₹${todayRevenue._sum.total || 0}`);
    
    console.log('\n✅ Today\'s orders created successfully!');
    console.log('🎯 The dashboard should now show today\'s data.');
    
  } catch (error) {
    console.error('❌ Error creating today\'s orders:', error);
  } finally {
    await prisma.$disconnect();
  }
};

createTodayOrders(); 