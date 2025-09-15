import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { StockService } from './stock.service';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Tenant } from '../auth/decorators/tenant.decorator';
import { ITenant } from '../auth/decorators/tenant.decorator';
import { ApiResponse } from '../prisma/prisma.service';

@Controller('stock')
@ApiTags('Stock Management')
@UseGuards(RolesGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get('frame/:productColorId')
  @Roles('admin')
  @ApiOperation({ description: 'Get current stock for a product color' })
  async getFrameStock(
    @Param('productColorId') productColorId: string,
  ): Promise<ApiResponse> {
    const stock = await this.stockService.getFrameStock(productColorId);

    return {
      success: true,
      data: { productColorId, stock },
      message: 'Stock retrieved successfully',
    };
  }

  @Put('frame/:productColorId')
  @Roles('admin')
  @ApiOperation({ description: 'Update stock quantity for a product color' })
  async updateFrameStock(
    @Param('productColorId') productColorId: string,
    @Body() body: { quantity: number },
  ): Promise<ApiResponse> {
    await this.stockService.updateFrameStockQuantity(
      productColorId,
      body.quantity,
    );

    return {
      success: true,
      message: 'Stock updated successfully',
    };
  }

  @Get('low-stock-alerts')
  @Roles('admin')
  @ApiOperation({ description: 'Get low stock alerts' })
  async getLowStockAlerts(
    @Query('threshold') threshold?: string,
  ): Promise<ApiResponse> {
    const thresholdNumber = threshold ? parseInt(threshold, 10) : 5;
    const alerts = await this.stockService.getLowStockAlerts(thresholdNumber);

    return {
      success: true,
      data: alerts,
      message: 'Low stock alerts retrieved successfully',
    };
  }
} 