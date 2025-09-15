import { Test, TestingModule } from '@nestjs/testing';
import { FilterController } from './filter.controller';
import { FilterService } from './filter.service';
import { Gender, FrameStyle } from '@prisma/client';

describe('FilterController', () => {
  let controller: FilterController;
  let filterService: FilterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FilterController],
      providers: [
        {
          provide: FilterService,
          useValue: {
            getAvailableFilters: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<FilterController>(FilterController);
    filterService = module.get<FilterService>(FilterService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAvailableFilters', () => {
    it('should return available filters', async () => {
      const mockFilters = {
        categories: [],
        genders: [],
        shapes: [],
        frame_materials: [],
        colors: [],
        power_types: [],
        frame_styles: [],
        frame_sizes: [],
        price_range: { min: 0, max: 0 },
        lens_width_range: { min: 0, max: 0 },
        lens_height_range: { min: 0, max: 0 },
        frame_width_range: { min: 0, max: 0 },
        total_products: 0,
      };

      jest.spyOn(filterService, 'getAvailableFilters').mockResolvedValue(mockFilters);

      const result = await controller.getAvailableFilters({});

      expect(result).toEqual(mockFilters);
      expect(filterService.getAvailableFilters).toHaveBeenCalledWith({});
    });

    it('should pass filters to service', async () => {
      const filters = {
        gender: Gender.MALE,
        frame_style: FrameStyle.FULL_FRAME,
        min_price: 100,
        max_price: 1000,
      };

      const mockFilters = {
        categories: [],
        genders: [],
        shapes: [],
        frame_materials: [],
        colors: [],
        power_types: [],
        frame_styles: [],
        frame_sizes: [],
        price_range: { min: 100, max: 1000 },
        lens_width_range: { min: 0, max: 0 },
        lens_height_range: { min: 0, max: 0 },
        frame_width_range: { min: 0, max: 0 },
        total_products: 5,
      };

      jest.spyOn(filterService, 'getAvailableFilters').mockResolvedValue(mockFilters);

      const result = await controller.getAvailableFilters(filters);

      expect(result).toEqual(mockFilters);
      expect(filterService.getAvailableFilters).toHaveBeenCalledWith(filters);
    });
  });
});
