import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum ValidOrderStatus {
  INITIATED = 'INITIATED',
  CONFIRMED = 'CONFIRMED',
  READY_TRANSIT = 'READY_TRANSIT',
  SHIPPED = 'SHIPPED',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

export class UpdateOrderStatusDto {
  @ApiProperty({
    description: 'Target order status',
    enum: ValidOrderStatus,
    example: 'CONFIRMED',
  })
  @IsEnum(ValidOrderStatus, {
    message:
      'Status must be one of: INITIATED, CONFIRMED, READY_TRANSIT, SHIPPED, CLOSED, CANCELLED',
  })
  @IsNotEmpty()
  status!: ValidOrderStatus;

  @ApiPropertyOptional({
    description: 'Status change remark (Mandatory when status is CANCELLED)',
    example: 'Customer requested cancellation before shipment',
  })
  @IsOptional()
  @IsString()
  remark?: string;
}

