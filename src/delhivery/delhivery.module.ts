import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DelhiveryService } from './delhivery.service';
import { DelhiveryController } from './delhivery.controller';

@Module({
  imports: [ConfigModule],
  providers: [DelhiveryService],
  controllers: [DelhiveryController],
  exports: [DelhiveryService],
})
export class DelhiveryModule {} 