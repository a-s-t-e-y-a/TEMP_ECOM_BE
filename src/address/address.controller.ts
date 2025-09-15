import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { AddressService } from './address.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiResponse } from 'src/prisma/prisma.service';
import { ITenant, Tenant } from 'src/auth/decorators/tenant.decorator';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { RequiredIdDto } from 'src/prisma/dto/common.dto';
import { PincodeService } from './pincode.service';

@ApiTags('Address Management')
@Controller('addresses')
export class AddressController {
  constructor(
    private readonly addressService: AddressService,
    private readonly pincodeService: PincodeService,
  ) {}

  @Post()
  @ApiOperation({ description: 'Create a new address for logged in user' })
  async createAddress(
    @Body() createAddressDto: CreateAddressDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    const addresses = await this.addressService.findAll(tenant.id);
    if (addresses.length === 5) {
      throw new BadRequestException(
        'Maximum address limit reached. You can only have maximum 5 addresses',
      );
    }

    if (createAddressDto.label !== 'other') {
      const address = await this.addressService.findOneByLabel({
        label: createAddressDto.label,
        user_id: tenant.id,
      });
      if (address)
        throw new BadRequestException(
          `You have already added ${createAddressDto.label} address`,
        );
    }

    const created = await this.addressService.create({
      user_id: tenant.id,
      createAddressDto,
    });
    return {
      success: true,
      data: created,
      message: 'Address created successfully',
    };
  }

  @Get()
  @ApiOperation({ description: 'Fetch all addresses of logged in user' })
  async getAllAddresses(@Tenant() tenant: ITenant): Promise<ApiResponse> {
    const addresses = await this.addressService.findAll(tenant.id);
    return {
      success: true,
      data: addresses,
      message: 'Addresses retrieved successfully',
    };
  }

  @Put(':id')
  @ApiOperation({ description: 'Use to update an address by its id' })
  async updateAddress(
    @Param() params: RequiredIdDto,
    @Body() updateAddressDto: UpdateAddressDto,
    @Tenant() tenant: ITenant,
  ): Promise<ApiResponse> {
    if (updateAddressDto.label && updateAddressDto.label !== 'other') {
      const duplicate = await this.addressService.findOneByLabel({
        user_id: tenant.id,
        label: updateAddressDto.label,
        address_id: params.id,
      });
      if (duplicate) {
        throw new BadRequestException(
          `You have already added ${updateAddressDto.label} address`,
        );
      }
    }

    const updated = await this.addressService.update({
      address_id: params.id,
      updateAddressDto,
    });

    return {
      success: true,
      data: updated,
      message: 'Address updated successfully',
    };
  }

  @Delete(':id')
  @ApiOperation({ description: 'Use to delete an address by its id' })
  async deleteAddress(@Param() params: RequiredIdDto): Promise<ApiResponse> {
    const deleted = await this.addressService.remove({ address_id: params.id });
    return {
      success: true,
      data: deleted,
      message: 'Address deleted successfully',
    };
  }

  @Get('validate-pincode/:pincode')
  @ApiOperation({
    description: 'Validate pincode and get suggestions for city/state',
  })
  async validatePincode(
    @Param('pincode') pincode: string,
  ): Promise<ApiResponse> {
    const isValid = this.pincodeService.isValidPincode(pincode);

    if (!isValid) {
      return {
        success: false,
        data: null,
        message: 'Invalid pincode',
      };
    }

    const cities = this.pincodeService.getCitiesForPincode(pincode);
    const states = this.pincodeService.getStatesForPincode(pincode);
    const districts = this.pincodeService.getDistrictsForPincode(pincode);

    return {
      success: true,
      data: {
        pincode,
        isValid: true,
        suggestions: {
          cities,
          states,
          districts,
        },
      },
      message: 'Pincode validated successfully',
    };
  }
}
