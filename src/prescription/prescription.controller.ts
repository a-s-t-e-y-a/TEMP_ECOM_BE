import { Controller, Get, Post, Body, Param, Delete, Query, Logger } from '@nestjs/common';
import { PrescriptionService } from './prescription.service';
import { ITenant, Tenant } from '../auth/decorators/tenant.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiResponse, PaginatedResponse } from '../prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { GetPrescriptionDto } from './dto/get-prescription.dto';

@Controller('prescriptions')
@ApiTags('Prescription Management')
export class PrescriptionController {
  private readonly logger = new Logger(PrescriptionController.name);
  
  constructor(private readonly prescriptionService: PrescriptionService) {}

  @Post()
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Create a new prescription for the user.',
  })
  async create(
    @Body() dto: CreatePrescriptionDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    this.logger.log(`Creating prescription for user: ${tenant.id}, type: ${tenant.type}`);
    this.logger.log(`Prescription data received: ${JSON.stringify(dto, null, 2)}`);
    this.logger.log(`DTO type: ${typeof dto}`);
    this.logger.log(`DTO keys: ${Object.keys(dto)}`);
    
    const prescription = await this.prescriptionService.createPrescription({
      createPrescriptionDto: dto,
      user_id: tenant.id,
    });
    
    this.logger.log(`Prescription created successfully: ${prescription.id}`);
    
    return {
      success: true,
      message: 'Prescription created successfully.',
      data: prescription,
    };
  }

  @Get('my-prescriptions')
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Fetch all prescriptions for the current user.',
  })
  async getMyPrescriptions(
    @Query() query: GetPrescriptionDto,
    @Tenant() tenant: ITenant,
  ): Promise<PaginatedResponse> {
    this.logger.log(`Fetching prescriptions for user: ${tenant.id}, type: ${tenant.type}`);
    
    const prescriptions = await this.prescriptionService.findUserPrescriptions({
      user_id: tenant.id,
      page: query.page || 1,
      page_size: query.page_size || 10,
      type: query.type,
    });
    
    return {
      success: true,
      data: prescriptions.data,
      total: prescriptions.total,
      page: query.page || 1,
      page_size: query.page_size || 10,
    };
  }

  @Get(':id')
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Fetch a specific prescription by ID.',
  })
  async findOne(
    @Param('id') id: string,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    this.logger.log(`Fetching prescription ${id} for user: ${tenant.id}, type: ${tenant.type}`);
    
    const prescription = await this.prescriptionService.findOne(id, tenant.id);
    
    return {
      success: true,
      data: prescription,
    };
  }

  @Delete(':id')
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Delete a prescription.',
  })
  async remove(
    @Param('id') id: string,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    this.logger.log(`Deleting prescription ${id} for user: ${tenant.id}, type: ${tenant.type}`);
    
    await this.prescriptionService.remove(id, tenant.id);
    
    return {
      success: true,
      message: 'Prescription deleted successfully.',
    };
  }
} 