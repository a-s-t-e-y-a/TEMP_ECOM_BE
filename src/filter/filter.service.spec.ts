import { Test, TestingModule } from '@nestjs/testing';
import { FilterService } from './filter.service';
import { PrismaService } from '../prisma/prisma.service';
import { Gender, FrameStyle, FrameSize } from '@prisma/client';

describe('FilterService', () => {
  let service: FilterService;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FilterService,
        {
          provide: PrismaService,
          useValue: {
            product: {
              findMany: jest.fn(),
              count: jest.fn(),
            },
            category: {
              findMany: jest.fn(),
            },
            shape: {
              findMany: jest.fn(),
            },
            frameMaterial: {
              findMany: jest.fn(),
            },
            color: {
              findMany: jest.fn(),
            },
            powerType: {
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<FilterService>(FilterService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAvailableFilters', () => {
    it('should return available filters with empty result when no products match', async () => {
      const mockProducts = [];
      
      jest.spyOn(prismaService.product, 'findMany').mockResolvedValue(mockProducts);
      jest.spyOn(prismaService.category, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.shape, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.frameMaterial, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.color, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.powerType, 'findMany').mockResolvedValue([]);

      const result = await service.getAvailableFilters({});

      expect(result).toEqual({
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
      });
    });

    it('should return available filters with proper counts', async () => {
      const mockProducts = [
        {
          id: '1',
          category_id: 'cat1',
          gender: Gender.MALE,
          shape_id: 'shape1',
          frame_material_id: 'material1',
          frame_style: FrameStyle.FULL_FRAME,
          frame_size: [FrameSize.MEDIUM],
          power_type_ids: ['power1'],
          price: 1000,
          lens_width: 50,
          lens_height: 40,
          frame_width: 140,
          product_colors: [{ color_ids: ['color1'] }],
        },
        {
          id: '2',
          category_id: 'cat1',
          gender: Gender.FEMALE,
          shape_id: 'shape2',
          frame_material_id: 'material1',
          frame_style: FrameStyle.HALF_FRAME,
          frame_size: [FrameSize.WIDE],
          power_type_ids: ['power2'],
          price: 1500,
          lens_width: 55,
          lens_height: 45,
          frame_width: 145,
          product_colors: [{ color_ids: ['color2'] }],
        },
      ];

      const mockCategories = [
        { id: 'cat1', title: 'Sunglasses', slug: 'sunglasses', _count: { products: 2 } },
      ];

      const mockShapes = [
        { id: 'shape1', title: 'Round', slug: 'round', _count: { products: 1 } },
        { id: 'shape2', title: 'Square', slug: 'square', _count: { products: 1 } },
      ];

      jest.spyOn(prismaService.product, 'findMany').mockResolvedValue(mockProducts as any);
      jest.spyOn(prismaService.category, 'findMany').mockResolvedValue(mockCategories as any);
      jest.spyOn(prismaService.shape, 'findMany').mockResolvedValue(mockShapes as any);
      jest.spyOn(prismaService.frameMaterial, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.color, 'findMany').mockResolvedValue([]);
      jest.spyOn(prismaService.powerType, 'findMany').mockResolvedValue([]);

      const result = await service.getAvailableFilters({});

      expect(result.total_products).toBe(2);
      expect(result.categories).toHaveLength(1);
      expect(result.categories[0].title).toBe('Sunglasses');
      expect(result.genders).toHaveLength(2);
      expect(result.price_range.min).toBe(1000);
      expect(result.price_range.max).toBe(1500);
    });
  });
});
