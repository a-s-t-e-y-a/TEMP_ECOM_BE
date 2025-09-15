import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import Razorpay = require('razorpay');

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private razorpay: Razorpay;

  constructor(private configService: ConfigService) {
    this.initializeRazorpay();
  }

  private initializeRazorpay() {
    const keyId = this.configService.get<string>('RAZORPAY_KEY');
    const keySecret = this.configService.get<string>('RAZORPAY_SECRET');

    if (!keyId || !keySecret) {
      throw new Error('Razorpay keys are not configured properly');
    }

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    this.logger.log('Razorpay initialized successfully');
  }

  getRazorpayInstance(): Razorpay {
    return this.razorpay;
  }

  async createOrder(amount: number, currency: string = 'INR', options?: any) {
    try {
      const integerAmount = Math.round(+amount.toFixed(2) * 100); // Razorpay expects amount in paise
      const order = await this.razorpay.orders.create({
        amount: integerAmount,
        currency,
        ...options,
      });

      this.logger.log(`Order created: ${order.id}`);
      return order;
    } catch (error) {
      console.error(error);
      this.logger.error('Error creating order:', error);
      throw error;
    }
  }

  async verifyPayment(
    razorpay_order_id: string,
    razorpay_payment_id: string,
    razorpay_signature: string,
  ): Promise<boolean> {
    try {
      const keySecret = this.configService.get<string>('RAZORPAY_SECRET');

      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(body.toString())
        .digest('hex');

      const isAuthentic = expectedSignature === razorpay_signature;

      if (isAuthentic) {
        this.logger.log(
          `Payment verified successfully: ${razorpay_payment_id}`,
        );
      } else {
        this.logger.warn(`Payment verification failed: ${razorpay_payment_id}`);
      }

      return isAuthentic;
    } catch (error) {
      this.logger.error('Error verifying payment:', error);
      return false;
    }
  }

  async getPayment(paymentId: string) {
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return payment;
    } catch (error) {
      this.logger.error('Error fetching payment:', error);
      throw error;
    }
  }

  async getOrder(orderId: string) {
    try {
      const order = await this.razorpay.orders.fetch(orderId);
      return order;
    } catch (error) {
      this.logger.error('Error fetching order:', error);
      throw error;
    }
  }
}
