export interface CompanyConfig {
  name: string;
  gstNumber: string;
  gstRegisteredState: string;
  gstRegisteredStateCode: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  contact: {
    phone: string;
    email: string;
  };
}

export const COMPANY_CONFIG: CompanyConfig = {
  name: "Akku Ka Chasma",
  gstNumber: "09BXXPA6300E1ZJ", // Example GST number for UP
  gstRegisteredState: "Uttar Pradesh",
  gstRegisteredStateCode: "09",
  address: {
    street: "123 Main Street",
    city: "Noida",
    state: "Uttar Pradesh",
    pincode: "201301",
    country: "India"
  },
  contact: {
    phone: "+91-9876543210",
    email: "info@akkukachasma.com"
  }
};

/**
 * Get company GST registered state
 */
export const getCompanyGSTState = (): string => {
  return COMPANY_CONFIG.gstRegisteredState;
};

/**
 * Get company GST registered state code
 */
export const getCompanyGSTStateCode = (): string => {
  return COMPANY_CONFIG.gstRegisteredStateCode;
};

/**
 * Check if customer state matches company GST registered state
 * @param customerState Customer's state
 * @returns true if intra-state, false if inter-state
 */
export const isIntraStateTransaction = (customerState: string): boolean => {
  if (!customerState) return false;
  
  const companyState = getCompanyGSTState();
  return customerState.toLowerCase().trim() === companyState.toLowerCase().trim();
};

/**
 * Get GST breakdown based on transaction type
 * @param gstInclusiveAmount Total amount including GST
 * @param gstRate GST rate percentage
 * @param isIntraState Whether transaction is intra-state
 * @returns Object with CGST, SGST, IGST breakdown
 */
export const calculateGSTBreakdown = (
  gstInclusiveAmount: number,
  gstRate: number,
  isIntraState: boolean
) => {
  // Reverse calculate: Taxable Value = GST Inclusive Amount / (1 + GST Rate/100)
  const taxableValue = Number((gstInclusiveAmount / (1 + gstRate / 100)).toFixed(2));
  const totalGSTAmount = Number((gstInclusiveAmount - taxableValue).toFixed(2));

  if (isIntraState) {
    // Intra-state: Split into CGST and SGST (50% each)
    const halfGST = Number((totalGSTAmount / 2).toFixed(2));
    return {
      cgst: halfGST,
      sgst: halfGST,
      igst: 0,
      totalTax: totalGSTAmount,
      taxableValue,
    };
  } else {
    // Inter-state: Apply as IGST
    return {
      cgst: 0,
      sgst: 0,
      igst: totalGSTAmount,
      totalTax: totalGSTAmount,
      taxableValue,
    };
  }
}; 