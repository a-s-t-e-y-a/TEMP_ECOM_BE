import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsMongoId,
  IsObject,
  ValidateNested,
  ValidateIf,
} from 'class-validator';
import { CreatePrescriptionDto } from 'src/prescription/dto/create.dto';

export class AddProductToCartDto {
  @IsMongoId()
  @ApiProperty({ description: 'Product color id.' })
  product_color_id: string;

  @ValidateIf((o) => !o.frame_only && o.lens_detail_id && o.lens_detail_id !== '')
  @IsMongoId()
  @ApiProperty({ description: 'Lens detail id.', required: false })
  lens_detail_id?: string;

  @ValidateIf((o) => !o.frame_only && o.lens_feature_id && o.lens_feature_id !== '')
  @IsMongoId()
  @ApiProperty({ description: 'Lens feature id.', required: false })
  lens_feature_id?: string;

  @ValidateIf((o) => !o.frame_only && o.power_type_id && o.power_type_id !== '')
  @IsMongoId()
  @ApiProperty({ description: 'Power type id.', required: false })
  power_type_id?: string;

  @IsBoolean()
  @ApiProperty({ description: 'Whether the product is frame only or not.' })
  frame_only: boolean;

  @IsBoolean()
  @ApiProperty({
    description: 'Whether to save this prescription for future usage.',
  })
  save_prescription: boolean;

  @ValidateIf((o) => !o.frame_only)
  @IsObject()
  @ValidateNested()
  @Type(() => CreatePrescriptionDto)
  @ApiProperty({ description: 'Prescription details.', required: false })
  prescription?: CreatePrescriptionDto;
}
