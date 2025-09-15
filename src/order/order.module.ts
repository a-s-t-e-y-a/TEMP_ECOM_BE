import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';
import { CartService } from 'src/cart/cart.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CouponService } from 'src/coupon/coupon.service';
import { AddressService } from 'src/address/address.service';
import { ProductColorService } from 'src/product/product-color/product-color.service';
import { LensDetailService } from 'src/lens-detail/lens-detail.service';
import { LensFeatureService } from 'src/lens-feature/lens-feature.service';
import { PowerTypeService } from 'src/power-type/power-type.service';
import { PincodeService } from 'src/address/pincode.service';
import { StockService } from 'src/stock/stock.service';
import { DelhiveryModule } from 'src/delhivery/delhivery.module';

@Module({
  imports: [DelhiveryModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    CartService,
    PrismaService,
    CouponService,
    AddressService,
    ProductColorService,
    LensDetailService,
    LensFeatureService,
    PowerTypeService,
    PincodeService,
    StockService
  ],
  exports: [OrderService],
})
export class OrderModule {}
