import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Injectable } from '@nestjs/common';
import { PincodeService } from '../pincode.service';

// Global instance to be set by the module
let globalPincodeService: PincodeService | null = null;

export function setGlobalPincodeService(service: PincodeService) {
  globalPincodeService = service;
}

@ValidatorConstraint({ name: 'IsValidPincode', async: true })
@Injectable()
export class IsValidPincodeConstraint implements ValidatorConstraintInterface {
  async validate(pincode: string) {
    if (!pincode || typeof pincode !== 'string') {
      return false;
    }
    if (!globalPincodeService) {
      return true; // Skip validation if service is not available
    }
    return globalPincodeService.isValidPincode(pincode);
  }

  defaultMessage(args: ValidationArguments) {
    const pincode = args.value;
    
    if (pincode && globalPincodeService) {
      try {
        // Try to find similar pincodes for suggestions
        const similarPincodes = this.findSimilarPincodes(pincode);
        if (similarPincodes.length > 0) {
          return `Invalid pincode ${pincode}. Did you mean: ${similarPincodes.join(', ')}?`;
        }
      } catch (error) {
        // Fallback if pincodeService is not available
      }
    }

    return `Invalid pincode ${pincode}. Please provide a valid Indian pincode.`;
  }

  private findSimilarPincodes(pincode: string): string[] {
    if (!globalPincodeService) return [];
    
    const suggestions: string[] = [];
    
    // Check if it's a common mistake (e.g., 121301 instead of 201301 for Noida)
    if (pincode.startsWith('121')) {
      const correctedPincode = '2' + pincode.substring(1);
      if (globalPincodeService.isValidPincode(correctedPincode)) {
        suggestions.push(correctedPincode);
      }
    }
    
    // Check if it's a common mistake (e.g., 201301 instead of 121301)
    if (pincode.startsWith('201')) {
      const correctedPincode = '1' + pincode.substring(1);
      if (globalPincodeService.isValidPincode(correctedPincode)) {
        suggestions.push(correctedPincode);
      }
    }
    
    return suggestions;
  }
}

export function IsValidPincode(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsValidPincodeConstraint,
    });
  };
}

@ValidatorConstraint({ name: 'IsCityValidForPincode', async: true })
@Injectable()
export class IsCityValidForPincodeConstraint
  implements ValidatorConstraintInterface
{
  async validate(city: string, args: ValidationArguments) {
    if (!city || typeof city !== 'string') {
      return false;
    }

    const object = args.object as any;
    const pincode = object.zip_code;

    if (!pincode) {
      return true; // Let the pincode validator handle this
    }

    if (!globalPincodeService) {
      return true; // Skip validation if service is not available
    }

    return globalPincodeService.isValidCityForPincode(pincode, city);
  }

  defaultMessage(args: ValidationArguments) {
    const object = args.object as any;
    const pincode = object.zip_code || object.pincode;
    const selectedCity = args.value;
    
    if (pincode && globalPincodeService) {
      try {
        const validCities = globalPincodeService.getCitiesForPincode(pincode);
        if (validCities.length > 0) {
          return `City "${selectedCity}" does not match pincode ${pincode}. Valid cities for this pincode: ${validCities.join(', ')}`;
        }
      } catch (error) {
        // Fallback if pincodeService is not available
      }
    }

    return `City "${selectedCity}" does not match the provided pincode ${pincode}.`;
  }
}

export function IsCityValidForPincode(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsCityValidForPincodeConstraint,
    });
  };
}

@ValidatorConstraint({ name: 'IsStateValidForPincode', async: true })
@Injectable()
export class IsStateValidForPincodeConstraint
  implements ValidatorConstraintInterface
{
  async validate(state: string, args: ValidationArguments) {
    if (!state || typeof state !== 'string') {
      return false;
    }

    const object = args.object as any;
    const pincode = object.zip_code;

    if (!pincode) {
      return true; // Let the pincode validator handle this
    }

    if (!globalPincodeService) {
      return true; // Skip validation if service is not available
    }

    return globalPincodeService.isValidStateForPincode(pincode, state);
  }

  defaultMessage(args: ValidationArguments) {
    const object = args.object as any;
    const pincode = object.zip_code || object.pincode;
    
    if (pincode && globalPincodeService) {
      try {
        const validStates = globalPincodeService.getStatesForPincode(pincode);
        if (validStates.length > 0) {
          return `State does not match the pincode. Valid states for pincode ${pincode}: ${validStates.join(', ')}`;
        }
      } catch (error) {
        // Fallback if pincodeService is not available
      }
    }

    return 'State does not match the provided pincode.';
  }
}

export function IsStateValidForPincode(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsStateValidForPincodeConstraint,
    });
  };
}

@ValidatorConstraint({ name: 'IsAddressValidForPincode', async: true })
@Injectable()
export class IsAddressValidForPincodeConstraint
  implements ValidatorConstraintInterface
{
  async validate(value: any, args: ValidationArguments) {
    const object = args.object as any;
    const pincode = object.zip_code || object.pincode;
    const city = object.city;
    const state = object.state;

    if (!pincode || !city || !state) {
      return true; // Let individual validators handle missing fields
    }

    if (!globalPincodeService) {
      return true; // Skip validation if service is not available
    }

    return globalPincodeService.isValidCityStateForPincode(pincode, city, state);
  }

  defaultMessage() {
    return 'The combination of pincode, city, and state is invalid.';
  }
}

export function IsAddressValidForPincode(
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsAddressValidForPincodeConstraint,
    });
  };
}
