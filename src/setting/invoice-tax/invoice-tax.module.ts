import { Module } from '@nestjs/common';
import { InvoiceTaxController } from './invoice-tax.controller';
import { InvoiceTaxService } from './invoice-tax.service';
import { PrismaService } from 'src/prisma/prisma.service';

@Module({
  controllers: [InvoiceTaxController],
  providers: [InvoiceTaxService, PrismaService],
})
export class InvoiceTaxModule {}
