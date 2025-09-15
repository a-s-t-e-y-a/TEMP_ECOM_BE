import {
  BadRequestException,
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
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiResponse,
  PaginatedResponse,
  PrismaService,
} from '../prisma/prisma.service';
import { ITenant, Tenant } from '../auth/decorators/tenant.decorator';
import { BucketService } from '../bucket/bucket.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductService } from './product.service';
import { GetProductsDto } from './dto/get-product.dto';
import { Prisma } from '@prisma/client';
import { RequiredIdDto } from './dto/common.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PublicApi } from '../auth/decorators/public.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { WishlistService } from 'src/wishlist/wishlist.service';

@ApiTags('Products')
@Controller('products')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly prisma: PrismaService,
    private readonly bucketService: BucketService,
    private readonly wishlistService: WishlistService,
  ) {}

  @PublicApi()
  @Get('shape-starters')
  @ApiOperation({
    description: 'Use to fetch all shapes with their minimum priced products.',
  })
  async fetchShapeStarters(): Promise<ApiResponse> {
    let shapes = await this.prisma.shape.findMany({
      select: {
        title: true,
        slug: true,
        updated_at: true,
        image: {
          select: this.prisma.getFileSelection(),
        },
        products: {
          take: 1,
          skip: 0,
          orderBy: { price: 'asc' },
          select: {
            price: true,
            listing_price: true,
            discount_percent: true,
          },
        },
      },
    });
    shapes = shapes.filter((shape) => shape.products.length);
    return { success: true, data: shapes };
  }

  @PublicApi()
  @Get('featured')
  @ApiOperation({
    description: 'Use to fetch all featured products.',
  })
  async fetchFeaturedProducts(
    @Query() query: GetProductsDto,
    @Tenant() tenant: ITenant,
  ): Promise<PaginatedResponse> {
    const filters: Prisma.ProductColorWhereInput = {
      product: {
        ...(query.search && this.productService.getSearchFilters(query.search)),
        is_featured: true,
      },
    };

    const [products, total] = await this.productService.fetchWithFilters({
      page: query.page,
      page_size: query.page_size,
      filters,
      sort_by: query.sort_by,
      filterKeys: {
        product: {
          is_featured: true,
        },
      },
    });

    const flaggedProducts = await this.wishlistService.flagProductColors(
      products,
      tenant?.id,
    );

    return {
      success: true,
      data: flaggedProducts,
      total,
      page: query.page,
      page_size: query.page_size,
    };
  }

  @PublicApi()
  @Get('latest')
  @ApiOperation({
    description: 'Use to fetch all products uploaded within last 7 days.',
  })
  async fetchLatestProducts(
    @Query() query: GetProductsDto,
    @Tenant() tenant?: ITenant,
  ): Promise<PaginatedResponse> {
    const filters: Prisma.ProductColorWhereInput = {
      product: {
        ...(query.search && this.productService.getSearchFilters(query.search)),
        created_at: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      },
    };

    const [products, total] = await this.productService.fetchWithFilters({
      page: query.page,
      page_size: query.page_size,
      filters,
      sort_by: query.sort_by,
      filterKeys: {
        product: {
          created_at: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      },
    });

    const flaggedProducts = await this.wishlistService.flagProductColors(
      products,
      tenant?.id,
    );

    return {
      success: true,
      data: flaggedProducts,
      total,
      page: query.page,
      page_size: query.page_size,
    };
  }

  @PublicApi()
  @Get('popular')
  @ApiOperation({
    description: 'Use to fetch all popular products.',
  })
  async fetchPopularProducts(
    @Query() query: GetProductsDto,
    @Tenant() tenant?: ITenant,
  ): Promise<PaginatedResponse> {
    const filters: Prisma.ProductColorWhereInput = {
      product: {
        ...(query.search && this.productService.getSearchFilters(query.search)),
        // popularity: {
        //   score: {
        //     gt: 0,
        //   },
        // },
      },
    };

    const [products, total] = await this.productService.fetchWithFilters({
      page: query.page,
      page_size: query.page_size,
      filters,
      popular: true,
      sort_by: query.sort_by,
      filterKeys: {
        product: {
          // popularity: {
          //   score: {
          //     gt: 0,
          //   },
          // },
        },
      },
    });

    const flaggedProducts = await this.wishlistService.flagProductColors(
      products,
      tenant?.id,
    );

    return {
      success: true,
      data: flaggedProducts,
      total,
      page: query.page,
      page_size: query.page_size,
    };
  }

  @PublicApi()
  @Get('search')
  @ApiOperation({
    description: 'Search products with filters support.',
  })
  async searchProducts(
    @Query() query: GetProductsDto,
    @Tenant() tenant?: ITenant,
  ): Promise<PaginatedResponse & { filters: any }> {
    // Build filters based on query parameters
    const filtersToApply: Prisma.ProductColorWhereInput = {
      product: {
        // Search filter
        ...(query.search && this.productService.getSearchFilters(query.search)),
        // Model number filter
        ...(query.model && { model_number: { equals: Number(query.model) } }),
        // Frame width filter
        ...(query.frame_width && { frame_width: { equals: parseFloat(query.frame_width) } }),
        // Lens width filter
        ...(query.lens_width && { lens_width: { equals: parseFloat(query.lens_width) } }),
        // Price range filter
        ...(query.min_price || query.max_price ? {
          price: {
            ...(query.min_price && { gte: query.min_price }),
            ...(query.max_price && { lte: query.max_price }),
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
      // Product color model number filter
      ...(query.model && { model_number: { contains: query.model, mode: 'insensitive' } }),
    } as Prisma.ProductColorWhereInput;

    // this helps find overall available filters for the search.
    const filterKeys: Prisma.ProductColorWhereInput = {
      product: {
        ...(query.search && this.productService.getSearchFilters(query.search)),
        ...(query.model && { model_number: { equals: Number(query.model) } }),
        ...(query.frame_width && { frame_width: { equals: parseFloat(query.frame_width) } }),
        ...(query.lens_width && { lens_width: { equals: parseFloat(query.lens_width) } }),
      },
      ...(query.model && { model_number: { contains: query.model, mode: 'insensitive' } }),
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

  // Fetch all products
  @Get()
  @Roles('admin')
  @ApiOperation({ description: 'Fetch all products. Use it for admin panel' })
  async fetchAllProducts(
    @Query() query: GetProductsDto,
  ): Promise<PaginatedResponse> {
    // filters for products
    const filters: Prisma.ProductWhereInput = {
      ...(query.search && this.productService.getSearchFilters(query.search)),
    };

    const data = await this.productService.findAll({
      page: query.page,
      page_size: query.page_size,
      filters,
      sort_by: query.sort_by,
    });
    const total = await this.productService.count({ filters });

    return {
      success: true,
      data,
      total,
      page: query.page,
      page_size: query.page_size,
    };
  }

  @PublicApi()
  @Get(':slug/details')
  @ApiOperation({
    description: 'Fetch product details by slug. It is a public API endpoint.',
  })
  async fetchProductBySlug(
    @Param('slug') slug: string,
    @Tenant() tenant?: ITenant, // mark as optional
  ): Promise<ApiResponse> {
    const product = await this.productService.findBySlug(slug);

    let is_wishlisted = false;

    if (tenant && product?.id) {
      const existing = await this.prisma.wishlist.findFirst({
        where: {
          user_id: tenant.id,
          product_id: product.id,
        },
      });

      is_wishlisted = Boolean(existing);
    }

    return {
      success: true,
      data: {
        ...product,
        is_wishlisted,
      },
    };
  }

  @PublicApi()
  @Patch(':slug/views')
  @ApiOperation({
    description: 'Update product views by slug. It is a public API endpoint.',
  })
  async updateProductViews(@Param('slug') slug: string): Promise<ApiResponse> {
    const product = await this.productService.findBySlug(slug);
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    // await this.productService.updateViews(product.id);
    // await this.productService.updatePopularityScore({ product_id: product.id });
    return { success: true, message: 'Product views updated successfully.' };
  }

  // Fetch single product
  @Get(':id')
  @Roles('admin')
  async fetchProduct(
    @Param() requiredIdDto: RequiredIdDto,
  ): Promise<ApiResponse> {
    const product = await this.productService.findOne({
      id: requiredIdDto.id,
    });
    return { success: true, data: product };
  }

  @Post()
  @Roles('admin')
  async createProduct(
    @Body() createProductDto: CreateProductDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    const exist = await this.productService.exist({
      slug: createProductDto.slug,
    });
    if (exist) {
      throw new BadRequestException('A product with same slug exists');
    }

    await this.productService.create({
      user_id: tenant.id,
      createProductDto,
    });

    return { success: true, message: 'Product created successfully.' };
  }

  // Update product
  @Put(':id')
  @Roles('admin')
  async updateProduct(
    @Param() requiredIdDto: RequiredIdDto,
    @Body() updateProductDto: UpdateProductDto,
  ): Promise<ApiResponse> {
    const exist = await this.productService.exist({
      id: requiredIdDto.id,
    });
    if (!exist) {
      throw new BadRequestException('A product with same model number exists');
    }

    if (updateProductDto.slug) {
      const duplicateSlug = await this.productService.isDuplicateSlug({
        id: requiredIdDto.id,
        slug: updateProductDto.slug,
      });

      if (duplicateSlug) {
        throw new BadRequestException('A product with same slug exists');
      }
    }

    await this.productService.update({
      id: requiredIdDto.id,
      updateProductDto,
      product: exist,
    });

    return { success: true, message: 'Product updated successfully.' };
  }

  @Delete(':id')
  @Roles('admin')
  async deleteProduct(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const files = await this.productService.findAllFiles(params.id);
    await this.prisma.$transaction(async (prisma) => {
      await this.productService.remove({
        product_id: params.id,
        prisma,
      });
      if (files.length > 0) {
        const deleteFilePromises = files.map((file) =>
          this.bucketService.remove(file.key),
        );
        await Promise.all(deleteFilePromises);
      }
    });
    return { success: true, message: 'Product deleted successfully.' };
  }
}
