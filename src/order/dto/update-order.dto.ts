import { ApiProperty, PartialType } from '@nestjs/swagger';
import { PaymentMode } from '@prisma/client';
import { IsEnum, IsMongoId } from 'class-validator';
import { CouponDto } from 'src/cart/dto/add-coupon.dto';

export class UpdateOrderPaymentModeDto {
  @IsEnum(PaymentMode)
  @ApiProperty({ description: 'Mode of payment for the order' })
  payment_mode: PaymentMode;
}

export class UpdateOrderCouponDto extends PartialType(CouponDto) {}

export class UpdateOrderAddressDto {
  @IsMongoId()
  @ApiProperty({ description: 'Id of one of the addresses user has' })
  address_id: string;
}
