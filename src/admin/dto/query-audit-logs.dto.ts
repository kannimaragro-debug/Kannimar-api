import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class QueryAuditLogsDto {
  @ApiPropertyOptional({ example: 1, default: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20, maximum: 50, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(50, { message: 'Maximum limit is 50' })
  limit?: number = 20;

  @ApiPropertyOptional({ example: 'PRODUCT_CREATED', description: 'Filter by action' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  action?: string;

  @ApiPropertyOptional({ example: 'PRODUCT', description: 'Filter by entity type' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  entityType?: string;

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6', description: 'Filter by entity ID' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  entityId?: string;

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6', description: 'Filter by actor user ID' })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  actorUserId?: string;
}

export class AuditLogEntryDto {
  @ApiProperty({ example: 101 })
  id: string;

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  actorUserId: string | null;

  @ApiPropertyOptional({ example: 'Admin User' })
  actorName: string | null;

  @ApiPropertyOptional({ example: 'admin@kannimar.com' })
  actorEmail: string | null;

  @ApiProperty({ example: 'PRODUCT_STATUS_CHANGED' })
  action: string;

  @ApiProperty({ example: 'PRODUCT' })
  entityType: string;

  @ApiPropertyOptional({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  entityId: string | null;

  @ApiPropertyOptional({ example: { isActive: true } })
  oldValues: any;

  @ApiPropertyOptional({ example: { isActive: false, inactiveRemark: 'Out of stock' } })
  newValues: any;

  @ApiPropertyOptional({ example: 'req-12345' })
  requestId: string | null;

  @ApiPropertyOptional({ example: '127.0.0.1' })
  ipAddress: string | null;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date;
}

export class AuditLogsListResponseDto {
  @ApiProperty({ example: 40 })
  totalRecords: number;

  @ApiProperty({ example: 2 })
  totalPages: number;

  @ApiProperty({ example: 1 })
  currentPage: number;

  @ApiProperty({ example: 20 })
  pageSize: number;

  @ApiProperty({ type: [AuditLogEntryDto] })
  logs: AuditLogEntryDto[];
}

