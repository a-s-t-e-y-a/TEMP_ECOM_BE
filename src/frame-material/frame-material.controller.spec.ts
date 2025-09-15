import { Test, TestingModule } from '@nestjs/testing';
import { FrameMaterialController } from './frame-material.controller';
import { FrameMaterialService } from './frame-material.service';

describe('FrameMaterialController', () => {
  let controller: FrameMaterialController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FrameMaterialController],
      providers: [FrameMaterialService],
    }).compile();

    controller = module.get<FrameMaterialController>(FrameMaterialController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
