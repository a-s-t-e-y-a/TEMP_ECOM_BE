import { Test, TestingModule } from '@nestjs/testing';
import { InvoiceTaxService } from './invoice-tax.service';

describe('TaxService', () => {
  let service: InvoiceTaxService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InvoiceTaxService],
    }).compile();

    service = module.get<InvoiceTaxService>(InvoiceTaxService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
