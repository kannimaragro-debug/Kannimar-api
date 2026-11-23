import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class ProductImageResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id!: string;

  @ApiProperty({ example: '9bb29c81-8e0b-4db4-bb14-222a0ce12345' })
  productId!: string;

  @ApiProperty({ example: 'kannimar/products/oil_12345' })
  cloudinaryPublicId!: string;

  @ApiProperty({ example: 'https://res.cloudinary.com/cloud/image/upload/v1/kannimar/products/oil_12345.jpg' })
  imageUrl!: string;

  @ApiProperty({ example: 0 })
  sortOrder!: number;

  @ApiProperty({ example: true })
  isPrimary!: boolean;

  @ApiProperty({ example: '2026-11-03T10:00:00.000Z' })
  createdAt!: Date;
}

export class UpdateProductImageDto {
  @ApiPropertyOptional({
    description: 'Set as primary image for product (unsets existing primary)',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isPrimary?: boolean;

  @ApiPropertyOptional({
    description: 'Display sort order (lower appears first)',
    example: 1,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  sortOrder?: number;
}

export interface MulterFile {
  fieldname?: string;
  originalname?: string;
  encoding?: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

