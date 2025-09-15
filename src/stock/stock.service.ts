import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ICartItem } from '../cart/type';

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Update stock quantities after an order is placed
   * @param cartItems - Array of cart items from the order
   * @param prisma - Prisma transaction client
   */
  async updateStockAfterOrder(
    cartItems: ICartItem[],
    prisma: any = this.prisma,
  ): Promise<void> {
    for (const item of cartItems) {
      // Update frame stock (ProductColor stock)
      await this.updateFrameStock(item, prisma);

      // Note: Lens stock management can be added later when the schema is updated
      // For now, we only manage frame stock
    }
  }

  /**
   * Update frame stock quantity
   * @param item - Cart item containing frame information
   * @param prisma - Prisma transaction client
   */
  private async updateFrameStock(
    item: ICartItem,
    prisma: any = this.prisma,
  ): Promise<void> {
    const currentStock = item.product_color.stock_quantity || 0;
    const newStock = Math.max(0, currentStock - item.quantity);

    await prisma.productColor.update({
      where: { id: item.product_color_id },
      data: { stock_quantity: newStock },
    });
  }

  /**
   * Check if items are in stock before allowing order
   * @param cartItems - Array of cart items to check
   * @returns Object with stock status and any out-of-stock items
   */
  async checkStockAvailability(cartItems: ICartItem[]): Promise<{
    inStock: boolean;
    outOfStockItems: string[];
    lowStockItems: string[];
  }> {
    const outOfStockItems: string[] = [];
    const lowStockItems: string[] = [];

    for (const item of cartItems) {
      // Check frame stock
      const frameStock = item.product_color.stock_quantity || 0;
      const requestedQuantity = item.quantity || 1;
      
      console.log(`🔍 Stock Check - ${item.product_color.product.model_name}:`);
      console.log(`   Available: ${frameStock}, Requested: ${requestedQuantity}`);
      
      if (frameStock < requestedQuantity) {
        if (frameStock <= 0) {
          outOfStockItems.push(
            `${item.product_color.product.model_name} (Out of Stock - Available: ${frameStock}, Requested: ${requestedQuantity})`,
          );
          console.log(`   ❌ Out of Stock`);
        } else {
          lowStockItems.push(
            `${item.product_color.product.model_name} (Low Stock - Available: ${frameStock}, Requested: ${requestedQuantity})`,
          );
          console.log(`   ⚠️ Low Stock`);
        }
      } else {
        console.log(`   ✅ In Stock`);
      }

      // Note: Lens stock checking can be added later when the schema is updated
    }

    const result = {
      inStock: outOfStockItems.length === 0,
      outOfStockItems,
      lowStockItems,
    };

    console.log(`📊 Stock Check Result:`, result);
    return result;
  }

  /**
   * Get current stock levels for a product color
   * @param productColorId - Product color ID
   * @returns Current stock quantity
   */
  async getFrameStock(productColorId: string): Promise<number> {
    const productColor = await this.prisma.productColor.findUnique({
      where: { id: productColorId },
      select: { stock_quantity: true },
    });

    return productColor?.stock_quantity || 0;
  }

  /**
   * Update stock quantity for a product color (for admin use)
   * @param productColorId - Product color ID
   * @param quantity - New stock quantity
   */
  async updateFrameStockQuantity(
    productColorId: string,
    quantity: number,
  ): Promise<void> {
    await this.prisma.productColor.update({
      where: { id: productColorId },
      data: { stock_quantity: Math.max(0, quantity) },
    });
  }

  /**
   * Get low stock alerts (items with stock less than threshold)
   * @param threshold - Minimum stock threshold (default: 5)
   * @returns Array of low stock items
   */
  async getLowStockAlerts(threshold: number = 5): Promise<any[]> {
    const lowStockItems = await this.prisma.productColor.findMany({
      where: {
        stock_quantity: {
          lt: threshold,
        },
      },
      include: {
        product: {
          select: {
            model_name: true,
          },
        },
      },
    });

    return lowStockItems.map(item => ({
      productColorId: item.id,
      modelName: item.product.model_name,
      currentStock: item.stock_quantity,
      threshold,
    }));
  }
} 