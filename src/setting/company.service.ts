import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { COMPANY_CONFIG, getCompanyGSTState, getCompanyGSTStateCode } from '../config/company.config';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get company settings
   */
  async getCompanySettings() {
    // For now, return the static config
    // In the future, this could be stored in database
    return {
      success: true,
      data: COMPANY_CONFIG
    };
  }

  /**
   * Update company settings
   */
  async updateCompanySettings(settings: any) {
    // For now, just return success
    // In the future, this could update database
    return {
      success: true,
      message: 'Company settings updated successfully',
      data: settings
    };
  }

  /**
   * Get company GST information
   */
  async getGSTInfo() {
    return {
      success: true,
      data: {
        gstNumber: COMPANY_CONFIG.gstNumber,
        gstRegisteredState: getCompanyGSTState(),
        gstRegisteredStateCode: getCompanyGSTStateCode(),
        address: COMPANY_CONFIG.address
      }
    };
  }

  /**
   * Check if customer state matches company GST registered state
   */
  async isIntraStateTransaction(customerState: string): Promise<boolean> {
    const companyState = getCompanyGSTState();
    return customerState.toLowerCase().trim() === companyState.toLowerCase().trim();
  }
} 