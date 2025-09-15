import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FilterService } from './filter.service';
import { GetFiltersDto } from './dto/get-filters.dto';
import { AvailableFiltersDto } from './dto/available-filters.dto';
import { PublicApi } from '../auth/decorators/public.decorator';
import { FrameSize } from '@prisma/client';

@ApiTags('Filters')
@Controller('filters')
export class FilterController {
  constructor(private readonly filterService: FilterService) {}

  @Get('available')
  @PublicApi()
  @ApiOperation({
    summary: 'Get available filters based on current filter selection',
    description: `
      Returns all available filter options based on the currently applied filters.
      This endpoint dynamically calculates which filter options are available
      for the products that match the current filter criteria.
      
      Examples:
      - GET /filters/available - Get all available filters
      - GET /filters/available?gender=MALE - Get filters for male products only  
      - GET /filters/available?gender=MALE&shape_slugs[]=round - Get filters for male products with specific shape
      - GET /filters/available?category_slug=sunglasses&min_price=100&max_price=1000 - Get filters for sunglasses in price range
    `,
  })
  @ApiResponse({
    status: 200,
    description: 'Available filters retrieved successfully',
    type: AvailableFiltersDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Invalid filter parameters',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async getAvailableFilters(
    @Query() query: any,
  ): Promise<AvailableFiltersDto> {
    // Map frontend parameter names to backend DTO format
    const filters: GetFiltersDto = this.mapQueryToFilters(query);
    console.log('Parsed filters:', filters);
    
    return this.filterService.getAvailableFilters(filters);
  }

  private mapQueryToFilters(query: any): GetFiltersDto {
    return {
      category_slug: query.category_slug,
      gender: query.gender,
      
      // Map 'shapes' to 'shape_slugs' and 'shape_ids' to 'shape_slugs'
      shape_slugs: this.normalizeToArray(query.shapes || query.shape_slugs || query.shape_ids),
      
      // Map 'materials' to 'frame_material_slugs' and 'frame_material_ids' to 'frame_material_slugs'
      frame_material_slugs: this.normalizeToArray(query.materials || query.frame_material_slugs || query.frame_material_ids),
      
      // Handle other potential array parameters
      color_ids: this.normalizeToArray(query.color_ids || query.colors),
      power_type_ids: this.normalizeToArray(query.power_type_ids || query.power_types),
      
      // Handle enum array parameters  
      frame_sizes: this.normalizeToArray(query.frame_sizes) as FrameSize[] | undefined,
      
      // Handle numeric parameters
      min_price: query.min_price ? parseFloat(query.min_price) : undefined,
      max_price: query.max_price ? parseFloat(query.max_price) : undefined,
      min_lens_width: query.min_lens_width ? parseFloat(query.min_lens_width) : undefined,
      max_lens_width: query.max_lens_width ? parseFloat(query.max_lens_width) : undefined,
      min_frame_width: query.min_frame_width ? parseFloat(query.min_frame_width) : undefined,
      max_frame_width: query.max_frame_width ? parseFloat(query.max_frame_width) : undefined,
      
      // Handle enum and string parameters
      frame_style: query.frame_style,
      search: query.search,
    };
  }

  private normalizeToArray(value: any): string[] | undefined {
    if (!value) return undefined;
    
    // If it's already an array, return it
    if (Array.isArray(value)) {
      return value.filter(v => v && v.trim() !== '');
    }
    
    // If it's a string, check if it's comma-separated or single value
    if (typeof value === 'string') {
      if (value.includes(',')) {
        return value.split(',').map(v => v.trim()).filter(v => v !== '');
      } else {
        return value.trim() !== '' ? [value.trim()] : undefined;
      }
    }
    
    return undefined;
  }
}
