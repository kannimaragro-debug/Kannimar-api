import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OrderItemSnapshotDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  productId: string | null;

  @ApiProperty({ example: 'OIL-COC-500' })
  productCodeSnapshot: string;

  @ApiProperty({ example: 'Organic Coconut Oil' })
  productNameSnapshot: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 250.0 })
  unitPrice: number;

  @ApiProperty({ example: 500.0 })
  lineTotal: number;

  @ApiPropertyOptional({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] })
  gstModeSnapshot?: string | null;

  @ApiPropertyOptional({ example: 5.0 })
  gstPercentageSnapshot?: number | null;

  @ApiPropertyOptional({ example: '1515' })
  hsnCodeSnapshot?: string | null;

  @ApiPropertyOptional({ example: 476.19 })
  taxableAmount?: number | null;

  @ApiPropertyOptional({ example: 23.81 })
  gstAmount?: number | null;
}

export class OrderStatusHistoryDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiPropertyOptional({ example: null })
  oldStatus: string | null;

  @ApiProperty({ example: 'INITIATED' })
  newStatus: string;

  @ApiPropertyOptional({ example: 'Order placed by customer' })
  remark: string | null;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  changedAt: Date;
}

export class OrderSummaryResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'ORD-20261102-A1B2' })
  orderNumber: string;

  @ApiProperty({ example: 'INITIATED' })
  status: string;

  @ApiProperty({ example: 'INR' })
  currency: string;

  @ApiProperty({ example: 1250.0 })
  subtotal: number;

  @ApiProperty({ example: 1250.0 })
  totalAmount: number;

  @ApiPropertyOptional({ example: 1190.48 })
  totalTaxableAmount?: number | null;

  @ApiPropertyOptional({ example: 59.52 })
  totalGstAmount?: number | null;

  @ApiProperty({ example: 'UNPAID', description: 'UNPAID, PARTIALLY_PAID, or PAID' })
  paymentStatus: string;

  @ApiProperty({ example: 2 })
  itemsCount: number;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;
}

export class OrderCustomerInfoDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'CUST-A1B2C3D4' })
  userCode: string;

  @ApiProperty({ example: 'Aadhya Kannan' })
  fullName: string;

  @ApiProperty({ example: 'customer@kannimar.com' })
  email: string;

  @ApiProperty({ example: '9876543210' })
  mobile: string;
}

export class OrderDetailsResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'ORD-20261102-A1B2' })
  orderNumber: string;

  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  userId: string;

  @ApiPropertyOptional({ type: OrderCustomerInfoDto })
  customer?: OrderCustomerInfoDto;

  @ApiProperty({ example: 'INITIATED' })
  status: string;

  @ApiProperty({ example: 'INR' })
  currency: string;

  @ApiProperty({ example: 1250.0 })
  subtotal: number;

  @ApiProperty({ example: 1250.0 })
  totalAmount: number;

  @ApiPropertyOptional({ example: 1190.48 })
  totalTaxableAmount?: number | null;

  @ApiPropertyOptional({ example: 59.52 })
  totalGstAmount?: number | null;

  @ApiProperty({ example: 0.0, description: 'Sum of verified payment receipts' })
  amountReceived: number;

  @ApiProperty({ example: 1250.0, description: 'Outstanding balance payable' })
  outstandingBalance: number;

  @ApiProperty({ example: 'UNPAID', description: 'UNPAID | PARTIALLY_PAID | PAID' })
  paymentStatus: string;

  @ApiProperty({ example: 'idemp-12345678' })
  idempotencyKey: string;

  @ApiProperty({
    example: {
      recipientName: 'Aadhya Kannan',
      mobile: '9876543210',
      line1: '123 Market St',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      postalCode: '641001',
      country: 'India',
    },
  })
  deliveryAddress: any;

  @ApiProperty({ type: [OrderItemSnapshotDto] })
  items: OrderItemSnapshotDto[];

  @ApiProperty({ type: [OrderStatusHistoryDto] })
  statusHistory: OrderStatusHistoryDto[];

  @ApiPropertyOptional({ example: '2026-11-03T12:00:00.000Z' })
  deliveredAt?: Date | null;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  updatedAt: Date;
}

export class OrderListResponseDto {
  @ApiProperty({ example: 15 })
  totalRecords: number;

  @ApiProperty({ example: 2 })
  totalPages: number;

  @ApiProperty({ example: 1 })
  currentPage: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ type: [OrderSummaryResponseDto] })
  orders: OrderSummaryResponseDto[];
}

export class AdminOrderSummaryDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'ORD-20261102-A1B2' })
  orderNumber: string;

  @ApiProperty({ example: 'Aadhya Kannan' })
  customerName: string;

  @ApiProperty({ example: '9876543210' })
  customerMobile: string;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: 1250.0 })
  totalAmount: number;

  @ApiPropertyOptional({ example: 1190.48 })
  totalTaxableAmount?: number | null;

  @ApiPropertyOptional({ example: 59.52 })
  totalGstAmount?: number | null;

  @ApiProperty({ example: 500.0 })
  amountReceived: number;

  @ApiProperty({ example: 750.0 })
  outstandingBalance: number;

  @ApiProperty({ example: 'INITIATED' })
  status: string;

  @ApiProperty({ example: 'PARTIALLY_PAID' })
  paymentStatus: string;
}

export class AdminOrderListResponseDto {
  @ApiProperty({ example: 25 })
  totalRecords: number;

  @ApiProperty({ example: 3 })
  totalPages: number;

  @ApiProperty({ example: 1 })
  currentPage: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ type: [AdminOrderSummaryDto] })
  orders: AdminOrderSummaryDto[];
}

export class WhatsAppClickToChatResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  orderId: string;

  @ApiProperty({ example: 'ORD-20261103-A1B2C3' })
  orderNumber: string;

  @ApiProperty({ example: 'Ravi Kumar' })
  customerName: string;

  @ApiProperty({ example: '919876543210' })
  recipientPhone: string;

  @ApiProperty({
    example:
      'https://wa.me/919876543210?text=Hello%20Ravi%20Kumar%2C%20this%20is%20KANNIMAR...',
    description: 'WhatsApp Click-to-Chat URL formatted according to standard wa.me protocol',
  })
  clickToChatUrl: string;

  @ApiProperty({
    example:
      'Hello Ravi Kumar, this is KANNIMAR regarding your order #ORD-20261103-A1B2C3. Total: ₹500.00. Status: INITIATED. Thank you!',
    description: 'Unencoded message text included in the click-to-chat URL',
  })
  messageText: string;

  @ApiProperty({
    example: false,
    description:
      'Always false. Explicitly indicates this link is for manual administrative messaging, NOT automated delivery.',
  })
  isAutomated: boolean;

  @ApiProperty({
    example:
      'This link is for manual administrative messaging only. It is not an automated WhatsApp delivery.',
    description: 'Notice confirming manual usage',
  })
  notice: string;
}

