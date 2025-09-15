import { Module } from '@nestjs/common';
import { InvoiceTaxModule } from './invoice-tax/invoice-tax.module';
import { CompanyInfoModule } from './company-info/company-info.module';
import { TaxCalculationService } from './tax-calculation.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { PincodeService } from 'src/address/pincode.service';

@Module({
  imports: [InvoiceTaxModule, CompanyInfoModule],
  providers: [TaxCalculationService, PrismaService, PincodeService],
  exports: [TaxCalculationService],
})
export class SettingModule {}
