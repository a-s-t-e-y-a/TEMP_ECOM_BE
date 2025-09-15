import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ICreateOrder,
  ICreateOrderPricing,
  IOrderLensFeature,
  IOrderPowerType,
  IUpdateCouponUsage,
  IUpdateOrderPaymentMode,
  IUpdatePricing,
  IUpdateOrderAddress,
  IGetPaybleOrder,
  IUpdateOrder,
  IOrderItem,
  IOrderLensDetail,
  IUpdateOrderItemsDiscount,
  IFindAll,
  ICount,
} from './types';
import { ICalculation, ICartItem } from 'src/cart/type';
import {
  Coupon,
  DiscountType,
  InvoiceTax,
  LensDetail,
  OrderPricing,
  Prisma,
  Product,
  ProductColor,
  OrderStatus,
} from '@prisma/client';
import { InputJsonValue } from '@prisma/client/runtime/library';
import { percentToAbsolute } from 'lib/utils';
import { isIntraStateTransaction, calculateGSTBreakdown } from '../config/company.config';
import { DelhiveryService } from '../delhivery/delhivery.service';

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delhiveryService: DelhiveryService,
  ) {}

  /**
   * Determine if transaction is intra-state or inter-state based on customer address
   */
  private isIntraStateTransaction(customerAddress: any): boolean {
    // Customer state from address - handle null/undefined case
    const customerState = customerAddress?.state || '';
    
    // Use the centralized function from company config
    return isIntraStateTransaction(customerState);
  }

  async findAllTaxesOnCategory(category_id: string) {
    try {
      const taxSelect: Prisma.InvoiceTaxSelect = {
        label: true,
        description: true,
        type: true,
        percentage: true,
      };

      const gstTax = await this.prisma.invoiceTax.findFirst({
        where: {
          type: 'GST',
          OR: [
            { categories: { none: {} } },
            { categories: { some: { id: category_id } } },
          ],
        },
        select: taxSelect,
      });

      // find the invoice taxes that either has no categories or has categories that includes this one
      const otherTaxes = await this.prisma.invoiceTax.findMany({
        where: {
          type: { not: 'GST' },
          OR: [
            { categories: { none: {} } },
            { categories: { some: { id: category_id } } },
          ],
        },
        select: taxSelect,
      });

      const taxesToApply = [...otherTaxes, ...(gstTax ? [gstTax] : [])];

      return taxesToApply;
    } catch (error) {
      // If there's any error finding taxes, return empty array
      console.warn('Error finding taxes for category:', category_id, error);
      return [];
    }
  }

  async prepareOrderItemPayload(
    cart_item: ICartItem,
    taxesToApply: Array<Partial<InvoiceTax>>,
    discount_amount: number,
    customerAddress?: any, // Add customer address parameter
  ) {
    // Ensure we have the correct price calculation
    const framePrice = cart_item.product_color.product.price || 0;
    const lensPrice = cart_item.frame_only ? 0 : (cart_item.lens_detail?.price || 0);
    const totalItemPrice = (framePrice + lensPrice) * cart_item.quantity;
    const taxableAmount = totalItemPrice - discount_amount; // Amount after discount

    const taxesPayload = taxesToApply.map(
      (tax): Omit<Prisma.OrderItemTaxCreateInput, 'order_item'> => {
        let taxAmount = 0;
        
        if (tax.type === 'GST') {
          // For GST, calculate based on taxable amount
          taxAmount = (taxableAmount * tax.percentage) / 100;
        } else {
          // For other taxes, calculate based on taxable amount
          taxAmount = (taxableAmount * tax.percentage) / 100;
        }

        return {
          name: tax.label,
          tax_type: tax.type,
          tax_rate: tax.percentage,
          tax_amount: Number(taxAmount.toFixed(2)),
        };
      },
    );

    // For GST, we need to determine if it's intra-state or inter-state
    const gstTax = taxesToApply.find(tax => tax.type === 'GST');
    let finalTaxes = taxesPayload;
    
    if (gstTax) {
      // Determine if it's intra-state or inter-state based on customer address
      const isIntraState = this.isIntraStateTransaction(customerAddress);
      
      // Use the centralized GST breakdown calculation
      const gstBreakdown = calculateGSTBreakdown(taxableAmount, gstTax.percentage, isIntraState);
      
      // Remove the original GST entry
      finalTaxes = taxesPayload.filter(tax => tax.tax_type !== 'GST');
      
      if (isIntraState) {
        // Intra-state: Add CGST and SGST entries
        finalTaxes = [
          ...finalTaxes,
          {
            name: 'CGST',
            tax_type: 'CGST',
            tax_rate: gstTax.percentage / 2, // Half of GST rate
            tax_amount: gstBreakdown.cgst,
          },
          {
            name: 'SGST',
            tax_type: 'SGST',
            tax_rate: gstTax.percentage / 2, // Half of GST rate
            tax_amount: gstBreakdown.sgst,
          }
        ];
      } else {
        // Inter-state: Add IGST entry
        finalTaxes = [
          ...finalTaxes,
          {
            name: 'IGST',
            tax_type: 'IGST',
            tax_rate: gstTax.percentage, // Full GST rate
            tax_amount: gstBreakdown.igst,
          }
        ];
      }
    }

    const orderItemPayload: any = {
      product_color: {
        id: cart_item.product_color.id,
        colors: cart_item.product_color.colors?.map((c) => ({
          color: c.color,
          name: c.name,
        })) || [],
        model_number: cart_item.product_color.model_number,
        product: {
          id: cart_item.product_color.product.id,
          model_name: cart_item.product_color.product.model_name,
          listing_price: cart_item.product_color.product.listing_price,
          price: cart_item.product_color.product.price,
          discount_percent: cart_item.product_color.product.discount_percent,
          slug: cart_item.product_color.product.slug,
          lens_height: cart_item.product_color.product.lens_height,
          lens_width: cart_item.product_color.product.lens_width,
          frame_width: cart_item.product_color.product.frame_width,
        },
        images: cart_item.product_color.images || [],
        thumbnail:
          cart_item.product_color.images?.find(
            (image: any) => image.fieldname === 'thumbnail',
          )?.url || '',
      } as InputJsonValue,
      price: totalItemPrice,
      frame_only: cart_item.frame_only,
      quantity: cart_item.quantity,
      discount: discount_amount,
      taxes: {
        create: finalTaxes,
      },
    };

    // Handle lens-related fields properly
    if (!cart_item.frame_only && cart_item.lens_detail) {
      orderItemPayload.lens_detail = {
        id: cart_item.lens_detail.id,
        title: cart_item.lens_detail.title,
        price: cart_item.lens_detail.price,
        anti_reflection: cart_item.lens_detail.anti_reflection,
        blue_light_blocker: cart_item.lens_detail.blue_light_blocker,
        uv_protection: cart_item.lens_detail.uv_protection,
        hydrophobic: cart_item.lens_detail.hydrophobic,
      } as IOrderLensDetail;
    } else {
      orderItemPayload.lens_detail = {}; // Empty JSON object for frame-only items
    }
    
    if (!cart_item.frame_only && cart_item.lens_feature) {
      orderItemPayload.lens_feature = {
        id: cart_item.lens_feature.id,
        title: cart_item.lens_feature.title,
      } as IOrderLensFeature;
    } else {
      orderItemPayload.lens_feature = {}; // Empty JSON object for frame-only items
    }
    
    if (!cart_item.frame_only && cart_item.power_type) {
      orderItemPayload.power_type = {
        id: cart_item.power_type.id,
        title: cart_item.power_type.title,
      } as IOrderPowerType;
    } else {
      orderItemPayload.power_type = {}; // Empty JSON object for frame-only items
    }
    
    if (!cart_item.frame_only && cart_item.prescription) {
      orderItemPayload.prescription = cart_item.prescription as InputJsonValue;
    } else {
      orderItemPayload.prescription = {}; // Empty JSON object for frame-only items
    }

    return orderItemPayload;
  }

  async prepareOrderItemPayloadInclusive(
    cart_item: ICartItem,
    taxesToApply: Array<Partial<InvoiceTax>>,
    discount_amount: number,
    customerAddress?: any, // Add customer address parameter
  ) {
    // All prices are now GST-inclusive
    const framePrice = cart_item.product_color.product.price || 0; // Already includes GST
    const lensPrice = cart_item.frame_only ? 0 : (cart_item.lens_detail?.price || 0); // Already includes GST
    const totalItemPrice = (framePrice + lensPrice) * cart_item.quantity; // GST-inclusive total
    const discountedAmount = totalItemPrice - discount_amount; // GST-inclusive amount after discount

    const taxesPayload = taxesToApply.map(
      (tax): Omit<Prisma.OrderItemTaxCreateInput, 'order_item'> => {
        let taxAmount = 0;
        
        if (tax.type === 'GST') {
          // For GST, reverse calculate from GST-inclusive amount
          // Taxable Value = GST Inclusive Amount / (1 + GST Rate/100)
          const taxableValue = discountedAmount / (1 + (tax.percentage / 100));
          taxAmount = discountedAmount - taxableValue;
        } else {
          // For other taxes, calculate based on taxable value (excluding GST)
          const taxableValue = discountedAmount / (1 + (18 / 100)); // Assuming 18% GST for other taxes
          taxAmount = (taxableValue * tax.percentage) / 100;
        }

        return {
          name: tax.label,
          tax_type: tax.type,
          tax_rate: tax.percentage,
          tax_amount: Number(taxAmount.toFixed(2)),
        };
      },
    );

    // For GST, we need to determine if it's intra-state or inter-state
    const gstTax = taxesToApply.find(tax => tax.type === 'GST');
    let finalTaxes = taxesPayload;
    
    if (gstTax) {
      // Determine if it's intra-state or inter-state based on customer address
      const isIntraState = this.isIntraStateTransaction(customerAddress);
      
      // Use the centralized GST breakdown calculation for GST-inclusive amounts
      const gstBreakdown = calculateGSTBreakdown(discountedAmount, gstTax.percentage, isIntraState);
      
      // Remove the original GST entry
      finalTaxes = taxesPayload.filter(tax => tax.tax_type !== 'GST');
      
      if (isIntraState) {
        // Intra-state: Add CGST and SGST entries
        finalTaxes = [
          ...finalTaxes,
          {
            name: 'CGST',
            tax_type: 'CGST',
            tax_rate: gstTax.percentage / 2, // Half of GST rate
            tax_amount: gstBreakdown.cgst,
          },
          {
            name: 'SGST',
            tax_type: 'SGST',
            tax_rate: gstTax.percentage / 2, // Half of GST rate
            tax_amount: gstBreakdown.sgst,
          }
        ];
      } else {
        // Inter-state: Add IGST entry
        finalTaxes = [
          ...finalTaxes,
          {
            name: 'IGST',
            tax_type: 'IGST',
            tax_rate: gstTax.percentage, // Full GST rate
            tax_amount: gstBreakdown.igst,
          }
        ];
      }
    }

    const orderItemPayload: any = {
      product_color: {
        id: cart_item.product_color.id,
        colors: cart_item.product_color.colors?.map((c) => ({
          color: c.color,
          name: c.name,
        })) || [],
        model_number: cart_item.product_color.model_number,
        product: {
          id: cart_item.product_color.product.id,
          model_name: cart_item.product_color.product.model_name,
          listing_price: cart_item.product_color.product.listing_price,
          price: cart_item.product_color.product.price,
          discount_percent: cart_item.product_color.product.discount_percent,
          slug: cart_item.product_color.product.slug,
          lens_height: cart_item.product_color.product.lens_height,
          lens_width: cart_item.product_color.product.lens_width,
          frame_width: cart_item.product_color.product.frame_width,
          gender: cart_item.product_color.product.gender,
          category: (cart_item.product_color.product as any).category ? {
            id: (cart_item.product_color.product as any).category.id,
            title: (cart_item.product_color.product as any).category.title,
          } : null,
          shape: (cart_item.product_color.product as any).shape ? {
            id: (cart_item.product_color.product as any).shape.id,
            title: (cart_item.product_color.product as any).shape.title,
          } : null,
          frame_material: (cart_item.product_color.product as any).frame_material ? {
            id: (cart_item.product_color.product as any).frame_material.id,
            title: (cart_item.product_color.product as any).frame_material.title,
          } : null,
        },
        images: cart_item.product_color.images || [],
        thumbnail:
          cart_item.product_color.images?.find(
            (image: any) => image.fieldname === 'thumbnail',
          )?.url || '',
      } as InputJsonValue,
      price: discountedAmount, // GST-inclusive price after discount
      frame_only: cart_item.frame_only,
      quantity: cart_item.quantity,
      discount: discount_amount,
      taxes: {
        create: finalTaxes,
      },
    };

    // Handle lens-related fields properly
    if (!cart_item.frame_only && cart_item.lens_detail) {
      orderItemPayload.lens_detail = {
        id: cart_item.lens_detail.id,
        title: cart_item.lens_detail.title,
        price: cart_item.lens_detail.price,
        anti_reflection: cart_item.lens_detail.anti_reflection,
        blue_light_blocker: cart_item.lens_detail.blue_light_blocker,
        uv_protection: cart_item.lens_detail.uv_protection,
        hydrophobic: cart_item.lens_detail.hydrophobic,
      } as IOrderLensDetail;
    } else {
      orderItemPayload.lens_detail = {}; // Empty JSON object for frame-only items
    }
    
    if (!cart_item.frame_only && cart_item.lens_feature) {
      orderItemPayload.lens_feature = {
        id: cart_item.lens_feature.id,
        title: cart_item.lens_feature.title,
      } as IOrderLensFeature;
    } else {
      orderItemPayload.lens_feature = {}; // Empty JSON object for frame-only items
    }
    
    if (!cart_item.frame_only && cart_item.power_type) {
      orderItemPayload.power_type = {
        id: cart_item.power_type.id,
        title: cart_item.power_type.title,
      } as IOrderPowerType;
    } else {
      orderItemPayload.power_type = {}; // Empty JSON object for frame-only items
    }
    
    if (!cart_item.frame_only && cart_item.prescription) {
      orderItemPayload.prescription = cart_item.prescription as InputJsonValue;
    } else {
      orderItemPayload.prescription = {}; // Empty JSON object for frame-only items
    }

    return orderItemPayload;
  }

  async createOrder({
    user_id,
    cart_items,
    coupon = null,
    prisma = this.prisma,
  }: ICreateOrder) {
    try {
      // Validate that cart has items
      if (!cart_items || cart_items.length === 0) {
        throw new BadRequestException('Cannot create order from empty cart');
      }

      const order_items_create_payload = [];
      const discountPercentOrFixed = !coupon
        ? 0
        : coupon.discount_type === DiscountType.FIXED
          ? coupon.discount_value / (cart_items.length || 1)
          : coupon.discount_value;

      for (const cart_item of cart_items) {
        let discount = 0;

        if (coupon) {
          if (coupon.discount_type === DiscountType.FIXED) {
            // still okay to split fixed discount across items
            discount = discountPercentOrFixed;
          } else if (coupon.discount_type === DiscountType.PERCENT) {
            // FIX: apply percentage to total price for the item (price already includes quantity)
            discount = (cart_item.price * coupon.discount_value) / 100;
          }
        }
        
        const taxesToApply = await this.findAllTaxesOnCategory(
          cart_item.product_color.product.category_id,
        );

        const orderItemPayload = await this.prepareOrderItemPayloadInclusive(
          cart_item,
          taxesToApply,
          discount,
        );

        order_items_create_payload.push(orderItemPayload);
      }

      return await prisma.order.create({
        data: {
          order_items: {
            create: order_items_create_payload,
          },
          payment: {
            create: {
              mode: 'online',
              status: 'pending',
              provider: 'razorpay',
            },
          },
          user: {
            connect: { id: user_id },
          },
        },
        include: {
          order_items: {
            include: {
              taxes: true,
            },
          },
        },
      });
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  }

  /**
   *
   * @param order_items array of order items. each order item should contain taxes array that is array of OrderItemTax
   * @param coupon Optional coupon applied on the order.
   * @returns ICalculation useful when showing order details and saving order pricing. Maps directly to order pricing schema
   */
  getCalculation(
    order_items: IOrderItem[],
    coupon: Coupon = null,
  ): ICalculation {
    const result = {
      ...order_items.reduce(
        (calculated, item) => {
          const productColor = item.product_color as unknown as ProductColor & {
            product: Product;
          };
          const lensDetail = item.lens_detail as unknown as LensDetail;

          // Handle frame-only items where lens_detail should not be included
          const lensPrice = item.frame_only ? 0 : (lensDetail?.price || 0);

          return {
            base_subtotal:
              calculated.base_subtotal +
              ((productColor.product.listing_price || 0) + lensPrice) *
                item.quantity,

            subtotal:
              calculated.subtotal +
              ((productColor.product.price || 0) + lensPrice) *
                item.quantity,

            lens_detail_price:
              calculated.lens_detail_price + lensPrice * item.quantity,

            discount_on_mrp:
              calculated.discount_on_mrp +
              ((productColor.product.listing_price || 0) -
                (productColor.product.price || 0)) *
                item.quantity,

            // For GST-inclusive pricing, total is the GST-inclusive amount (no need to add tax again)
            total:
              calculated.total +
              (item.price - item.discount), // GST-inclusive amount after discount
          };
        },
        {
          base_subtotal: 0,
          subtotal: 0,
          lens_detail_price: 0,
          discount_on_mrp: 0,
          total: 0,
        },
      ),
      shipping_price: 0,
      applied_coupon: coupon
        ? {
            coupon,
            discount: order_items.reduce((acc, item) => acc + item.discount, 0),
          }
        : null,
    };

    // Add shipping price to total for GST-inclusive pricing
    if (result.shipping_price > 0) {
      result.total += result.shipping_price;
    }

    return result;
  }

  calculateSaving(pricing: OrderPricing, order_items: IOrderItem[]): number {
    const saving =
      pricing.discount_on_mrp +
      order_items.reduce((acc, item) => acc + item.discount, 0);
    return saving;
  }

  async createOrderPricing({
    order_id,
    order_items,
    coupon = null,
    prisma = this.prisma,
  }: ICreateOrderPricing) {
    const calculation = this.getCalculation(order_items, coupon);

    // Get the order to check payment mode
    const order = await prisma.order.findUnique({
      where: { id: order_id },
      include: { payment: true }
    });

    // Set shipping price based on payment mode
    const shippingPrice = order?.payment?.mode === 'cod' ? 70 : 0;
    calculation.shipping_price = shippingPrice;
    
    // Add shipping to total for GST-inclusive pricing
    calculation.total += shippingPrice;

    return await prisma.orderPricing.create({
      data: {
        ...calculation,
        order: {
          connect: { id: order_id },
        },
      },
    });
  }

  async createCouponRedemption({
    coupon_id,
    user_id,
    prisma = this.prisma,
  }: IUpdateCouponUsage) {
    return await prisma.couponRedemption.create({
      data: {
        coupon: {
          connect: { id: coupon_id },
        },
        user: {
          connect: { id: user_id },
        },
      },
    });
  }

  async fetchInitiatedCheckout(user_id: string) {
    const order = await this.prisma.order.findFirst({
      where: { user_id, status: 'initiated' },
      orderBy: {
        created_at: 'desc',
      },
      include: {
        pricing: true,
        order_items: {
          include: {
            taxes: true,
          },
        },
        payment: true,
        user: true,
        address: true,
      },
    });

    // Hydrate prescription data if it exists
    if (order) {
      console.log('OrderService - Found order:', order.id);
      console.log('OrderService - Order items count:', order.order_items.length);
      
      const hydratedOrderItems = await Promise.all(
        order.order_items.map(async (item) => {
          console.log('OrderService - Processing order item:', item.id);
          console.log('OrderService - Raw prescription data:', item.prescription);
          
          let parsedPrescription: any = null;

          try {
            // Handle both string and object prescription data
            if (typeof item.prescription === 'string') {
              parsedPrescription = JSON.parse(item.prescription);
            } else if (typeof item.prescription === 'object' && item.prescription !== null) {
              parsedPrescription = item.prescription;
            }
            console.log('OrderService - Parsed prescription:', parsedPrescription);
          } catch (error) {
            console.log('OrderService - Prescription parsing error:', error);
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

          console.log('OrderService - Prescription hydration result:', prescriptionHydration);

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
        ...order,
        order_items: hydratedOrderItems,
      };
    }

    return order;
  }

  async fetchOrderById(order_id: string, user_id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: order_id, user_id },
      include: {
        pricing: true,
        order_items: {
          include: {
            taxes: true,
          },
        },
        payment: true,
        user: {
          include: {
            cart: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    });

    // Hydrate prescription data if it exists
    if (order) {
      const hydratedOrderItems = await Promise.all(
        order.order_items.map(async (item) => {
          let parsedPrescription: any = null;

          try {
            // Handle both string and object prescription data
            if (typeof item.prescription === 'string') {
              parsedPrescription = JSON.parse(item.prescription);
            } else if (typeof item.prescription === 'object' && item.prescription !== null) {
              parsedPrescription = item.prescription;
            }
          } catch (error) {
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
        ...order,
        order_items: hydratedOrderItems,
      };
    }

    return order;
  }

  async fetchOrderByIdPublic(order_id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: order_id },
      include: {
        pricing: true,
        order_items: {
          include: {
            taxes: true,
          },
        },
        payment: true,
        user: {
          select: {
            name: true,
            phone_number: true,
          },
        },
        address: {
          select: {
            address: true,
            city: true,
            state: true,
            zip_code: true,
            country: true,
          },
        },
      },
    });

    // Hydrate prescription data if it exists
    if (order) {
      const hydratedOrderItems = await Promise.all(
        order.order_items.map(async (item) => {
          let parsedPrescription: any = null;

          try {
            // Handle both string and object prescription data
            if (typeof item.prescription === 'string') {
              parsedPrescription = JSON.parse(item.prescription);
            } else if (typeof item.prescription === 'object' && item.prescription !== null) {
              parsedPrescription = item.prescription;
            }
          } catch (error) {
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
        ...order,
        order_items: hydratedOrderItems,
      };
    }

    return order;
  }

  async updatePricing({
    data,
    order_id,
    prisma = this.prisma,
  }: IUpdatePricing) {
    return await prisma.orderPricing.update({
      where: { order_id },
      data,
    });
  }

  async updateOrderPaymentMode({
    order_id,
    updateOrderPaymentModeDto,
    prisma = this.prisma,
  }: IUpdateOrderPaymentMode) {
    return await prisma.orderPayment.update({
      where: { order_id: order_id },
      data: {
        mode: updateOrderPaymentModeDto.payment_mode,
        provider:
          updateOrderPaymentModeDto.payment_mode === 'cod' ? 'cod' : 'razorpay',
      },
    });
  }

  async updateOrderAddress({
    address_id,
    order_id,
    prisma = this.prisma,
  }: IUpdateOrderAddress) {
    return await prisma.order.update({
      where: { id: order_id },
      data: {
        address: {
          connect: { id: address_id },
        },
      },
    });
  }

  async getPaybleOrder({ order_id, user_id }: IGetPaybleOrder) {
    const order = await this.prisma.order.findUnique({
      where: { id: order_id, user_id },
      include: {
        address: true,
        order_items: true,
        pricing: true,
        payment: true,
        user: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (!order?.pricing) {
      throw new BadRequestException(
        'The order does not have a pricing information',
      );
    }

    if (!order?.address) {
      throw new BadRequestException('Please select a shipping address');
    }

    if (!order?.order_items.length) {
      throw new BadRequestException('You removed all items from your order');
    }

    return order;
  }

  async updateOrder({ order_id, data, prisma = this.prisma }: IUpdateOrder) {
    return await prisma.order.update({
      where: { id: order_id },
      data,
      include: {
        pricing: true,
        order_items: true,
        payment: true,
        user: true,
        address: true,
      },
    });
  }

  async updateOrderStatus({
    order_id,
    new_status,
    changed_by_id,
    remark,
    prisma = this.prisma,
  }: {
    order_id: string;
    new_status: OrderStatus;
    changed_by_id: string;
    remark?: string;
    prisma?: any;
  }) {
    return await prisma.$transaction(async (tx) => {
      // Update order status
      const updatedOrder = await tx.order.update({
        where: { id: order_id },
        data: {
          status: new_status,
          ...(new_status === 'cancelled' && { cancelled_at: new Date() }),
          ...(new_status === 'confirmed' && { confirmed_at: new Date() }),
          ...(new_status === 'picked' && { picked_at: new Date() }),
          ...(new_status === 'delivered' && { delivered_at: new Date() }),
        },
        include: {
          pricing: true,
          payment: true,
          user: true,
          address: true,
          order_items: {
            include: {
              taxes: true,
            },
          },
        },
      });

      // Create status history record
      await tx.orderStatusHistory.create({
        data: {
          order_id,
          status: new_status,
          remark,
          changed_by_id,
        },
      });

      // Create Delhivery waybill when order is confirmed
      if (new_status === 'confirmed' && updatedOrder.address) {
        try {
          const waybillResult = await this.delhiveryService.createWaybill(updatedOrder);
          
          if (waybillResult.success && waybillResult.waybill_number) {
            // Update order with waybill information
            await tx.order.update({
              where: { id: order_id },
              data: {
                waybill_number: waybillResult.waybill_number,
                tracking_url: waybillResult.tracking_url,
                delivery_partner: 'Delhivery',
                estimated_delivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
              },
            });
          }
        } catch (error) {
          console.error('Error creating Delhivery waybill:', error);
          // Don't fail the order status update if waybill creation fails
        }
      }

      return updatedOrder;
    });
  }

  async getOrderStatusHistory(order_id: string) {
    return await this.prisma.orderStatusHistory.findMany({
      where: { order_id },
      include: {
        changed_by: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async updateOrderItemsDiscount({
    order_items,
    coupon_code,
    coupon,
    prisma = this.prisma,
  }: IUpdateOrderItemsDiscount) {
    const flatOrPercent =
      coupon?.discount_type === 'FIXED'
        ? coupon.discount_value / (order_items.length || 1)
        : coupon?.discount_value || 0;
    
    const updateOrderItemPromises = order_items.map((oi) => {
      let discount = 0;

      if ((coupon_code ? coupon_code : true) && coupon) {
        if (coupon.discount_type === DiscountType.FIXED) {
          discount = flatOrPercent;
        } else if (coupon.discount_type === DiscountType.PERCENT) {
          discount = percentToAbsolute(oi.price, flatOrPercent);
        }
      }

      return prisma.orderItem.update({
        where: { id: oi.id },
        data: { discount },
        include: {
          taxes: true,
        },
      });
    });

    return await Promise.all(updateOrderItemPromises);
  }

  async findAll({ page, page_size, filters = {}, sort_by }: IFindAll) {
    const orders = await this.prisma.order.findMany({
      skip: (page - 1) * page_size,
      take: page_size,
      where: {
        ...filters,
      },
      orderBy: (() => {
        switch (sort_by) {
          case 'created_asc':
            return [{ created_at: 'asc' }];
          case 'created_desc':
            return [{ created_at: 'desc' }];
          case 'name_asc':
            return [{ user: { name: 'asc' } }];
          case 'name_desc':
            return [{ user: { name: 'desc' } }];
          case 'recently_updated':
            return [{ updated_at: 'desc' }];
          default:
            return [{ created_at: 'desc' }];
        }
      })(),
      include: {
        pricing: true,
        payment: true,
        order_items: true,
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
    return orders;
  }

  async count({ filters = {} }: { filters?: Prisma.OrderWhereInput }) {
    return await this.prisma.order.count({
      where: {
        ...filters,
      },
    });
  }

  async getBulkInvoices(startDate: string, endDate: string) {
    try {
      if (!startDate || !endDate) {
        throw new Error('Start date and end date are required');
      }

      const start = new Date(startDate);
      start.setUTCHours(0, 0, 0, 0); // Set to start of the day in UTC

      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999); // Set to end of the day in UTC
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Invalid date format');
      }

      console.log('Fetching orders from (UTC):', start.toISOString(), 'to (UTC):', end.toISOString());

      const orders = await this.prisma.order.findMany({
        where: {
          created_at: {
            gte: start,
            lte: end,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone_number: true,
              avatar: true,
            },
          },
          pricing: true,
          payment: true,
          order_items: {
            include: {
              taxes: true,
            },
          },
          address: {
            select: {
              id: true,
              address: true,
              city: true,
              state: true,
              zip_code: true,
              country: true,
              label: true,
              notes: true,
            },
          },
          status_history: {
            include: {
              changed_by: {
                select: {
                  id: true,
                  name: true,
                  type: true,
                },
              },
            },
            orderBy: {
              created_at: 'desc',
            },
          },
        },
        orderBy: {
          created_at: 'desc',
        },
      });

      console.log(`Found ${orders.length} orders`);
      return orders;
    } catch (error) {
      console.error('Error in getBulkInvoices:', error);
      throw error;
    }
  }
}
