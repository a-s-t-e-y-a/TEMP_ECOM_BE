import { Controller, Get, Post, Param, Body, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InvoiceService } from './invoice.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { Tenant } from 'src/auth/decorators/tenant.decorator';

@Controller('invoices')
@ApiTags('Invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post('order/:orderId')
  @Roles('admin')
  @ApiOperation({ description: 'Create invoice from order' })
  async createInvoiceFromOrder(
    @Param('orderId') orderId: string,
    @Tenant() tenant: any,
  ) {
    const invoice = await this.invoiceService.createInvoiceFromOrder(orderId, tenant.id);
    return {
      success: true,
      data: invoice,
    };
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ description: 'Get invoice by ID' })
  async getInvoiceById(@Param('id') id: string) {
    const invoice = await this.invoiceService.getInvoiceById(id);
    return {
      success: true,
      data: invoice,
    };
  }

  @Get('order/:orderId')
  @Roles('admin')
  @ApiOperation({ description: 'Get invoice by order ID' })
  async getInvoiceByOrderId(@Param('orderId') orderId: string) {
    const invoice = await this.invoiceService.getInvoiceByOrderId(orderId);
    return {
      success: true,
      data: invoice,
    };
  }

  @Get('order/:orderId/with-company-info')
  @Roles('admin')
  @ApiOperation({ description: 'Get invoice by order ID with company info' })
  async getInvoiceByOrderIdWithCompanyInfo(@Param('orderId') orderId: string) {
    const [invoice, companyInfo] = await Promise.all([
      this.invoiceService.getInvoiceByOrderId(orderId),
      this.invoiceService.getCompanyInfo(),
    ]);
    
    return {
      success: true,
      data: {
        invoice,
        company_info: companyInfo,
      },
    };
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ description: 'Get all invoices with pagination' })
  async getAllInvoices(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    const result = await this.invoiceService.getAllInvoices(
      parseInt(page),
      parseInt(limit),
    );
    return {
      success: true,
      data: result,
    };
  }

  @Post(':id/status')
  @Roles('admin')
  @ApiOperation({ description: 'Update invoice status' })
  async updateInvoiceStatus(
    @Param('id') id: string,
    @Body() body: { status: string; description?: string },
    @Tenant() tenant: any,
  ) {
    const invoice = await this.invoiceService.updateInvoiceStatus(
      id,
      body.status as any,
      tenant.id,
      body.description,
    );
    return {
      success: true,
      data: invoice,
    };
  }
} 