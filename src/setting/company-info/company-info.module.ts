import { Module } from '@nestjs/common';
import { CompanyInfoController } from './company-info.controller';
import { CompanyInfoService } from './company-info.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { FileService } from 'src/file/file.service';
import { BucketService } from 'src/bucket/bucket.service';

@Module({
  controllers: [CompanyInfoController],
  providers: [CompanyInfoService, PrismaService, FileService, BucketService],
  exports: [CompanyInfoService],
})
export class CompanyInfoModule {} 