import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NotificationSummaryDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id!: string;

  @ApiProperty({ example: '9bb29c81-8e0b-4db4-bb14-222a0ce12345' })
  orderId!: string;

  @ApiPropertyOptional({ example: 'ORD-20261103-A1B2' })
  orderNumber?: string;

  @ApiProperty({ enum: ['EMAIL', 'WHATSAPP'], example: 'EMAIL' })
  channel!: string;

  @ApiProperty({ example: 'customer@kannimar.com' })
  recipient!: string;

  @ApiProperty({ example: 'ORDER_CONFIRMATION' })
  templateKey!: string;

  @ApiProperty({
    enum: ['PENDING', 'PROCESSING', 'SENT', 'FAILED'],
    example: 'SENT',
  })
  status!: string;

  @ApiProperty({ example: 1 })
  attempts!: number;

  @ApiProperty({ example: 5 })
  maxAttempts!: number;

  @ApiPropertyOptional({ example: 'RATE_LIMIT' })
  failureCategory?: string | null;

  @ApiPropertyOptional({ example: 'SMTP connection timeout' })
  lastError?: string | null;

  @ApiPropertyOptional({ example: 'msg_123456789' })
  providerMessageId?: string | null;

  @ApiPropertyOptional({ example: '2026-11-03T10:00:00.000Z' })
  lastAttemptedAt?: Date | null;

  @ApiPropertyOptional({ example: '2026-11-03T10:00:05.000Z' })
  sentAt?: Date | null;

  @ApiProperty({ example: '2026-11-03T10:00:00.000Z' })
  nextAttemptAt!: Date;

  @ApiProperty({ example: '2026-11-03T10:00:00.000Z' })
  createdAt!: Date;
}

export class NotificationDetailsDto extends NotificationSummaryDto {
  @ApiProperty({
    example: {
      orderNumber: 'ORD-20261103-A1B2',
      customerName: 'Aadhya Kannan',
      totalAmount: 1250,
      itemCount: 2,
    },
  })
  payload!: Record<string, any>;
}

export class NotificationListResponseDto {
  @ApiProperty({ example: 45 })
  totalRecords!: number;

  @ApiProperty({ example: 5 })
  totalPages!: number;

  @ApiProperty({ example: 1 })
  currentPage!: number;

  @ApiProperty({ example: 10 })
  pageSize!: number;

  @ApiProperty({ type: [NotificationSummaryDto] })
  notifications!: NotificationSummaryDto[];
}

