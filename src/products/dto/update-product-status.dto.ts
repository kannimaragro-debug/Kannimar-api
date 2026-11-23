import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProductStatusDto {
  @ApiProperty({
    example: true,
    description: 'Target active status for the product',
  })
  @IsNotEmpty({ message: 'isActive is required' })
  @IsBoolean({ message: 'isActive must be a boolean' })
  isActive: boolean;

  @ApiPropertyOptional({
    example: 'Temporarily out of stock',
    description: 'Remark explaining why the product is being deactivated (required if isActive is false)',
  })
  @IsOptional()
  @IsString({ message: 'Remark must be a string' })
  @MaxLength(500, { message: 'Remark cannot exceed 500 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  remark?: string;
}

