// src/article/article.service.ts
import { Injectable } from '@nestjs/common';
import {
  IWithTransactionClient,
  PrismaService,
} from '../prisma/prisma.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { Prisma } from '@prisma/client';
import { FileService } from '../file/file.service';

interface IUpdateArticleDto extends IWithTransactionClient {
  article_id: string;
  updateArticleDto: Omit<UpdateArticleDto, 'thumbnail'>;
}
interface IDeleteArticleDto extends IWithTransactionClient {
  article_id: string;
}

interface ICreate extends IWithTransactionClient {
  createArticleDto: CreateArticleDto;
}

@Injectable()
export class ArticleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileService: FileService,
  ) {}

  async create({ createArticleDto, prisma = this.prisma }: ICreate) {
    const { thumbnail, ...rest } = createArticleDto;
    return prisma.article.create({
      data: {
        ...rest,
        slug: rest.slug,
        ...(thumbnail && {
          thumbnail: {
            connect: { id: thumbnail },
          },
        }),
      },
      include: {
        thumbnail: true,
        shapes: true,
        categories: true,
      },
    });
  }

  async findAll({ page = 1, page_size = 10, filters = {} }) {
    return this.prisma.article.findMany({
      where: filters,
      skip: (page - 1) * page_size,
      orderBy: [{ created_at: 'desc' }, { updated_at: 'desc' }],
      take: page_size,
      include: {
        thumbnail: true,
        shapes: true,
        categories: true,
      },
    });
  }

  async findPopularArticles() {
    return await this.prisma.article.findMany({
      take: 5,
      orderBy: {
        views: 'desc',
      },
      include: {
        thumbnail: { select: this.prisma.getFileSelection() },
      },
    });
  }

  async findOne(id: string) {
    return this.prisma.article.findUnique({
      where: { id },
      include: {
        thumbnail: true,
        shapes: true,
        categories: true,
      },
    });
  }

  async findOneBySlug(slug: string) {
    return await this.prisma.article.findUnique({
      where: { slug },
      include: {
        thumbnail: true,
        shapes: true,
        categories: true,
      },
    });
  }

  async update({
    article_id,
    updateArticleDto,
    prisma = this.prisma,
  }: IUpdateArticleDto) {
    return prisma.article.update({
      where: { id: article_id },
      data: {
        ...updateArticleDto,
        ...(updateArticleDto.title && {
          slug: updateArticleDto.slug,
        }),
      },
      include: {
        thumbnail: true,
        shapes: true,
        categories: true,
      },
    });
  }

  async delete({ article_id, prisma = this.prisma }: IDeleteArticleDto) {
    return prisma.article.delete({
      where: { id: article_id },
    });
  }

  async count({ filters = {} }: { filters?: Prisma.ArticleWhereInput }) {
    return this.prisma.article.count({ where: filters });
  }

  async doesExist(id: string) {
    return this.prisma.article.findUnique({
      where: { id },
      include: { thumbnail: true },
    });
  }
}
