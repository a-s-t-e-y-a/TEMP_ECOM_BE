import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BannerService } from './banner.service';
import { BucketService } from '../bucket/bucket.service';
import { FileService } from '../file/file.service';
import {
  ApiResponse,
  PaginatedResponse,
  PrismaService,
} from '../prisma/prisma.service';
import { CreateBannerDto } from './dto/create-banner.dto';
import { RequiredIdDto } from '../prisma/dto/common.dto';
import { UpdateBannerDto, UpdateBannerOrderDto } from './dto/update-banner.dto';
import { GetBannersDto } from './dto/get-banners.dto';
import { Prisma } from '@prisma/client';
import { PublicApi } from 'src/auth/decorators/public.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';

@ApiTags('Banner Management')
@Controller('banners')
export class BannerController {
  constructor(
    private readonly bannerService: BannerService,
    private readonly bucketService: BucketService,
    private readonly fileService: FileService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  @Roles('admin')
  async create(@Body() createBannerDto: CreateBannerDto): Promise<ApiResponse> {
    const banner = await this.bannerService.create({
      createBannerDto,
    });
    return {
      success: true,
      data: banner,
      message: 'Banner created successfully',
    };
  }

  @Patch('reorder')
  @Roles('admin')
  async updateOrders(
    @Body() updateBannerDto: UpdateBannerOrderDto,
  ): Promise<ApiResponse> {
    const data = await this.bannerService.updateOrder(
      updateBannerDto.new_orders,
    );
    return { success: true, data, message: 'Order updated successfully' };
  }

  @Get()
  @PublicApi()
  async findAll(@Query() query: GetBannersDto): Promise<PaginatedResponse> {
    const filters: Prisma.BannerWhereInput = {
      ...(query.search_term && {
        categories: {
          some: {
            title: {
              contains: query.search_term,
              mode: 'insensitive',
            },
          },
        },
      }),
    };

    const data = await this.bannerService.findAll({
      filters,
      page: query.page,
      page_size: query.page_size,
    });

    const total = await this.bannerService.count(filters);

    return {
      success: true,
      data,
      message: 'Banners fetched successfully',
      total,
      page: query.page,
      page_size: query.page_size,
    };
  }

  @Get('home')
  @PublicApi()
  async findHomePageBanners(): Promise<ApiResponse> {
    const filters: Prisma.BannerWhereInput = {
      show_on_home: true,
      is_active: true,
    };
    const data = await this.bannerService.findAll({
      filters,
      page: 1,
      page_size: 100,
    });

    return {
      success: true,
      data,
      message: 'Banners fetched successfully',
    };
  }

  @Get('product')
  @PublicApi()
  async findProductBanners(
    @Query('category_id') category_id?: string,
    @Query('shape_id') shape_id?: string,
  ): Promise<ApiResponse> {
    const filters: Prisma.BannerWhereInput = {
      is_active: true,
      ...(category_id && {
        category_ids: {
          has: category_id,
        },
      }),
      ...(shape_id && {
        shape_ids: {
          has: shape_id,
        },
      }),
    };

    const data = await this.bannerService.findAll({
      filters,
      page: 1,
      page_size: 10,
    });

    return {
      success: true,
      data,
      message: 'Product banners fetched successfully',
    };
  }

  @Put(':id')
  @Roles('admin')
  async update(
    @Param() params: RequiredIdDto,
    @Body() updateBannerDto: UpdateBannerDto,
  ): Promise<ApiResponse> {
    const exists = await this.bannerService.findOne(params.id);
    if (!exists) throw new NotFoundException('Banner not found');

    const updated = await this.bannerService.update({
      banner_id: params.id,
      updateBannerDto: updateBannerDto,
    });
    return {
      success: true,
      data: updated,
      message: 'Banner updated successfully',
    };
  }

  @Get(':id')
  @Roles('admin')
  async findOne(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const data = await this.bannerService.findOne(params.id);
    return { success: true, data };
  }

  @Delete(':id')
  @Roles('admin')
  async delete(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const deleted = await this.prisma.$transaction(
      async (prisma) => {
        const removed = await this.bannerService.delete({
          banner_id: params.id,
          prisma,
        });

        await Promise.all(
          removed.banner_images
            .filter((banner_image) => banner_image.image?.key)
            .map((banner_image) =>
              this.bucketService.remove(banner_image.image.key),
            ),
        );
      },
      { maxWait: 40000, timeout: 60000 },
    );
    return {
      success: true,
      message: 'Banner deleted successfully',
      data: deleted,
    };
  }
}
