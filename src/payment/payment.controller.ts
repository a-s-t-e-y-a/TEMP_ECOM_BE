import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { MakePaymentDto, VerifyPaymentDto } from './dto/payment.dto';
import { OrderService } from 'src/order/order.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { ApiResponse, PrismaService } from 'src/prisma/prisma.service';
import { ITenant, Tenant } from 'src/auth/decorators/tenant.decorator';
import { ConfigService } from '@nestjs/config';
import { PaymentGatewayDataDto } from './dto/payment-response.dto';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrderStatus, PaymentMode, PaymentStatus } from '@prisma/client';
import { ICalculation } from 'src/cart/type';
import { RequiredIdDto } from 'src/prisma/dto/common.dto';

@Controller('payment')
@ApiTags('Payment APIs')
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly orderService: OrderService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  @Post()
  @Roles('customer', 'admin')
  @ApiOperation({ summary: 'Initiate payment for an order' })
  async makePayment(
    @Body() makePaymentDto: MakePaymentDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse<PaymentGatewayDataDto>> {
    let order = await this.orderService.getPaybleOrder({
      order_id: makePaymentDto.order_id,
      user_id: tenant.id,
    });

    if (
      !order.order_id &&
      order.payment.mode !== PaymentMode.cod &&
      order.payment.status !== 'completed'
    ) {
      order = await this.prisma.$transaction(
        async (prisma) => {
          const rzpOrder = await this.paymentService.createOrder(
            order.pricing.total,
          );

          const updatedOrder = await this.orderService.updateOrder({
            order_id: order.id,
            data: {
              order_id: rzpOrder.id,
              notes: makePaymentDto.notes,
            },
            prisma,
          });
          return updatedOrder;
        },
        {
          maxWait: 40000,
          timeout: 60000,
        },
      );
    } else if (
      !order.order_id &&
      order.payment.mode === PaymentMode.cod &&
      order.payment.status !== 'completed'
    ) {
      try {
        console.log('Processing COD payment for order:', order.id);
        console.log('Current order payment:', order.payment);
        
        order = await this.orderService.updateOrder({
          order_id: order.id,
          data: {
            confirmed_at: new Date(),
            status: OrderStatus.confirmed,
            notes: makePaymentDto.notes,
          },
        });
        
        // Check if order payment record exists before updating
        const existingPayment = await this.prisma.orderPayment.findUnique({
          where: { order_id: order.id },
        });
        
        if (!existingPayment) {
          console.log('Order payment record not found, creating one...');
          await this.prisma.orderPayment.create({
            data: {
              order_id: order.id,
              status: PaymentStatus.completed,
              mode: PaymentMode.cod,
              provider: 'cod',
              paid_at: new Date(),
            },
          });
        } else {
          console.log('Updating existing order payment record...');
          // Also update payment status for COD orders
          await this.prisma.orderPayment.update({
            where: { order_id: order.id },
            data: {
              paid_at: new Date(),
              status: PaymentStatus.completed,
              provider: 'cod',
            },
          });
        }
        
        // Clear cart for COD orders
        await this.prisma.cart.update({
          where: { user_id: tenant.id },
          data: {
            checkout_initiated: false,
            coupon: {
              disconnect: true,
            },
            items: {
              deleteMany: {},
            },
          },
        });
        
        console.log('COD payment processed successfully');
      } catch (error) {
        console.error('Error processing COD payment:', error);
        throw new InternalServerErrorException('Failed to process COD payment: ' + error.message);
      }
    }

    return {
      success: true,
      data: {
        order_id:
          order.payment.mode === PaymentMode.cod ? order.id : order.order_id,
        amount: Number(order.pricing.total.toFixed(2)) * 100, // Amount in paise
        currency: 'INR',
        name: 'Akku Ka Chasma',
        description: `Order #${order.id}`,
        mode: order.payment.mode,
        key: this.configService.get<string>('RAZORPAY_KEY'),
        prefill: {
          name: order.user.name,
          email: order.user.email,
          contact: order.user.phone_number,
        },
        theme: {
          color: '#3399cc',
        },
      },
      message: order.payment.mode === PaymentMode.cod 
        ? 'Order confirmed successfully. Payment will be collected on delivery.'
        : 'Payment initiated. Opening Razorpay gateway.',
    };
  }

  @Post('verify')
  async verifyPayment(
    @Body() verifyPaymentDto: VerifyPaymentDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    try {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        order_id,
      } = verifyPaymentDto;

      const order = await this.orderService.fetchOrderById(order_id, tenant.id);

      const isValid = await this.prisma.$transaction(
        async (prisma) => {
          const isValidPayment = await this.paymentService.verifyPayment(
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
          );

          if (order.status === 'initiated') {
            // update order status to be confirmed
            await this.orderService.updateOrder({
              order_id,
              data: {
                status: OrderStatus.confirmed,
                confirmed_at: new Date(),
              },
              prisma,
            });

            // update payment status to be completed
            await prisma.orderPayment.update({
              where: { order_id },
              data: {
                paid_at: new Date(),
                status: PaymentStatus.completed,
                provider: 'razorpay',
                transaction_id: razorpay_payment_id,
                signature: razorpay_signature,
              },
            });

            // create coupon redemption record

            // check if the coupon was applied
            const appliedCoupon = order.pricing
              .applied_coupon as unknown as ICalculation['applied_coupon'];

            if (appliedCoupon.coupon) {
              await prisma.couponRedemption.create({
                data: {
                  coupon: {
                    connect: { id: appliedCoupon.coupon.id },
                  },
                  redeemed_at: new Date(),
                  user: {
                    connect: { id: tenant.id },
                  },
                },
              });
            }

            // finally empty user cart
            await prisma.cart.update({
              where: { user_id: tenant.id },
              data: {
                checkout_initiated: false,
                coupon: {
                  disconnect: true,
                },
                items: {
                  deleteMany: {},
                },
              },
            });
          }

          return isValidPayment;
        },
        {
          maxWait: 40000,
          timeout: 60000,
        },
      );

      return {
        data: order,
        success: isValid,
        message: isValid
          ? 'Payment verified successfully'
          : 'Payment verification failed',
      };
    } catch (error) {
      throw new InternalServerErrorException(
        error.message || 'Something went wrong while verifying the payment.',
      );
    }
  }

  @Get(':id/details')
  @ApiOperation({ summary: 'Get payment details for an order' })
  async fetchPaymentDetails(
    @Tenant() tenant: ITenant,
    @Param() params: RequiredIdDto,
  ): Promise<ApiResponse> {
    const order = await this.orderService.fetchOrderById(params.id, tenant.id);
    if (!order) throw new NotFoundException('Order not found');

    if (!order.pricing) throw new NotFoundException('Invalid request');
    if (!order.payment) throw new NotFoundException('Invalid request');

    if (!order.pricing.total) throw new NotFoundException('Invalid request');

    // Calculate price breakdown from order items
    const framePrice = order.order_items.reduce((sum, item) => {
      const productColor = item.product_color as any;
      return sum + ((productColor?.product?.price || 0) * item.quantity);
    }, 0);
    
    const lensPrice = order.order_items.reduce((sum, item) => {
      const lensDetail = item.lens_detail as any;
      return sum + ((lensDetail?.price || 0) * item.quantity);
    }, 0);
    
    const subtotal = framePrice + lensPrice;
    const gst = order.order_items.reduce((sum, item) => {
      return sum + item.taxes.reduce((taxSum, tax) => taxSum + tax.tax_amount, 0);
    }, 0);
    const total = order.pricing.total;

    // Get delivery address if available
    let deliveryAddress = null;
    if (order.address_id) {
      try {
        deliveryAddress = await this.prisma.address.findUnique({
          where: { id: order.address_id },
        });
      } catch (error) {
        // Address not found, continue without it
      }
    }

    const payment = {
      mode: order.payment.mode,
      payment_status: order.payment.status,
      order_status: order.status,
      order_id:
        order.payment.mode === PaymentMode.cod ? order.id : order.order_id,
      amount: Number(order.pricing.total?.toFixed(2)),
      currency: 'INR',
      transaction_id:
        order.payment.mode === PaymentMode.cod
          ? order.payment.id
          : order.payment.transaction_id,
      email: order.user.email,
      phone_number: order.user.phone_number,
      
      // Price breakdown
      price_breakdown: {
        frame_price: Number(framePrice.toFixed(2)),
        lens_price: Number(lensPrice.toFixed(2)),
        subtotal: Number(subtotal.toFixed(2)),
        gst: Number(gst.toFixed(2)),
        total: Number(total.toFixed(2)),
      },
      
      // Order details
      order_date: order.created_at,
      confirmed_date: order.confirmed_at,
      
      // Delivery address
      delivery_address: deliveryAddress ? {
        name: deliveryAddress.name,
        phone: deliveryAddress.phone,
        address: deliveryAddress.address,
        city: deliveryAddress.city,
        state: deliveryAddress.state,
        pincode: deliveryAddress.pincode,
        country: deliveryAddress.country,
      } : null,
      
      // Transaction details
      transaction_details: {
        provider: order.payment.provider || null,
        paid_at: order.payment.paid_at,
        signature: order.payment.signature,
      },
      
      // Product details
      products: order.order_items?.map(item => {
        const productColor = item.product_color as any;
        const lensDetail = item.lens_detail as any;
        const framePrice = (productColor?.product?.price || 0);
        const lensPrice = (lensDetail?.price || 0);
        
        return {
          id: item.id,
          product_name: productColor?.product?.model_name || 'Unknown Product',
          product_color: productColor?.name || 'Default',
          frame_price: Number(framePrice.toFixed(2)),
          lens_price: Number(lensPrice.toFixed(2)),
          quantity: item.quantity,
          prescription: item.prescription,
          total_price: Number((framePrice + lensPrice) * item.quantity).toFixed(2),
        };
      }) || [],
    };

    return { success: true, data: payment };
  }
}
