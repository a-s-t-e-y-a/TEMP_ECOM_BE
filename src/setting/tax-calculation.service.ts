import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { PincodeService } from 'src/address/pincode.service';
import { isIntraStateTransaction, calculateGSTBreakdown } from '../config/company.config';

export interface TaxBreakdown {
  cgst?: number;
  sgst?: number;
  igst?: number;
  other_tax?: number;
  total_tax: number;
}

export interface ItemTaxCalculation {
  item_id: string;
  category_id?: string;
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  tax_breakdown: TaxBreakdown;
  final_price: number;
}

export interface OrderTaxCalculation {
  items: ItemTaxCalculation[];
  subtotal: number;
  total_discount: number;
  total_tax: number;
  delivery_charge: number;
  final_total: number;
  tax_details: {
    cgst_total: number;
    sgst_total: number;
    igst_total: number;
    other_tax_total: number;
  };
}

@Injectable()
export class TaxCalculationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pincodeService: PincodeService,
  ) {}

  /**
   * Check if delivery address is in the same state as company GST registration
   */
  private isDeliveryInSameState(pincode: string): boolean {
    try {
      const pincodeData = this.pincodeService.getPincodeData(pincode);
      const customerState = pincodeData[0]?.State || '';
      return isIntraStateTransaction(customerState);
    } catch (error) {
      console.error('Error checking state delivery:', error);
      return false; // Default to inter-state (IGST)
    }
  }

  /**
   * Get applicable taxes for a category
   */
  private async getApplicableTaxes(category_id?: string): Promise<any[]> {
    try {
      if (category_id) {
        // Get category-specific taxes
        return await this.prisma.invoiceTax.findMany({
          where: {
            category_ids: {
              has: category_id
            }
          }
        });
      } else {
        // Get general taxes (no specific category)
        return await this.prisma.invoiceTax.findMany({
          where: {
            category_ids: {
              isEmpty: true
            }
          }
        });
      }
    } catch (error) {
      console.error('Error fetching applicable taxes:', error);
      return [];
    }
  }

  /**
   * Calculate GST breakdown from GST-inclusive amount (reverse calculation)
   * This is the new method for GST-inclusive pricing
   */
  private calculateGSTBreakdownFromInclusive(
    gst_inclusive_amount: number,
    gst_percentage: number,
    isIntraState: boolean
  ): TaxBreakdown {
    // Use the centralized GST breakdown calculation
    const breakdown = calculateGSTBreakdown(gst_inclusive_amount, gst_percentage, isIntraState);
    
    return {
      cgst: breakdown.cgst,
      sgst: breakdown.sgst,
      igst: breakdown.igst,
      total_tax: breakdown.totalTax
    };
  }

  /**
   * Calculate GST breakdown (CGST, SGST, IGST) - Legacy method for GST-exclusive pricing
   * @deprecated Use calculateGSTBreakdownFromInclusive for GST-inclusive pricing
   */
  private calculateGSTBreakdown(
    taxable_amount: number,
    gst_percentage: number,
    isIntraState: boolean
  ): TaxBreakdown {
    const total_gst_amount = Number((taxable_amount * (gst_percentage / 100)).toFixed(2));
    
    if (isIntraState) {
      // Intra-state: Split into CGST and SGST (50% each)
      const half_gst = Number((total_gst_amount / 2).toFixed(2));
      return {
        cgst: half_gst,
        sgst: half_gst,
        total_tax: total_gst_amount
      };
    } else {
      // Inter-state: Apply as IGST
      return {
        igst: total_gst_amount,
        total_tax: total_gst_amount
      };
    }
  }

  /**
   * Calculate tax for a single item with GST-inclusive pricing
   */
  private async calculateItemTaxInclusive(
    item: any,
    discount_percentage: number,
    isIntraState: boolean
  ): Promise<ItemTaxCalculation> {
    // All prices are now GST-inclusive
    const framePrice = item.product_color.product.price || 0; // Already includes GST
    const lensPrice = item.lens_detail?.price || 0; // Already includes GST
    const subtotal = framePrice + lensPrice; // GST-inclusive subtotal
    
    // Apply discount on GST-inclusive amount
    const discount_amount = Number((subtotal * (discount_percentage / 100)).toFixed(2));
    const discounted_subtotal = subtotal - discount_amount; // GST-inclusive amount after discount

    // Get applicable taxes
    const applicableTaxes = await this.getApplicableTaxes(item.product_color.product.category_id);
    
    let taxBreakdown: TaxBreakdown = {
      total_tax: 0
    };

    // Apply each tax (reverse calculation from GST-inclusive amount)
    for (const tax of applicableTaxes) {
      if (tax.type === 'GST') {
        const gstBreakdown = this.calculateGSTBreakdownFromInclusive(discounted_subtotal, tax.percentage, isIntraState);
        taxBreakdown = {
          ...taxBreakdown,
          cgst: (taxBreakdown.cgst || 0) + (gstBreakdown.cgst || 0),
          sgst: (taxBreakdown.sgst || 0) + (gstBreakdown.sgst || 0),
          igst: (taxBreakdown.igst || 0) + (gstBreakdown.igst || 0),
          total_tax: taxBreakdown.total_tax + gstBreakdown.total_tax
        };
      } else {
        // Other tax types (VAT, OTHER) - these are still calculated on taxable value
        const taxable_value = Number((discounted_subtotal / (1 + (18 / 100))).toFixed(2)); // Assuming 18% GST for other taxes
        const otherTaxAmount = Number((taxable_value * (tax.percentage / 100)).toFixed(2));
        taxBreakdown.other_tax = (taxBreakdown.other_tax || 0) + otherTaxAmount;
        taxBreakdown.total_tax += otherTaxAmount;
      }
    }

    // Final price is the GST-inclusive amount (no need to add tax again)
    const final_price = discounted_subtotal;

    return {
      item_id: item.id,
      category_id: item.product_color.product.category_id,
      subtotal,
      discount_amount,
      taxable_amount: discounted_subtotal, // This is the GST-inclusive amount after discount
      tax_breakdown: taxBreakdown,
      final_price
    };
  }

  /**
   * Calculate tax for a single item - Legacy method for GST-exclusive pricing
   * @deprecated Use calculateItemTaxInclusive for GST-inclusive pricing
   */
  private async calculateItemTax(
    item: any,
    discount_percentage: number,
    isIntraState: boolean
  ): Promise<ItemTaxCalculation> {
    const subtotal = item.product_color.product.price + (item.lens_detail?.price || 0);
    const discount_amount = Number((subtotal * (discount_percentage / 100)).toFixed(2));
    const taxable_amount = subtotal - discount_amount;

    // Get applicable taxes
    const applicableTaxes = await this.getApplicableTaxes(item.product_color.product.category_id);
    
    let taxBreakdown: TaxBreakdown = {
      total_tax: 0
    };

    // Apply each tax
    for (const tax of applicableTaxes) {
      if (tax.type === 'GST') {
        const gstBreakdown = this.calculateGSTBreakdown(taxable_amount, tax.percentage, isIntraState);
        taxBreakdown = {
          ...taxBreakdown,
          cgst: (taxBreakdown.cgst || 0) + (gstBreakdown.cgst || 0),
          sgst: (taxBreakdown.sgst || 0) + (gstBreakdown.sgst || 0),
          igst: (taxBreakdown.igst || 0) + (gstBreakdown.igst || 0),
          total_tax: taxBreakdown.total_tax + gstBreakdown.total_tax
        };
      } else {
        // Other tax types (VAT, OTHER)
        const otherTaxAmount = Number((taxable_amount * (tax.percentage / 100)).toFixed(2));
        taxBreakdown.other_tax = (taxBreakdown.other_tax || 0) + otherTaxAmount;
        taxBreakdown.total_tax += otherTaxAmount;
      }
    }

    const final_price = taxable_amount + taxBreakdown.total_tax;

    return {
      item_id: item.id,
      category_id: item.product_color.product.category_id,
      subtotal,
      discount_amount,
      taxable_amount,
      tax_breakdown: taxBreakdown,
      final_price
    };
  }

  /**
   * Calculate delivery charge based on payment mode
   */
  private calculateDeliveryCharge(payment_mode: string): number {
    return payment_mode === 'cod' ? 70 : 0;
  }

  /**
   * Calculate total tax for an order with GST-inclusive pricing
   */
  async calculateOrderTaxInclusive(
    items: any[],
    coupon: any,
    delivery_pincode: string,
    payment_mode: string
  ): Promise<OrderTaxCalculation> {
    const isIntraState = this.isDeliveryInSameState(delivery_pincode);
    
    // Calculate discount percentage from coupon
    let discount_percentage = 0;
    let fixed_discount = 0;
    
    if (coupon) {
      if (coupon.discount_type === 'PERCENTAGE') {
        discount_percentage = coupon.discount_value;
      } else {
        fixed_discount = coupon.discount_value;
      }
    }

    // Calculate item-wise taxes using GST-inclusive method
    const itemCalculations: ItemTaxCalculation[] = [];
    let total_subtotal = 0;
    let total_discount = 0;

    for (const item of items) {
      const itemCalculation = await this.calculateItemTaxInclusive(item, discount_percentage, isIntraState);
      
      // Apply fixed discount if applicable
      if (fixed_discount > 0) {
        const itemShare = Number((fixed_discount / items.length).toFixed(2));
        itemCalculation.discount_amount += itemShare;
        itemCalculation.taxable_amount -= itemShare;
        itemCalculation.final_price -= itemShare;
        total_discount += itemShare;
      } else {
        total_discount += itemCalculation.discount_amount;
      }

      total_subtotal += itemCalculation.subtotal;
      itemCalculations.push(itemCalculation);
    }

    // Calculate delivery charge
    const delivery_charge = this.calculateDeliveryCharge(payment_mode);

    // Sum up all taxes
    const taxDetails = {
      cgst_total: 0,
      sgst_total: 0,
      igst_total: 0,
      other_tax_total: 0
    };

    let total_tax = 0;

    for (const item of itemCalculations) {
      taxDetails.cgst_total += item.tax_breakdown.cgst || 0;
      taxDetails.sgst_total += item.tax_breakdown.sgst || 0;
      taxDetails.igst_total += item.tax_breakdown.igst || 0;
      taxDetails.other_tax_total += item.tax_breakdown.other_tax || 0;
      total_tax += item.tax_breakdown.total_tax;
    }

    // Final total is the GST-inclusive amount + delivery charge
    const final_total = total_subtotal - total_discount + delivery_charge;

    return {
      items: itemCalculations,
      subtotal: total_subtotal,
      total_discount,
      total_tax,
      delivery_charge,
      final_total,
      tax_details: taxDetails
    };
  }

  /**
   * Calculate total tax for an order - Legacy method for GST-exclusive pricing
   * @deprecated Use calculateOrderTaxInclusive for GST-inclusive pricing
   */
  async calculateOrderTax(
    items: any[],
    coupon: any,
    delivery_pincode: string,
    payment_mode: string
  ): Promise<OrderTaxCalculation> {
    const isIntraState = this.isDeliveryInSameState(delivery_pincode);
    
    // Calculate discount percentage from coupon
    let discount_percentage = 0;
    let fixed_discount = 0;
    
    if (coupon) {
      if (coupon.discount_type === 'PERCENTAGE') {
        discount_percentage = coupon.discount_value;
      } else {
        fixed_discount = coupon.discount_value;
      }
    }

    // Calculate item-wise taxes
    const itemCalculations: ItemTaxCalculation[] = [];
    let total_subtotal = 0;
    let total_discount = 0;

    for (const item of items) {
      const itemCalculation = await this.calculateItemTax(item, discount_percentage, isIntraState);
      
      // Apply fixed discount if applicable
      if (fixed_discount > 0) {
        const itemShare = Number((fixed_discount / items.length).toFixed(2));
        itemCalculation.discount_amount += itemShare;
        itemCalculation.taxable_amount -= itemShare;
        itemCalculation.final_price -= itemShare;
        total_discount += itemShare;
      } else {
        total_discount += itemCalculation.discount_amount;
      }

      total_subtotal += itemCalculation.subtotal;
      itemCalculations.push(itemCalculation);
    }

    // Calculate delivery charge
    const delivery_charge = this.calculateDeliveryCharge(payment_mode);

    // Sum up all taxes
    const taxDetails = {
      cgst_total: 0,
      sgst_total: 0,
      igst_total: 0,
      other_tax_total: 0
    };

    let total_tax = 0;

    for (const item of itemCalculations) {
      taxDetails.cgst_total += item.tax_breakdown.cgst || 0;
      taxDetails.sgst_total += item.tax_breakdown.sgst || 0;
      taxDetails.igst_total += item.tax_breakdown.igst || 0;
      taxDetails.other_tax_total += item.tax_breakdown.other_tax || 0;
      total_tax += item.tax_breakdown.total_tax;
    }

    const final_total = total_subtotal - total_discount + total_tax + delivery_charge;

    return {
      items: itemCalculations,
      subtotal: total_subtotal,
      total_discount,
      total_tax,
      delivery_charge,
      final_total,
      tax_details: taxDetails
    };
  }

  /**
   * Calculate tax for cart items with GST-inclusive pricing
   */
  async calculateCartTaxInclusive(
    cartItems: any[],
    coupon: any,
    delivery_pincode: string,
    payment_mode: string = 'online'
  ): Promise<OrderTaxCalculation> {
    return await this.calculateOrderTaxInclusive(cartItems, coupon, delivery_pincode, payment_mode);
  }

  /**
   * Calculate tax for cart items - Legacy method for GST-exclusive pricing
   * @deprecated Use calculateCartTaxInclusive for GST-inclusive pricing
   */
  async calculateCartTax(
    cartItems: any[],
    coupon: any,
    delivery_pincode: string,
    payment_mode: string = 'online'
  ): Promise<OrderTaxCalculation> {
    return await this.calculateOrderTax(cartItems, coupon, delivery_pincode, payment_mode);
  }
} 