import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DelhiveryService } from './delhivery.service';
import { PublicApi } from 'src/auth/decorators/public.decorator';
import { ApiResponse as CustomApiResponse } from 'src/prisma/prisma.service';

@Controller('delhivery')
@ApiTags('Delhivery')
export class DelhiveryController {
  constructor(private readonly delhiveryService: DelhiveryService) {}

  @Post('create-waybill')
  @ApiOperation({ description: 'Create a new waybill for order delivery' })
  @ApiResponse({ status: 201, description: 'Waybill created successfully' })
  async createWaybill(@Body() orderData: any): Promise<CustomApiResponse> {
    try {
      const result = await this.delhiveryService.createWaybill(orderData);
      
      if (result.success) {
        return {
          success: true,
          data: {
            waybill_number: result.waybill_number,
            tracking_url: result.tracking_url,
          },
          message: 'Waybill created successfully',
        };
      } else {
        return {
          success: false,
          data: null,
          message: result.error || 'Failed to create waybill',
        };
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Internal server error',
      };
    }
  }

  @Get('track/:waybillNumber')
  @PublicApi()
  @ApiOperation({ description: 'Track delivery status using waybill number' })
  @ApiResponse({ status: 200, description: 'Tracking information retrieved' })
  async trackDelivery(@Param('waybillNumber') waybillNumber: string): Promise<CustomApiResponse> {
    try {
      const result = await this.delhiveryService.trackDelivery(waybillNumber);
      
      if (result.success) {
        return {
          success: true,
          data: result.tracking_data,
          message: 'Tracking information retrieved successfully',
        };
      } else {
        return {
          success: false,
          data: null,
          message: result.error || 'Failed to track delivery',
        };
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Internal server error',
      };
    }
  }

  @Post('cancel-waybill')
  @ApiOperation({ description: 'Cancel a waybill' })
  @ApiResponse({ status: 200, description: 'Waybill cancelled successfully' })
  async cancelWaybill(@Body() body: { waybill_number: string }): Promise<CustomApiResponse> {
    try {
      const result = await this.delhiveryService.cancelWaybill(body.waybill_number);
      
      if (result.success) {
        return {
          success: true,
          data: null,
          message: 'Waybill cancelled successfully',
        };
      } else {
        return {
          success: false,
          data: null,
          message: result.error || 'Failed to cancel waybill',
        };
      }
    } catch (error) {
      return {
        success: false,
        data: null,
        message: 'Internal server error',
      };
    }
  }
} 