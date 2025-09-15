import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class VerifyPaymentDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Razorpay order ID' })
  razorpay_order_id: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Razorpay payment ID' })
  razorpay_payment_id: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Razorpay signature' })
  razorpay_signature: string;

  @IsMongoId()
  @ApiProperty({ description: 'Order id' })
  order_id: string;
}

export class MakePaymentDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ description: 'Product ID' })
  order_id: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ description: 'Additional notes' })
  notes?: string;
}
