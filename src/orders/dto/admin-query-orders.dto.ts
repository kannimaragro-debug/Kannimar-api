import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export enum OrderStatusFilter {
  INITIATED = 'INITIATED',
  CONFIRMED = 'CONFIRMED',
  READY_TRANSIT = 'READY_TRANSIT',
  SHIPPED = 'SHIPPED',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentStatusFilter {
  UNPAID = 'UNPAID',
  PARTIALLY_PAID = 'PARTIALLY_PAID',
  PAID = 'PAID',
}

export class AdminQueryOrdersDto {
  @ApiPropertyOptional({
    description: 'Page number (minimum 1, default 1)',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page (default 10, maximum 10)',
    default: 10,
    maximum: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Search string matching order number, customer name, or customer mobile',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by order status',
    enum: OrderStatusFilter,
  })
  @IsOptional()
  @IsEnum(OrderStatusFilter)
  status?: OrderStatusFilter;

  @ApiPropertyOptional({
    description: 'Filter by payment status',
    enum: PaymentStatusFilter,
  })
  @IsOptional()
  @IsEnum(PaymentStatusFilter)
  paymentStatus?: PaymentStatusFilter;

  @ApiPropertyOptional({
    description: 'Filter orders created on or after this ISO date',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Filter orders created on or before this ISO date',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

