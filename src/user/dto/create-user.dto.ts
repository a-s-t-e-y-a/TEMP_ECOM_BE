import { IsEmail, IsNotEmpty, IsOptional, IsString, IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserTypes } from '@prisma/client';

export class CreateUserDto {
  @IsEmail()
  @ApiProperty()
  email: string;

  @IsString()
  @ApiProperty()
  name: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
  phone_number?: string;

  @IsOptional()
  @IsEnum(UserTypes)
  @ApiProperty({ enum: UserTypes, required: false })
  type?: UserTypes = UserTypes.customer;

  @IsBoolean()
  @ApiProperty()
  agree_t_and_c: boolean;

  @IsString()
  @ApiProperty({ description: 'Password for the user' })
  password: string;
} 