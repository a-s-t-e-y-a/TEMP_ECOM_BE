import { Injectable } from '@nestjs/common';
import {
  IWithTransactionClient,
  PrismaService,
} from 'src/prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { hashString } from 'lib/utils';
interface IUpdateUser extends IWithTransactionClient {
  user_id: string;
  updateUserDto: Omit<UpdateUserDto, 'avatar'>;
}
@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async findUserById(id: string) {
    return await this.prisma.user.findUnique({
      where: { id },
      include: {
        avatar: { select: this.prisma.getFileSelection() },
        credentials: true,
      },
    });
  }

  async updateUser({ updateUserDto, user_id }: IUpdateUser) {
    return await this.prisma.user.update({
      where: { id: user_id },
      data: updateUserDto,
    });
  }

  async updatePassword(user_id: string, newPassword: string) {
    return await this.prisma.credential.update({
      where: { user_id },
      data: {
        password: await hashString(newPassword),
      },
    });
  }
}
