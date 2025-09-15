import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  Put,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { ShapeService } from './shape.service';
import { CreateShapeDto } from './dto/create-shape.dto';
import { UpdateShapeDto } from './dto/update-shape.dto';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiResponse,
  PaginatedResponse,
  PrismaService,
} from '../prisma/prisma.service';
import { ITenant, Tenant } from '../auth/decorators/tenant.decorator';
import { FileService } from '../file/file.service';
import { BucketService } from '../bucket/bucket.service';
import { PublicApi } from '../auth/decorators/public.decorator';
import { GetShapeDto } from './dto/get-shape.dto';
import { RequiredIdDto } from '../prisma/dto/common.dto';
import { Prisma } from '@prisma/client';
import { generateSlug } from '../../lib/utils';
import { GetProductsDto } from 'src/product/dto/get-product.dto';
import { ProductService } from 'src/product/product.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { GroupedFilters } from 'src/category/category.controller';
import { WishlistService } from 'src/wishlist/wishlist.service';

@ApiTags('Shapes')
@Controller('shapes')
export class ShapeController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shapeService: ShapeService,
    private readonly fileService: FileService,
    private readonly bucketService: BucketService,
    private readonly productService: ProductService,
    private readonly wishlistService: WishlistService,
  ) {}

  @PublicApi()
  @Get(':slug/products')
  async fetchProductsByCategory(
    @Query() query: GetProductsDto,
    @Param('slug') slug: string,
    @Tenant() tenant?: ITenant, // optional access to tenant object
  ): Promise<PaginatedResponse & { filters: GroupedFilters }> {
    // Build filters based on query parameters
    const filtersToApply: Prisma.ProductColorWhereInput = {
      product: {
        shape: {
          slug,
        },
        // Price range filter
        ...(query.min_price || query.max_price ? {
          price: {
            ...(query.min_price && { gte: query.min_price }),
            ...(query.max_price && { lte: query.max_price }),
          },
        } : {}),
        // Gender filter
        ...(query.gender ? {
          gender: {
            in: query.gender.split(',').map(g => g.trim().toUpperCase()),
          },
        } : {}),
        // Frame style filter
        ...(query.frame_style ? {
          frame_style: {
            in: query.frame_style.split(',').map(f => f.trim().toUpperCase()),
          },
        } : {}),
        // Frame material filter
        ...(query.materials ? {
          frame_material: {
            title: {
              in: query.materials.split(',').map(m => m.trim()),
            },
          },
        } : {}),
        // Frame size filter
        ...(query.sizes ? {
          frame_size: {
            hasSome: query.sizes.split(',').map(s => s.trim()),
          },
        } : {}),
      },
      // Color filter
      ...(query.colors ? {
        colors: {
          some: {
            name: {
              in: query.colors.split(',').map(c => c.trim()),
            },
          },
        },
      } : {}),
    } as Prisma.ProductColorWhereInput;

    // this helps find overall available filters for the category.
    const filterKeys: Prisma.ProductColorWhereInput = {
      product: {
        shape: {
          slug,
        },
      },
    };

    const [products, total, filters] =
      await this.productService.fetchWithFilters({
        filters: filtersToApply,
        page: query.page,
        page_size: query.page_size,
        filterKeys,
        sort_by: query.sort_by,
      });

    const flaggedProducts = await this.wishlistService.flagProductColors(
      products,
      tenant?.id,
    );

    return {
      success: true,
      data: flaggedProducts,
      page: query.page,
      page_size: query.page_size,
      total: total,
      filters: filters,
    };
  }

  @Post()
  @Roles('admin')
  @ApiOperation({
    description: 'This api is used to create shape.',
  })
  async create(
    @Body() createShapeDto: CreateShapeDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    createShapeDto.slug =
      createShapeDto.slug || generateSlug(createShapeDto.title);
    const duplicate = await this.shapeService.isDuplicateSlug({
      slug: createShapeDto.slug,
    });
    if (duplicate) {
      throw new ConflictException('Slug already exists');
    }
    const { image, ...rest } = createShapeDto;
    const data = await this.prisma.$transaction(async (prisma) => {
      const shape = await this.shapeService.create({
        user_id: tenant.id,
        createShapeDto: rest,
        prisma,
      });
      if (image) {
        await this.fileService.update({
          file_id: image,
          data: {
            is_temp: false,
            shape: {
              connect: { id: shape.id },
            },
          },
          prisma,
        });
      }
    });
    return { success: true, data, message: 'Created successfully.' };
  }

  @Get()
  @PublicApi()
  @ApiOperation({
    description: 'This api is used to fetch all the shape.',
  })
  async findAll(@Query() query: GetShapeDto): Promise<PaginatedResponse> {
    const filters: Prisma.ShapeWhereInput = {
      title: { contains: query.search_term, mode: 'insensitive' },
    };
    const data = await this.shapeService.findAll({
      page: query.page,
      page_size: query.page_size,
      filters,
    });
    const total = await this.shapeService.count({ filters });
    return {
      success: true,
      total,
      page: query.page,
      page_size: query.page_size,
      data,
    };
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({
    description:
      'Use this api to update the details of a shape. Accepts shape id in params.',
  })
  async updateShapeDetails(
    @Body() updateShapeDto: UpdateShapeDto,
    @Param() params: RequiredIdDto,
  ): Promise<ApiResponse> {
    const exists = await this.shapeService.doesExist(params.id);

    if (!exists) {
      throw new NotFoundException('Shape does not exists.');
    }

    if (updateShapeDto.title || updateShapeDto.slug) {
      updateShapeDto.slug =
        updateShapeDto.slug || generateSlug(updateShapeDto.title);
      const duplicate = await this.shapeService.isDuplicateSlug({
        slug: updateShapeDto.slug,
        shape_id: params.id,
      });
      if (duplicate) {
        throw new ConflictException('Slug already exists');
      }
    }

    await this.prisma.$transaction(
      async (prisma) => {
        if (exists?.image && updateShapeDto.image) {
          await this.bucketService.remove(exists.image.key);
          await this.fileService.removeFileById({
            file_id: exists.image.id,
            prisma,
          });
        }
        const { image, ...rest } = updateShapeDto;
        const updatedShape = await this.shapeService.update({
          shape_id: params.id,
          updateShapeDto: rest,
          prisma,
        });
        if (image) {
          await this.fileService.update({
            file_id: image,
            data: {
              is_temp: false,
              shape: {
                connect: { id: updatedShape.id },
              },
            },
            prisma,
          });
        }
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );

    return { success: true, message: 'Updated successfully.' };
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({
    description:
      'Use this api endpoint to delete a shape record. Accepts the shape id in params.',
  })
  async deleteShape(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const exists = await this.shapeService.doesExist(params.id);

    if (!exists) {
      throw new NotFoundException('Shape does not exists.');
    }

    await this.prisma.$transaction(
      async (prisma) => {
        if (exists.image) await this.bucketService.remove(exists.image.key);
        await this.shapeService.delete({
          shape_id: params.id,
          prisma,
        });
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );
    return { success: true, message: 'Deleted successfully.' };
  }
}
