import { IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import { UserTypes } from '@prisma/client';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @IsOptional()
  @IsEnum(UserTypes)
  @ApiProperty({ enum: UserTypes, required: false })
  type?: UserTypes;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false })
  agree_t_and_c?: boolean;
} 