import { Test, TestingModule } from '@nestjs/testing';
import { PowerTypeController } from './power-type.controller';
import { PowerTypeService } from './power-type.service';

describe('PowerTypeController', () => {
  let controller: PowerTypeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PowerTypeController],
      providers: [PowerTypeService],
    }).compile();

    controller = module.get<PowerTypeController>(PowerTypeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
