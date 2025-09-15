const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createComprehensiveOrders() {
  try {
    // Find admin user
    const adminUser = await prisma.user.findFirst({ 
      where: { type: 'admin' } 
    });

    if (!adminUser) {
      console.log('❌ No admin user found');
      return;
    }

    console.log('✅ Found admin user:', adminUser.email);

    // Find a product with colors
    const product = await prisma.product.findFirst({
      include: {
        product_colors: {
          include: {
            colors: true
          }
        },
        category: true,
        shape: true,
        frame_material: true
      }
    });

    if (!product || !product.product_colors.length) {
      console.log('❌ No product with colors found');
      return;
    }

    const productColor = product.product_colors[0];
    console.log('✅ Found product:', product.model_name);

    // Create comprehensive order items with different scenarios
    const orderItems = [
      // Frame with lens and prescription
      {
        product_color: {
          id: productColor.id,
          model_number: productColor.model_number,
          colors: productColor.colors,
          product: {
            model_name: product.model_name,
            category: product.category,
            shape: product.shape,
            frame_material: product.frame_material,
            frame_style: product.frame_style,
            gender: product.gender
          }
        },
        frame_only: false,
        power_type: {
          type: 'single_vision',
          sphere_right: -2.5,
          sphere_left: -2.25,
          cylinder_right: -0.5,
          cylinder_left: -0.75,
          axis_right: 90,
          axis_left: 85,
          add_power: null
        },
        lens_feature: {
          anti_reflective: true,
          blue_light_filter: true,
          photochromic: false,
          scratch_resistant: true,
          uv_protection: true
        },
        lens_detail: {
          material: 'polycarbonate',
          index: 1.59,
          coating: 'multi_coated',
          thickness: 'thin'
        },
        prescription: {
          type: 'manual',
          pupillary_distance: 62,
          segment_height: 18,
          frame_size: 'medium'
        },
        quantity: 1,
        price: 4500,
        discount: 500
      },
      // Frame only (sunglasses)
      {
        product_color: {
          id: productColor.id,
          model_number: productColor.model_number,
          colors: productColor.colors,
          product: {
            model_name: product.model_name,
            category: product.category,
            shape: product.shape,
            frame_material: product.frame_material,
            frame_style: product.frame_style,
            gender: product.gender
          }
        },
        frame_only: true,
        power_type: {},
        lens_feature: {},
        lens_detail: {},
        prescription: null,
        quantity: 1,
        price: 2500,
        discount: 200
      },
      // Progressive lens with photo prescription
      {
        product_color: {
          id: productColor.id,
          model_number: productColor.model_number,
          colors: productColor.colors,
          product: {
            model_name: product.model_name,
            category: product.category,
            shape: product.shape,
            frame_material: product.frame_material,
            frame_style: product.frame_style,
            gender: product.gender
          }
        },
        frame_only: false,
        power_type: {
          type: 'progressive',
          sphere_right: -1.5,
          sphere_left: -1.75,
          cylinder_right: -0.25,
          cylinder_left: -0.5,
          axis_right: 88,
          axis_left: 92,
          add_power: 1.25
        },
        lens_feature: {
          anti_reflective: true,
          blue_light_filter: false,
          photochromic: true,
          scratch_resistant: true,
          uv_protection: true
        },
        lens_detail: {
          material: 'high_index',
          index: 1.67,
          coating: 'premium_coated',
          thickness: 'ultra_thin'
        },
        prescription: {
          type: 'photo',
          image: 'https://example.com/prescription-image.jpg',
          notes: 'Progressive lens prescription with photo'
        },
        quantity: 1,
        price: 6500,
        discount: 800
      }
    ];

    // Create orders with these comprehensive items
    for (let i = 0; i < orderItems.length; i++) {
      const itemData = orderItems[i];
      
      // Create order
      const order = await prisma.order.create({
        data: {
          user_id: adminUser.id,
          status: i === 0 ? 'confirmed' : (i === 1 ? 'initiated' : 'delivered'),
          created_at: new Date(Date.now() - i * 24 * 60 * 60 * 1000), // Different dates
          updated_at: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
          notes: `Test order ${i + 1} with comprehensive details`,
          order_items: {
            create: {
              product_color: itemData.product_color,
              power_type: itemData.power_type,
              lens_feature: itemData.lens_feature,
              lens_detail: itemData.lens_detail,
              prescription: itemData.prescription,
              frame_only: itemData.frame_only,
              quantity: itemData.quantity,
              price: itemData.price,
              discount: itemData.discount
            }
          },
          pricing: {
            create: {
              base_subtotal: itemData.price + itemData.discount,
              subtotal: itemData.price,
              discount_on_mrp: itemData.discount,
              lens_detail_price: itemData.frame_only ? 0 : itemData.price * 0.6,
              shipping_price: 0,
              total: itemData.price
            }
          },
          payment: {
            create: {
              status: i === 0 ? 'completed' : (i === 1 ? 'pending' : 'completed'),
              mode: i === 1 ? 'cod' : 'online',
              provider: i === 1 ? null : 'razorpay',
              transaction_id: i === 1 ? null : `txn_${Date.now()}_${i}`,
              paid_at: i === 1 ? null : new Date()
            }
          }
        }
      });

      console.log(`✅ Created comprehensive order: ${order.id}`);
    }

    console.log('✅ Comprehensive test orders created successfully');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createComprehensiveOrders(); 