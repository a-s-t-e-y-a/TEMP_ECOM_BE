import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateNewsletterDto {
  @ApiProperty({
    description: 'WhatsApp number for newsletter subscription',
    example: '+91 8188881661',
  })
  @IsNotEmpty({ message: 'WhatsApp number is required' })
  @IsString({ message: 'WhatsApp number must be a string' })
  @Matches(/^(\+91\s?)?[6-9]\d{9}$/, {
    message: 'Please enter a valid Indian WhatsApp number (e.g., +91 8188881661 or 8188881661)',
  })
  whatsapp_number: string;
} 