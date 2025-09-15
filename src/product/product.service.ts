import { Injectable } from '@nestjs/common';
import {
  IWithTransactionClient,
  PrismaService,
} from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { PaginateQueryDto } from '../prisma/dto/paginate.dto';
import { Prisma, Product, ProductColor } from '@prisma/client';
import { UpdateProductDto } from './dto/update-product.dto';
import { IProductColor } from 'src/wishlist/types';
import { WebhookService } from '../webhook/webhook.service';
interface IExist {
  id?: string;
  slug?: string;
}
interface IisDuplicateSlug {
  id: string;
  slug: string;
}
interface ICreate {
  user_id: string;
  createProductDto: CreateProductDto;
}
interface IFindAll extends PaginateQueryDto {
  user_id?: string;
  filters?: Prisma.ProductWhereInput;
  sort_by?: string;
  popular?: boolean;
}
interface ICount extends IWithTransactionClient {
  filters?: Prisma.ProductWhereInput;
  user_id?: string;
}

interface IUpdate {
  id: string;
  updateProductDto: UpdateProductDto;
  product: Product;
}

interface IRemove extends IWithTransactionClient {
  product_id: string;
}

interface IUpdatePopularityScore extends IWithTransactionClient {
  product_id: string;
}

interface IFetchAvailableFilters extends IWithTransactionClient {
  filters?: Prisma.ProductColorWhereInput;
}

interface IFetchWithFilters extends Omit<IFindAll, 'filters'> {
  filterKeys?: Prisma.ProductColorWhereInput;
  filters?: Prisma.ProductColorWhereInput;
}
type DistinctFilters = {
  frame_styles: Array<string>;
  genders: Array<string>;
  frame_sizes: Array<string>;
  shapes: Array<string>;
  frame_materials: Array<string>;
  colors: Array<string>;
};
@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly webhookService: WebhookService
  ) {}

  getSearchFilters(term: string): Prisma.ProductWhereInput {
    if (!term) return {};
    
    const orConditions: any[] = [
      { model_name: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { seo_title: { contains: term, mode: 'insensitive' } },
      { slug: { contains: term, mode: 'insensitive' } },
      { tags: { hasSome: term.toLowerCase().split(' ') } },
    ];

    // Search by model number (both product and product color model numbers)
    if (!isNaN(Number(term))) {
      orConditions.push({ model_number: { equals: Number(term) } });
    }

    // Search by frame width
    if (!isNaN(parseFloat(term))) {
      orConditions.push({ frame_width: { equals: parseFloat(term) } });
    }

    // Search by lens width
    if (!isNaN(parseFloat(term))) {
      orConditions.push({ lens_width: { equals: parseFloat(term) } });
    }

    // Search by frame size - check if the term matches any frame size enum value
    const frameSizes = ['EXTRA_NARROW', 'NARROW', 'MEDIUM', 'WIDE', 'EXTRA_WIDE'];
    if (frameSizes.includes(term.toUpperCase())) {
      orConditions.push({ frame_size: { hasSome: [term.toUpperCase()] } });
    }

    // Search by color through product colors
    orConditions.push({
      product_colors: {
        some: {
          OR: [
            { model_number: { contains: term, mode: 'insensitive' } },
            {
              colors: {
                some: {
                  name: { contains: term, mode: 'insensitive' }
                }
              }
            }
          ]
        }
      }
    });

    // Search by price if it's a number
    if (!isNaN(Number(term))) {
      orConditions.push({ price: { equals: Number(term) } });
    }

    return {
      OR: orConditions,
    };
  }

  buildSort(
    popular: boolean = false,
    sort_by: string,
  ):
    | Prisma.ProductOrderByWithRelationInput
    | Prisma.ProductOrderByWithRelationInput[] {
    // Temporarily disable popularity sorting due to database schema issues
    const popularity: any[] = [];
    switch (sort_by) {
      case 'created_asc':
        return [{ created_at: 'asc' }, ...popularity];
      case 'created_desc':
        return [{ created_at: 'desc' }, ...popularity];
      case 'name_asc':
        return [{ model_name: 'asc' }, ...popularity];
      case 'name_desc':
        return [{ model_name: 'desc' }, ...popularity];
      case 'recently_updated':
        return [{ updated_at: 'desc' }, ...popularity];
      default:
        return [{ created_at: 'desc' }, ...popularity];
    }
  }

  async findAll({
    page,
    page_size,
    user_id,
    filters,
    sort_by,
    popular = false,
  }: IFindAll) {
    const products = await this.prisma.product.findMany({
      where: { ...(user_id && { user_id }), ...(filters && filters) },
      skip: page_size * (page - 1),
      take: page_size,
      orderBy: this.buildSort(popular, sort_by),
      include: {
        category: {
          select: {
            id: true,
            title: true,
          },
        },
        frame_material: {
          select: {
            id: true,
            title: true,
          },
        },
        shape: {
          select: {
            id: true,
            title: true,
          },
        },
        product_colors: {
          select: {
            id: true,
            model_number: true,
            stock_quantity: true,
            colors: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
            images: {
              select: this.prisma.getFileSelection(),
            },
          },
        },
        power_types: {
          select: {
            id: true,
            title: true,
          },
        },
        // popularity: {
        //   select: {
        //     score: true,
        //   },
        // },
      },
    });

    return products;
  }

  async findBySlug(slug: string): Promise<Product | null> {
    return await this.prisma.product.findUnique({
      where: { slug },
      include: {
        frame_material: true,
        shape: true,
        product_colors: {
          include: {
            colors: true,
            images: true,
          },
        },
        power_types: true,
        // popularity: true,
        category: {
          select: {
            title: true,
            slug: true,
          },
        },
      },
    });
  }

  // async updatePopularityScore({
  //   product_id,
  //   prisma = this.prisma,
  // }: IUpdatePopularityScore): Promise<number | null> {
  //   const popularity = await prisma.popularity.findUnique({
  //     where: { product_id },
  //   });
  //   if (!popularity) return null;

  //   const score =
  //     popularity.views * 1 +
  //     popularity.times_liked * 2 +
  //     popularity.times_shared * 3 +
  //     popularity.times_purchased * 4;

  //   await prisma.popularity.update({
  //     where: { product_id },
  //     data: { score },
  //   });

  //   return score;
  // }

  // async updateViews(product_id: string) {
  //   await this.prisma.popularity.upsert({
  //     where: { product_id },
  //     update: { views: { increment: 1 } },
  //     create: { views: 1, product: { connect: { id: product_id } } },
  //   });
  // }

  async findOne({ id }: { id: string }) {
    return await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        frame_material: true,
        shape: true,
        product_colors: {
          include: {
            colors: true,
            images: true,
          },
        },
        power_types: true,
      },
    });
  }

  async create({ createProductDto, user_id }: ICreate) {
    const {
      color_ids,
      power_type_ids,
      shape_id,
      category_id,
      frame_material_id,
      ...rest
    } = createProductDto;
    const product = await this.prisma.product.create({
      data: {
        ...rest,
        discount_percent:
          rest.listing_price > 0 ? ((rest.listing_price - rest.price) / rest.listing_price) * 100 : 0,
        user: { connect: { id: user_id } },
        ...(category_id && { category: { connect: { id: category_id } } }),
        ...(frame_material_id && { frame_material: { connect: { id: frame_material_id } } }),
        ...(shape_id && { shape: { connect: { id: shape_id } } }),
        ...(color_ids && color_ids.length > 0 && {
          product_colors: {
            createMany: {
              data: color_ids.map((color_group) => ({
                color_ids: color_group.colors,
              })),
            },
          },
        }),
        ...(power_type_ids && power_type_ids.length > 0 && {
          power_types: { connect: power_type_ids.map((pti) => ({ id: pti })) },
        }),
      },
    });

    // Trigger webhook for product creation
    await this.webhookService.triggerWebhook('product', 'create', product);
    return product;
  }

  async count({ filters, user_id, prisma = this.prisma }: ICount) {
    return await prisma.product.count({
      where: { ...(user_id && { user_id }), ...(filters && filters) },
    });
  }

  async update({ id, updateProductDto, product }: IUpdate) {
    const {
      power_type_ids,
      shape_id,
      category_id,
      frame_material_id,
      ...rest
    } = updateProductDto;
    let discountPercent = product.discount_percent;
    if (rest.price || rest.listing_price) {
      // Get the actual values to use for calculation
      const listingPrice = rest.listing_price || product.listing_price;
      const sellingPrice = rest.price || product.price;
      
      // Calculate discount percentage: ((listing_price - price) / listing_price) * 100
      discountPercent = listingPrice > 0 ? ((listingPrice - sellingPrice) / listingPrice) * 100 : 0;
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: {
        ...rest,
        ...(power_type_ids && {
          power_types: {
            set: power_type_ids.map((pti) => ({ id: pti })),
          },
        }),
        ...(shape_id && { shape: { connect: { id: shape_id } } }),
        ...(category_id && { category: { connect: { id: category_id } } }),
        ...(frame_material_id && {
          frame_material: { connect: { id: frame_material_id } },
        }),
        discount_percent: discountPercent,
      },
    });

    // Trigger webhook for product update
    await this.webhookService.triggerWebhook('product', 'update', updatedProduct);
    return updatedProduct;
  }

  async isDuplicateModelNumber(model_number: number, id?: string) {
    return await this.prisma.product.findFirst({
      where: { model_number, ...(id && { id: { not: id } }) },
    });
  }

  async exist({ id, slug }: IExist) {
    return await this.prisma.product.findUnique({
      where: { ...(id && { id }), ...(slug && { slug }) },
    });
  }

  async isDuplicateSlug({ id, slug }: IisDuplicateSlug) {
    return await this.prisma.product.findFirst({
      where: { slug, id: { not: id } },
    });
  }

  async findAllFiles(product_id: string) {
    return await this.prisma.file.findMany({
      where: {
        product_color: {
          product_id,
        },
      },
    });
  }

  async remove({ product_id, prisma = this.prisma }: IRemove) {
    const deletedProduct = await prisma.product.delete({
      where: { id: product_id },
    });

    // Trigger webhook for product deletion
    await this.webhookService.triggerWebhook('product', 'delete', deletedProduct);
    return deletedProduct;
  }

  private async fetchAvailableFilters({
    filters,
    prisma = this.prisma,
  }: IFetchAvailableFilters) {
    const productColors = await prisma.productColor.findMany({
      where: filters,
      select: {
        product: {
          select: {
            frame_style: true,
            gender: true,
            frame_size: true,
            shape: {
              select: {
                id: true,
                title: true,
              },
            },
            frame_material: {
              select: {
                id: true,
                title: true,
              },
            },
          },
        },
      },
    });
    const distinctColors = await prisma.color.findMany({
      where: {
        product_colors: {
          some: {
            ...filters,
          },
        },
      },
      select: {
        id: true,
        color: true,
      },
    });

    const frame_styles = new Set<string>();
    const genders = new Set<string>();
    const frame_sizes = new Set<string>();
    const shapesMap = new Map<string, { id: string; title: string }>();
    const frameMaterialsMap = new Map<string, { id: string; title: string }>();
    const colorsMap = new Map<string, { id: string; color: string }>();

    for (const productColor of productColors) {
      if (productColor.product.frame_style)
        frame_styles.add(productColor.product.frame_style);
      if (productColor.product.gender) genders.add(productColor.product.gender);
      if (productColor.product.frame_size)
        productColor.product.frame_size.forEach((size) =>
          frame_sizes.add(size),
        );
      if (productColor.product.shape)
        shapesMap.set(
          productColor.product.shape.id,
          productColor.product.shape,
        );
      if (productColor.product.frame_material)
        frameMaterialsMap.set(
          productColor.product.frame_material.id,
          productColor.product.frame_material,
        );

      // Extract nested color strings
      distinctColors.forEach((color) => {
        if (color) colorsMap.set(color.id, color);
      });
    }

    return {
      frame_styles: Array.from(frame_styles),
      genders: Array.from(genders),
      frame_sizes: Array.from(frame_sizes),
      shapes: Array.from(shapesMap.values()),
      frame_materials: Array.from(frameMaterialsMap.values()),
      colors: Array.from(colorsMap.values()),
    };
  }

  async fetchWithFilters({
    page,
    page_size,
    filters,
    popular,
    sort_by,
    filterKeys,
  }: IFetchWithFilters) {

    
    const skip = page_size * (page - 1);
    const [products, total, distinctFilters] = await this.prisma.$transaction(
      async (prisma) => {
        const promises = [
          prisma.productColor.findMany({
            where: filters,
            skip,
            take: page_size,
            orderBy: this.buildSort(popular, sort_by),
            select: {
              colors: true,
              model_number: true,
              images: { select: this.prisma.getFileSelection() },
              stock_quantity: true,
              product: {
                select: {
                  price: true,
                  discount_percent: true,
                  listing_price: true,
                  model_name: true,
                  is_featured: true,
                  frame_size: true,
                  frame_width: true,
                  lens_width: true,
                  id: true,
                  slug: true,
                  stock_quantity: true,
                  category: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                  frame_material: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                  shape: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                  power_types: {
                    select: {
                      id: true,
                      title: true,
                    },
                  },
                  // popularity: {
                  //   select: {
                  //     score: true,
                  //   },
                  // },
                },
              },
            },
          }),
          prisma.productColor.count({
            where: filters,
          }),
          this.fetchAvailableFilters({ filters: filterKeys, prisma }),
        ];
        return await Promise.all(promises);
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );
    // Debug: Log stock data for troubleshooting
    console.log(`🔍 Product Service - fetchWithFilters Debug:`);
    console.log(`   Total products fetched: ${(products as any[]).length}`);
    
    // Check stock data
    const stockStats = (products as any[]).reduce((acc, product) => {
      const stock = product.stock_quantity ?? 0;
      if (stock > 0) acc.inStock++;
      else if (stock === 0) acc.outOfStock++;
      else acc.nullStock++;
      return acc;
    }, { inStock: 0, outOfStock: 0, nullStock: 0 });
    
    console.log(`   Stock stats: ${stockStats.inStock} in stock, ${stockStats.outOfStock} out of stock, ${stockStats.nullStock} null stock`);
    
    // Log first few products for debugging
    (products as any[]).slice(0, 3).forEach((product, index) => {
      console.log(`   Product ${index + 1}: ${product.product.model_name} - Stock: ${product.stock_quantity}`);
    });

    return [products, total, distinctFilters] as unknown as [
      IProductColor[],
      number,
      DistinctFilters,
    ];
  }
}
