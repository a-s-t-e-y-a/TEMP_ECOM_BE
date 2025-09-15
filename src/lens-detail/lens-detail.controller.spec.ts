import { Test, TestingModule } from '@nestjs/testing';
import { LensDetailController } from './lens-detail.controller';
import { LensDetailService } from './lens-detail.service';

describe('LensDetailController', () => {
  let controller: LensDetailController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LensDetailController],
      providers: [LensDetailService],
    }).compile();

    controller = module.get<LensDetailController>(LensDetailController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
