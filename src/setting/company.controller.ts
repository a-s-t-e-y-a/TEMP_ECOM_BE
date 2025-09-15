import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CompanyService } from './company.service';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PublicApi } from '../auth/decorators/public.decorator';

@Controller('company')
@ApiTags('Company Settings')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Get('settings')
  @PublicApi()
  @ApiOperation({ summary: 'Get company settings' })
  @ApiResponse({ status: 200, description: 'Company settings retrieved successfully' })
  async getCompanySettings() {
    return this.companyService.getCompanySettings();
  }

  @Put('settings')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @ApiOperation({ summary: 'Update company settings' })
  @ApiResponse({ status: 200, description: 'Company settings updated successfully' })
  async updateCompanySettings(@Body() settings: any) {
    return this.companyService.updateCompanySettings(settings);
  }

  @Get('gst-info')
  @PublicApi()
  @ApiOperation({ summary: 'Get company GST information' })
  @ApiResponse({ status: 200, description: 'GST information retrieved successfully' })
  async getGSTInfo() {
    return this.companyService.getGSTInfo();
  }
} 