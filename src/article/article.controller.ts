// src/article/article.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
  NotFoundException,
} from '@nestjs/common';
import { ArticleService } from './article.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BucketService } from '../bucket/bucket.service';
import { GetArticleDto } from './dto/get-article.dto';
import { ParamSlugDto, RequiredIdDto } from '../prisma/dto/common.dto';
import {
  ApiResponse,
  PaginatedResponse,
  PrismaService,
} from '../prisma/prisma.service';
import { FileService } from '../file/file.service';
import { Article, Prisma } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { PublicApi } from 'src/auth/decorators/public.decorator';

@ApiTags('Articles')
@Controller('articles')
export class ArticleController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly articleService: ArticleService,
    private readonly fileService: FileService,
    private readonly bucketService: BucketService,
  ) {}

  @Post()
  @ApiOperation({
    description: 'Create a new article',
  })
  @Roles('admin')
  async create(
    @Body() createArticleDto: CreateArticleDto,
  ): Promise<ApiResponse> {
    const data = await this.prisma.$transaction(
      async (prisma) => {
        const article = await this.articleService.create({
          createArticleDto,
          prisma,
        });
        if (createArticleDto.thumbnail) {
          await this.fileService.update({
            file_id: createArticleDto.thumbnail,
            data: {
              is_temp: false,
            },
            prisma,
          });
        }
        return article;
      },
      { maxWait: 40000, timeout: 60000 },
    );
    return { success: true, data, message: 'Created successfully.' };
  }

  @Get()
  @Roles('admin')
  @ApiOperation({
    description: 'Get all articles',
  })
  async findAll(@Query() query: GetArticleDto): Promise<PaginatedResponse> {
    const filters: Prisma.ArticleWhereInput = {
      title: { contains: query.search_term, mode: 'insensitive' },
      ...(query.status && { status: query.status }),
    };
    const data = await this.articleService.findAll({
      page: query.page,
      page_size: query.page_size,
      filters,
    });
    const total = await this.articleService.count({ filters });
    return {
      success: true,
      total,
      page: query.page,
      page_size: query.page_size,
      data,
    };
  }

  @Get('published')
  @PublicApi()
  @ApiOperation({
    description: 'Fetch all published posts. Sending status makes no change.',
  })
  async findAllPublishedPosts(
    @Query() query: GetArticleDto,
  ): Promise<PaginatedResponse> {
    const filters: Prisma.ArticleWhereInput = {
      status: 'PUBLISHED',
    };
    const data = await this.articleService.findAll({
      page: query.page,
      page_size: query.page_size,
      filters,
    });
    const total = await this.articleService.count({ filters });
    return {
      success: true,
      data,
      total,
      page: query.page,
      page_size: query.page_size,
    };
  }

  @Get('popular')
  @PublicApi()
  async findPopularArticles(): Promise<ApiResponse<Article[]>> {
    const data = await this.articleService.findPopularArticles();
    return { success: true, data };
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({
    description: 'Get article by id',
  })
  async findOne(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const data = await this.articleService.findOne(params.id);
    if (!data) throw new NotFoundException('Article not found');
    return { success: true, data };
  }

  @Get('published/:slug')
  @PublicApi()
  @ApiOperation({
    description: 'Get article by slug',
  })
  async findOneBySlug(@Param() params: ParamSlugDto): Promise<ApiResponse> {
    const data = await this.articleService.findOneBySlug(params.slug);

    if (!data) throw new NotFoundException('Article not found');
    const include: Prisma.ProductColorInclude = {
      product: true,
      colors: true,
      images: { select: this.prisma.getFileSelection() },
    };

    const [shapeProducts, categoryProducts] = await Promise.all([
      this.prisma.productColor.findMany({
        take: 5,
        orderBy: [
          {
            product: {
              popularity: {
                score: 'desc',
              },
            },
          },
        ],
        where: {
          product: {
            shape: {
              id: {
                in: data?.shapes?.map((shape) => shape.id) || [],
              },
            },
          },
        },
        include,
      }),
      this.prisma.productColor.findMany({
        take: 5,
        orderBy: [
          {
            product: {
              popularity: {
                score: 'desc',
              },
            },
          },
        ],
        where: {
          product: {
            category: {
              id: {
                in: data?.categories?.map((category) => category.id) || [],
              },
            },
          },
        },
        include,
      }),
    ]);

    return {
      success: true,
      data: {
        ...data,
        related_products: [...shapeProducts, ...categoryProducts],
      },
    };
  }

  @Put(':id')
  @Roles('admin')
  @ApiOperation({
    description: 'Update article by id',
  })
  async update(
    @Param() params: RequiredIdDto,
    @Body() updateArticleDto: UpdateArticleDto,
  ): Promise<ApiResponse> {
    const exists = await this.articleService.doesExist(params.id);

    if (!exists) {
      throw new NotFoundException('Article does not exist.');
    }

    await this.prisma.$transaction(
      async (prisma) => {
        if (exists?.thumbnail && updateArticleDto.thumbnail) {
          await this.bucketService.remove(exists.thumbnail.key);
          await this.fileService.removeFileById({
            file_id: exists.thumbnail.id,
            prisma,
          });
        }
        const { thumbnail, ...rest } = updateArticleDto;
        const updatedArticle = await this.articleService.update({
          article_id: params.id,
          updateArticleDto: rest,
          prisma,
        });
        if (thumbnail) {
          await this.fileService.update({
            file_id: thumbnail,
            data: {
              is_temp: false,
              article: {
                connect: { id: updatedArticle.id },
              },
            },
            prisma,
          });
        }
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );

    return { success: true, message: 'Updated successfully.' };
  }

  @Delete(':id')
  @Roles('admin')
  @ApiOperation({
    description: 'Delete article by id',
  })
  async remove(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const exists = await this.articleService.doesExist(params.id);

    if (!exists) {
      throw new NotFoundException('Article does not exist.');
    }

    await this.prisma.$transaction(
      async (prisma) => {
        if (exists.thumbnail)
          await this.bucketService.remove(exists.thumbnail.key);
        await this.articleService.delete({
          article_id: params.id,
          prisma,
        });
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );
    return { success: true, message: 'Deleted successfully.' };
  }
}
