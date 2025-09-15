import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GetFiltersDto } from './dto/get-filters.dto';
import { AvailableFiltersDto, FilterOptionDto, PriceRangeDto, DimensionRangeDto } from './dto/available-filters.dto';
import { Prisma, Gender, FrameStyle, FrameSize } from '@prisma/client';

@Injectable()
export class FilterService {
  constructor(private readonly prisma: PrismaService) {}

  async getAvailableFilters(filters: GetFiltersDto): Promise<AvailableFiltersDto> {
    // Build the base query conditions based on applied filters
    const whereConditions = this.buildWhereConditions(filters);

    // Get all product IDs that match the current filters
    const matchingProducts = await this.prisma.product.findMany({
      where: whereConditions,
      select: {
        id: true,
        category_id: true,
        gender: true,
        shape_id: true,
        frame_material_id: true,
        frame_style: true,
        frame_size: true,
        power_type_ids: true,
        price: true,
        lens_width: true,
        lens_height: true,
        frame_width: true,
        product_colors: {
          select: {
            color_ids: true,
          },
        },
      },
    });

    const productIds = matchingProducts.map(p => p.id);
    const totalProducts = matchingProducts.length;

    // Extract all related IDs for aggregation
    const categoryIds = [...new Set(matchingProducts.map(p => p.category_id).filter(Boolean))];
    const shapeIds = [...new Set(matchingProducts.map(p => p.shape_id).filter(Boolean))];
    const frameMaterialIds = [...new Set(matchingProducts.map(p => p.frame_material_id).filter(Boolean))];
    const powerTypeIds = [...new Set(matchingProducts.flatMap(p => p.power_type_ids))];
    const colorIds = [...new Set(matchingProducts.flatMap(p => p.product_colors.flatMap(pc => pc.color_ids)))];

    // Calculate price and dimension statistics
    const priceRange = this.getPriceRange(matchingProducts);
    const dimensionStats = this.getDimensionRanges(matchingProducts);

    // Get available filters in parallel
    const [
      genders,
      shapes,
      categories,
      frameMaterials,
      colors,
      powerTypes,
      frameStyles,
      frameSizes,
      lensWidths,
      frameWidths,
    ] = await Promise.all([
      this.getGenderFilters(matchingProducts, filters),
      this.getShapeFilters(shapeIds, filters),
      this.getCategoryFilters(categoryIds, filters),
      this.getFrameMaterialFilters(frameMaterialIds, filters),
      this.getColorFilters(colorIds, filters),
      this.getPowerTypeFilters(powerTypeIds, filters),
      this.getFrameStyleFilters(matchingProducts, filters),
      this.getFrameSizeFilters(matchingProducts, filters),
      this.getLensWidthFilters(matchingProducts, filters),
      this.getFrameWidthFilters(matchingProducts, filters),
    ]);

    return {
      categories,
      genders,
      shapes,
      frame_materials: frameMaterials,
      colors,
      power_types: powerTypes,
      frame_styles: frameStyles,
      frame_sizes: frameSizes,
      lens_widths: lensWidths,
      frame_widths: frameWidths,
      price_range: priceRange,
      lens_width_range: dimensionStats.lens_width,
      lens_height_range: dimensionStats.lens_height,
      frame_width_range: dimensionStats.frame_width,
      total_products: totalProducts,
    };
  }

  private buildWhereConditions(filters: GetFiltersDto, excludeFilter?: string): Prisma.ProductWhereInput {
    const conditions: Prisma.ProductWhereInput = {};

    // Category filter
    if (filters.category_slug && excludeFilter !== 'category') {
      conditions.category = {
        slug: filters.category_slug,
      };
    }

    // Gender filter
    if (filters.gender && excludeFilter !== 'gender') {
      conditions.gender = filters.gender;
    }

    // Shape filter - using slug
    if (filters.shape_slugs && filters.shape_slugs.length > 0 && excludeFilter !== 'shape') {
      conditions.shape = {
        slug: {
          in: filters.shape_slugs,
        },
      };
    }

    // Frame material filter - using title since no slug exists
    if (filters.frame_material_slugs && filters.frame_material_slugs.length > 0 && excludeFilter !== 'frame_material') {
      conditions.frame_material = {
        title: {
          in: filters.frame_material_slugs,
        },
      };
    }

    // Color filter
    if (filters.color_ids && filters.color_ids.length > 0 && excludeFilter !== 'color') {
      conditions.product_colors = {
        some: {
          color_ids: {
            hasSome: filters.color_ids,
          },
        },
      };
    }

    // Power type filter
    if (filters.power_type_ids && filters.power_type_ids.length > 0 && excludeFilter !== 'power_type') {
      conditions.power_type_ids = {
        hasSome: filters.power_type_ids,
      };
    }

    // Frame style filter
    if (filters.frame_style && excludeFilter !== 'frame_style') {
      conditions.frame_style = filters.frame_style;
    }

    // Frame size filter
    if (filters.frame_sizes && filters.frame_sizes.length > 0 && excludeFilter !== 'frame_size') {
      conditions.frame_size = {
        hasSome: filters.frame_sizes,
      };
    }

    // Price range filter
    if ((filters.min_price !== undefined || filters.max_price !== undefined) && excludeFilter !== 'price') {
      conditions.price = {};
      if (filters.min_price !== undefined) {
        conditions.price.gte = filters.min_price;
      }
      if (filters.max_price !== undefined) {
        conditions.price.lte = filters.max_price;
      }
    }

    // Lens width filter
    if ((filters.min_lens_width !== undefined || filters.max_lens_width !== undefined) && excludeFilter !== 'lens_width') {
      conditions.lens_width = {};
      if (filters.min_lens_width !== undefined) {
        conditions.lens_width.gte = filters.min_lens_width;
      }
      if (filters.max_lens_width !== undefined) {
        conditions.lens_width.lte = filters.max_lens_width;
      }
    }

    // Frame width filter
    if ((filters.min_frame_width !== undefined || filters.max_frame_width !== undefined) && excludeFilter !== 'frame_width') {
      conditions.frame_width = {};
      if (filters.min_frame_width !== undefined) {
        conditions.frame_width.gte = filters.min_frame_width;
      }
      if (filters.max_frame_width !== undefined) {
        conditions.frame_width.lte = filters.max_frame_width;
      }
    }

    // Search filter
    if (filters.search && excludeFilter !== 'search') {
      conditions.OR = [
        {
          model_name: {
            contains: filters.search,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: filters.search,
            mode: 'insensitive',
          },
        },
        {
          tags: {
            hasSome: [filters.search],
          },
        },
      ];
    }

    return conditions;
  }

  private async getCategoryFilters(categoryIds: string[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    if (categoryIds.length === 0) return [];

    const categories = await this.prisma.category.findMany({
      where: {
        id: {
          in: categoryIds,
        },
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    // Calculate actual product counts for each category with current filters
    const categoryCounts = await Promise.all(
      categories.map(async (category) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'category'),
            category_id: category.id,
          },
        });
        return { ...category, count };
      })
    );

    return categoryCounts
      .filter(category => category.count > 0)
      .map(category => ({
        id: category.id,
        title: category.title,
        count: category.count,
        metadata: { slug: category.slug },
      }));
  }

  private async getShapeFilters(shapeIds: string[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    if (shapeIds.length === 0) return [];

    const shapes = await this.prisma.shape.findMany({
      where: {
        id: {
          in: shapeIds,
        },
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
    });

    // Calculate actual product counts for each shape with current filters
    const shapeCounts = await Promise.all(
      shapes.map(async (shape) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'shape'),
            shape_id: shape.id,
          },
        });
        return { ...shape, count };
      })
    );

    return shapeCounts
      .filter(shape => shape.count > 0)
      .map(shape => ({
        id: shape.id,
        title: shape.title,
        count: shape.count,
        metadata: { slug: shape.slug },
      }));
  }

  private async getFrameMaterialFilters(frameMaterialIds: string[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    if (frameMaterialIds.length === 0) return [];

    const frameMaterials = await this.prisma.frameMaterial.findMany({
      where: {
        id: {
          in: frameMaterialIds,
        },
      },
      select: {
        id: true,
        title: true,
      },
    });

    // Calculate actual product counts for each frame material with current filters
    const materialCounts = await Promise.all(
      frameMaterials.map(async (material) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'frame_material'),
            frame_material_id: material.id,
          },
        });
        return { ...material, count };
      })
    );

    return materialCounts
      .filter(material => material.count > 0)
      .map(material => ({
        id: material.id,
        title: material.title,
        count: material.count,
      }));
  }

  private async getColorFilters(colorIds: string[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    if (colorIds.length === 0) return [];

    const colors = await this.prisma.color.findMany({
      where: {
        id: {
          in: colorIds,
        },
      },
      select: {
        id: true,
        name: true,
        color: true,
      },
    });

    // Count products for each color
    const colorCounts = await Promise.all(
      colors.map(async (color) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'color'),
            product_colors: {
              some: {
                color_ids: {
                  has: color.id,
                },
              },
            },
          },
        });
        return { ...color, count };
      })
    );

    return colorCounts
      .filter(color => color.count > 0)
      .map(color => ({
        id: color.id,
        title: color.name,
        count: color.count,
        metadata: { hex: color.color },
      }));
  }

  private async getPowerTypeFilters(powerTypeIds: string[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    if (powerTypeIds.length === 0) return [];

    const powerTypes = await this.prisma.powerType.findMany({
      where: {
        id: {
          in: powerTypeIds,
        },
      },
      select: {
        id: true,
        title: true,
        description: true,
      },
    });

    // Count products for each power type
    const powerTypeCounts = await Promise.all(
      powerTypes.map(async (powerType) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'power_type'),
            power_type_ids: {
              has: powerType.id,
            },
          },
        });
        return { ...powerType, count };
      })
    );

    return powerTypeCounts
      .filter(powerType => powerType.count > 0)
      .map(powerType => ({
        id: powerType.id,
        title: powerType.title,
        count: powerType.count,
        metadata: { description: powerType.description },
      }));
  }

  private async getGenderFilters(products: any[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    // Get all available genders and count products for each
    const genders = Object.values(Gender);
    
    const genderCounts = await Promise.all(
      genders.map(async (gender) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'gender'),
            gender: gender,
          },
        });
        return { gender, count };
      })
    );

    return genderCounts
      .filter(item => item.count > 0)
      .map(item => ({
        id: item.gender,
        title: this.formatGenderTitle(item.gender),
        count: item.count,
      }));
  }

  private async getFrameStyleFilters(products: any[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    // Get all available frame styles and count products for each
    const frameStyles = Object.values(FrameStyle);
    
    const styleCounts = await Promise.all(
      frameStyles.map(async (style) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'frame_style'),
            frame_style: style,
          },
        });
        return { style, count };
      })
    );

    return styleCounts
      .filter(item => item.count > 0)
      .map(item => ({
        id: item.style,
        title: this.formatFrameStyleTitle(item.style),
        count: item.count,
      }));
  }

  private async getFrameSizeFilters(products: any[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    // Get all available frame sizes and count products for each
    const frameSizes = Object.values(FrameSize);
    
    const sizeCounts = await Promise.all(
      frameSizes.map(async (size) => {
        const count = await this.prisma.product.count({
          where: {
            ...this.buildWhereConditions(currentFilters, 'frame_size'),
            frame_size: {
              has: size,
            },
          },
        });
        return { size, count };
      })
    );

    return sizeCounts
      .filter(item => item.count > 0)
      .map(item => ({
        id: item.size,
        title: this.formatFrameSizeTitle(item.size),
        count: item.count,
      }));
  }

  private getPriceRange(products: any[]): PriceRangeDto {
    if (products.length === 0) {
      return { min: 0, max: 0 };
    }

    const prices = products.map(p => p.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }

  private getDimensionRanges(products: any[]): {
    lens_width: DimensionRangeDto;
    lens_height: DimensionRangeDto;
    frame_width: DimensionRangeDto;
  } {
    if (products.length === 0) {
      return {
        lens_width: { min: 0, max: 0 },
        lens_height: { min: 0, max: 0 },
        frame_width: { min: 0, max: 0 },
      };
    }

    const lensWidths = products.map(p => p.lens_width);
    const lensHeights = products.map(p => p.lens_height);
    const frameWidths = products.map(p => p.frame_width);

    return {
      lens_width: {
        min: Math.min(...lensWidths),
        max: Math.max(...lensWidths),
      },
      lens_height: {
        min: Math.min(...lensHeights),
        max: Math.max(...lensHeights),
      },
      frame_width: {
        min: Math.min(...frameWidths),
        max: Math.max(...frameWidths),
      },
    };
  }

  private formatGenderTitle(gender: Gender): string {
    const genderTitles = {
      [Gender.MALE]: 'Men',
      [Gender.FEMALE]: 'Women',
      [Gender.UNISEX]: 'Unisex',
      [Gender.OTHER]: 'Other',
    };
    return genderTitles[gender] || gender;
  }

  private formatFrameStyleTitle(style: FrameStyle): string {
    const styleTitles = {
      [FrameStyle.FULL_FRAME]: 'Full Frame',
      [FrameStyle.HALF_FRAME]: 'Half Frame',
      [FrameStyle.RIMLESS]: 'Rimless',
    };
    return styleTitles[style] || style;
  }

  private formatFrameSizeTitle(size: FrameSize): string {
    const sizeTitles = {
      [FrameSize.EXTRA_NARROW]: 'Extra Narrow',
      [FrameSize.NARROW]: 'Narrow',
      [FrameSize.MEDIUM]: 'Medium',
      [FrameSize.WIDE]: 'Wide',
      [FrameSize.EXTRA_WIDE]: 'Extra Wide',
    };
    return sizeTitles[size] || size;
  }

  private async getLensWidthFilters(products: any[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    // Get unique lens widths from current product set
    const lensWidths = [...new Set(products
      .map(p => p.lens_width)
      .filter(width => width != null)
      .sort((a, b) => a - b)
    )];

    const filterOptions: FilterOptionDto[] = [];

    for (const width of lensWidths) {
      // Count products for this lens width (excluding current lens width filter)
      const excludeConditions = this.buildWhereConditions(currentFilters, 'lens_width');
      excludeConditions.lens_width = width;

      const count = await this.prisma.product.count({
        where: excludeConditions,
      });

      if (count > 0) {
        filterOptions.push({
          id: width.toString(),
          title: `${width}mm`,
          count,
        });
      }
    }

    return filterOptions;
  }

  private async getFrameWidthFilters(products: any[], currentFilters: GetFiltersDto): Promise<FilterOptionDto[]> {
    // Get unique frame widths from current product set
    const frameWidths = [...new Set(products
      .map(p => p.frame_width)
      .filter(width => width != null)
      .sort((a, b) => a - b)
    )];

    const filterOptions: FilterOptionDto[] = [];

    for (const width of frameWidths) {
      // Count products for this frame width (excluding current frame width filter)
      const excludeConditions = this.buildWhereConditions(currentFilters, 'frame_width');
      excludeConditions.frame_width = width;

      const count = await this.prisma.product.count({
        where: excludeConditions,
      });

      if (count > 0) {
        filterOptions.push({
          id: width.toString(),
          title: `${width}mm`,
          count,
        });
      }
    }

    return filterOptions;
  }
}
