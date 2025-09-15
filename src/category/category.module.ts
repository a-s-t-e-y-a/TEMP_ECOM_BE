import { Module } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';
import { PrismaService } from '../prisma/prisma.service';
import { FileService } from '../file/file.service';
import { BucketService } from '../bucket/bucket.service';
import { ProductService } from 'src/product/product.service';
import { WishlistService } from 'src/wishlist/wishlist.service';
import { WebhookModule } from '../webhook/webhook.module';

@Module({
  imports: [WebhookModule],
  controllers: [CategoryController],
  providers: [
    CategoryService,
    PrismaService,
    FileService,
    BucketService,
    ProductService,
    WishlistService,
  ],
})
export class CategoryModule {}
