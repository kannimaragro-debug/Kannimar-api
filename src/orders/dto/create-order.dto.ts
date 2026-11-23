import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class DeliveryAddressInputDto {
  @ApiProperty({ example: 'Aadhya Kannan' })
  @IsNotEmpty({ message: 'Recipient name is required' })
  @IsString({ message: 'Recipient name must be a string' })
  @MaxLength(100)
  recipientName: string;

  @ApiProperty({ example: '9876543210' })
  @IsNotEmpty({ message: 'Mobile number is required' })
  @IsString({ message: 'Mobile number must be a string' })
  @Matches(/^\+?[0-9]{10,15}$/, {
    message: 'Mobile number must be 10-15 digits',
  })
  mobile: string;

  @ApiProperty({ example: '123 Market Road' })
  @IsNotEmpty({ message: 'Address line 1 is required' })
  @IsString({ message: 'Address line 1 must be a string' })
  @MaxLength(255)
  line1: string;

  @ApiPropertyOptional({ example: 'Suite 4B' })
  @IsOptional()
  @IsString({ message: 'Address line 2 must be a string' })
  @MaxLength(255)
  line2?: string;

  @ApiProperty({ example: 'Coimbatore' })
  @IsNotEmpty({ message: 'City is required' })
  @IsString({ message: 'City must be a string' })
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: 'Tamil Nadu' })
  @IsNotEmpty({ message: 'State is required' })
  @IsString({ message: 'State must be a string' })
  @MaxLength(100)
  state: string;

  @ApiProperty({ example: '641001' })
  @IsNotEmpty({ message: 'Postal code is required' })
  @IsString({ message: 'Postal code must be a string' })
  @MaxLength(20)
  postalCode: string;

  @ApiPropertyOptional({ example: 'India', default: 'India' })
  @IsOptional()
  @IsString({ message: 'Country must be a string' })
  @MaxLength(100)
  country?: string = 'India';
}

export class CreateOrderDto {
  @ApiProperty({
    example: 'idemp-550e8400-e29b-41d4-a716-446655440000',
    description: 'Unique client-generated idempotency key to prevent double submits or retries',
  })
  @IsNotEmpty({ message: 'Idempotency key is required' })
  @IsString({ message: 'Idempotency key must be a string' })
  @MinLength(8, { message: 'Idempotency key must be at least 8 characters' })
  @MaxLength(100, { message: 'Idempotency key cannot exceed 100 characters' })
  idempotencyKey: string;

  @ApiPropertyOptional({
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    description: 'Saved address ID from user_addresses (either addressId or deliveryAddress must be provided)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'Address ID must be a valid UUID' })
  addressId?: string;

  @ApiPropertyOptional({
    type: DeliveryAddressInputDto,
    description: 'Direct delivery address object (either addressId or deliveryAddress must be provided)',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => DeliveryAddressInputDto)
  deliveryAddress?: DeliveryAddressInputDto;
}

