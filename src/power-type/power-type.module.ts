import { Module } from '@nestjs/common';
import { PowerTypeService } from './power-type.service';
import { PowerTypeController } from './power-type.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { BucketModule } from '../bucket/bucket.module';
import { FileModule } from '../file/file.module';

@Module({
  imports: [PrismaModule, BucketModule, FileModule],
  controllers: [PowerTypeController],
  providers: [PowerTypeService],
  exports: [PowerTypeService],
})
export class PowerTypeModule {}
