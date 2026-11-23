import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export enum PaymentMethod {
  UPI = 'UPI',
  BANK_TRANSFER = 'BANK_TRANSFER',
  CASH = 'CASH',
  OTHER = 'OTHER',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  RECEIVED = 'RECEIVED',
  REJECTED = 'REJECTED',
  REFUNDED = 'REFUNDED',
}

export class CreatePaymentDto {
  @ApiProperty({
    description: 'Payment amount (must be positive number)',
    example: 2500.0,
    minimum: 0.01,
  })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Amount must be a number with up to 2 decimal places' },
  )
  @Min(0.01, { message: 'Amount must be greater than zero' })
  amount!: number;

  @ApiProperty({
    description: 'Payment method',
    enum: PaymentMethod,
    example: PaymentMethod.UPI,
  })
  @IsEnum(PaymentMethod, {
    message: 'Method must be one of: UPI, BANK_TRANSFER, CASH, OTHER',
  })
  method!: PaymentMethod;

  @ApiPropertyOptional({
    description: 'Transaction reference number (e.g., UPI ref or bank UTR)',
    example: 'UPI1234567890',
  })
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiPropertyOptional({
    description: 'Received date/timestamp (ISO format). Defaults to current time if omitted.',
    example: '2026-11-03T10:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  receivedAt?: string;

  @ApiPropertyOptional({
    description: 'Optional remark or note for this payment entry',
    example: 'Advance payment received via PhonePe',
  })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class VerifyPaymentDto {
  @ApiPropertyOptional({
    description: 'Optional verification remark or note',
    example: 'Verified against bank statement',
  })
  @IsOptional()
  @IsString()
  remark?: string;
}

export class PaymentActorDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id!: string;

  @ApiProperty({ example: 'Admin User' })
  fullName!: string;

  @ApiProperty({ example: 'admin@kannimar.com' })
  email!: string;
}

export class PaymentResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id!: string;

  @ApiProperty({ example: '9bb29c81-8e0b-4db4-bb14-222a0ce12345' })
  orderId!: string;

  @ApiProperty({ example: 1250.0 })
  amount!: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.UPI })
  method!: string;

  @ApiProperty({ enum: PaymentStatus, example: PaymentStatus.PENDING })
  status!: string;

  @ApiPropertyOptional({ example: 'UPI1234567890' })
  referenceNumber?: string | null;

  @ApiPropertyOptional({ example: '2026-11-03T10:00:00.000Z' })
  receivedAt?: Date | null;

  @ApiPropertyOptional({ type: PaymentActorDto })
  recordedBy?: PaymentActorDto | null;

  @ApiPropertyOptional({ type: PaymentActorDto })
  verifiedBy?: PaymentActorDto | null;

  @ApiPropertyOptional({ example: '2026-11-03T10:30:00.000Z' })
  verifiedAt?: Date | null;

  @ApiPropertyOptional({ example: 'Advance payment received' })
  remark?: string | null;

  @ApiProperty({ example: '2026-11-03T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-11-03T10:30:00.000Z' })
  updatedAt!: Date;
}

