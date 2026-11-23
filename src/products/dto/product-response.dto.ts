import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProductImageDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'cloudinary_pub_123' })
  cloudinaryPublicId: string;

  @ApiProperty({ example: 'https://res.cloudinary.com/sample/image/upload/sample.jpg' })
  imageUrl: string;

  @ApiProperty({ example: 0 })
  sortOrder: number;
}

export class AdminProductResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'OIL-COC-500' })
  productCode: string;

  @ApiProperty({ example: 'Organic Coconut Oil' })
  productName: string;

  @ApiProperty({ example: 'Pure cold-pressed virgin coconut oil 500ml' })
  description: string;

  @ApiProperty({ example: 249.5 })
  unitPrice: number;

  @ApiProperty({ example: 'INR' })
  currency: string;

  @ApiProperty({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] })
  gstMode: 'GST_INCLUDED' | 'GST_EXCLUDED';

  @ApiProperty({ example: 5.0 })
  gstPercentage: number;

  @ApiPropertyOptional({ example: '1515' })
  hsnCode: string | null;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiPropertyOptional({ example: 'Temporarily out of stock' })
  inactiveRemark: string | null;

  @ApiProperty({ type: [ProductImageDto] })
  images: ProductImageDto[];

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  createdBy: string | null;

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  updatedBy: string | null;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  updatedAt: Date;
}

export class AdminProductsListResponseDto {
  @ApiProperty({ example: 15 })
  totalRecords: number;

  @ApiProperty({ example: 2 })
  totalPages: number;

  @ApiProperty({ example: 1 })
  currentPage: number;

  @ApiProperty({ example: 10 })
  pageSize: number;

  @ApiProperty({ type: [AdminProductResponseDto] })
  products: AdminProductResponseDto[];
}

export class CustomerProductResponseDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'OIL-COC-500' })
  productCode: string;

  @ApiProperty({ example: 'Organic Coconut Oil' })
  name: string;

  @ApiProperty({ example: 'Pure cold-pressed virgin coconut oil 500ml' })
  description: string;

  @ApiProperty({ example: 249.5 })
  unitPrice: number;

  @ApiProperty({ example: 'INR' })
  currency: string;

  @ApiProperty({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] })
  gstMode: 'GST_INCLUDED' | 'GST_EXCLUDED';

  @ApiProperty({ example: 5.0 })
  gstPercentage: number;

  @ApiPropertyOptional({ example: '1515' })
  hsnCode: string | null;

  @ApiProperty({ example: ['https://res.cloudinary.com/sample/image/upload/sample.jpg'] })
  images: string[];
}

