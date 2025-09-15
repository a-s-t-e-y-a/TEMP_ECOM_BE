import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsMongoId } from 'class-validator';
import { PrescriptionType } from '@prisma/client';

export class CreatePrescriptionDto {
  @ApiProperty({ enum: PrescriptionType })
  @IsEnum(PrescriptionType)
  type: PrescriptionType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  comments?: string;

  // For photo type - image ID
  @ApiProperty({ required: false, description: 'Image ID for photo type prescriptions' })
  @IsOptional()
  @IsMongoId()
  image?: string;

  // For fillup type
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  right_sph?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  right_cyl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  right_axis?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  right_add?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  left_sph?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  left_cyl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  left_axis?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  left_add?: string;
} 