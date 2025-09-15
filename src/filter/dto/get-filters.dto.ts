import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsArray, IsEnum, IsNumber, Min, Max } from 'class-validator';
import { Gender, FrameStyle, FrameSize } from '@prisma/client';

export class GetFiltersDto {
  @ApiProperty({
    description: 'Category slug to filter products by category',
    required: false,
    example: 'sunglasses',
  })
  @IsOptional()
  @IsString()
  category_slug?: string;

  @ApiProperty({
    description: 'Gender filter',
    required: false,
    enum: Gender,
    example: 'MALE',
  })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @ApiProperty({
    description: 'Shape slugs to filter by',
    required: false,
    type: [String],
    example: ['round', 'square'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  shape_slugs?: string[];

  @ApiProperty({
    description: 'Frame material slugs to filter by',
    required: false,
    type: [String],
    example: ['titanium', 'plastic'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  frame_material_slugs?: string[];

  @ApiProperty({
    description: 'Color IDs to filter by',
    required: false,
    type: [String],
    example: ['64f5e5b5c5d4a1b2c3d4e5f8'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  color_ids?: string[];

  @ApiProperty({
    description: 'Power type IDs to filter by',
    required: false,
    type: [String],
    example: ['64f5e5b5c5d4a1b2c3d4e5f9'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  power_type_ids?: string[];

  @ApiProperty({
    description: 'Frame style filter',
    required: false,
    enum: FrameStyle,
    example: 'FULL_FRAME',
  })
  @IsOptional()
  @IsEnum(FrameStyle)
  frame_style?: FrameStyle;

  @ApiProperty({
    description: 'Frame sizes to filter by',
    required: false,
    enum: FrameSize,
    isArray: true,
    example: ['MEDIUM', 'WIDE'],
  })
  @IsOptional()
  @IsArray()
  @IsEnum(FrameSize, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  frame_sizes?: FrameSize[];

  @ApiProperty({
    description: 'Minimum price filter',
    required: false,
    minimum: 0,
    example: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  min_price?: number;

  @ApiProperty({
    description: 'Maximum price filter',
    required: false,
    minimum: 0,
    example: 5000,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  max_price?: number;

  @ApiProperty({
    description: 'Minimum lens width in mm',
    required: false,
    minimum: 0,
    example: 50,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  min_lens_width?: number;

  @ApiProperty({
    description: 'Maximum lens width in mm',
    required: false,
    minimum: 0,
    example: 70,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  max_lens_width?: number;

  @ApiProperty({
    description: 'Minimum frame width in mm',
    required: false,
    minimum: 0,
    example: 130,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  min_frame_width?: number;

  @ApiProperty({
    description: 'Maximum frame width in mm',
    required: false,
    minimum: 0,
    example: 150,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  max_frame_width?: number;

  @ApiProperty({
    description: 'Search term for product model name or description',
    required: false,
    example: 'aviator',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
