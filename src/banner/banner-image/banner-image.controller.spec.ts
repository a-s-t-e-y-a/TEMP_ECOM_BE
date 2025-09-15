import { Test, TestingModule } from '@nestjs/testing';
import { BannerImageController } from './banner-image.controller';

describe('BannerImageController', () => {
  let controller: BannerImageController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BannerImageController],
    }).compile();

    controller = module.get<BannerImageController>(BannerImageController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
