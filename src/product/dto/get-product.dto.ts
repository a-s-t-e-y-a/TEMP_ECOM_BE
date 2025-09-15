import { IsIn, IsOptional, IsString, IsNumber, IsArray } from 'class-validator';
import { PaginateQueryDto } from '../../prisma/dto/paginate.dto';
import { ApiProperty } from '@nestjs/swagger';
import { SORT_BY_DEFAULTS } from '../../../lib/constants';
import { Transform } from 'class-transformer';

export class GetProductsDto extends PaginateQueryDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Search term for product name or description',
  })
  search?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Search by model number',
  })
  model?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Search by frame width',
  })
  frame_width?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Search by lens width',
  })
  lens_width?: string;

  @IsOptional()
  @IsString()
  @IsIn(SORT_BY_DEFAULTS)
  @ApiProperty({ required: false, description: 'Sort by field' })
  sort_by?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by colors (comma-separated)' })
  colors?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by types (comma-separated)' })
  types?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by sizes (comma-separated)' })
  sizes?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by materials (comma-separated)' })
  materials?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by brands (comma-separated)' })
  brands?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by shapes (comma-separated)' })
  shapes?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by gender (MALE, FEMALE, UNISEX, OTHER)' })
  gender?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Filter by frame style (FULL_FRAME, HALF_FRAME, RIMLESS)' })
  frame_style?: string;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseInt(value))
  @ApiProperty({ required: false, description: 'Minimum price filter' })
  min_price?: number;

  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseInt(value))
  @ApiProperty({ required: false, description: 'Maximum price filter' })
  max_price?: number;
}
