import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CartItemResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  productId: string;

  @ApiProperty({ example: 'OIL-COC-500' })
  productCode: string;

  @ApiProperty({ example: 'Organic Coconut Oil' })
  productName: string;

  @ApiPropertyOptional({ example: 'https://res.cloudinary.com/sample/image.jpg' })
  imageUrl: string | null;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 250.0 })
  unitPrice: number;

  @ApiProperty({ example: 500.0 })
  lineTotal: number;

  @ApiPropertyOptional({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] })
  gstMode?: 'GST_INCLUDED' | 'GST_EXCLUDED';

  @ApiPropertyOptional({ example: 5.0 })
  gstPercentage?: number;

  @ApiPropertyOptional({ example: '1515' })
  hsnCode?: string | null;

  @ApiPropertyOptional({ example: 476.19 })
  taxableAmount?: number;

  @ApiPropertyOptional({ example: 23.81 })
  gstAmount?: number;

  @ApiProperty({ example: true })
  isActive: boolean;
}

export class CartResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 2, description: 'Count of unique product lines in cart' })
  distinctProductCount: number;

  @ApiProperty({ example: 5, description: 'Sum of all item quantities in cart' })
  totalItemQuantity: number;

  @ApiProperty({ example: 1250.0 })
  subtotal: number;

  @ApiProperty({ example: 1250.0 })
  grandTotal: number;

  @ApiPropertyOptional({ example: 1190.48 })
  totalTaxableAmount?: number;

  @ApiPropertyOptional({ example: 59.52 })
  totalGstAmount?: number;

  @ApiProperty({ type: [CartItemResponseDto] })
  items: CartItemResponseDto[];
}

