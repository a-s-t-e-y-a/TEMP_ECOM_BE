import { Module } from '@nestjs/common';
import { ShapeService } from './shape.service';
import { ShapeController } from './shape.controller';
import { PrismaService } from '../prisma/prisma.service';
import { BucketService } from '../bucket/bucket.service';
import { FileService } from '../file/file.service';
import { ProductService } from 'src/product/product.service';
import { WishlistService } from 'src/wishlist/wishlist.service';
import { WebhookModule } from '../webhook/webhook.module';

@Module({
  imports: [WebhookModule],
  controllers: [ShapeController],
  providers: [
    ShapeService,
    PrismaService,
    BucketService,
    FileService,
    ProductService,
    WishlistService,
  ],
})
export class ShapeModule {}
