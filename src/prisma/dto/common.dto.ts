import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsMongoId, IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class RequiredIdDto {
  @IsMongoId()
  @ApiProperty()
  id: string;
}

export class CreateTitleDescriptionDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: string }) => value.trim())
  @ApiProperty()
  title: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty()
  description: string;
}

export class UpdateTitleDescriptionDto extends PartialType(
  CreateTitleDescriptionDto,
) {}

export class ParamSlugDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: string }) => value?.toLowerCase().trim())
  @ApiProperty()
  slug: string;
}

export class GetPaginatedDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1 })
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ description: 'Page size', example: 10 })
  @IsOptional()
  page_size?: number;

  @ApiPropertyOptional({ description: 'Search term', example: 'search' })
  @IsOptional()
  @IsString()
  search_term?: string;

  @ApiPropertyOptional({ description: 'Sort by field', example: 'created_at' })
  @IsOptional()
  @IsString()
  sort_by?: string;
}
