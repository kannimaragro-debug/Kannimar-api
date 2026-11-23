import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class QueryProductsDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'Page number (minimum 1)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    maximum: 10,
    description: 'Items per page (maximum 10)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(10, { message: 'Maximum limit is 10' })
  limit?: number = 10;

  @ApiPropertyOptional({
    example: 'Coconut',
    description: 'Search string matching product name or product code',
  })
  @IsOptional()
  @IsString({ message: 'Search query must be a string' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  @ApiPropertyOptional({
    example: 'all',
    default: 'all',
    enum: ['active', 'inactive', 'all'],
    description: 'Filter by active, inactive, or all products',
  })
  @IsOptional()
  @IsString({ message: 'Status must be a string' })
  @IsIn(['active', 'inactive', 'all'], {
    message: "Status must be 'active', 'inactive', or 'all'",
  })
  status?: 'active' | 'inactive' | 'all' = 'all';
}

