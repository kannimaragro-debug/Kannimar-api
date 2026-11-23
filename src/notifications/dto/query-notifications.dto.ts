import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export enum NotificationChannelFilter {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
}

export enum NotificationStatusFilter {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

export class QueryNotificationsDto {
  @ApiPropertyOptional({
    description: 'Page number (default 1, minimum 1)',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of records per page (default 10, maximum 50)',
    default: 10,
    maximum: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Filter by channel',
    enum: NotificationChannelFilter,
  })
  @IsOptional()
  @IsEnum(NotificationChannelFilter)
  channel?: NotificationChannelFilter;

  @ApiPropertyOptional({
    description: 'Filter by notification job status',
    enum: NotificationStatusFilter,
  })
  @IsOptional()
  @IsEnum(NotificationStatusFilter)
  status?: NotificationStatusFilter;

  @ApiPropertyOptional({
    description: 'Search string matching order number or recipient',
  })
  @IsOptional()
  @IsString()
  search?: string;
}

