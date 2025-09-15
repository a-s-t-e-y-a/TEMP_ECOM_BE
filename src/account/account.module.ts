import { Module } from '@nestjs/common';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { FileService } from 'src/file/file.service';
import { BucketService } from 'src/bucket/bucket.service';
import { AuthService } from 'src/auth/auth.service';
import { TokenService } from 'src/token/token.service';

@Module({
  controllers: [AccountController],
  providers: [AccountService, PrismaService, FileService, BucketService],
})
export class AccountModule {}
