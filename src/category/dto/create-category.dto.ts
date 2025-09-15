import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CreateTitleDescriptionDto } from '../../prisma/dto/common.dto';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCategoryDto extends CreateTitleDescriptionDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @IsMongoId()
  @ApiProperty({ description: 'Id of uploaded image.' })
  image?: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty()
  seo_title: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ description: 'Slug for the category', required: false })
  slug?: string;
}
