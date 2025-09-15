import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { FileService } from 'src/file/file.service';
import { BucketService } from 'src/bucket/bucket.service';
import { PrescriptionService } from 'src/prescription/prescription.service';
import { CouponService } from 'src/coupon/coupon.service';
import { SettingModule } from 'src/setting/setting.module';

@Module({
  imports: [SettingModule],
  controllers: [CartController],
  providers: [
    CartService,
    PrismaService,
    FileService,
    BucketService,
    PrescriptionService,
    CouponService,
  ],
})
export class CartModule {}
