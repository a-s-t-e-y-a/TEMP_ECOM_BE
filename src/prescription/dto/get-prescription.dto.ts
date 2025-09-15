import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsNumberString } from 'class-validator';
import { PrescriptionType } from '@prisma/client';
import { Transform } from 'class-transformer';

export class GetPrescriptionDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumberString()
  @Transform(({ value }) => parseInt(value))
  page?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumberString()
  @Transform(({ value }) => parseInt(value))
  page_size?: number;

  @ApiProperty({ enum: PrescriptionType, required: false })
  @IsOptional()
  @IsEnum(PrescriptionType)
  type?: PrescriptionType;
} 