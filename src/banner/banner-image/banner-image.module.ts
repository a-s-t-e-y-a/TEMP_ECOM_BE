import { Module } from '@nestjs/common';
import { BannerImageController } from './banner-image.controller';
import { BannerImageService } from './banner-image.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { BucketService } from 'src/bucket/bucket.service';
import { FileService } from 'src/file/file.service';

@Module({
  controllers: [BannerImageController],
  providers: [BannerImageService, PrismaService, BucketService, FileService],
})
export class BannerImageModule {}
