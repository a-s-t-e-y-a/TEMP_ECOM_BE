import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface DelhiveryWaybillRequest {
  shipment_details: {
    name: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  order_details: {
    order_id: string;
    order_date: string;
    total_amount: number;
    items: Array<{
      name: string;
      quantity: number;
      price: number;
    }>;
  };
  pickup_details: {
    name: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export interface DelhiveryWaybillResponse {
  success: boolean;
  waybill_number?: string;
  tracking_url?: string;
  error?: string;
}

export interface DelhiveryTrackingResponse {
  success: boolean;
  tracking_data?: {
    waybill_number: string;
    status: string;
    status_details: string;
    location: string;
    timestamp: string;
    estimated_delivery?: string;
  };
  error?: string;
}

@Injectable()
export class DelhiveryService {
  private readonly logger = new Logger(DelhiveryService.name);
  private readonly apiToken: string;
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.apiToken = this.configService.get<string>('DELHIVERY_API_TOKEN', '6eb87d4200be3d069890a33934153333f21c97f7');
    this.baseUrl = 'https://track.delhivery.com';
  }

  /**
   * Create a new waybill for order delivery
   */
  async createWaybill(orderData: any): Promise<DelhiveryWaybillResponse> {
    try {
      const payload = this.prepareWaybillPayload(orderData);
      
      // For now, we'll simulate waybill creation since the actual API endpoints need to be configured
      // In a real implementation, you would use the actual Delhivery API endpoints
      // The correct endpoint would be something like: https://staging-express.delhivery.com/api/v1/packages/create
      const mockWaybillNumber = `DLV${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      
      this.logger.log('Creating waybill for order:', orderData.id);
      this.logger.log('Payload:', payload);
      
      // TODO: Replace with actual Delhivery API call
      // const response = await axios.post(
      //   'https://staging-express.delhivery.com/api/v1/packages/create',
      //   payload,
      //   {
      //     headers: {
      //       'Authorization': `Token ${this.apiToken}`,
      //       'Content-Type': 'application/json',
      //     },
      //   }
      // );
      
      // Simulate API response
      return {
        success: true,
        waybill_number: mockWaybillNumber,
        tracking_url: `https://track.delhivery.com/track/${mockWaybillNumber}`,
      };
    } catch (error) {
      this.logger.error('Error creating Delhivery waybill:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Network error',
      };
    }
  }

  /**
   * Track delivery status using waybill number
   */
  async trackDelivery(waybillNumber: string, orderId?: string): Promise<DelhiveryTrackingResponse> {
    try {
      this.logger.log('Tracking waybill:', waybillNumber, 'Order ID:', orderId);
      
      // Use the correct Delhivery tracking API endpoint
      const url = `${this.baseUrl}/api/v1/packages/json/?waybill=${waybillNumber}${orderId ? `&ref_ids=${orderId}` : ''}`;
      
      const response = await axios.get(url, {
        headers: {
          'Authorization': `Token ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      });

      this.logger.log('Delhivery tracking response:', response.data);

      if (response.data && response.data.Success === false) {
        // Handle API error response
        return {
          success: false,
          error: response.data.Error || response.data.rmk || 'No tracking information found for this waybill',
        };
      }

      if (response.data && response.data.length > 0) {
        const trackingInfo = response.data[0]; // Get the first package info
        
        return {
          success: true,
          tracking_data: {
            waybill_number: waybillNumber,
            status: trackingInfo.ShipmentData?.ShipmentStatus || 'Unknown',
            status_details: trackingInfo.ShipmentData?.ShipmentStatusDetails || 'No details available',
            location: trackingInfo.ShipmentData?.CurrentLocation || 'Unknown',
            timestamp: trackingInfo.ShipmentData?.ShipmentDate || new Date().toISOString(),
            estimated_delivery: trackingInfo.ShipmentData?.ExpectedDate || null,
          },
        };
      } else {
        return {
          success: false,
          error: 'No tracking information found for this waybill',
        };
      }
    } catch (error) {
      this.logger.error('Error tracking Delhivery delivery:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Network error',
      };
    }
  }

  /**
   * Prepare payload for waybill creation
   */
  private prepareWaybillPayload(orderData: any): DelhiveryWaybillRequest {
    const user = orderData.user;
    const address = orderData.address;
    const orderItems = orderData.order_items;

    return {
      shipment_details: {
        name: user.name,
        phone: user.phone_number,
        email: user.email,
        address: address.address,
        city: address.city,
        state: address.state,
        pincode: address.zip_code,
        country: address.country || 'India',
      },
      order_details: {
        order_id: orderData.id,
        order_date: new Date(orderData.created_at).toISOString(),
        total_amount: orderData.pricing.total,
        items: orderItems.map((item: any) => ({
          name: item.product_name || 'Eyewear Product',
          quantity: item.quantity,
          price: item.price,
        })),
      },
      pickup_details: {
        name: 'Akku Ka Chasma',
        phone: '9999899998',
        address: 'Jeevanbhima Nagar Main Road (29)',
        city: 'Bangalore',
        state: 'Karnataka',
        pincode: '560075',
      },
    };
  }

  /**
   * Cancel waybill if needed
   */
  async cancelWaybill(waybillNumber: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/pin-codes/cancel-waybill`,
        { waybill_number: waybillNumber },
        {
          headers: {
            'Authorization': `Token ${this.apiToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        success: response.data.success,
        error: response.data.error,
      };
    } catch (error) {
      this.logger.error('Error canceling Delhivery waybill:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Network error',
      };
    }
  }
} 