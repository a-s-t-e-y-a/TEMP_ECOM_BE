import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCompanyInfoDto } from './dto/create-company-info.dto';
import { UpdateCompanyInfoDto } from './dto/update-company-info.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class CompanyInfoService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCompanyInfoDto: CreateCompanyInfoDto, updated_by_id: string, prisma?: Prisma.TransactionClient) {
    const client = prisma || this.prisma;
    const { signature, signature_base64, ...data } = createCompanyInfoDto;
    return await client.companyInfo.create({
      data: {
        ...data,
        updated_by: {
          connect: { id: updated_by_id },
        },
      },
      include: {
        signature: true,
      },
    });
  }

  async findAll() {
    return await this.prisma.companyInfo.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        signature: true,
        updated_by: true,
      },
    });
  }

  async findOne(id: string) {
    const companyInfo = await this.prisma.companyInfo.findUnique({
      where: { id },
      include: {
        signature: true,
      },
    });

    if (!companyInfo) {
      throw new NotFoundException('Company info not found');
    }

    return companyInfo;
  }

  async findLatest() {
    return await this.prisma.companyInfo.findFirst({
      orderBy: { created_at: 'desc' },
      include: {
        signature: true,
      },
    });
  }

  async update(id: string, updateCompanyInfoDto: UpdateCompanyInfoDto, updated_by_id: string, prisma?: Prisma.TransactionClient) {
    await this.findOne(id);

    const client = prisma || this.prisma;
    const { signature, signature_base64, ...data } = updateCompanyInfoDto;
    return await client.companyInfo.update({
      where: { id },
      data: {
        ...data,
        updated_by: {
          connect: { id: updated_by_id },
        },
      },
      include: {
        signature: true,
      },
    });
  }

  async remove(id: string, prisma?: Prisma.TransactionClient) {
    await this.findOne(id);

    const client = prisma || this.prisma;
    return await client.companyInfo.delete({
      where: { id },
    });
  }
} 