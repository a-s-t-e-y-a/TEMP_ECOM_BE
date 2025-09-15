import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsMongoId,
  IsOptional,
  IsString,
} from 'class-validator';
import { BannerType } from '@prisma/client';

export class CreateBannerDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    description: 'Title of banner/banner group',
    example: 'Perfect Glasses For Kids',
    required: false,
  })
  title?: string;

  @IsEnum(BannerType)
  @ApiProperty({
    description: 'Layout type of the banner',
    enum: BannerType,
  })
  type: BannerType;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Whether this banner is active',
    default: true,
  })
  is_active?: boolean;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    description: 'Whether this banner is shown on the home page',
    default: false,
  })
  show_on_home?: boolean;

  @IsArray()
  @IsMongoId({ each: true })
  @ApiProperty({
    description: 'MongoDB ObjectIds of categories this banner belongs to',
    type: [String],
  })
  category_ids: string[];

  @IsArray()
  @IsMongoId({ each: true })
  @ApiProperty({
    description: 'MongoDB ObjectIds of shapes this banner belongs to',
    type: [String],
  })
  shape_ids: string[];
}
