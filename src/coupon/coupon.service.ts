import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import {
  IWithTransactionClient,
  PrismaService,
} from '../prisma/prisma.service';
import { PaginateQueryDto } from '../prisma/dto/paginate.dto';
import { Prisma } from '@prisma/client';
import {
  IFindAll,
  IFindAllAvailableCoupon,
  IFindCouponByCode,
  IValidCoupon,
} from './types';

interface ICount {
  filters?: Prisma.CouponWhereInput;
}

interface IIsDuplicate extends IWithTransactionClient {
  coupon_id?: string;
  name: string;
}

@Injectable()
export class CouponService {
  constructor(private readonly prisma: PrismaService) {}

  async findCouponByCode({ coupon_code }: IFindCouponByCode) {
    return await this.prisma.coupon.findUnique({
      where: {
        name: coupon_code,
      },
    });
  }

  async create(user_id: string, createCouponDto: CreateCouponDto) {
    try {
      return await this.prisma.coupon.create({
        data: {
          ...createCouponDto,
          user: {
            connect: {
              id: user_id,
            },
          },
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Coupon with this name already exists');
      }

      throw new InternalServerErrorException(
        'Something went wrong while creating the coupon',
      );
    }
  }

  async findAll({ page, page_size, filters, sort_by }: IFindAll) {
    return await this.prisma.coupon.findMany({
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
            return [{ name: 'asc' }];
          case 'name_desc':
            return [{ name: 'desc' }];
          case 'recently_updated':
            return [{ updated_at: 'desc' }];
          default:
            return [{ created_at: 'desc' }];
        }
      })(),
    });
  }

  async getAvailableCoupons({
    page,
    page_size,
    filters,
  }: IFindAllAvailableCoupon) {
    const now = new Date();

    const allCoupons = await this.prisma.coupon.findMany({
      skip: (page - 1) * page_size,
      take: page_size,
      where: {
        AND: [
          {
            OR: [{ valid_from: { lte: now } }, { valid_from: null }],
          },
          {
            OR: [{ valid_till: { gte: now } }, { valid_till: null }],
          },
          {
            OR: [{ quantity: { gt: 0 } }, { quantity: null }],
          },
        ],
        ...(filters && filters),
      },
    });

    const total = await this.count({
      AND: [
        {
          OR: [{ valid_from: { lte: now } }, { valid_from: null }],
        },
        {
          OR: [{ valid_till: { gte: now } }, { valid_till: null }],
        },
        {
          OR: [{ quantity: { gt: 0 } }, { quantity: null }],
        },
      ],
      ...(filters && filters),
    });

    return { data: allCoupons, total };
  }

  async count(params?: ICount) {
    const { filters } = params || {};
    return await this.prisma.coupon.count({
      where: {
        ...(filters && filters),
      },
    });
  }

  async doesExist(coupon_id: string) {
    return await this.prisma.coupon.findUnique({
      where: { id: coupon_id },
    });
  }

  async isDuplicate({ coupon_id, name, prisma }: IIsDuplicate) {
    const PRISMA = prisma || this.prisma;
    return await PRISMA.coupon.findFirst({
      where: {
        name,
        ...(coupon_id && { id: { not: coupon_id } }),
      },
    });
  }

  async update(coupon_id: string, updateCouponDto: UpdateCouponDto) {
    try {
      return await this.prisma.coupon.update({
        where: { id: coupon_id },
        data: updateCouponDto,
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Coupon with this name already exists');
      }
      throw new InternalServerErrorException('Something went wrong.');
    }
  }

  async remove(coupon_id: string) {
    try {
      return await this.prisma.coupon.delete({
        where: { id: coupon_id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Something went wrong');
    }
  }

  async validCoupon({
    coupon_id,
    coupon_code,
    user_id,
    order_value,
    prisma = this.prisma,
  }: IValidCoupon) {
    const now = new Date();
    if (!coupon_id && !coupon_code) return null;
    const coupon = await prisma.coupon.findFirst({
      where: {
        ...(coupon_id && { id: coupon_id }),
        ...(coupon_code && {
          name: coupon_code?.toLowerCase(),
        }),
        valid_from: {
          lte: now,
        },
        OR: [{ valid_till: null }, { valid_till: { gte: now } }],
        quantity: { gt: 0 },
        minimum_order: { lte: order_value },
      },
    });

    if (user_id) {
      // check if coupon redemption has a record for this coupon and user...
      const usedCoupon = await this.prisma.couponRedemption.findFirst({
        where: {
          ...(coupon_id && { coupon_id: coupon_id }),
          ...(coupon_code && {
            coupon: {
              name: coupon_code?.toLowerCase(),
            },
          }),
          user_id,
        },
      });

      if (usedCoupon) {
        return null;
      }
    }

    return coupon;
  }
}
