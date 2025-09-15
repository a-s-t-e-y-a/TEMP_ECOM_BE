import { Controller, Post, Body, Get, Param, Delete } from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { ITenant, Tenant } from 'src/auth/decorators/tenant.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiResponse } from 'src/prisma/prisma.service';

@Controller('wishlist')
@ApiTags('Wishlist Management')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Post()
  @Roles('customer', 'admin')
  @ApiOperation({
    description: "Used to add a product in user's wishlist.",
  })
  async create(
    @Body() dto: CreateWishlistDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    await this.wishlistService.create(dto, tenant.id);
    return {
      message: 'Product added to wishlist successfully.',
      success: true,
    };
  }

  @Get()
  @Roles('customer', 'admin')
  @ApiOperation({
    description: 'Used to fetch all wishlisted items of a user.',
  })
  async findAll(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    const data = await this.wishlistService.findAll(tenant.id);
    return {
      message: 'Wishlist items fetched successfully.',
      success: true,
      data,
    };
  }

  @Delete()
  @Roles('customer', 'admin')
  @ApiOperation({
    description: "Used to clear all items from user's wishlist.",
  })
  async clearAll(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    await this.wishlistService.clearAll(tenant.id);
    return {
      message: 'All items removed from wishlist successfully.',
      success: true,
    };
  }

  @Delete(':id')
  @Roles('customer', 'admin')
  @ApiOperation({
    description: "Used to remove a product from user's wishlist.",
  })
  async remove(
    @Param('id') id: string,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    await this.wishlistService.remove(id, tenant.id);
    return {
      message: 'Product removed from wishlist successfully.',
      success: true,
    };
  }
}
