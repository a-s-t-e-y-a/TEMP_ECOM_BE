import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { NewsletterService } from './newsletter.service';
import { CreateNewsletterDto } from './dto/create-newsletter.dto';
import { GetNewsletterDto } from './dto/get-newsletter.dto';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ApiResponse,
  PaginatedResponse,
  PrismaService,
} from '../prisma/prisma.service';
import { RequiredIdDto } from '../prisma/dto/common.dto';
import { Prisma } from '@prisma/client';
import { PublicApi } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Newsletters')
@Controller('newsletters')
export class NewsletterController {
  private readonly logger = new Logger(NewsletterController.name);

  constructor(
    private readonly newsletterService: NewsletterService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  @PublicApi()
  @ApiOperation({ summary: 'Subscribe to newsletter with WhatsApp number' })
  async create(
    @Body() createNewsletterDto: CreateNewsletterDto,
  ): Promise<ApiResponse> {
    try {
      this.logger.log(`Creating newsletter subscription for: ${createNewsletterDto.whatsapp_number}`);
      
      await this.newsletterService.create({ createNewsletterDto });
      
      this.logger.log(`Newsletter subscription created successfully for: ${createNewsletterDto.whatsapp_number}`);
      
      return {
        message: 'Newsletter subscription successful! You will receive updates on WhatsApp.',
        success: true,
      };
    } catch (error) {
      this.logger.error(`Error creating newsletter subscription: ${error.message}`, error.stack);
      throw error;
    }
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Get all newsletter subscriptions (Admin only)' })
  async findAll(
    @Query() query: GetNewsletterDto,
  ): Promise<PaginatedResponse> {
    console.log('Newsletter findAll called with query:', query);
    
    const { page = 1, page_size = 10, search_term, sort_by } = query;

    const filters: Prisma.NewsletterWhereInput = {};
    if (search_term) {
      filters.whatsapp_number = {
        contains: search_term,
        mode: 'insensitive',
      };
    }

    console.log('Newsletter filters:', filters);

    const [newsletters, total] = await Promise.all([
      this.newsletterService.findAll({
        page,
        page_size,
        filters,
        sort_by,
      }),
      this.newsletterService.count({ filters }),
    ]);

    console.log('Newsletter results:', { newsletters, total });

    return {
      message: 'Newsletters fetched successfully.',
      success: true,
      data: newsletters,
      page,
      page_size,
      total,
    };
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Delete a newsletter subscription (Admin only)' })
  async remove(
    @Param() params: RequiredIdDto,
  ): Promise<ApiResponse> {
    const newsletter = await this.newsletterService.doesExist(params.id);
    if (!newsletter) {
      throw new NotFoundException('Newsletter subscription not found.');
    }

    await this.newsletterService.delete({ newsletter_id: params.id });
    return {
      message: 'Newsletter subscription deleted successfully.',
      success: true,
    };
  }
} 