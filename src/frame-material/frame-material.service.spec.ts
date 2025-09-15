import { Test, TestingModule } from '@nestjs/testing';
import { FrameMaterialService } from './frame-material.service';

describe('FrameMaterialService', () => {
  let service: FrameMaterialService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FrameMaterialService],
    }).compile();

    service = module.get<FrameMaterialService>(FrameMaterialService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
