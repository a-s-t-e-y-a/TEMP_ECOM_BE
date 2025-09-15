import { IsString, IsEmail, IsPhoneNumber, IsOptional, IsMongoId } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTryAtHomeDto {
  @ApiProperty({ description: 'Name of the requester' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Email address of the requester' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Phone number of the requester' })
  @IsPhoneNumber("IN")
  phone_number: string;

  @ApiPropertyOptional({ description: 'Optional message from the requester' })
  @IsOptional()
  @IsString()
  message?: string;
  
  @IsOptional()
  @ApiPropertyOptional({ description: 'Address of the requester' })
  @IsString()
  address?: string;

  @ApiProperty({ description: 'Zip code for address lookup' })
  @IsString()
  zip_code: string;

  @ApiPropertyOptional({ description: 'Purpose of the try at home request' })
  @IsOptional()
  @IsMongoId()
  purpose_id?: string;

} 