import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { ApiResponse, PrismaService } from 'src/prisma/prisma.service';
import { FileService } from 'src/file/file.service';
import { BucketService } from 'src/bucket/bucket.service';
import { AddProductToCartDto } from './dto/add-product.dto';
import { ITenant, Tenant } from 'src/auth/decorators/tenant.decorator';
import { PrescriptionService } from 'src/prescription/prescription.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequiredIdDto } from 'src/prisma/dto/common.dto';
import { CouponService } from 'src/coupon/coupon.service';
import { CouponDto } from './dto/add-coupon.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UpdateQuantityDto } from './dto/update.dto';

@Controller('cart')
@ApiTags('Cart Management')
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly prisma: PrismaService,
    private readonly fileService: FileService,
    private readonly bucketService: BucketService,
    private readonly prescriptionService: PrescriptionService,
    private readonly couponService: CouponService,
  ) {}

  @Post()
  @Roles('customer', 'admin')
  async addItemInCart(
    @Body() addProductToCartDto: AddProductToCartDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    const cart = await this.cartService.ensureCart({ user_id: tenant.id });
    const { save_prescription, prescription, frame_only, ...rest } = addProductToCartDto;
    
    // Check stock availability before adding to cart
    const productColor = await this.prisma.productColor.findUnique({
      where: { id: addProductToCartDto.product_color_id },
      select: { 
        stock_quantity: true,
        product: {
          select: { model_name: true }
        }
      }
    });
    
    if (!productColor) {
      return {
        success: false,
        message: 'Product not found',
      };
    }
    
    if (productColor.stock_quantity <= 0) {
      return {
        success: false,
        message: 'Product is out of stock',
        data: {
          outOfStockItems: [`Frame: ${productColor.product.model_name} (Available: 0, Requested: 1)`],
        },
      };
    }
    
    await this.prisma.$transaction(async (prisma) => {
      await this.cartService.addProductToCart({
        cart_id: cart.id,
        addProductToCartDto: { ...rest, frame_only, prescription },
        prisma,
      });
      
      // Handle prescription image if provided and not frame-only
      if (!frame_only && prescription && !save_prescription && prescription.image) {
        await this.fileService.update({
          file_id: prescription.image,
          data: {
            is_temp: false,
          },
          prisma,
        });
      }
    });

    // Save prescription if requested and not frame-only
    if (save_prescription && prescription && !frame_only) {
      const { image, ...restPrescription } = prescription;
      await this.prisma.$transaction(async (prisma) => {
        const savedPrescription = await this.prescriptionService.createPrescription({
          user_id: tenant.id,
          createPrescriptionDto: restPrescription,
          prisma,
        });
        if (image) {
          await this.fileService.update({
            file_id: image,
            data: {
              is_temp: false,
              prescription: {
                connect: { id: savedPrescription.id },
              },
            },
            prisma,
          });
        }
      });
    }

    return { success: true, message: 'Item added to cart successfully.' };
  }

  @Post('/coupon')
  @Roles('customer', 'admin')
  async addCouponToCart(
    @Tenant() tenant: ITenant,
    @Body() dto: CouponDto,
  ): Promise<ApiResponse> {
    const coupon = await this.couponService.findCouponByCode({
      coupon_code: dto.coupon_code,
    });
    if (!coupon) {
      throw new BadRequestException('Invalid coupon code');
    }

    const cart = await this.cartService.ensureCart({ user_id: tenant.id });

    await this.cartService.addCouponToCart({
      cart_id: cart.id,
      coupon_id: coupon.id,
    });

    return { success: true, message: 'Coupon added to cart successfully.' };
  }

  @Delete('/coupon')
  @Roles('customer', 'admin')
  @ApiOperation({ description: 'Use to remove any coupon attached in cart' })
  async removeCouponFromCart(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    const cart = await this.cartService.ensureCart({ user_id: tenant.id });

    if (!cart.coupon_id) {
      throw new BadRequestException('Cart does not have a coupon');
    }

    await this.cartService.removeCouponFromCart({
      cart_id: cart.id,
    });

    return { success: true, message: 'Coupon removed from cart successfully.' };
  }

  @Get()
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Use to get all items in cart.',
  })
  async getCartItems(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    const cart = await this.cartService.ensureCart({ user_id: tenant.id });

    const cartItems = await this.cartService.findAllItems({
      cart_id: cart.id,
    });

    // apply promo code if any...
    const coupon = await this.couponService.validCoupon({
      user_id: tenant.id,
      coupon_id: cart.coupon_id,
      order_value: cartItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ),
    });

    // remove from cart if not valid
    if (!coupon) {
      await this.cartService.removeCouponFromCart({
        cart_id: cart.id,
      });
    }

    return {
      success: true,
      data: {
        cart_items: cartItems,
        checkout_initiated: cart.checkout_initiated,
        coupon: coupon || null,
      },
    };
  }

  @Delete(':id')
  @Roles('customer', 'admin')
  @ApiOperation({
    description:
      'Use to remove an item from cart. Expects cart_item_id in params.',
  })
  async removeItemFromCart(
    @Param() params: RequiredIdDto,
  ): Promise<ApiResponse> {
    const exists = await this.cartService.findCartItem({
      cart_item_id: params.id,
    });
    if (!exists) {
      throw new NotFoundException('Cart item not found.');
    }
    const parsedPrescription = JSON.parse(exists.prescription as string);
    let image = null;
    if (parsedPrescription?.type == 'photo') {
      image = await this.fileService.getFileById(parsedPrescription.image);
    }

    const removed = await this.prisma.$transaction(
      async (prisma) => {
        const removedItem = await this.cartService.removeProductFromCart({
          cart_item_id: params.id,
          prisma,
        });
        if (image && image.user_id == undefined) {
          await this.bucketService.remove(image.key);
        }
        return removedItem;
      },
      {
        maxWait: 40000,
        timeout: 60000,
      },
    );

    return {
      success: true,
      data: removed,
      message: 'Item removed from cart successfully.',
    };
  }

  @Patch('item/:id/quantity')
  @Roles('customer', 'admin')
  @ApiOperation({
    description:
      'Use to update the quantity of an item in cart. Expects cart_item_id in params.',
  })
  async updateQuantity(
    @Param() params: RequiredIdDto,
    @Body() body: UpdateQuantityDto,
  ): Promise<ApiResponse> {
    const updated = await this.prisma.cartItem.update({
      where: { id: params.id },
      data: body,
    });

    return {
      success: true,
      data: updated,
      message: 'Updated quantity.',
    };
  }

  @Post('reset-checkout')
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Reset checkout_initiated flag to allow adding new items to cart.',
  })
  async resetCheckout(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    const cart = await this.cartService.ensureCart({ user_id: tenant.id });
    
    await this.cartService.resetCheckoutInitiated({
      cart_id: cart.id,
    });

    return {
      success: true,
      message: 'Checkout reset successfully. You can now add items to cart.',
    };
  }
}
