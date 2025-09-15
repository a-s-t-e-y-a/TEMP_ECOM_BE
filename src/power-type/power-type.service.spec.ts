import { Test, TestingModule } from '@nestjs/testing';
import { PowerTypeService } from './power-type.service';

describe('PowerTypeService', () => {
  let service: PowerTypeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PowerTypeService],
    }).compile();

    service = module.get<PowerTypeService>(PowerTypeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
