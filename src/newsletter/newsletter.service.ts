import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNewsletterDto } from './dto/create-newsletter.dto';
import { GetNewsletterDto } from './dto/get-newsletter.dto';
import { Prisma } from '@prisma/client';

interface ICreate {
  createNewsletterDto: CreateNewsletterDto;
  prisma?: PrismaService;
}

interface IFindAll {
  page: number;
  page_size: number;
  filters?: Prisma.NewsletterWhereInput;
  sort_by?: string;
}

interface ICount {
  filters?: Prisma.NewsletterWhereInput;
}

interface IDelete {
  newsletter_id: string;
  prisma?: PrismaService;
}

@Injectable()
export class NewsletterService {
  constructor(private readonly prisma: PrismaService) {}

  async doesExist(id: string) {
    return await this.prisma.newsletter.findUnique({
      where: { id },
    });
  }

  async create({ createNewsletterDto, prisma = this.prisma }: ICreate) {
    // Normalize the WhatsApp number for consistent storage
    const normalizedNumber = this.normalizeWhatsAppNumber(createNewsletterDto.whatsapp_number);
    
    try {
      // First check if the number already exists for better performance
      const existingNewsletter = await prisma.newsletter.findUnique({
        where: {
          whatsapp_number: normalizedNumber,
        },
        select: {
          id: true,
          whatsapp_number: true,
        },
      });

      if (existingNewsletter) {
        // Update the existing subscription
        const updatedNewsletter = await prisma.newsletter.update({
          where: {
            id: existingNewsletter.id,
          },
          data: {
            updated_at: new Date(),
          },
        });
        return updatedNewsletter;
      }

      // Create new subscription
      const newsletter = await prisma.newsletter.create({
        data: {
          whatsapp_number: normalizedNumber,
        },
      });

      return newsletter;
    } catch (error) {
      if (error.code === 'P2002') {
        // Unique constraint violation - number already exists
        throw new ConflictException(
          'A newsletter subscription already exists with this WhatsApp number.',
        );
      } else if (error.code === 'P2025') {
        // Record not found (shouldn't happen with our logic, but handle it)
        throw new BadRequestException(
          'Invalid newsletter subscription request.',
        );
      } else if (error.code === 'P2003') {
        // Foreign key constraint violation
        throw new BadRequestException(
          'Invalid newsletter subscription data.',
        );
      }
      
      // Log the error for debugging
      console.error('Newsletter creation error:', error);
      throw new BadRequestException(
        'Failed to create newsletter subscription. Please try again.',
      );
    }
  }

  async findAll({ page, page_size, filters, sort_by }: IFindAll) {
    const skip = (page - 1) * page_size;
    
    const newsletters = await this.prisma.newsletter.findMany({
      skip,
      take: page_size,
      where: {
        ...(filters && filters),
      },
      orderBy: this.getOrderBy(sort_by),
    });
    
    return newsletters;
  }

  async count(params?: ICount) {
    const { filters } = params || {};
    return await this.prisma.newsletter.count({
      where: {
        ...(filters && filters),
      },
    });
  }

  async delete({ newsletter_id, prisma }: IDelete) {
    const PRISMA = prisma || this.prisma;
    return await PRISMA.newsletter.delete({
      where: { id: newsletter_id },
    });
  }

  // Helper method to normalize WhatsApp numbers
  private normalizeWhatsAppNumber(number: string): string {
    // Remove all non-digit characters except +
    let cleaned = number.replace(/[^\d+]/g, '');
    
    // If it starts with 91 and has 10 digits after, add + prefix
    if (cleaned.startsWith('91') && cleaned.length === 12) {
      cleaned = '+' + cleaned;
    }
    // If it's just 10 digits, add +91 prefix
    else if (/^\d{10}$/.test(cleaned)) {
      cleaned = '+91' + cleaned;
    }
    // If it doesn't start with +, add it
    else if (!cleaned.startsWith('+')) {
      cleaned = '+' + cleaned;
    }
    
    return cleaned;
  }

  // Helper method to get order by clause with correct Prisma types
  private getOrderBy(sort_by?: string): Prisma.NewsletterOrderByWithRelationInput | Prisma.NewsletterOrderByWithRelationInput[] {
    switch (sort_by) {
      case 'created_asc':
        return { created_at: 'asc' };
      case 'created_desc':
        return { created_at: 'desc' };
      case 'whatsapp_number_asc':
        return { whatsapp_number: 'asc' };
      case 'whatsapp_number_desc':
        return { whatsapp_number: 'desc' };
      case 'recently_updated':
        return { updated_at: 'desc' };
      default:
        return { created_at: 'desc' };
    }
  }
} 