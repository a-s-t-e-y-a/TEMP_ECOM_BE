import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaginateQueryDto } from '../prisma/dto/paginate.dto';
import { Prisma, UserTypes } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
interface IFindAll extends PaginateQueryDto {
  filters?: Prisma.UserWhereInput;
  sort_by?: string;
}
interface ICount {
  filters?: Prisma.UserWhereInput;
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  isBlocked(user: any) {
    return !!user.deleted_at;
  }

  async findById(id: string) {
    return await this.prisma.user.findUnique({
      where: { id: id, deleted_at: null },
      include: { avatar: { select: this.prisma.getFileSelection() } },
    });
  }

  async findAll({ page, page_size, filters, sort_by }: IFindAll) {
    const skip = (page - 1) * page_size;
    const take = page_size;

    return await this.prisma.user.findMany({
      where: filters,
      orderBy: (() => {
        switch (sort_by) {
          case 'created_asc':
            return [{ created_at: 'asc' }];
          case 'created_desc':
            return [{ created_at: 'desc' }];
          case 'name_asc':
            return [{ name: 'asc' }];
          case 'name_desc':
            return [{ name: 'desc' }];
          case 'recently_updated':
            return [{ updated_at: 'desc' }];
          default:
            return [{ created_at: 'desc' }];
        }
      })(),
      skip,
      take,
      include: {
        avatar: { select: this.prisma.getFileSelection() },
      },
    });
  }

  async count({ filters }: ICount) {
    let whereClause: Prisma.UserWhereInput = filters;

    return await this.prisma.user.count({ where: whereClause });
  }

  async create(dto: CreateUserDto) {
    // Hash password if needed, here just store as is for demo
    const { password, ...userData } = dto;
    const user = await this.prisma.user.create({
      data: {
        ...userData,
        credentials: {
          create: { password },
        },
      },
      include: { credentials: true },
    });
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    // Do not allow password update here
    const { password, ...userData } = dto as any;
    return await this.prisma.user.update({
      where: { id },
      data: userData,
    });
  }

  async delete(id: string) {
    // Soft delete (block)
    return await this.prisma.user.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async blockUser(id: string) {
    return await this.prisma.user.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  async unblockUser(id: string) {
    return await this.prisma.user.update({
      where: { id },
      data: { deleted_at: null },
    });
  }
}
