const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function regenerateInvoice() {
  try {
    console.log('🔄 Regenerating invoice...\n');

    // Get the specific order
    const orderId = '689eb626d8052a476bdca2de';
    
    // Find existing invoice
    const existingInvoice = await prisma.invoice.findUnique({
      where: { order_id: orderId },
    });

    if (existingInvoice) {
      console.log('🗑️ Deleting existing invoice...');
      
      // Delete invoice items and taxes first
      await prisma.invoiceItemTax.deleteMany({
        where: {
          invoice_item: {
            invoice_id: existingInvoice.id
          }
        }
      });
      
      await prisma.invoiceItem.deleteMany({
        where: { invoice_id: existingInvoice.id }
      });
      
      // Delete invoice history
      await prisma.invoiceHistory.deleteMany({
        where: { invoice_id: existingInvoice.id }
      });
      
      // Delete the invoice
      await prisma.invoice.delete({
        where: { id: existingInvoice.id }
      });
      
      console.log('✅ Existing invoice deleted');
    }

    console.log('🔄 Creating new invoice...');
    
    // Get the order with all details
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        order_items: {
          include: {
            taxes: true,
          },
        },
        pricing: true,
        user: true,
        address: true,
      },
    });

    if (!order) {
      console.log('❌ Order not found');
      return;
    }

    // Generate new invoice number
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    const invoiceNumber = `INV-${timestamp}-${random}`;

    // Create new invoice
    const invoice = await prisma.invoice.create({
      data: {
        invoice_number: invoiceNumber,
        order_id: orderId,
        status: 'issued',
        issued_date: new Date(),
        subtotal: order.pricing?.subtotal || 0,
        tax_total: 0, // Will be calculated from items
        discount_total: order.pricing?.discount_on_mrp || 0,
        shipping_total: order.pricing?.shipping_price || 0,
        grand_total: order.pricing?.total || 0,
        notes: order.notes,
        terms_conditions: 'Payment is due within 30 days of invoice date.',
      },
    });

    console.log(`✅ New invoice created: ${invoiceNumber}`);

    // Create invoice items from order items
    const invoiceItems = await Promise.all(
      order.order_items.map(async (orderItem) => {
        const productColor = orderItem.product_color;
        
        // Calculate tax amounts from order item taxes
        const itemTaxes = orderItem.taxes || [];
        const totalTaxAmount = itemTaxes.reduce((sum, tax) => sum + (tax.tax_amount || 0), 0);
        
        // Calculate frame price (separate from lens price)
        const framePrice = productColor?.product?.price || 0;
        const lensPrice = orderItem.lens_detail?.price || 0;
        const totalPrice = framePrice + lensPrice;
        
        console.log(`📦 Creating invoice item:`);
        console.log(`  - Product: ${productColor?.product?.model_name}`);
        console.log(`  - Frame Price: ₹${framePrice}`);
        console.log(`  - Lens Price: ₹${lensPrice}`);
        console.log(`  - Total Price: ₹${totalPrice}`);
        console.log(`  - Discount: ₹${orderItem.discount || 0}`);
        console.log(`  - Taxes: ₹${totalTaxAmount}`);
        
        const invoiceItem = await prisma.invoiceItem.create({
          data: {
            invoice_id: invoice.id,
            product_name: productColor?.product?.model_name || 'Product',
            product_sku: productColor?.model_number || 'N/A',
            product_color: orderItem.product_color,
            power_type: orderItem.power_type,
            lens_feature: orderItem.lens_feature,
            lens_detail: orderItem.lens_detail,
            frame_only: orderItem.frame_only,
            prescription: orderItem.prescription,
            unit_price: totalPrice, // Total price (frame + lens)
            quantity: orderItem.quantity,
            subtotal: totalPrice * orderItem.quantity,
            discount_amount: orderItem.discount || 0,
            tax_amount: totalTaxAmount,
            total_amount: (totalPrice * orderItem.quantity) - (orderItem.discount || 0),
          },
        });

        // Create tax entries for this invoice item
        if (itemTaxes.length > 0) {
          await Promise.all(
            itemTaxes.map(async (tax) => {
              await prisma.invoiceItemTax.create({
                data: {
                  invoice_item_id: invoiceItem.id,
                  tax_name: tax.name || 'Tax',
                  tax_type: tax.tax_type,
                  tax_rate: tax.tax_rate,
                  tax_amount: tax.tax_amount,
                  tax_description: `Tax on ${productColor?.product?.model_name || 'Product'}`,
                },
              });
            })
          );
        }

        return invoiceItem;
      })
    );

    // Calculate total tax amount from all invoice items
    const totalTaxAmount = invoiceItems.reduce((sum, item) => sum + item.tax_amount, 0);

    // Update invoice with calculated tax total
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        tax_total: totalTaxAmount,
      },
    });

    // Create invoice history entry
    await prisma.invoiceHistory.create({
      data: {
        invoice_id: invoice.id,
        action: 'created',
        description: 'Invoice regenerated with correct pricing',
        changed_by_id: order.user_id,
      },
    });

    console.log('✅ Invoice regeneration completed!');
    console.log(`🔗 View invoice at: http://localhost:3000/admin/orders/${orderId}/invoice`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

regenerateInvoice(); 