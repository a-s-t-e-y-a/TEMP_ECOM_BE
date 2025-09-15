import { Test, TestingModule } from '@nestjs/testing';
import { InvoiceTaxController } from './invoice-tax.controller';

describe('InvoiceTaxController', () => {
  let controller: InvoiceTaxController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InvoiceTaxController],
    }).compile();

    controller = module.get<InvoiceTaxController>(InvoiceTaxController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
