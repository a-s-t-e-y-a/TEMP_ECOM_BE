import { ApiProperty } from '@nestjs/swagger';
import { PaginateQueryDto } from 'src/prisma/dto/paginate.dto';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
} from 'class-validator';
import { SORT_BY_DEFAULTS } from 'lib/constants';
import { OrderStatus, PaymentMode, PaymentStatus } from '@prisma/client';

export class GetAllOrdersDto extends PaginateQueryDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
  search_term?: string;

  @IsOptional()
  @IsString()
  @IsIn(SORT_BY_DEFAULTS)
  @ApiProperty({ required: false })
  sort_by?: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  @ApiProperty({ required: false, enum: OrderStatus })
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  @ApiProperty({ required: false, enum: PaymentStatus })
  payment_status?: PaymentStatus;

  @IsOptional()
  @IsEnum(PaymentMode)
  @ApiProperty({ required: false, enum: PaymentMode })
  payment_mode?: PaymentMode;

  @IsOptional()
  @IsDateString()
  @ApiProperty({ required: false })
  start_date?: string;

  @IsOptional()
  @IsDateString()
  @ApiProperty({ required: false })
  end_date?: string;
}
