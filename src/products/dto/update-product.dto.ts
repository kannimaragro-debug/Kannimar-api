import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateProductDto {
  @ApiPropertyOptional({
    example: 'Organic Coconut Oil 500ml',
    description: 'Updated product name',
  })
  @IsOptional()
  @IsString({ message: 'Product name must be a string' })
  @MinLength(1, { message: 'Product name cannot be empty' })
  @MaxLength(200, { message: 'Product name cannot exceed 200 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  productName?: string;

  @ApiPropertyOptional({
    example: 'OIL-COC-500-V2',
    description: 'Updated product SKU / code',
  })
  @IsOptional()
  @IsString({ message: 'Product code must be a string' })
  @MinLength(1, { message: 'Product code cannot be empty' })
  @MaxLength(50, { message: 'Product code cannot exceed 50 characters' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  productCode?: string;

  @ApiPropertyOptional({
    example: 'Updated product description',
    description: 'Updated description',
  })
  @IsOptional()
  @IsString({ message: 'Description must be a string' })
  @MaxLength(2000, { message: 'Description cannot exceed 2000 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  description?: string;

  @ApiPropertyOptional({
    example: 259.0,
    description: 'Updated unit price in INR',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Unit price must be a valid number with at most 2 decimal places' },
  )
  @Min(0, { message: 'Unit price must be non-negative' })
  unitPrice?: number;

  @ApiPropertyOptional({
    example: 'GST_INCLUDED',
    enum: ['GST_INCLUDED', 'GST_EXCLUDED'],
    description: 'Updated GST mode',
  })
  @IsOptional()
  @IsIn(['GST_INCLUDED', 'GST_EXCLUDED'], {
    message: 'GST mode must be GST_INCLUDED or GST_EXCLUDED',
  })
  gstMode?: 'GST_INCLUDED' | 'GST_EXCLUDED';

  @ApiPropertyOptional({
    example: 5,
    description: 'Updated GST percentage rate',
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
    description: 'Updated HSN code',
  })
  @IsOptional()
  @IsString({ message: 'HSN code must be a string' })
  @MaxLength(20, { message: 'HSN code cannot exceed 20 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  hsnCode?: string;
}

