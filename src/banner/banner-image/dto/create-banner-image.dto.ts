import {
  IsMongoId,
  IsOptional,
  IsNumber,
  IsEnum,
  IsUrl,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BannerImageAspectRatio } from '@prisma/client';

export class CreateBannerImageDto {
  @ApiProperty({ description: 'MongoDB ID of the image (File ID)' })
  @IsMongoId()
  image: string;

  @ApiPropertyOptional({ description: 'Width of the image (optional)' })
  @IsOptional()
  @IsNumber()
  width?: number;

  @IsOptional()
  @ApiProperty({ description: 'Url for the image' })
  @IsUrl()
  url?: string;

  @ApiProperty({
    enum: BannerImageAspectRatio,
    description: 'Aspect ratio of the banner image',
  })
  @IsEnum(BannerImageAspectRatio)
  aspect_ratio: BannerImageAspectRatio;
}
