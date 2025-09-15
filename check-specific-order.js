const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkSpecificOrder() {
  try {
    console.log('🔍 Checking specific order data...\n');

    // Get the specific order
    const orderId = '689eb626d8052a476bdca2de';
    
    const order = await prisma.order.findUnique({
      where: { id: orderId },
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

    if (!order) {
      console.log('❌ Order not found');
      return;
    }

    console.log('📋 Order Details:');
    console.log(`Order ID: ${order.id}`);
    console.log(`Status: ${order.status}`);
    console.log(`Created: ${order.created_at}`);
    console.log('');

    console.log('🔍 Order Items:');
    order.order_items.forEach((item, index) => {
      console.log(`\nItem ${index + 1}:`);
      console.log(`- Frame Only: ${item.frame_only}`);
      console.log(`- Unit Price: ${item.price}`);
      console.log(`- Discount: ${item.discount}`);
      console.log(`- Quantity: ${item.quantity}`);
      
      console.log('\n📦 Product Color:');
      const productColor = item.product_color;
      console.log(`- Model Number: ${productColor?.model_number}`);
      console.log(`- Product Name: ${productColor?.product?.model_name}`);
      console.log(`- Product Price: ${productColor?.product?.price}`);
      console.log(`- Product Listing Price: ${productColor?.product?.listing_price}`);
      
      console.log('\n👓 Lens Details:');
      const lensDetail = item.lens_detail;
      if (lensDetail && Object.keys(lensDetail).length > 0) {
        console.log(`- Title: ${lensDetail.title}`);
        console.log(`- Price: ${lensDetail.price}`);
        console.log(`- Thickness: ${lensDetail.thickness}`);
        console.log(`- Power Range: ${lensDetail.power_range}`);
        console.log(`- Blue Light Blocker: ${lensDetail.blue_light_blocker}`);
        console.log(`- Anti Reflection: ${lensDetail.anti_reflection}`);
        console.log(`- UV Protection: ${lensDetail.uv_protection}`);
      } else {
        console.log('- No lens details found (empty or null)');
      }
      
      console.log('\n🔧 Lens Feature:');
      const lensFeature = item.lens_feature;
      if (lensFeature && Object.keys(lensFeature).length > 0) {
        console.log(`- Title: ${lensFeature.title}`);
        console.log(`- ID: ${lensFeature.id}`);
      } else {
        console.log('- No lens feature found (empty or null)');
      }
      
      console.log('\n⚡ Power Type:');
      const powerType = item.power_type;
      if (powerType && Object.keys(powerType).length > 0) {
        console.log(`- Title: ${powerType.title}`);
        console.log(`- ID: ${powerType.id}`);
      } else {
        console.log('- No power type found (empty or null)');
      }
      
      console.log('\n💰 Taxes:');
      item.taxes.forEach((tax, taxIndex) => {
        console.log(`- Tax ${taxIndex + 1}: ${tax.name} (${tax.tax_type}) - ${tax.tax_rate}% - ₹${tax.tax_amount}`);
      });
    });

    console.log('\n📊 Pricing:');
    if (order.pricing) {
      console.log(`- Base Subtotal: ${order.pricing.base_subtotal}`);
      console.log(`- Subtotal: ${order.pricing.subtotal}`);
      console.log(`- Discount on MRP: ${order.pricing.discount_on_mrp}`);
      console.log(`- Lens Detail Price: ${order.pricing.lens_detail_price}`);
      console.log(`- Shipping Price: ${order.pricing.shipping_price}`);
      console.log(`- Total: ${order.pricing.total}`);
    }

    // Check if there's an invoice for this order
    const invoice = await prisma.invoice.findUnique({
      where: { order_id: orderId },
      include: {
        invoice_items: {
          include: {
            taxes: true,
          },
        },
      },
    });

    if (invoice) {
      console.log('\n🧾 Invoice Details:');
      console.log(`Invoice Number: ${invoice.invoice_number}`);
      console.log(`Status: ${invoice.status}`);
      console.log(`Subtotal: ${invoice.subtotal}`);
      console.log(`Tax Total: ${invoice.tax_total}`);
      console.log(`Grand Total: ${invoice.grand_total}`);
      
      console.log('\n📦 Invoice Items:');
      invoice.invoice_items.forEach((item, index) => {
        console.log(`\nInvoice Item ${index + 1}:`);
        console.log(`- Product Name: ${item.product_name}`);
        console.log(`- Unit Price: ${item.unit_price}`);
        console.log(`- Discount: ${item.discount_amount}`);
        console.log(`- Total Amount: ${item.total_amount}`);
        
        console.log('\n👓 Invoice Lens Details:');
        const lensDetail = item.lens_detail;
        if (lensDetail && Object.keys(lensDetail).length > 0) {
          console.log(`- Title: ${lensDetail.title}`);
          console.log(`- Price: ${lensDetail.price}`);
        } else {
          console.log('- No lens details found in invoice (empty or null)');
        }

        console.log('\n💰 Invoice Taxes:');
        item.taxes.forEach((tax, taxIndex) => {
          console.log(`- Tax ${taxIndex + 1}: ${tax.tax_name} (${tax.tax_type}) - ${tax.tax_rate}% - ₹${tax.tax_amount}`);
        });
      });
    } else {
      console.log('\n❌ No invoice found for this order');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkSpecificOrder(); 