import { Controller, Post, Get, Put, Delete, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';
import { TryAtHomeService } from './tryathome.service';
import { CreatePurposeDto } from './dto/create-purpose.dto';
import { UpdatePurposeDto } from './dto/update-purpose.dto';
import { CreateTryAtHomeDto } from './dto/create-tryathome.dto';
import { GetTryAtHomeDto } from './dto/get-tryathome.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { PublicApi } from '../auth/decorators/public.decorator';
import { ApiResponse, PaginatedResponse, PrismaService } from 'src/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { PincodeService } from 'src/address/pincode.service';
import { AddressService } from 'src/address/address.service';
import * as dayjs from 'dayjs';

@ApiTags('Try At Home')
@Controller('tryathome')
export class TryAtHomeController {
  constructor(private readonly service: TryAtHomeService, private readonly pincodeService: PincodeService, private readonly addressService: AddressService, private readonly prisma: PrismaService) { }

  // Admin: Create a new purpose
  @Post('purposes')
  @Roles('admin')
  @ApiOperation({ summary: 'Create a new try at home purpose (Admin only)' })
  async createPurpose(@Body() dto: CreatePurposeDto): Promise<ApiResponse> {
    const data = await this.service.createPurpose(dto);
    return {
      success: true,
      data,
      message: "Try at home purpose created."
    };
  }

  // Admin: List all purposes
  @Get('purposes')
  @PublicApi()
  @ApiOperation({ summary: 'List all try at home purposes' })
  async listPurposes(): Promise<ApiResponse> {
    const data = await this.service.listPurposes();
    return {
      success: true,
      data,
    };
  }

  // Admin: Update a purpose
  @Put('purposes/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Update a try at home purpose (Admin only)' })
  @ApiParam({ name: 'id', description: 'Purpose ID' })
  async updatePurpose(@Param('id') id: string, @Body() dto: UpdatePurposeDto): Promise<ApiResponse> {
    const updated = await this.service.updatePurpose(id, dto);
    return {
      success: true,
      message: "Updated successfully."
    }
  }

  // Admin: Remove a purpose
  @Delete('purposes/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Remove a try at home purpose (Admin only)' })
  @ApiParam({ name: 'id', description: 'Purpose ID' })
  async removePurpose(@Param('id') id: string): Promise<ApiResponse> {
    const removed = await this.service.removePurpose(id);
    return {
      success: true,
      message: "Removed successfully."
    }
  }

  // Admin: List all tryathome requests (with filters)
  @Get('requests')
  @Roles('admin')
  @ApiOperation({ summary: 'List all try at home requests with filters (Admin only)' })
  @ApiQuery({ type: GetTryAtHomeDto })
  async listRequests(@Query() query: GetTryAtHomeDto): Promise<PaginatedResponse> {
    const filters: Prisma.TryAtHomeWhereInput = {
      // Search term filter
      ...(query.search_term && {
        OR: [
          {
            name: {
              contains: query.search_term,
              mode: 'insensitive',
            },
          },
          {
            email: {
              contains: query.search_term,
              mode: 'insensitive',
            },
          },
          {
            phone_number: {
              contains: query.search_term,
              mode: 'insensitive',
            },
          },
        ],
      }),

      // Purpose filter
      ...(query.purpose_id && {
        purpose_id: query.purpose_id,
      }),

      // Date range filters
      ...(query.start_date || query.end_date
        ? {
            created_at: {
              ...(query.start_date && { 
                gte: dayjs(query.start_date).startOf('day').toDate() 
              }),
              ...(query.end_date && { 
                lte: dayjs(query.end_date).endOf('day').toDate() 
              }),
            },
          }
        : {}),
    };

    const data = await this.service.listRequests({
      filters,
      page: query.page,
      page_size: query.page_size,
      sort_by: query.sort_by,
    });
    const total = await this.service.count(filters);
    return {
      success: true,
      data,
      total,
      page: query.page,
      page_size: query.page_size,
    }
  }

  // Admin: Remove a tryathome request
  @Delete('requests/:id')
  @Roles('admin')
  @ApiOperation({ summary: 'Remove a try at home request (Admin only)' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  async removeRequest(@Param('id') id: string): Promise<ApiResponse> {
    const data = await this.service.removeRequest(id);
    return {
      success: true,
      message: "Request removed successfully."
    }
  }

  // Public: Create a tryathome request
  @Post('requests')
  @PublicApi()
  @ApiOperation({ summary: 'Create a new try at home request (Public)' })
  async createRequest(@Body() dto: CreateTryAtHomeDto): Promise<ApiResponse> {
    const created = await this.prisma.$transaction(async prisma => {
      const address = await this.addressService.createAddressFromPincode({ pincode: dto.zip_code, address: dto.address, prisma });
      const request = await this.service.createRequest({ address_id: address.id, data: dto, prisma })
      return request;
    });

    return {
      success: true,
      message: "Your request has been sent",
      data: created
    }
  }
} 