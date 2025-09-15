import { ApiProperty } from '@nestjs/swagger';
import { Gender, FrameStyle, FrameSize } from '@prisma/client';

export class FilterOptionDto {
  @ApiProperty({
    description: 'ID of the filter option',
    example: '64f5e5b5c5d4a1b2c3d4e5f6',
  })
  id: string;

  @ApiProperty({
    description: 'Title or name of the filter option',
    example: 'Red',
  })
  title: string;

  @ApiProperty({
    description: 'Number of products available with this filter option',
    example: 25,
  })
  count: number;

  @ApiProperty({
    description: 'Additional metadata for the filter option',
    required: false,
  })
  metadata?: Record<string, any>;
}

export class PriceRangeDto {
  @ApiProperty({
    description: 'Minimum price available',
    example: 100,
  })
  min: number;

  @ApiProperty({
    description: 'Maximum price available',
    example: 5000,
  })
  max: number;
}

export class DimensionRangeDto {
  @ApiProperty({
    description: 'Minimum dimension value',
    example: 45,
  })
  min: number;

  @ApiProperty({
    description: 'Maximum dimension value',
    example: 75,
  })
  max: number;
}

export class AvailableFiltersDto {
  @ApiProperty({
    description: 'Available categories',
    type: [FilterOptionDto],
  })
  categories: FilterOptionDto[];

  @ApiProperty({
    description: 'Available genders',
    type: [FilterOptionDto],
  })
  genders: FilterOptionDto[];

  @ApiProperty({
    description: 'Available shapes',
    type: [FilterOptionDto],
  })
  shapes: FilterOptionDto[];

  @ApiProperty({
    description: 'Available frame materials',
    type: [FilterOptionDto],
  })
  frame_materials: FilterOptionDto[];

  @ApiProperty({
    description: 'Available colors',
    type: [FilterOptionDto],
  })
  colors: FilterOptionDto[];

  @ApiProperty({
    description: 'Available power types',
    type: [FilterOptionDto],
  })
  power_types: FilterOptionDto[];

  @ApiProperty({
    description: 'Available frame styles',
    type: [FilterOptionDto],
  })
  frame_styles: FilterOptionDto[];

  @ApiProperty({
    description: 'Available frame sizes',
    type: [FilterOptionDto],
  })
  frame_sizes: FilterOptionDto[];

  @ApiProperty({
    description: 'Available lens widths',
    type: [FilterOptionDto],
  })
  lens_widths: FilterOptionDto[];

  @ApiProperty({
    description: 'Available frame widths',
    type: [FilterOptionDto],
  })
  frame_widths: FilterOptionDto[];

  @ApiProperty({
    description: 'Price range available',
    type: PriceRangeDto,
  })
  price_range: PriceRangeDto;

  @ApiProperty({
    description: 'Lens width range available',
    type: DimensionRangeDto,
  })
  lens_width_range: DimensionRangeDto;

  @ApiProperty({
    description: 'Lens height range available',
    type: DimensionRangeDto,
  })
  lens_height_range: DimensionRangeDto;

  @ApiProperty({
    description: 'Frame width range available',
    type: DimensionRangeDto,
  })
  frame_width_range: DimensionRangeDto;

  @ApiProperty({
    description: 'Total number of products matching the current filters',
    example: 150,
  })
  total_products: number;
}
