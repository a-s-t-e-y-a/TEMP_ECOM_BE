import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ICreatePrescription } from './types';
import { Prisma } from '@prisma/client';

@Injectable()
export class PrescriptionService {
  constructor(private readonly prisma: PrismaService) {}

  async createPrescription({
    createPrescriptionDto,
    user_id,
    prisma = this.prisma,
  }: ICreatePrescription) {
    const { image, ...prescriptionData } = createPrescriptionDto;
    
    const prescription = await prisma.prescription.create({
      data: { 
        ...prescriptionData, 
        user: { connect: { id: user_id } },
        ...(image && { image: { connect: { id: image } } }),
      },
      include: {
        image: true,
      },
    });
    return prescription;
  }

  async findUserPrescriptions({
    user_id,
    page = 1,
    page_size = 10,
    type,
  }: {
    user_id: string;
    page?: number;
    page_size?: number;
    type?: string;
  }) {
    const where: Prisma.PrescriptionWhereInput = {
      user_id,
      ...(type && { type: type as any }),
    };

    const [prescriptions, total] = await Promise.all([
      this.prisma.prescription.findMany({
        where,
        include: {
          image: true,
        },
        orderBy: {
          created_at: 'desc',
        },
        skip: (page - 1) * page_size,
        take: page_size,
      }),
      this.prisma.prescription.count({ where }),
    ]);

    return {
      data: prescriptions,
      total,
    };
  }

  async findOne(id: string, user_id: string) {
    const prescription = await this.prisma.prescription.findFirst({
      where: {
        id,
        user_id,
      },
      include: {
        image: true,
      },
    });

    if (!prescription) {
      throw new NotFoundException('Prescription not found');
    }

    return prescription;
  }

  async remove(id: string, user_id: string) {
    const prescription = await this.prisma.prescription.findFirst({
      where: {
        id,
        user_id,
      },
    });

    if (!prescription) {
      throw new NotFoundException('Prescription not found');
    }

    await this.prisma.prescription.delete({
      where: { id },
    });

    return { success: true };
  }
}
