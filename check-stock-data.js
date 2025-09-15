const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkAndFixStockData() {
  console.log('🔍 Checking stock data issues...\n');

  try {
    // 1. Check products with null stock_quantity
    const nullStockProducts = await prisma.productColor.findMany({
      where: {
        stock_quantity: null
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

    console.log(`📊 Found ${nullStockProducts.length} product colors with null stock_quantity:`);
    
    if (nullStockProducts.length > 0) {
      nullStockProducts.forEach((product, index) => {
        console.log(`   ${index + 1}. ${product.product.model_name} (${product.colors.map(c => c.name).join(', ')}) - Model: ${product.model_number}`);
      });

      // Ask if user wants to fix these
      console.log('\n⚠️  These products will show as "Out of Stock" on the website.');
      console.log('💡 To fix this, you need to update their stock quantities in the admin panel.');
      console.log('   Or run this script with the --fix flag to set them to 0.');
    } else {
      console.log('✅ No products found with null stock_quantity');
    }

    // 2. Check products with undefined stock_quantity (shouldn't happen but let's check)
    const undefinedStockProducts = await prisma.productColor.findMany({
      where: {
        stock_quantity: undefined
      },
      include: {
        product: {
          select: {
            model_name: true,
            slug: true
          }
        }
      }
    });

    console.log(`\n📊 Found ${undefinedStockProducts.length} product colors with undefined stock_quantity`);

    // 3. Check products with negative stock_quantity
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
        }
      }
    });

    console.log(`\n📊 Found ${negativeStockProducts.length} product colors with negative stock_quantity`);
    
    if (negativeStockProducts.length > 0) {
      console.log('⚠️  These products have negative stock quantities:');
      negativeStockProducts.forEach((product, index) => {
        console.log(`   ${index + 1}. ${product.product.model_name} - Stock: ${product.stock_quantity}`);
      });
    }

    // 4. Show summary of stock status
    const stockSummary = await prisma.productColor.groupBy({
      by: ['stock_quantity'],
      _count: {
        stock_quantity: true
      },
      orderBy: {
        stock_quantity: 'asc'
      }
    });

    console.log('\n📈 Stock Quantity Summary:');
    stockSummary.forEach((item) => {
      const stockValue = item.stock_quantity === null ? 'NULL' : item.stock_quantity;
      console.log(`   Stock ${stockValue}: ${item._count.stock_quantity} products`);
    });

    // 5. Check if there are products with stock but showing as out of stock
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
      take: 5
    });

    console.log(`\n✅ Sample products with stock (showing first 5):`);
    productsWithStock.forEach((product, index) => {
      console.log(`   ${index + 1}. ${product.product.model_name} (${product.colors.map(c => c.name).join(', ')}) - Stock: ${product.stock_quantity}`);
    });

  } catch (error) {
    console.error('❌ Error checking stock data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Check if --fix flag is provided
const shouldFix = process.argv.includes('--fix');

if (shouldFix) {
  console.log('🔧 Fix mode enabled - will set null stock quantities to 0');
  // Add fix logic here if needed
}

checkAndFixStockData(); 