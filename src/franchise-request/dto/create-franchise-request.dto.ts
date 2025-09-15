import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsPhoneNumber, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Owner, Nearby } from '@prisma/client';

export class CreateFranchiseRequestDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Name of the franchise applicant' })
  name: string;

  @IsEmail()
  @IsNotEmpty()
  @ApiProperty({ description: 'Email address (must be unique)' })
  email: string;

  @IsPhoneNumber('IN')
  @IsNotEmpty()
  @ApiProperty({ description: 'Phone number' })
  phone_number: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Pincode for address lookup' })
  pincode: string;

  @IsEnum(Owner)
  @ApiProperty({ enum: Owner, description: 'Ownership type' })
  owner: Owner;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Other owner type if owner is other' })
  other_owner?: string;

  @IsEnum(Nearby)
  @ApiProperty({ enum: Nearby, description: 'Nearby landmark type' })
  nearby: Nearby;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Other nearby type if nearby is other' })
  other_near_by?: string;

  @IsOptional()
  @IsString()
  @ApiPropertyOptional({ description: 'Additional message' })
  message?: string;
} 