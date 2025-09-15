import { Module } from '@nestjs/common';
import { FrameMaterialController } from './frame-material.controller';
import { FrameMaterialService } from './frame-material.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [FrameMaterialController],
  providers: [FrameMaterialService, PrismaService],
  exports: [FrameMaterialService],
})
export class FrameMaterialModule {}
