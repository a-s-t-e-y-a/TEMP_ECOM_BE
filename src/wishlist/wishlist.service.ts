import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { IProductColor } from './types';
import { Product } from '@prisma/client';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createDto: CreateWishlistDto, user_id: string) {
    return this.prisma.wishlist.create({
      data: {
        product_id: createDto.product_id,
        user_id: user_id,
      },
    });
  }

  async findAll(user_id: string) {
    return this.prisma.wishlist.findMany({
      where: { user_id: user_id },
      include: { 
        product: {
          include: {
            product_colors: {
              include: {
                images: true,
                colors: true
              }
            }
          }
        } 
      },
    });
  }

  async findOne(id: string, user_id: string) {
    const item = await this.prisma.wishlist.findFirst({
      where: { id, user_id: user_id },
      include: { 
        product: {
          include: {
            product_colors: {
              include: {
                images: true,
                colors: true
              }
            }
          }
        } 
      },
    });
    if (!item) throw new NotFoundException('Wishlist item not found');
    return item;
  }

  async remove(id: string, user_id: string) {
    const existing = await this.findOne(id, user_id);
    return this.prisma.wishlist.delete({ where: { id: existing.id } });
  }

  async clearAll(user_id: string) {
    return this.prisma.wishlist.deleteMany({
      where: { user_id: user_id },
    });
  }

  async flagProductColors(product_colors: IProductColor[], user_id: string) {
    if (!user_id)
      return product_colors.map((p) => ({ ...p, is_wishlisted: false }));

    const wishlistItems = await this.prisma.wishlist.findMany({
      where: { user_id },
      select: { product_id: true },
    });

    const wishlistSet = new Set(wishlistItems.map((wp) => wp.product_id));

    return product_colors.map((product_color) => ({
      ...product_color,
      is_wishlisted: wishlistSet.has(product_color.product.id),
    }));
  }
  async flagProducts(products: Product[], user_id: string) {
    if (!user_id) return products.map((p) => ({ ...p, is_wishlisted: false }));

    const wishlistItems = await this.prisma.wishlist.findMany({
      where: { user_id },
      select: { product_id: true },
    });

    const wishlistSet = new Set(wishlistItems.map((wp) => wp.product_id));

    return products.map((product) => ({
      ...product,
      is_wishlisted: wishlistSet.has(product.id),
    }));
  }
}
