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
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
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
import { GetCategoryDto } from './dto/get-category.dto';
import { RequiredIdDto } from '../prisma/dto/common.dto';
import { Prisma } from '@prisma/client';
import { generateSlug } from '../../lib/utils';
import { GetProductsDto } from 'src/product/dto/get-product.dto';
import { ProductService } from 'src/product/product.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { WishlistService } from 'src/wishlist/wishlist.service';

export interface GroupedFilters {
  [key: string]: string[];
}

@ApiTags('Categories')
@Controller('categories')
export class CategoryController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoryService: CategoryService,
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
    @Tenant() tenant?: ITenant,
  ): Promise<PaginatedResponse & { filters: GroupedFilters }> {

    
    // Test the color filter directly
    if (query.colors) {
  
      
      // First, let's check what colors exist
      const allColors = await this.prisma.color.findMany({
        where: {
          name: {
            in: query.colors.split(',').map(c => c.trim()),
          },
        },
      });
      
      
      // Now test the filter
      const testQuery = {
        colors: {
          some: {
            name: {
              in: query.colors.split(',').map(c => c.trim()),
            },
          },
        },
        product: {
          category: {
            slug,
          },
        },
      };
      
      const testResult = await this.prisma.productColor.findMany({
        where: testQuery,
        include: {
          colors: true,
          product: {
            select: {
              model_name: true,
            },
          },
        },
      });
      
      
      
      // Also test without the category filter
      const testResultNoCategory = await this.prisma.productColor.findMany({
        where: {
          colors: {
            some: {
              name: {
                in: query.colors.split(',').map(c => c.trim()),
              },
            },
          },
        },
        include: {
          colors: true,
          product: {
            select: {
              model_name: true,
              category: {
                select: {
                  title: true,
                },
              },
            },
          },
        },
      });
      
      
    }
    
    // Build filters based on query parameters
    const filtersToApply: Prisma.ProductColorWhereInput = {
      product: {
        category: {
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
        // Shape filter
        ...(query.shapes ? {
          shape: {
            title: {
              in: query.shapes.split(',').map(s => s.trim()),
            },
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
        category: {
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
    description: 'This api is used to create category.',
  })
  async create(
    @Body() createCategoryDto: CreateCategoryDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    createCategoryDto.slug =
      createCategoryDto.slug || generateSlug(createCategoryDto.title);
    const duplicate = await this.categoryService.isDuplicateSlug({
      slug: createCategoryDto.slug,
    });
    if (duplicate) {
      throw new ConflictException('Slug already exists');
    }
    const { image, ...rest } = createCategoryDto;
    const data = await this.prisma.$transaction(
      async (prisma) => {
        const category = await this.categoryService.create({
          user_id: tenant.id,
          createCategoryDto: rest,
          prisma,
        });
        if (image) {
          await this.fileService.update({
            file_id: image,
            data: {
              is_temp: false,
              category: {
                connect: {
                  id: category.id,
                },
              },
            },
            prisma,
          });
        }
      },
      { maxWait: 40000, timeout: 50000 },
    );
    return { success: true, data, message: 'Created successfully.' };
  }

  @Get()
  @PublicApi()
  @ApiOperation({
    description: 'This api is used to fetch all the categories.',
  })
  async findAll(@Query() query: GetCategoryDto): Promise<PaginatedResponse> {
    const filters: Prisma.CategoryWhereInput = {
      title: { contains: query.search_term, mode: 'insensitive' },
    };
    const data = await this.categoryService.findAll({
      page: query.page,
      page_size: query.page_size,
      filters,
    });
    const total = await this.categoryService.count({ filters });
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
      'Use this api to update the details of a category. Accepts category id in params.',
  })
  async updateCategoryDetails(
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Param() params: RequiredIdDto,
  ): Promise<ApiResponse> {
    const exists = await this.categoryService.doesExist(params.id);

    if (!exists) {
      throw new NotFoundException('Category does not exists.');
    }

    if (updateCategoryDto.title || updateCategoryDto.slug) {
      updateCategoryDto.slug =
        updateCategoryDto.slug || generateSlug(updateCategoryDto.title);
      const duplicate = await this.categoryService.isDuplicateSlug({
        slug: updateCategoryDto.slug,
        category_id: params.id,
      });
      if (duplicate) {
        throw new ConflictException('Slug already exists');
      }
    }

    await this.prisma.$transaction(
      async (prisma) => {
        if (exists?.image && updateCategoryDto.image) {
          await this.bucketService.remove(exists.image.key);
          await this.fileService.removeFileById({
            file_id: exists.image.id,
            prisma,
          });
        }
        const { image, ...rest } = updateCategoryDto;
        const updatedCategory = await this.categoryService.update({
          category_id: params.id,
          updateCategoryDto: rest,
          prisma,
        });

        if (image) {
          await this.fileService.update({
            file_id: image,
            data: {
              is_temp: false,
              category: {
                connect: { id: updatedCategory.id },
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
      'Use this api endpoint to delete a category record. Accepts the category id in params.',
  })
  async deleteCategory(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const exists = await this.categoryService.doesExist(params.id);

    if (!exists) {
      throw new NotFoundException('Category does not exists.');
    }

    await this.prisma.$transaction(
      async (prisma) => {
        if (exists.image) await this.bucketService.remove(exists.image.key);
        await this.categoryService.delete({
          category_id: params.id,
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
