import { IsIn, IsOptional, IsString, IsBoolean, IsEnum } from 'class-validator';
import { PaginateQueryDto } from '../../prisma/dto/paginate.dto';
import { ApiProperty } from '@nestjs/swagger';
import { SORT_BY_DEFAULTS } from '../../../lib/constants';
import { UserTypes } from '@prisma/client';

export class GetUsersDto extends PaginateQueryDto {
  @IsOptional()
  @IsString()
  @IsIn(SORT_BY_DEFAULTS)
  @ApiProperty({ required: false })
  sort_by?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false, description: 'Search term.' })
  search?: string;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false, description: 'Filter for blocked users only.' })
  blocked?: boolean;

  @IsOptional()
  @IsEnum(UserTypes)
  @ApiProperty({ enum: UserTypes, required: false, description: 'Filter by user type (admin or customer)' })
  type?: UserTypes;
}
