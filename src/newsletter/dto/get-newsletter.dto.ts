import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { GetPaginatedDto } from '../../prisma/dto/common.dto';

export class GetNewsletterDto extends GetPaginatedDto {
  @ApiPropertyOptional({
    description: 'Search term for filtering newsletters',
    example: '8188881661',
  })
  @IsOptional()
  @IsString()
  search_term?: string;
} 