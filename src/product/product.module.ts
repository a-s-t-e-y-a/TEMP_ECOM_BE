import { Module } from '@nestjs/common';
import { ProductController } from './product.controller';
import { PrismaService } from '../prisma/prisma.service';
import { FileService } from '../file/file.service';
import { BucketService } from '../bucket/bucket.service';
import { ProductService } from './product.service';
import { ProductColorModule } from './product-color/product-color.module';
import { WishlistService } from 'src/wishlist/wishlist.service';
import { WebhookModule } from '../webhook/webhook.module';

@Module({
  imports: [ProductColorModule, WebhookModule],
  controllers: [ProductController],
  providers: [
    PrismaService,
    FileService,
    BucketService,
    ProductService,
    WishlistService,
  ],
})
export class ProductModule {}
