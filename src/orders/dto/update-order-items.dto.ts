import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsOptional,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class UpdateOrderItemDto {
  @ApiPropertyOptional({
    description: 'Order Item ID (UUID)',
    example: 'd8c47f9b-6481-42e8-9bc9-a9c68705c123',
  })
  @IsOptional()
  @IsUUID()
  orderItemId?: string;

  @ApiPropertyOptional({
    description: 'Order Item ID alias (UUID)',
    example: 'd8c47f9b-6481-42e8-9bc9-a9c68705c123',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({
    description: 'New item quantity (positive integer)',
    example: 3,
    minimum: 1,
  })
  @Type(() => Number)
  @IsInt({ message: 'Quantity must be an integer' })
  @Min(1, { message: 'Quantity must be at least 1' })
  quantity!: number;
}

export class UpdateOrderItemsDto {
  @ApiProperty({
    description: 'List of order item updates',
    type: [UpdateOrderItemDto],
  })
  @IsArray()
  @ArrayNotEmpty({ message: 'Items array must not be empty' })
  @ValidateNested({ each: true })
  @Type(() => UpdateOrderItemDto)
  items!: UpdateOrderItemDto[];
}

