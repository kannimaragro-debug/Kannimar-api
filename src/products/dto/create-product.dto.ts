import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({
    example: 'Organic Coconut Oil',
    description: 'Name of the product',
  })
  @IsNotEmpty({ message: 'Product name is required' })
  @IsString({ message: 'Product name must be a string' })
  @MinLength(1, { message: 'Product name cannot be empty' })
  @MaxLength(200, { message: 'Product name cannot exceed 200 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  productName: string;

  @ApiProperty({
    example: 'OIL-COC-500',
    description: 'Unique product SKU or code',
  })
  @IsNotEmpty({ message: 'Product code is required' })
  @IsString({ message: 'Product code must be a string' })
  @MinLength(1, { message: 'Product code cannot be empty' })
  @MaxLength(50, { message: 'Product code cannot exceed 50 characters' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  productCode: string;

  @ApiPropertyOptional({
    example: 'Pure cold-pressed virgin coconut oil 500ml',
    description: 'Product description',
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(2000, { message: 'Description cannot exceed 2000 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  description?: string;

  @ApiProperty({
    example: 249.5,
    description: 'Unit price in INR (non-negative decimal)',
  })
  @IsNotEmpty({ message: 'Unit price is required' })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Unit price must be a valid number with at most 2 decimal places' },
  )
  @Min(0, { message: 'Unit price must be non-negative' })
  unitPrice: number;

  @ApiPropertyOptional({
    example: 'GST_INCLUDED',
    enum: ['GST_INCLUDED', 'GST_EXCLUDED'],
    default: 'GST_INCLUDED',
    description: 'Whether unit price includes or excludes GST',
  })
  @IsOptional()
  @IsIn(['GST_INCLUDED', 'GST_EXCLUDED'], {
    message: 'GST mode must be GST_INCLUDED or GST_EXCLUDED',
  })
  gstMode?: 'GST_INCLUDED' | 'GST_EXCLUDED';

  @ApiPropertyOptional({
    example: 5,
    default: 5,
    description: 'GST tax rate percentage (e.g. 0, 5, 12, 18, 28)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'GST percentage must be a valid number' },
  )
  @Min(0, { message: 'GST percentage must be non-negative' })
  @Max(100, { message: 'GST percentage cannot exceed 100' })
  gstPercentage?: number;

  @ApiPropertyOptional({
    example: '1515',
    description: 'Harmonized System of Nomenclature (HSN) code',
  })
  @IsOptional()
  @IsString({ message: 'HSN code must be a string' })
  @MaxLength(20, { message: 'HSN code cannot exceed 20 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  hsnCode?: string;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'Whether the product is immediately active (max 20 active)',
  })
  @IsOptional()
  @IsBoolean({ message: 'isActive must be a boolean' })
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 'Draft product',
    description: 'Remark required if created as inactive',
  })
  @IsOptional()
  @IsString({ message: 'Remark must be a string' })
  @MaxLength(500, { message: 'Remark cannot exceed 500 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  remark?: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/...',
    description: 'Optional initial image URL (until Cloudinary integration)',
  })
  @IsOptional()
  @IsString({ message: 'Image must be a string URL' })
  image?: string;
}

