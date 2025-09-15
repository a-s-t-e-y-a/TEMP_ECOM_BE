import { Test, TestingModule } from '@nestjs/testing';
import { LensFeatureController } from './lens-feature.controller';
import { LensFeatureService } from './lens-feature.service';

describe('LensFeatureController', () => {
  let controller: LensFeatureController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LensFeatureController],
      providers: [LensFeatureService],
    }).compile();

    controller = module.get<LensFeatureController>(LensFeatureController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
