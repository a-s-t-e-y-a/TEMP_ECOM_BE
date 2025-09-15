import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { OrderService } from './order.service';
import {
  ApiResponse,
  PaginatedResponse,
  PrismaService,
} from 'src/prisma/prisma.service';
import { CartService } from 'src/cart/cart.service';
import { ITenant, Tenant } from 'src/auth/decorators/tenant.decorator';
import { CouponService } from 'src/coupon/coupon.service';
import { RequiredIdDto } from 'src/prisma/dto/common.dto';
import {
  UpdateOrderAddressDto,
  UpdateOrderCouponDto,
  UpdateOrderPaymentModeDto,
} from './dto/update-order.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { PublicApi } from 'src/auth/decorators/public.decorator';
import { AddressService } from 'src/address/address.service';
import { OrderStatus, PaymentMode, Prisma, UserTypes } from '@prisma/client';
import { AddProductToCartDto } from 'src/cart/dto/add-product.dto';
import { ProductColorService } from 'src/product/product-color/product-color.service';
import { LensDetailService } from 'src/lens-detail/lens-detail.service';
import { LensFeatureService } from 'src/lens-feature/lens-feature.service';
import { PowerTypeService } from 'src/power-type/power-type.service';
import { ICalculation } from 'src/cart/type';
import { GetAllOrdersDto } from './dto/get-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { StockService } from 'src/stock/stock.service';
import { DelhiveryService } from 'src/delhivery/delhivery.service';

@Controller('orders')
@ApiTags('Order')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly cartService: CartService,
    private readonly prisma: PrismaService,
    private readonly couponService: CouponService,
    private readonly addressService: AddressService,
    private readonly productColorService: ProductColorService,
    private readonly lensDetailService: LensDetailService,
    private readonly lensFeatureService: LensFeatureService,
    private readonly powerTypeService: PowerTypeService,
    private readonly stockService: StockService,
    private readonly delhiveryService: DelhiveryService,
  ) {}

  @Get('checkout')
  @PublicApi()
  @ApiOperation({ description: 'Fetch initiated checkout ' })
  async fetchInitiatedCheckout(
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    // If no tenant (user not authenticated), return empty response
    if (!tenant || !tenant.id) {
      return {
        success: true,
        data: null,
        message: 'No active order found',
      };
    }



    const order = await this.orderService.fetchInitiatedCheckout(tenant.id);



    if (!order || order.status !== OrderStatus.initiated) {

      return {
        success: true,
        data: null,
        message: 'No active order found',
      };
    }

    const saving = this.orderService.calculateSaving(
      order.pricing,
      order.order_items,
    );

    (order as any).saving = saving;

    return {
      success: true,
      data: order,
      message: 'Order fetched successfully',
    };
  }

  @Post('cart-checkout')
  @ApiOperation({ description: 'Creates order from the items of cart.' })
  async createOrderFromCart(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    try {
      // Check if user is authenticated
      if (!tenant || !tenant.id) {
        return {
          success: false,
          message: 'Authentication required to create an order from cart',
        };
      }

      const cart = await this.cartService.ensureCart({ user_id: tenant.id });

      const cartItems = await this.cartService.findAllItems({
        cart_id: cart.id,
      });

      // Check stock availability before proceeding
      const stockCheck = await this.stockService.checkStockAvailability(cartItems);
      if (!stockCheck.inStock) {
        const errorMessage = stockCheck.outOfStockItems.length > 0 
          ? 'Some items are out of stock'
          : 'Some items have insufficient stock';
          
        return {
          success: false,
          message: errorMessage,
          data: {
            outOfStockItems: stockCheck.outOfStockItems,
            lowStockItems: stockCheck.lowStockItems,
          },
        };
      }

      const orderValue = this.cartService.calculateOrderValue(cartItems);

      const coupon = await this.couponService.validCoupon({
        user_id: tenant.id,
        coupon_id: cart.coupon_id,
        order_value: orderValue,
      });

      if (!coupon) {
        await this.cartService.removeCouponFromCart({
          cart_id: cart.id,
        });
      }

      const order = await this.prisma.$transaction(
        async (prisma) => {
          // create order with cart items
          const createdOrder = await this.orderService.createOrder({
            user_id: tenant.id,
            cart_items: cartItems,
            coupon,
            prisma,
          });

          // create order pricing
          const orderPricing = await this.orderService.createOrderPricing({
            order_id: createdOrder.id,
            order_items: createdOrder.order_items,
            coupon,
            prisma,
          });

          // mark cart as checkout initiated
          await this.cartService.markCheckoutInitiated({
            cart_id: cart.id,
            prisma,
          });

          // clear cart items
          await this.cartService.clearCartItems({
            cart_id: cart.id,
            prisma,
          });

          return {
            ...createdOrder,
            pricing: orderPricing,
          };
        },
        { maxWait: 40000, timeout: 60000 },
      );

      return {
        success: true,
        data: order,
        message: 'Order created successfully from cart',
      };
    } catch (error) {
      console.error('Error creating order from cart:', error);
      return {
        success: false,
        message: error.message || 'Failed to create order from cart',
      };
    }
  }

  @Post('add-item')
  @ApiOperation({ description: 'Add item to existing initiated order.' })
  async addItemToOrder(
    @Tenant() tenant: ITenant,
    @Body() addProductToCartDto: AddProductToCartDto,
  ): Promise<ApiResponse> {
    try {
      // Check if user is authenticated
      if (!tenant || !tenant.id) {
        return {
          success: false,
          message: 'Authentication required to add item to order',
        };
      }

      // Find existing initiated order
      const existingOrder = await this.orderService.fetchInitiatedCheckout(tenant.id);
      if (!existingOrder || existingOrder.status !== OrderStatus.initiated) {
        return {
          success: false,
          message: 'No active order found. Please start checkout first.',
        };
      }

      // Check stock availability
      const productColor = await this.productColorService.getProductColor(
        addProductToCartDto.product_color_id,
      );
      
      if (productColor.stock_quantity <= 0) {
        return {
          success: false,
          message: 'Product is out of stock',
          data: {
            outOfStockItems: [`Frame: ${productColor.product.model_name} (Available: 0, Requested: 1)`],
          },
        };
      }

      // Create cart item from the product data and get complete data
      const cartItem = await this.prisma.$transaction(async (prisma) => {
        const cart = await this.cartService.ensureCart({ user_id: tenant.id, prisma });
        
        const newCartItem = await this.cartService.addProductToCart({
          cart_id: cart.id,
          addProductToCartDto,
          prisma,
        });

        // Fetch complete cart item data with relations
        return await prisma.cartItem.findUnique({
          where: { id: newCartItem.id },
          include: {
            product_color: {
              include: {
                product: true,
                images: true,
                colors: true,
              },
            },
            lens_detail: true,
            lens_feature: true,
            power_type: true,
          },
        });
      });

      // Add item to existing order
      const orderItem = await this.prisma.$transaction(async (prisma) => {
        // Calculate price for the cart item
        const itemPrice = cartItem.frame_only 
          ? (cartItem.product_color.product.price || 0) * cartItem.quantity
          : ((cartItem.product_color.product.price || 0) + (cartItem.lens_detail?.price || 0)) * cartItem.quantity;

        // Parse prescription if it exists
        let parsedPrescription = null;
        if (cartItem.prescription) {
          try {
            parsedPrescription = JSON.parse(cartItem.prescription as string);
          } catch (error) {
            console.warn('Failed to parse prescription:', error);
          }
        }

        // Create cart item with price for order service
        const cartItemWithPrice = {
          ...cartItem,
          prescription: parsedPrescription,
          price: itemPrice,
        };

        // Prepare order item payload
        const taxesToApply = await this.orderService.findAllTaxesOnCategory(
          cartItem.product_color.product.category_id,
        );

        const orderItemPayload = await this.orderService.prepareOrderItemPayloadInclusive(
          cartItemWithPrice,
          taxesToApply,
          0, // No discount for additional items
        );

        // Add order item to existing order
        const newOrderItem = await prisma.orderItem.create({
          data: {
            ...orderItemPayload,
            order: { connect: { id: existingOrder.id } },
          },
          include: {
            taxes: true,
          },
        });

        // Get all order items for recalculation
        const allOrderItems = await prisma.orderItem.findMany({
          where: { order_id: existingOrder.id },
          include: {
            taxes: true,
          },
        });

        // Recalculate order pricing
        const calculation = this.orderService.getCalculation(allOrderItems);
        const updatedPricing = await this.orderService.updatePricing({
          order_id: existingOrder.id,
          data: {
            base_subtotal: calculation.base_subtotal,
            subtotal: calculation.subtotal,
            discount_on_mrp: calculation.discount_on_mrp,
            lens_detail_price: calculation.lens_detail_price,
            shipping_price: calculation.shipping_price,
            total: calculation.total,
          },
          prisma,
        });

        return newOrderItem;
      });

      return {
        success: true,
        data: orderItem,
        message: 'Item added to order successfully',
      };
    } catch (error) {
      console.error('Error adding item to order:', error);
      return {
        success: false,
        message: error.message || 'Failed to add item to order',
      };
    }
  }

  @Post('checkout')
  @ApiOperation({ description: 'Creates order from the items of cart.' })
  async createOrder(
    @Tenant() tenant: ITenant,
    @Body() checkoutDto: AddProductToCartDto,
  ): Promise<ApiResponse> {
    // Check if user is authenticated
    if (!tenant || !tenant.id) {
      return {
        success: false,
        message: 'Authentication required to create an order',
      };
    }

    // prepare data
    const productColor = await this.productColorService.getProductColor(
      checkoutDto.product_color_id,
    );
    
    // Check frame stock availability
    const frameStock = productColor.stock_quantity || 0;
    if (frameStock < 1) {
      return {
        success: false,
        message: 'Frame is out of stock',
        data: {
          outOfStockItems: [`Frame: ${productColor.product.model_name} (Available: ${frameStock}, Requested: 1)`],
        },
      };
    }

    let lensDetail = null;
    let lensFeature = null;
    let powerType = null;

    // Only fetch lens-related data if not frame-only
    if (!checkoutDto.frame_only) {
      lensDetail = await this.lensDetailService.doesExist(
        checkoutDto.lens_detail_id,
      );
      lensFeature = await this.lensFeatureService.doesExist(
        checkoutDto.lens_feature_id,
      );
      powerType = await this.powerTypeService.doesExist(
        checkoutDto.power_type_id,
      );
    }

    // taxes for this product
    const taxesToApply = await this.orderService.findAllTaxesOnCategory(
      productColor.product.category_id,
    );

    const order_item_payload = await this.orderService.prepareOrderItemPayloadInclusive(
      {
        frame_only: checkoutDto.frame_only,
        lens_detail: lensDetail,
        lens_feature: lensFeature,
        power_type: powerType,
        prescription: checkoutDto.prescription,
        product_color: productColor,
        price: checkoutDto.frame_only 
          ? productColor.product.price 
          : productColor.product.price + (lensDetail?.price || 0),
        quantity: 1,
      },
      taxesToApply,
      0,
      {}, // customerAddress - will be set when order is created with address
    );

    const order = await this.prisma.$transaction(
      async (prisma) => {
        // create order
        const createdOrder = await prisma.order.create({
          data: {
            order_items: {
              create: order_item_payload,
            },
            user: { connect: { id: tenant.id } },
            payment: {
              create: {
                mode: 'online',
                status: 'pending',
                provider: 'razorpay',
              },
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

        // create pricing info
        await this.orderService.createOrderPricing({
          order_id: createdOrder.id,
          order_items: createdOrder.order_items,
          prisma,
        });

        // Update stock quantities after successful order creation
        await this.stockService.updateStockAfterOrder(
          [{
            frame_only: checkoutDto.frame_only,
            product_color: productColor,
            product_color_id: checkoutDto.product_color_id,
            quantity: 1,
            price: checkoutDto.frame_only 
              ? productColor.product.price 
              : productColor.product.price + (lensDetail?.price || 0),
            lens_detail: lensDetail,
          }],
          prisma,
        );

        return createdOrder;
      },
      {
        maxWait: 40000,
        timeout: 10000,
      },
    );

    return {
      success: true,
      data: order,
      message: 'Order created successfully',
    };
  }

  @Get()
  @ApiOperation({ description: 'Get all orders (Admin only)' })
  async getAllOrdersAdmin(
    @Query() query: GetAllOrdersDto,
  ): Promise<PaginatedResponse> {
    const filters: Prisma.OrderWhereInput = {
      ...(query.status && { status: query.status }),
      ...(query.start_date || query.end_date
        ? {
            created_at: {
              ...(query.start_date && { gte: new Date(query.start_date) }),
              ...(query.end_date && { lte: new Date(query.end_date) }),
            },
          }
        : {}),
      ...(query.search_term && {
        user: {
          OR: [
            { name: { contains: query.search_term, mode: 'insensitive' } },
            { email: { contains: query.search_term, mode: 'insensitive' } },
          ],
        },
      }),
      ...(query.payment_status && {
        payment: {
          status: query.payment_status,
        },
      }),
      ...(query.payment_mode && {
        payment: {
          mode: query.payment_mode,
        },
      }),
    };

    const [orders, total] = await Promise.all([
      this.orderService.findAll({
        page: query.page,
        page_size: query.page_size,
        filters,
        sort_by: query.sort_by,
      }),
      this.orderService.count({
        filters,
      }),
    ]);

    return {
      success: true,
      data: orders,
      page: query.page,
      page_size: query.page_size,
      total,
    };
  }

  @Get('my-orders')
  @ApiOperation({ description: 'Fetch all orders for customer' })
  async getAllOrders(
    @Query() query: GetAllOrdersDto,
    @Tenant() tenant: ITenant,
  ): Promise<PaginatedResponse> {
    const filters: Prisma.OrderWhereInput = {
      ...(tenant.type === UserTypes.customer && {
        user_id: tenant.id,
        status: { not: OrderStatus.initiated },
      }),

      ...(query.status && { status: query.status }),
      ...(query.start_date || query.end_date
        ? {
            created_at: {
              ...(query.start_date && {
                gte: new Date(query.start_date),
              }),
              ...(query.end_date && {
                lte: new Date(query.end_date),
              }),
            },
          }
        : {}),
      ...(query.search_term && {
        OR: [
          {
            user: {
              name: {
                contains: query.search_term,
                mode: 'insensitive',
              },
            },
          },
          {
            user: {
              email: {
                contains: query.search_term,
                mode: 'insensitive',
              },
            },
          },
        ],
      }),
      ...(query.payment_status && {
        payment: {
          status: query.payment_status,
        },
      }),
      ...(query.payment_mode && {
        payment: {
          mode: query.payment_mode,
        },
      }),
    };

    const page = query.page || 1;
    const pageSize = query.page_size || 10;

    const [orders, total] = await Promise.all([
      this.orderService.findAll({
        page,
        page_size: pageSize,
        filters,
        sort_by: query.sort_by,
      }),
      this.orderService.count({
        filters,
      }),
    ]);

    return {
      success: true,
      data: orders,
      total,
      page,
      page_size: pageSize,
    };
  }

  @Get('bulk-invoices')
  @Roles('admin')
  @ApiOperation({ summary: 'Get bulk invoices for date range' })
  @ApiQuery({ name: 'startDate', required: true, type: String })
  @ApiQuery({ name: 'endDate', required: true, type: String })
  async getBulkInvoices(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    try {
      console.log('Bulk invoices endpoint called with:', { startDate, endDate });
      
      const orders = await this.orderService.getBulkInvoices(startDate, endDate);
      console.log('Orders fetched successfully:', orders.length);
      return {
        success: true,
        data: orders,
      };
    } catch (error) {
      console.error('Error in getBulkInvoices controller:', error);
      throw error;
    }
  }

  @Get('customer/:id')
  @ApiOperation({ description: 'Get single order by ID for customer (Customer only)' })
  async getCustomerOrderById(
    @Param('id') id: string,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    // Check if user is authenticated
    if (!tenant || !tenant.id) {
      return {
        success: false,
        message: 'Authentication required to view order details',
      };
    }

    const order = await this.orderService.fetchOrderById(id, tenant.id);
    
    if (!order) {
      throw new NotFoundException('Order not found or you do not have permission to view it');
    }

    return {
      success: true,
      data: order,
    };
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ description: 'Get single order by ID (Admin only)' })
  async getOrderById(
    @Param('id') id: string,
  ): Promise<ApiResponse> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone_number: true,
            avatar: true,
            type: true,
            created_at: true,
            updated_at: true,
          },
        },
        address: true,
        pricing: true,
        payment: true,
        order_items: {
          include: {
            taxes: true,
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
          orderBy: { created_at: 'desc' },
        },
      },
    });
    
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Hydrate prescription data for admin view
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
          console.log('Admin OrderController - Prescription parsing error:', error);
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

    const hydratedOrder = {
      ...order,
      order_items: hydratedOrderItems,
    };

    return {
      success: true,
      data: hydratedOrder,
    };
  }

  @Put(':id/status')
  @ApiOperation({ description: 'Update order status (Admin only)' })
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });
    
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const updatedOrder = await this.orderService.updateOrderStatus({
      order_id: id,
      new_status: updateOrderStatusDto.status,
      changed_by_id: tenant.id,
      remark: updateOrderStatusDto.remark,
    });

    return {
      success: true,
      data: updatedOrder,
      message: 'Order status updated successfully',
    };
  }

  @Get(':id/status-history')
  @ApiOperation({ description: 'Get order status history (Admin only)' })
  async getOrderStatusHistory(
    @Param('id') id: string,
  ): Promise<ApiResponse> {
    const history = await this.orderService.getOrderStatusHistory(id);
    
    return {
      success: true,
      data: history,
    };
  }

  @Put(':id/mode')
  @ApiOperation({
    description: 'Update order payment mode from checkout page.',
  })
  async updateOrderPaymentMode(
    @Param() params: RequiredIdDto,
    @Body() updateOrderPaymentModeDto: UpdateOrderPaymentModeDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    // Check if user is authenticated
    if (!tenant || !tenant.id) {
      return {
        success: false,
        message: 'Authentication required to update order payment mode',
      };
    }

    const order = await this.orderService.fetchOrderById(params.id, tenant.id);
    if (!order) throw new NotFoundException('Order not found');

    if (order.status !== OrderStatus.initiated) {
      throw new BadRequestException('Invalid order status');
    }

    await this.prisma.$transaction(
      async (prisma) => {
        await Promise.all([
          this.orderService.updateOrderPaymentMode({
            order_id: params.id,
            updateOrderPaymentModeDto,
            prisma,
          }),
          this.orderService.updatePricing({
            order_id: params.id,
            data: {
              ...(updateOrderPaymentModeDto.payment_mode === PaymentMode.cod
                ? {
                    shipping_price: 70,
                    total: {
                      increment: 70,
                    },
                  }
                : {
                    shipping_price: 0,
                    total: {
                      decrement: 70,
                    },
                  }),
            },
            prisma,
          }),
        ]);
      },
      { maxWait: 40000, timeout: 60000 },
    );

    return {
      success: true,
      message: 'Order payment mode updated successfully',
    };
  }

  @Put(':id/coupon')
  @ApiOperation({
    description: 'Apply or remove coupon from an order from checkout page.',
  })
  async updateOrderCoupon(
    @Param() params: RequiredIdDto,
    @Body() updateOrderCouponDto: UpdateOrderCouponDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    // Check if user is authenticated
    if (!tenant || !tenant.id) {
      return {
        success: false,
        message: 'Authentication required to update order coupon',
      };
    }

    const order = await this.orderService.fetchOrderById(params.id, tenant.id);
    if (!order) throw new NotFoundException('Order not found');

    if (order.status !== OrderStatus.initiated) {
      throw new ForbiddenException('Invalid order status');
    }

    const coupon = await this.couponService.validCoupon({
      coupon_code: updateOrderCouponDto.coupon_code,
      order_value: order.pricing.subtotal + order.pricing.lens_detail_price,
      user_id: tenant.id,
    });

    if (updateOrderCouponDto.coupon_code && !coupon) {
      throw new BadRequestException('This coupon is not valid for you.');
    }

    await this.prisma.$transaction(
      async (prisma) => {
        const orderItems = await this.orderService.updateOrderItemsDiscount({
          coupon,
          order_items: order.order_items,
          coupon_code: updateOrderCouponDto.coupon_code,
          prisma,
        });

        const calculation = this.orderService.getCalculation(
          orderItems,
          coupon,
        );

        const promises = [
          prisma.orderPricing.update({
            where: { order_id: params.id },
            data: calculation,
          }),
          ...(coupon
            ? [
                this.cartService.addCouponToCart({
                  cart_id: order.user.cart.id,
                  coupon_id: coupon.id,
                  prisma,
                }),
              ]
            : [
                this.cartService.removeCouponFromCart({
                  cart_id: order.user.cart.id,
                  prisma,
                }),
              ]),
        ];

        await Promise.all(promises);
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );

    return {
      success: true,
      message: 'Order payment mode updated successfully',
    };
  }

  @Put(':id/address')
  @ApiOperation({
    description: 'Use this api to change order address from checkout page.',
  })
  async updateOrderAddress(
    @Param() params: RequiredIdDto,
    @Tenant() tenant: ITenant,
    @Body() updateOrderAddressDto: UpdateOrderAddressDto,
  ): Promise<ApiResponse> {
    // Check if user is authenticated
    if (!tenant || !tenant.id) {
      return {
        success: false,
        message: 'Authentication required to update order address',
      };
    }

    const order = await this.orderService.fetchOrderById(params.id, tenant.id);
    if (!order) throw new NotFoundException('Order not found');

    if (order.status !== OrderStatus.initiated) {
      throw new ForbiddenException('Invalid order status');
    }

    // check if the address actually belongs to user.
    const address = await this.addressService.isUserAddress(
      tenant.id,
      updateOrderAddressDto.address_id,
    );
    if (!address) throw new ForbiddenException('Address not found');

    await this.orderService.updateOrderAddress({
      order_id: order.id,
      address_id: updateOrderAddressDto.address_id,
    });

    return { success: true, message: 'Order address updated successfully' };
  }

  @Delete(':order_id/item/:id')
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Remove an item from an order.',
  })
  async removeOrderItem(
    @Param('order_id') order_id: string,
    @Param('id') item_id: string,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    try {
      console.log(`Removing order item: ${item_id} from order: ${order_id} for user: ${tenant.id}`);
      
      // Check if user is authenticated
      if (!tenant || !tenant.id) {
        return {
          success: false,
          message: 'Authentication required to remove order item',
        };
      }

      const order = await this.orderService.fetchOrderById(order_id, tenant.id);
      if (!order) {
        console.log(`Order not found: ${order_id}`);
        throw new NotFoundException('Order not found');
      }

      console.log(`Order found: ${order.id}, status: ${order.status}`);

      if (order.status !== OrderStatus.initiated) {
        console.log(`Invalid order status: ${order.status}, expected: ${OrderStatus.initiated}`);
        throw new ForbiddenException('Invalid order status');
      }

      const orderItem = order.order_items.find((oi) => oi.id === item_id);
      if (!orderItem) {
        console.log(`Order item not found: ${item_id}`);
        throw new NotFoundException('Order item not found');
      }

      console.log(`Order item found: ${orderItem.id}`);

      const remainingItems = order.order_items.filter((oi) => oi.id !== item_id);
      console.log(`Remaining items count: ${remainingItems.length}`);

      if (remainingItems.length === 0) {
        console.log(`No remaining items, deleting entire order: ${order.id}`);
        await this.prisma.order.delete({ where: { id: order.id } });
        return { success: true, message: 'Order deleted successfully' };
      }

    await this.prisma.$transaction(async (prisma) => {
      await prisma.orderItem.delete({ where: { id: item_id } });

      // Get the applied coupon safely
      const appliedCoupon = order.pricing?.applied_coupon 
        ? (order.pricing.applied_coupon as unknown as ICalculation['applied_coupon'])?.coupon 
        : null;

      const orderItems = await this.orderService.updateOrderItemsDiscount({
        coupon: appliedCoupon,
        order_items: remainingItems,
        prisma,
      });

      const calculation = this.orderService.getCalculation(
        orderItems,
        appliedCoupon,
      );
      await this.orderService.updatePricing({
        order_id: order.id,
        data: calculation,
        prisma,
      });
    });

    console.log(`Order item removed successfully: ${item_id}`);
    return { success: true, message: 'Item removed successfully' };
    
    } catch (error) {
      console.error(`Error removing order item: ${item_id}`, error);
      throw error;
    }
  }

  @Get('track/:orderId')
  @PublicApi()
  @ApiOperation({ description: 'Track order by order ID (public endpoint)' })
  async trackOrder(@Param('orderId') orderId: string): Promise<ApiResponse> {
    try {
      console.log('Tracking order:', orderId);
      
      const order = await this.orderService.fetchOrderByIdPublic(orderId);
      
      if (!order) {
        console.log('Order not found:', orderId);
        return {
          success: false,
          data: null,
          message: 'Order not found',
        };
      }

      console.log('Order found:', order.id, order.status);

      // If order has waybill number, get tracking info from Delhivery
      let trackingInfo = null;
      if (order.waybill_number) {
        try {
          console.log('Fetching Delhivery tracking for waybill:', order.waybill_number);
          const delhiveryTracking = await this.delhiveryService.trackDelivery(order.waybill_number, order.id);
          if (delhiveryTracking.success) {
            trackingInfo = delhiveryTracking.tracking_data;
          }
        } catch (error) {
          console.error('Error fetching Delhivery tracking:', error);
        }
      }

      const response = {
        success: true,
        data: {
          order: {
            id: order.id,
            status: order.status,
            created_at: order.created_at,
            confirmed_at: order.confirmed_at,
            picked_at: order.picked_at,
            delivered_at: order.delivered_at,
            waybill_number: order.waybill_number,
            tracking_url: order.tracking_url,
            delivery_partner: order.delivery_partner,
            estimated_delivery: order.estimated_delivery,
            actual_delivery: order.actual_delivery,
            user: {
              name: order.user.name,
              phone: order.user.phone_number,
            },
            address: order.address,
          },
          tracking_info: trackingInfo,
        },
        message: 'Order tracking information retrieved successfully',
      };

      console.log('Returning response:', JSON.stringify(response, null, 2));
      return response;
    } catch (error) {
      console.error('Error in trackOrder:', error);
      return {
        success: false,
        data: null,
        message: 'Error retrieving order tracking information',
      };
    }
  }
}
