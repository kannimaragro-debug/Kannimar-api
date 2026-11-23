import { ApiProperty } from '@nestjs/swagger';

export class DashboardMetricsResponseDto {
  @ApiProperty({ example: 120, description: 'Total customer orders, including cancelled' })
  totalOrders: number;

  @ApiProperty({ example: 45250.0, description: 'Total amount received from successful payments' })
  totalAmountReceived: number;

  @ApiProperty({ example: 35, description: 'Orders created in the current month (Asia/Kolkata boundary)' })
  thisMonthOrderCount: number;

  @ApiProperty({ example: 14200.0, description: 'Payments received in the current month (Asia/Kolkata boundary)' })
  thisMonthAmountReceived: number;

  @ApiProperty({ example: 85, description: 'Total registered customers' })
  totalCustomers: number;

  @ApiProperty({ example: 18, description: 'Total products (both active and inactive)' })
  totalProducts: number;
}

export class LatestOrderResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'ORD-20261102-001' })
  orderNumber: string;

  @ApiProperty({ example: 'Aadhya Kannan' })
  customerName: string;

  @ApiProperty({ example: '9876543210' })
  customerMobile: string;

  @ApiProperty({ example: 1250.0 })
  totalAmount: number;

  @ApiProperty({ example: 'CONFIRMED' })
  status: string;

  @ApiProperty({ example: '2026-11-02T12:00:00.000Z' })
  createdAt: Date;
}

