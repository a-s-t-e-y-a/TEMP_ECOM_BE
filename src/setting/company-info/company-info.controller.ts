import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CompanyInfoService } from './company-info.service';
import { CreateCompanyInfoDto } from './dto/create-company-info.dto';
import { UpdateCompanyInfoDto } from './dto/update-company-info.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { ITenant, Tenant } from 'src/auth/decorators/tenant.decorator';
import { FileService } from 'src/file/file.service';
import { BucketService } from 'src/bucket/bucket.service';
import { ApiResponse, ApiResponse as PrismaApiResponse, PrismaService } from 'src/prisma/prisma.service';

@ApiTags('Company Information')
@Controller('company-info')
export class CompanyInfoController {
  constructor(
    private readonly companyInfoService: CompanyInfoService,
    private readonly fileService: FileService,
    private readonly bucketService: BucketService,
    private readonly prisma: PrismaService,
  ) { }

  @Post()
  @Roles('admin')
  @ApiOperation({ description: 'Create company information' })
  async create(@Body() createCompanyInfoDto: CreateCompanyInfoDto, @Tenant() tenant: any): Promise<PrismaApiResponse> {
    const { signature, signature_base64, ...rest } = createCompanyInfoDto;

    const data = await this.prisma.$transaction(async (prisma) => {
      const companyInfo = await this.companyInfoService.create(rest, tenant.id, prisma);

      if (signature) {
        await this.fileService.update({
          file_id: signature,
          data: {
            is_temp: false,
            company_info: {
              connect: {
                id: companyInfo.id,
              },
            },
          },
          prisma,
        });
      }

      return companyInfo;
    });

    return { success: true, data, message: 'Created successfully.' };
  }

  @Get()
  @Roles('admin')
  @ApiOperation({ description: 'Get all company information records' })
  async findAll(): Promise<ApiResponse> {
    const data = await this.companyInfoService.findAll();
    if (data.length < 1) {
      return { success: false, data: null }
    }
    return { success: true, data: data[0] }
  }

  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ description: 'Update company information' })
  async update(
    @Param('id') id: string,
    @Body() updateCompanyInfoDto: UpdateCompanyInfoDto,
    @Tenant() tenant: ITenant,
  ): Promise<PrismaApiResponse> {
    const exists = await this.companyInfoService.findOne(id);
    if (!exists) {
      throw new Error('Company info does not exist.');
    }

    await this.prisma.$transaction(async (prisma) => {
      const { signature, signature_base64, ...rest } = updateCompanyInfoDto;

      // Handle signature update
      if (exists.signature && signature) {
        await this.bucketService.remove(exists.signature.key);
        await this.fileService.removeFileById({
          file_id: exists.signature.id,
          prisma,
        });
      }

      const updatedCompanyInfo = await this.companyInfoService.update(id, rest, tenant.id, prisma);

      if (signature) {
        await this.fileService.update({
          file_id: signature,
          data: {
            is_temp: false,
            company_info: {
              connect: { id: updatedCompanyInfo.id },
            },
          },
          prisma,
        });
      }
    });

    return { success: true, message: 'Updated successfully.' };
  }
} 