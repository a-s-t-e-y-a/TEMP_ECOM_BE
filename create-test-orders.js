const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createTestOrders() {
  try {
    console.log('🗑️ Deleting all existing orders...\n');

    // Delete all existing orders (this will cascade delete related data)
    const deleteResult = await prisma.order.deleteMany({});
    console.log(`✅ Deleted ${deleteResult.count} existing orders`);

    // Get admin user
    const adminUser = await prisma.user.findFirst({
      where: { email: 'admin@akkukachasma.com' }
    });

    if (!adminUser) {
      console.log('❌ Admin user not found');
      return;
    }

    console.log('\n🔧 Creating test orders...\n');

    // Test Order 1: Order with Lens Details
    console.log('📦 Creating Order 1: Frame + Lens Details');
    const order1 = await createOrderWithLens(adminUser.id);
    console.log(`✅ Order 1 created: ${order1.id}`);

    // Test Order 2: Frame Only
    console.log('\n📦 Creating Order 2: Frame Only');
    const order2 = await createFrameOnlyOrder(adminUser.id);
    console.log(`✅ Order 2 created: ${order2.id}`);

    // Test Order 3: Sunglass Order
    console.log('\n📦 Creating Order 3: Sunglass Order');
    const order3 = await createSunglassOrder(adminUser.id);
    console.log(`✅ Order 3 created: ${order3.id}`);

    console.log('\n🎉 All test orders created successfully!');
    console.log('\n📋 Order Summary:');
    console.log(`Order 1 (Frame + Lens): ${order1.id}`);
    console.log(`Order 2 (Frame Only): ${order2.id}`);
    console.log(`Order 3 (Sunglass): ${order3.id}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function createOrderWithLens(userId) {
  // Get a product with lens details
  const productColor = await prisma.productColor.findFirst({
    include: {
      product: {
        include: {
          category: true
        }
      }
    }
  });

  const lensDetail = await prisma.lensDetail.findFirst();
  const lensFeature = await prisma.lensFeature.findFirst();
  const powerType = await prisma.powerType.findFirst();

  // Create order with lens details
  const order = await prisma.order.create({
    data: {
      user: { connect: { id: userId } },
      status: 'confirmed',
      order_items: {
        create: {
          product_color: { connect: { id: productColor.id } },
          lens_detail: lensDetail,
          lens_feature: lensFeature,
          power_type: powerType,
          frame_only: false,
          price: productColor.product.price + lensDetail.price,
          quantity: 1,
          discount: 500,
          taxes: {
            create: [
              {
                name: 'CGST',
                tax_type: 'GST',
                tax_rate: 9,
                tax_amount: ((productColor.product.price + lensDetail.price - 500) * 9) / 100 / 2,
              },
              {
                name: 'SGST',
                tax_type: 'GST',
                tax_rate: 9,
                tax_amount: ((productColor.product.price + lensDetail.price - 500) * 9) / 100 / 2,
              }
            ]
          }
        }
      },
      payment: {
        create: {
          mode: 'online',
          status: 'completed',
          provider: 'razorpay',
          transaction_id: 'test_txn_1',
          paid_at: new Date()
        }
      }
    },
    include: {
      order_items: {
        include: {
          taxes: true
        }
      }
    }
  });

  // Create pricing
  const subtotal = productColor.product.price + lensDetail.price;
  const discount = 500;
  const taxAmount = ((subtotal - discount) * 18) / 100;
  const total = subtotal - discount + taxAmount;

  await prisma.orderPricing.create({
    data: {
      order_id: order.id,
      base_subtotal: subtotal,
      subtotal: subtotal,
      discount_on_mrp: discount,
      lens_detail_price: lensDetail.price,
      shipping_price: 0,
      total: total
    }
  });

  return order;
}

async function createFrameOnlyOrder(userId) {
  // Get a product for frame only
  const productColor = await prisma.productColor.findFirst({
    include: {
      product: {
        include: {
          category: true
        }
      }
    }
  });

  // Create frame only order
  const order = await prisma.order.create({
    data: {
      user: { connect: { id: userId } },
      status: 'confirmed',
      order_items: {
        create: {
          product_color: { connect: { id: productColor.id } },
          frame_only: true,
          price: productColor.product.price,
          quantity: 1,
          discount: 200,
          taxes: {
            create: [
              {
                name: 'CGST',
                tax_type: 'GST',
                tax_rate: 9,
                tax_amount: ((productColor.product.price - 200) * 9) / 100 / 2,
              },
              {
                name: 'SGST',
                tax_type: 'GST',
                tax_rate: 9,
                tax_amount: ((productColor.product.price - 200) * 9) / 100 / 2,
              }
            ]
          }
        }
      },
      payment: {
        create: {
          mode: 'online',
          status: 'completed',
          provider: 'razorpay',
          transaction_id: 'test_txn_2',
          paid_at: new Date()
        }
      }
    },
    include: {
      order_items: {
        include: {
          taxes: true
        }
      }
    }
  });

  // Create pricing
  const subtotal = productColor.product.price;
  const discount = 200;
  const taxAmount = ((subtotal - discount) * 18) / 100;
  const total = subtotal - discount + taxAmount;

  await prisma.orderPricing.create({
    data: {
      order_id: order.id,
      base_subtotal: subtotal,
      subtotal: subtotal,
      discount_on_mrp: discount,
      lens_detail_price: 0,
      shipping_price: 0,
      total: total
    }
  });

  return order;
}

async function createSunglassOrder(userId) {
  // Get a sunglass product (assuming category name contains 'sunglass' or similar)
  const productColor = await prisma.productColor.findFirst({
    include: {
      product: {
        include: {
          category: true
        }
      }
    },
    where: {
      product: {
        category: {
          name: {
            contains: 'sunglass',
            mode: 'insensitive'
          }
        }
      }
    }
  });

  // If no sunglass category found, use any product
  const finalProductColor = productColor || await prisma.productColor.findFirst({
    include: {
      product: {
        include: {
          category: true
        }
      }
    }
  });

  // Create sunglass order (frame only, no lens)
  const order = await prisma.order.create({
    data: {
      user: { connect: { id: userId } },
      status: 'confirmed',
      order_items: {
        create: {
          product_color: { connect: { id: finalProductColor.id } },
          frame_only: true,
          price: finalProductColor.product.price,
          quantity: 1,
          discount: 0,
          taxes: {
            create: [
              {
                name: 'CGST',
                tax_type: 'GST',
                tax_rate: 9,
                tax_amount: (finalProductColor.product.price * 9) / 100 / 2,
              },
              {
                name: 'SGST',
                tax_type: 'GST',
                tax_rate: 9,
                tax_amount: (finalProductColor.product.price * 9) / 100 / 2,
              }
            ]
          }
        }
      },
      payment: {
        create: {
          mode: 'cod',
          status: 'pending',
          provider: 'cod',
          transaction_id: 'test_txn_3'
        }
      }
    },
    include: {
      order_items: {
        include: {
          taxes: true
        }
      }
    }
  });

  // Create pricing
  const subtotal = finalProductColor.product.price;
  const discount = 0;
  const taxAmount = (subtotal * 18) / 100;
  const total = subtotal + taxAmount;

  await prisma.orderPricing.create({
    data: {
      order_id: order.id,
      base_subtotal: subtotal,
      subtotal: subtotal,
      discount_on_mrp: discount,
      lens_detail_price: 0,
      shipping_price: 0,
      total: total
    }
  });

  return order;
}

createTestOrders(); 