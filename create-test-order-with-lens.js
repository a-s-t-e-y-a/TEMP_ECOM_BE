const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createTestOrderWithLens() {
  try {
    console.log('🔍 Creating test order with lens details...\n');

    // First, let's find a user and a product color
    const user = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });

    if (!user) {
      console.log('❌ Admin user not found');
      return;
    }

    // Find a product color
    const productColor = await prisma.productColor.findFirst({
      include: {
        product: true,
        colors: true,
        images: true
      }
    });

    if (!productColor) {
      console.log('❌ No product color found');
      return;
    }

    // Find a lens detail
    const lensDetail = await prisma.lensDetail.findFirst({
      include: {
        lens_feature: true
      }
    });

    if (!lensDetail) {
      console.log('❌ No lens detail found');
      return;
    }

    // Find a power type
    const powerType = await prisma.powerType.findFirst();

    if (!powerType) {
      console.log('❌ No power type found');
      return;
    }

    console.log('📋 Found data:');
    console.log(`- User: ${user.email}`);
    console.log(`- Product: ${productColor.product.model_name}`);
    console.log(`- Lens: ${lensDetail.title} (₹${lensDetail.price})`);
    console.log(`- Power Type: ${powerType.title}`);
    console.log('');

    // Create order with lens details
    const order = await prisma.order.create({
      data: {
        user_id: user.id,
        status: 'confirmed',
        created_at: new Date(),
        updated_at: new Date(),
        notes: 'Test order with lens details',
        order_items: {
          create: {
            product_color: {
              id: productColor.id,
              color: productColor.colors?.map((c) => ({
                color: c.color,
                name: c.name,
              })),
              model_number: productColor.model_number,
              product: {
                id: productColor.product.id,
                model_name: productColor.product.model_name,
                listing_price: productColor.product.listing_price,
                price: productColor.product.price,
                discount_percent: productColor.product.discount_percent,
                slug: productColor.product.slug,
                lens_height: productColor.product.lens_height,
                lens_width: productColor.product.lens_width,
                frame_width: productColor.product.frame_width,
              },
              thumbnail: productColor.images.find(
                (image) => image.fieldname === 'thumbnail',
              )?.url || '',
            },
            power_type: {
              id: powerType.id,
              title: powerType.title,
            },
            lens_feature: {
              id: lensDetail.lens_feature?.id || '',
              title: lensDetail.lens_feature?.title || '',
            },
            lens_detail: {
              id: lensDetail.id,
              title: lensDetail.title,
              price: lensDetail.price,
              thickness: lensDetail.thickness,
              power_range: lensDetail.power_range,
              blue_light_blocker: lensDetail.blue_light_blocker,
              anti_reflection: lensDetail.anti_reflection,
              uv_protection: lensDetail.uv_protection,
            },
            frame_only: false,
            prescription: {
              type: 'fillup',
              right_sph: '2.50',
              left_sph: '2.25',
              right_cyl: '0.50',
              left_cyl: '0.75',
              right_axis: '90',
              left_axis: '85',
              right_add: '1.50',
              left_add: '1.50',
            },
            quantity: 1,
            price: productColor.product.price + lensDetail.price, // Frame + Lens price
            discount: 500, // ₹500 discount
            taxes: {
              create: [
                {
                  name: 'CGST',
                  tax_type: 'CGST',
                  tax_rate: 9,
                  tax_amount: ((productColor.product.price + lensDetail.price - 500) * 9) / 100,
                },
                {
                  name: 'SGST',
                  tax_type: 'SGST',
                  tax_rate: 9,
                  tax_amount: ((productColor.product.price + lensDetail.price - 500) * 9) / 100,
                }
              ]
            }
          }
        },
        pricing: {
          create: {
            base_subtotal: productColor.product.listing_price + lensDetail.price,
            subtotal: productColor.product.price + lensDetail.price,
            discount_on_mrp: 500,
            lens_detail_price: lensDetail.price,
            shipping_price: 0,
            total: productColor.product.price + lensDetail.price - 500 + (((productColor.product.price + lensDetail.price - 500) * 18) / 100),
          }
        },
        payment: {
          create: {
            status: 'completed',
            mode: 'online',
            provider: 'razorpay',
            transaction_id: `test_txn_${Date.now()}`,
            paid_at: new Date()
          }
        }
      },
      include: {
        order_items: {
          include: {
            taxes: true,
          },
        },
        pricing: true,
        payment: true,
      },
    });

    console.log('✅ Test order created successfully!');
    console.log(`Order ID: ${order.id}`);
    console.log(`Status: ${order.status}`);
    console.log(`Total Amount: ₹${order.pricing.total}`);
    console.log(`Lens Price: ₹${lensDetail.price}`);
    console.log(`Frame Price: ₹${productColor.product.price}`);
    console.log(`Discount: ₹500`);
    console.log(`Taxes: CGST ₹${((productColor.product.price + lensDetail.price - 500) * 9) / 100}, SGST ₹${((productColor.product.price + lensDetail.price - 500) * 9) / 100}`);
    console.log('');
    console.log('🔗 You can now view the invoice at:');
    console.log(`http://localhost:3000/admin/orders/${order.id}/invoice`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestOrderWithLens(); 