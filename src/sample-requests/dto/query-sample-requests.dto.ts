import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export enum SampleRequestStatus {
  OPEN = 'OPEN',
  ACCEPTED = 'ACCEPTED',
  CLOSED = 'CLOSED',
  REJECTED = 'REJECTED',
}

export class QuerySampleRequestsDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'Search term for name, mobile or email' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: SampleRequestStatus, description: 'Filter by status' })
  @IsOptional()
  @IsEnum(SampleRequestStatus)
  status?: SampleRequestStatus;

  @ApiPropertyOptional({ description: 'Filter by category ID (e.g. cat-1)' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Start date filter (YYYY-MM-DD or ISO)' })
  @IsOptional()
  @IsString()
  fromDate?: string;

  @ApiPropertyOptional({ description: 'End date filter (YYYY-MM-DD or ISO)' })
  @IsOptional()
  @IsString()
  toDate?: string;
}

