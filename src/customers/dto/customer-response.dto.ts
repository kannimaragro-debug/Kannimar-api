import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CustomerSummaryDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'CUST-A1B2C3D4' })
  userCode: string;

  @ApiProperty({ example: 'Aadhya Kannan' })
  fullName: string;

  @ApiProperty({ example: '9876543210' })
  mobile: string;

  @ApiProperty({ example: 'customer@kannimar.com' })
  email: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;
}

export class CustomerAddressDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'Aadhya Kannan' })
  recipientName: string;

  @ApiProperty({ example: '9876543210' })
  mobile: string;

  @ApiProperty({ example: '123 Market Street' })
  line1: string;

  @ApiPropertyOptional({ example: 'Near Main Temple' })
  line2: string | null;

  @ApiProperty({ example: 'Coimbatore' })
  city: string;

  @ApiProperty({ example: 'Tamil Nadu' })
  state: string;

  @ApiProperty({ example: '641001' })
  postalCode: string;

  @ApiProperty({ example: 'India' })
  country: string;

  @ApiProperty({ example: true })
  isDefault: boolean;
}

export class CustomerDetailDto extends CustomerSummaryDto {
  @ApiProperty({ example: 'CUSTOMER' })
  role: 'CUSTOMER';

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  updatedAt: Date;

  @ApiProperty({ type: [CustomerAddressDto] })
  addresses: CustomerAddressDto[];
}

export class CustomerListResponseDto {
  @ApiProperty({ example: 42 })
  totalRecords: number;

  @ApiProperty({ example: 5 })
  totalPages: number;

  @ApiProperty({ example: 1 })
  currentPage: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ type: [CustomerSummaryDto] })
  customers: CustomerSummaryDto[];
}

export class CustomerOrderSummaryDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'ORD-20261102-A1B2' })
  orderNumber: string;

  @ApiProperty({ example: 'INITIATED' })
  status: string;

  @ApiProperty({ example: 1250.0 })
  totalAmount: number;

  @ApiProperty({ example: 'INR' })
  currency: string;

  @ApiProperty({ example: 3 })
  itemsCount: number;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;
}

export class CustomerOrdersResponseDto {
  @ApiProperty({ example: 12 })
  totalRecords: number;

  @ApiProperty({ example: 2 })
  totalPages: number;

  @ApiProperty({ example: 1 })
  currentPage: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ type: [CustomerOrderSummaryDto] })
  orders: CustomerOrderSummaryDto[];
}

