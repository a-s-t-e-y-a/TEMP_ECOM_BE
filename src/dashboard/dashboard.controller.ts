import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { Roles } from 'src/auth/decorators/roles.decorator';

@Controller('dashboard')
@ApiTags('Dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @Roles('admin')
  @ApiOperation({ description: 'Get dashboard statistics' })
  async getDashboardStats() {
    const stats = await this.dashboardService.getDashboardStats();
    return {
      success: true,
      data: stats,
    };
  }

  @Get('order-trends')
  @Roles('admin')
  @ApiOperation({ description: 'Get order trends' })
  async getOrderTrends(@Query('period') period: 'week' | 'month' | 'year' = 'month') {
    const trends = await this.dashboardService.getOrderTrends(period);
    return {
      success: true,
      data: trends,
    };
  }

  @Get('category-trends')
  @Roles('admin')
  @ApiOperation({ description: 'Get category trends' })
  async getCategoryTrends(@Query('period') period: 'week' | 'month' | 'year' = 'month') {
    const trends = await this.dashboardService.getCategoryTrends(period);
    return {
      success: true,
      data: trends,
    };
  }

  @Get('revenue-trends')
  @Roles('admin')
  @ApiOperation({ description: 'Get revenue trends' })
  async getRevenueTrends(@Query('period') period: 'week' | 'month' | 'year' = 'month') {
    const trends = await this.dashboardService.getRevenueTrends(period);
    return {
      success: true,
      data: trends,
    };
  }

  @Get('todays-orders')
  @Roles('admin')
  @ApiOperation({ description: 'Get today\'s orders' })
  async getTodaysOrders() {
    const orders = await this.dashboardService.getTodaysOrders();
    return {
      success: true,
      data: orders,
    };
  }

  @Get('notifications')
  @Roles('admin')
  @ApiOperation({ description: 'Get notifications' })
  async getNotifications() {
    const notifications = await this.dashboardService.getNotifications();
    return {
      success: true,
      data: notifications,
    };
  }
} 