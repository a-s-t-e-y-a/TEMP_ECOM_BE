import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  ICartItem,
  IAddCouponToCart,
  IAddProductToCart,
  ICalculation,
  ICreateCart,
  IFindAllItems,
  IFindCartItem,
  IProductIsInCart,
  IRemoveCouponFromCart,
  IRemoveProductFromCart,
  IPrescription,
} from './type';
import { Prescription } from '@prisma/client';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async findCart(user_id: string) {
    return await this.prisma.cart.findUnique({
      where: { user_id },
      include: { coupon: true },
    });
  }

  async productIsInCart({
    cart_id,
    product_color_id,
    lens_detail_id,
    lens_feature_id,
    power_type_id,
    prisma = this.prisma,
  }: IProductIsInCart) {
    return await prisma.cartItem.findFirst({
      where: {
        cart_id,
        product_color_id,
        lens_detail_id,
        lens_feature_id,
        power_type_id,
      },
    });
  }

  async createCart({ user_id, prisma = this.prisma }: ICreateCart) {
    return await prisma.cart.create({
      data: {
        user: { connect: { id: user_id } },
      },
      include: { coupon: true },
    });
  }

  async ensureCart({ user_id, prisma = this.prisma }: ICreateCart) {
    const cart = await this.findCart(user_id);
    if (!cart) {
      return await this.createCart({ user_id, prisma });
    }
    return cart;
  }

  async addCouponToCart({
    cart_id,
    coupon_id,
    prisma = this.prisma,
  }: IAddCouponToCart) {
    return await prisma.cart.update({
      where: { id: cart_id },
      data: {
        coupon: {
          connect: { id: coupon_id },
        },
      },
    });
  }

  async removeCouponFromCart({
    cart_id,
    prisma = this.prisma,
  }: IRemoveCouponFromCart) {
    return await prisma.cart.update({
      where: { id: cart_id },
      data: {
        coupon: {
          disconnect: true,
        },
      },
    });
  }

  async addProductToCart({
    addProductToCartDto,
    cart_id,
    prisma = this.prisma,
  }: IAddProductToCart) {
    const {
      product_color_id,
      lens_detail_id,
      lens_feature_id,
      power_type_id,
      prescription,
      frame_only,
      ...rest
    } = addProductToCartDto;
    
    // Prepare the data object with conditional lens connections
    const cartItemData: any = {
      cart: { connect: { id: cart_id } },
      product_color: { connect: { id: product_color_id } },
      frame_only,
      quantity: 1, // Default quantity
    };

    // Only connect lens-related entities if they are provided and not frame-only
    if (!frame_only && lens_detail_id) {
      cartItemData.lens_detail = { connect: { id: lens_detail_id } };
    }
    
    if (!frame_only && lens_feature_id) {
      cartItemData.lens_feature = { connect: { id: lens_feature_id } };
    }
    
    if (!frame_only && power_type_id) {
      cartItemData.power_type = { connect: { id: power_type_id } };
    }

    // Only include prescription if provided and not frame-only
    if (!frame_only && prescription) {
      cartItemData.prescription = JSON.stringify(prescription);
    }

    return await prisma.cartItem.create({
      data: cartItemData,
    });
  }

  async findAllItems({ cart_id }: IFindAllItems) {
    const data = await this.prisma.cartItem.findMany({
      where: { cart_id },
      include: {
        lens_detail: {
          select: {
            title: true,
            price: true,
            id: true,
            anti_reflection: true,
            blue_light_blocker: true,
            uv_protection: true,
            hydrophobic: true,
          },
        },
        lens_feature: {
          select: {
            id: true,
            title: true,
          },
        },
        power_type: {
          select: {
            id: true,
            title: true,
          },
        },
        product_color: {
          select: {
            id: true,
            stock_quantity: true,
            images: {
              select: this.prisma.getFileSelection(),
            },
            product: {
              select: {
                model_name: true,
                id: true,
                listing_price: true,
                price: true,
                discount_percent: true,
                slug: true,
                lens_height: true,
                lens_width: true,
                frame_width: true,
                gender: true,
                category: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                shape: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
                frame_material: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            },
            colors: {
              select: {
                name: true,
                color: true,
              },
            },
            model_number: true,
          },
        },
      },
    });

    const hydratedData = await Promise.all(
      data.map(async (d) => {
        let parsedPrescription: IPrescription | null = null;

        try {
          parsedPrescription = JSON.parse(
            d.prescription as string,
          ) as IPrescription;
        } catch (error) {
    
        }

        const prescriptionHydration =
          parsedPrescription?.type === 'photo' && parsedPrescription.image
            ? {
                image: await this.prisma.file.findUnique({
                  where: { id: parsedPrescription.image as string },
                  select: this.prisma.getFileSelection(),
                }),
              }
            : {};

        const result = {
          ...d,
          price: d.frame_only 
            ? (d.product_color.product.price || 0) * d.quantity
            : ((d.product_color.product.price || 0) + (d.lens_detail?.price || 0)) * d.quantity,
          product_color: {
            id: d.product_color.id,
            stock_quantity: d.product_color.stock_quantity, // Explicitly include stock_quantity
            images: d.product_color.images,
            product: d.product_color.product,
            colors: d.product_color.colors,
            model_number: d.product_color.model_number,
          },
          ...(parsedPrescription && {
            prescription: {
              ...parsedPrescription,
              ...prescriptionHydration,
            },
          }),
        };

        // Debug: Log the stock quantity and price calculation
        console.log(`🔍 Cart Service - Product: ${d.product_color.product.model_name}`);
        console.log(`   Stock: ${d.product_color.stock_quantity}`);
        console.log(`   Frame Price: ₹${d.product_color.product.price || 0}`);
        console.log(`   Lens Price: ₹${d.lens_detail?.price || 0}`);
        console.log(`   Frame Only: ${d.frame_only}`);
        console.log(`   Quantity: ${d.quantity}`);
        console.log(`   Total Price: ₹${result.price}`);

        return result;
      }),
    );

    return hydratedData;
  }

  calculateOrderValue(cartItems: ICartItem[]) {
    let total = 0;
    for (const item of cartItems) {
      if (item.frame_only) {
        total += (item.product_color.product.price || 0) * item.quantity;
      } else {
        total += ((item.product_color.product.price || 0) + (item.lens_detail?.price || 0)) * item.quantity;
      }
    }
    return total;
  }

  async findCartItem({ cart_item_id }: IFindCartItem) {
    const data = await this.prisma.cartItem.findUnique({
      where: { id: cart_item_id },
    });
    return data;
  }

  async removeProductFromCart({
    cart_item_id,
    prisma = this.prisma,
  }: IRemoveProductFromCart) {
    return await prisma.cartItem.delete({
      where: { id: cart_item_id },
    });
  }

  async resetCheckoutInitiated({
    cart_id,
    prisma = this.prisma,
  }: { cart_id: string; prisma?: any }) {
    return await prisma.cart.update({
      where: { id: cart_id },
      data: { checkout_initiated: false }
    });
  }

  async markCheckoutInitiated({
    cart_id,
    prisma = this.prisma,
  }: { cart_id: string; prisma?: any }) {
    return await prisma.cart.update({
      where: { id: cart_id },
      data: { checkout_initiated: true },
    });
  }

  async clearCartItems({
    cart_id,
    prisma = this.prisma,
  }: { cart_id: string; prisma?: any }) {
    return await prisma.cartItem.deleteMany({
      where: { cart_id },
    });
  }
}
