import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { InvoiceStatus } from '@prisma/client';
import dayjs from 'lib/custom-dayjs';

@Injectable()
export class InvoiceService {
  constructor(private readonly prisma: PrismaService) {}

  private generateInvoiceNumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `INV-${timestamp}-${random}`;
  }

  async getCompanyInfo() {
    return await this.prisma.companyInfo.findFirst({
      orderBy: { created_at: 'desc' },
    });
  }

  async createInvoiceFromOrder(orderId: string, userId: string) {
    // Check if invoice already exists
    const existingInvoice = await this.prisma.invoice.findUnique({
      where: { order_id: orderId },
      include: {
        invoice_items: {
          include: {
            taxes: true,
          },
        },
      },
    });

    if (existingInvoice) {
      return existingInvoice;
    }

    // Fetch order with all related data
    const order = await this.prisma.order.findUnique({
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
      throw new Error('Order not found');
    }

    // Create invoice
    const invoice = await this.prisma.invoice.create({
      data: {
        invoice_number: this.generateInvoiceNumber(),
        order_id: orderId,
        status: InvoiceStatus.issued,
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

    // Create invoice items from order items
    const invoiceItems = await Promise.all(
      order.order_items.map(async (orderItem) => {
        const productColor = orderItem.product_color as any;
        
        // Calculate tax amounts from order item taxes
        const itemTaxes = orderItem.taxes || [];
        const totalTaxAmount = itemTaxes.reduce((sum, tax) => sum + (tax.tax_amount || 0), 0);
        
        // Calculate frame price (separate from lens price)
        const framePrice = productColor?.product?.price || 0;
        const lensPrice = (orderItem.lens_detail as any)?.price || 0;
        const totalPrice = framePrice + lensPrice;
        
        const invoiceItem = await this.prisma.invoiceItem.create({
          data: {
            invoice_id: invoice.id,
            product_name: productColor?.product?.model_name || 'Product',
            product_sku: productColor?.model_number || 'N/A',
            product_color: orderItem.product_color,
            power_type: orderItem.power_type,
            lens_feature: orderItem.lens_feature,
            lens_detail: orderItem.lens_detail,
            frame_only: orderItem.frame_only,
            // prescription: orderItem.prescription as any, // Commented out due to Prisma type issues
            unit_price: totalPrice, // Total price (frame + lens)
            quantity: orderItem.quantity,
            subtotal: totalPrice * orderItem.quantity,
            discount_amount: orderItem.discount || 0,
            tax_amount: totalTaxAmount, // Store calculated tax amount
            total_amount: (totalPrice * orderItem.quantity) - (orderItem.discount || 0),
          },
        });

        // Create tax entries for this invoice item
        if (itemTaxes.length > 0) {
          await Promise.all(
            itemTaxes.map(async (tax) => {
              await this.prisma.invoiceItemTax.create({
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
    await this.prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        tax_total: totalTaxAmount,
      },
    });

    // Create invoice history entry
    await this.prisma.invoiceHistory.create({
      data: {
        invoice_id: invoice.id,
        action: 'created',
        description: 'Invoice created from order',
        changed_by_id: userId,
      },
    });

    // Return complete invoice with items
    return this.getInvoiceById(invoice.id);
  }

  async getInvoiceById(invoiceId: string) {
    return this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        order: {
          include: {
            user: true,
            address: true,
            pricing: true,
          },
        },
        invoice_items: {
          include: {
            taxes: true,
          },
        },
        invoice_history: {
          include: {
            changed_by: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: {
            created_at: 'desc',
          },
        },
      },
    });
  }

  async getInvoiceByOrderId(orderId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { order_id: orderId },
      include: {
        order: {
          include: {
            user: true,
            address: true,
            pricing: true,
            order_items: {
              include: {
                taxes: true,
              },
            },
          },
        },
        invoice_items: {
          include: {
            taxes: true,
          },
        },
        invoice_history: {
          include: {
            changed_by: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: {
            created_at: 'desc',
          },
        },
      },
    });

    if (invoice && invoice.order) {
      // Hydrate prescription data for invoice view
      const hydratedOrderItems = await Promise.all(
        invoice.order.order_items.map(async (item) => {
          let parsedPrescription: any = null;

          try {
            // Handle both string and object prescription data
            if (typeof item.prescription === 'string') {
              parsedPrescription = JSON.parse(item.prescription);
            } else if (typeof item.prescription === 'object' && item.prescription !== null) {
              parsedPrescription = item.prescription;
            }
          } catch (error) {
            console.log('InvoiceService - Prescription parsing error:', error);
            // Prescription parsing error - continue with original data
          }

          const prescriptionHydration =
            parsedPrescription?.type === 'photo' && parsedPrescription.image
              ? {
                  image: await this.prisma.file.findUnique({
                    where: { id: parsedPrescription.image as string },
                    select: this.prisma.getFileSelection(),
                  }),
                }
              : {};

          return {
            ...item,
            prescription: parsedPrescription
              ? {
                  ...parsedPrescription,
                  ...prescriptionHydration,
                }
              : item.prescription,
          };
        }),
      );

      return {
        ...invoice,
        order: {
          ...invoice.order,
          order_items: hydratedOrderItems,
        },
      };
    }

    return invoice;
  }

  async updateInvoiceStatus(invoiceId: string, status: InvoiceStatus, userId: string, description?: string) {
    const invoice = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { status },
    });

    // Create history entry
    await this.prisma.invoiceHistory.create({
      data: {
        invoice_id: invoiceId,
        action: 'status_updated',
        description: description || `Invoice status updated to ${status}`,
        changed_by_id: userId,
      },
    });

    return invoice;
  }

  async getAllInvoices(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [invoices, total] = await Promise.all([
      this.prisma.invoice.findMany({
        skip,
        take: limit,
        include: {
          order: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: {
          created_at: 'desc',
        },
      }),
      this.prisma.invoice.count(),
    ]);

    return {
      invoices,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
} 