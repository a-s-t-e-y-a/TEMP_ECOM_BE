import { Module } from '@nestjs/common';
import { TryAtHomeService } from './tryathome.service';
import { TryAtHomeController } from './tryathome.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { PincodeService } from 'src/address/pincode.service';
import { AddressService } from 'src/address/address.service';

@Module({
  imports: [PrismaModule],
  controllers: [TryAtHomeController],
  providers: [TryAtHomeService, PincodeService, AddressService],
})
export class TryAtHomeModule {} 