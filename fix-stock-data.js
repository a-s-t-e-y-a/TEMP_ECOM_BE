const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixStockData() {
  console.log('🔧 Fixing stock data issues...\n');

  try {
    // 1. Find all product colors with null or undefined stock_quantity
    const nullStockProducts = await prisma.productColor.findMany({
      where: {
        OR: [
          { stock_quantity: null },
          { stock_quantity: undefined }
        ]
      },
      include: {
        product: {
          select: {
            model_name: true,
            slug: true
          }
        },
        colors: {
          select: {
            name: true
          }
        }
      }
    });

    console.log(`📊 Found ${nullStockProducts.length} product colors with null/undefined stock_quantity`);

    if (nullStockProducts.length > 0) {
      console.log('\n🔧 Fixing null/undefined stock quantities...');
      
      // Update all null/undefined stock quantities to 0
      const updateResult = await prisma.productColor.updateMany({
        where: {
          OR: [
            { stock_quantity: null },
            { stock_quantity: undefined }
          ]
        },
        data: {
          stock_quantity: 0
        }
      });

      console.log(`✅ Updated ${updateResult.count} product colors with null/undefined stock to 0`);
    }

    // 2. Find products with negative stock quantities
    const negativeStockProducts = await prisma.productColor.findMany({
      where: {
        stock_quantity: {
          lt: 0
        }
      },
      include: {
        product: {
          select: {
            model_name: true,
            slug: true
          }
        },
        colors: {
          select: {
            name: true
          }
        }
      }
    });

    console.log(`\n📊 Found ${negativeStockProducts.length} product colors with negative stock_quantity`);

    if (negativeStockProducts.length > 0) {
      console.log('\n🔧 Fixing negative stock quantities...');
      
      // Update all negative stock quantities to 0
      const updateResult = await prisma.productColor.updateMany({
        where: {
          stock_quantity: {
            lt: 0
          }
        },
        data: {
          stock_quantity: 0
        }
      });

      console.log(`✅ Updated ${updateResult.count} product colors with negative stock to 0`);
    }

    // 3. Show final stock summary
    const stockSummary = await prisma.productColor.groupBy({
      by: ['stock_quantity'],
      _count: {
        stock_quantity: true
      },
      orderBy: {
        stock_quantity: 'asc'
      }
    });

    console.log('\n📈 Final Stock Quantity Summary:');
    stockSummary.forEach((item) => {
      const stockValue = item.stock_quantity === null ? 'NULL' : item.stock_quantity;
      console.log(`   Stock ${stockValue}: ${item._count.stock_quantity} products`);
    });

    // 4. Show products that should be in stock
    const productsWithStock = await prisma.productColor.findMany({
      where: {
        stock_quantity: {
          gt: 0
        }
      },
      include: {
        product: {
          select: {
            model_name: true,
            slug: true
          }
        },
        colors: {
          select: {
            name: true
          }
        }
      },
      take: 10
    });

    console.log(`\n✅ Products with stock (showing first 10):`);
    productsWithStock.forEach((product, index) => {
      console.log(`   ${index + 1}. ${product.product.model_name} (${product.colors.map(c => c.name).join(', ')}) - Stock: ${product.stock_quantity}`);
    });

    // 5. Show products that are out of stock
    const productsOutOfStock = await prisma.productColor.findMany({
      where: {
        stock_quantity: 0
      },
      include: {
        product: {
          select: {
            model_name: true,
            slug: true
          }
        },
        colors: {
          select: {
            name: true
          }
        }
      },
      take: 10
    });

    console.log(`\n❌ Products out of stock (showing first 10):`);
    productsOutOfStock.forEach((product, index) => {
      console.log(`   ${index + 1}. ${product.product.model_name} (${product.colors.map(c => c.name).join(', ')}) - Stock: ${product.stock_quantity}`);
    });

    console.log('\n🎉 Stock data fix completed successfully!');
    console.log('\n💡 Next steps:');
    console.log('   1. Update stock quantities in the admin panel for products that should be in stock');
    console.log('   2. Deploy the latest frontend and backend changes');
    console.log('   3. Clear any caching if necessary');

  } catch (error) {
    console.error('❌ Error fixing stock data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the fix
fixStockData(); 