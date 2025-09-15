import { Injectable } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import {
  IWithTransactionClient,
  PrismaService,
} from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { PaginateQueryDto } from '../prisma/dto/paginate.dto';

interface ICreate extends IWithTransactionClient {
  createCategoryDto: Omit<CreateCategoryDto, 'image'>;
  user_id: string;
}

interface IFindAll extends PaginateQueryDto {
  filters?: Prisma.CategoryWhereInput;
  sort_by?: string;
}

interface IUpdate extends IWithTransactionClient {
  category_id: string;
  updateCategoryDto: Omit<UpdateCategoryDto, 'image'>;
}

interface IDelete extends IWithTransactionClient {
  category_id: string;
}

interface ICount {
  filters?: Prisma.CategoryWhereInput;
}
interface IsDuplicateSlug {
  slug: string;
  category_id?: string;
}

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async isDuplicateSlug({ slug, category_id }: IsDuplicateSlug) {
    return await this.prisma.category.count({
      where: {
        slug,
        ...(category_id && { id: { not: category_id } }),
      },
    });
  }

  async doesExist(id: string) {
    return await this.prisma.category.findUnique({
      where: { id },
      include: { image: { select: this.prisma.getFileSelection() } },
    });
  }

  async create({ createCategoryDto, user_id, prisma = this.prisma }: ICreate) {
    return await prisma.category.create({
      data: {
        ...createCategoryDto,
        user: {
          connect: { id: user_id },
        },
      },
    });
  }

  async findAll({ page, page_size, filters, sort_by }: IFindAll) {
    const categrories = await this.prisma.category.findMany({
      skip: (page - 1) * page_size,
      take: page_size,
      where: {
        ...(filters && filters),
      },
      orderBy: (() => {
        switch (sort_by) {
          case 'created_asc':
            return [{ created_at: 'asc' }];
          case 'created_desc':
            return [{ created_at: 'desc' }];
          case 'name_asc':
            return [{ title: 'asc' }];
          case 'name_desc':
            return [{ title: 'desc' }];
          case 'recently_updated':
            return [{ updated_at: 'desc' }];
          default:
            return [{ created_at: 'desc' }];
        }
      })(),
      include: {
        image: { select: this.prisma.getFileSelection() },
      },
    });
    return categrories;
  }

  async count(params?: ICount) {
    const { filters } = params || {};
    return await this.prisma.category.count({
      where: {
        ...(filters && filters),
      },
    });
  }

  async update({
    category_id,
    updateCategoryDto,
    prisma = this.prisma,
  }: IUpdate) {
    return await prisma.category.update({
      where: {
        id: category_id,
      },
      data: updateCategoryDto,
    });
  }

  async delete({ category_id, prisma }: IDelete) {
    const PRISMA = prisma || this.prisma;
    return await PRISMA.category.delete({ where: { id: category_id } });
  }
}
