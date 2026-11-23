import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StatusHistoryItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  sampleRequestId: string;

  @ApiPropertyOptional()
  previousStatus: string | null;

  @ApiProperty()
  newStatus: string;

  @ApiPropertyOptional()
  remarks: string | null;

  @ApiPropertyOptional()
  changedByAdminId: string | null;

  @ApiPropertyOptional()
  adminName?: string | null;

  @ApiProperty()
  createdAt: string;
}

export class SampleRequestItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  requestNumber: string;

  @ApiProperty()
  customerName: string;

  @ApiPropertyOptional()
  companyName: string | null;

  @ApiProperty()
  email: string;

  @ApiProperty()
  mobile: string;

  @ApiProperty()
  categoryId: string;

  @ApiProperty()
  categoryName: string;

  @ApiPropertyOptional()
  productName: string | null;

  @ApiPropertyOptional()
  quantity: string | null;

  @ApiPropertyOptional()
  quantityUnit: string | null;

  @ApiPropertyOptional()
  intendedApplication: string | null;

  @ApiPropertyOptional()
  address: string | null;

  @ApiPropertyOptional()
  country: string | null;

  @ApiPropertyOptional()
  state: string | null;

  @ApiPropertyOptional()
  city: string | null;

  @ApiPropertyOptional()
  message: string | null;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional()
  rejectionReason: string | null;

  @ApiPropertyOptional()
  adminRemarks: string | null;

  @ApiPropertyOptional()
  acceptedAt: string | null;

  @ApiPropertyOptional()
  deliveredAt: string | null;

  @ApiPropertyOptional()
  rejectedAt: string | null;

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;

  @ApiPropertyOptional({ type: [StatusHistoryItemDto] })
  statusHistory?: StatusHistoryItemDto[];
}

export class PaginatedSampleRequestsResponseDto {
  @ApiProperty({ type: [SampleRequestItemDto] })
  items: SampleRequestItemDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

