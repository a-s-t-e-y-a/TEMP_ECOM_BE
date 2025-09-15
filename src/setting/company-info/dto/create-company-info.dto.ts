import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEmail, IsUrl, IsMongoId } from 'class-validator';

export class CreateCompanyInfoDto {
  @ApiProperty({ description: 'Company name', example: 'Akku Ka Chasma' })
  @IsString()
  company_name: string;

  @ApiProperty({ description: 'Store name', example: 'JEEVANBHIMA NAGAR STORE' })
  @IsString()
  store_name: string;

  @ApiProperty({ description: 'Store address', example: 'Akku Ka Chasma (GROUND FLOOR)' })
  @IsString()
  store_address: string;

  @ApiProperty({ description: 'Full address', example: 'Jeevanbhima Nagar Main Road (29) - 560075' })
  @IsString()
  full_address: string;

  @ApiProperty({ description: 'Company email', example: 'support@akkukachasma.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Company phone', example: '9999899998' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'Company website', example: 'www.akkukachasma.com' })
  @IsString()
  website: string;

  @ApiProperty({ description: 'GSTIN number', example: '06AADCD9571D1ZO' })
  @IsString()
  gstin: string;

  @ApiProperty({ description: 'Company Identification Number', required: false })
  @IsOptional()
  @IsString()
  cin?: string;

  @ApiProperty({ description: 'Permanent Account Number', required: false })
  @IsOptional()
  @IsString()
  pan?: string;

  @ApiProperty({ description: 'Logo URL', required: false })
  @IsOptional()
  @IsUrl()
  logo_url?: string;

  @IsOptional()
  @IsString()
  @IsMongoId()
  @ApiProperty({ description: 'Id of uploaded signature image.' })
  signature?: string;

  @ApiProperty({ description: 'Base64 encoded signature for invoices', required: false })
  @IsOptional()
  @IsString()
  signature_base64?: string;
} 