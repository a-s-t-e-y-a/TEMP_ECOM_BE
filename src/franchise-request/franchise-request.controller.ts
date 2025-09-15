import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { FranchiseRequestService } from './franchise-request.service';
import { CreateFranchiseRequestDto } from './dto/create-franchise-request.dto';
import { GetFranchiseRequestDto } from './dto/get-franchise-request.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { PublicApi } from '../auth/decorators/public.decorator';
import { ApiResponse, PaginatedResponse } from 'src/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import * as dayjs from 'dayjs';

@ApiTags('Franchise Requests')
@Controller('franchise-requests')
export class FranchiseRequestController {
  constructor(private readonly service: FranchiseRequestService) { }

  @Post()
  @PublicApi()
  @ApiOperation({ summary: 'Create a new franchise request (public)' })
  async create(@Body() dto: CreateFranchiseRequestDto): Promise<ApiResponse> {
    const data = await this.service.create(dto);
    return {
      success: true,
      message: 'Franchise request created successfully',
      data,
    };
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Get all franchise requests (admin only, with filters)' })
  async findAll(@Query() query: GetFranchiseRequestDto): Promise<PaginatedResponse> {
    const filters: Prisma.FranchiseRequestWhereInput = {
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

      // Email filter
      ...(query.email && {
        email: {
          contains: query.email,
          mode: 'insensitive',
        },
      }),

      // Phone filter
      ...(query.phone_number && {
        phone_number: {
          contains: query.phone_number,
          mode: 'insensitive',
        },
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

    const [data, total] = await Promise.all([
      this.service.findAll({
        page: query.page,
        page_size: query.page_size,
        filters,
        sort_by: query.sort_by,
      }),
      this.service.count(filters)
    ]);

    return {
      success: true,
      message: 'Franchise requests fetched successfully',
      data,
      page: query.page,
      page_size: query.page_size,
      total
    };
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Remove a franchise request (admin only)' })
  async remove(@Param('id') id: string) {
    return await this.service.remove(id);
  }
} 