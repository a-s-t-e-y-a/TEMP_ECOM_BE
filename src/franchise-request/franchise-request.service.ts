import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddressService } from '../address/address.service';
import { PincodeService } from '../address/pincode.service';
import { CreateFranchiseRequestDto } from './dto/create-franchise-request.dto';
import { GetFranchiseRequestDto } from './dto/get-franchise-request.dto';
import { Prisma } from '@prisma/client';
import { IFindAll } from './types';

@Injectable()
export class FranchiseRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly addressService: AddressService,
    private readonly pincodeService: PincodeService,
  ) {}

  async create(createDto: CreateFranchiseRequestDto) {
    // Check for duplicate email
    const exists = await this.prisma.franchiseRequest.findUnique({ where: { email: createDto.email } });
    if (exists) {
      throw new BadRequestException('A franchise request with this email already exists.');
    }
    // Lookup address info by pincode
    const pincodeData = this.pincodeService.getPincodeData(createDto.pincode);
    if (!pincodeData.length) {
      throw new BadRequestException('Invalid pincode.');
    }
    const { City: city, State: state, District: district } = pincodeData[0];
    // Create address with label 'other'
    const address = await this.prisma.address.create({
      data: {
        label: 'other',
        address: district,
        state,
        city,
        zip_code: createDto.pincode,
        country: 'India',
      },
    });
    // Create franchise request
    return await this.prisma.franchiseRequest.create({
      data: {
        name: createDto.name,
        email: createDto.email,
        phone_number: createDto.phone_number,
        address: { connect: { id: address.id } },
        owner: createDto.owner,
        other_owner: createDto.other_owner,
        nearby: createDto.nearby,
        other_near_by: createDto.other_near_by,
        message: createDto.message,
      },
      include: { address: true },
    });
  }

  async findAll({page, page_size, filters}: IFindAll) {
    const data = await this.prisma.franchiseRequest.findMany({
      where: filters,
      skip: (page - 1) * page_size,
      take: page_size,
      orderBy: [{ created_at: 'desc' }],
      include: { address: true },
    });
    return data;
  }

  async count(filters: Prisma.FranchiseRequestWhereInput) {
    return await this.prisma.franchiseRequest.count({ where: filters });
  }

  async remove(id: string) {
    // Remove franchise request and its address
    const request = await this.prisma.franchiseRequest.findUnique({ where: { id }, include: { address: true } });
    if (!request) throw new BadRequestException('Franchise request not found');
    if (request.address) {
      await this.prisma.address.delete({ where: { id: request.address.id } });
    }
    await this.prisma.franchiseRequest.delete({ where: { id } });
    return { success: true };
  }
} 