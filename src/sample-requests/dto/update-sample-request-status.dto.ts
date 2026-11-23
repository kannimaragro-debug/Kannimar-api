import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { SampleRequestStatus } from './query-sample-requests.dto';

export class UpdateSampleRequestStatusDto {
  @ApiProperty({
    enum: SampleRequestStatus,
    example: SampleRequestStatus.ACCEPTED,
    description: 'Target status to transition to',
  })
  @IsEnum(SampleRequestStatus, {
    message: 'Status must be one of: OPEN, ACCEPTED, CLOSED, REJECTED',
  })
  @IsNotEmpty({ message: 'Status is required' })
  status: SampleRequestStatus;

  @ApiPropertyOptional({
    example: 'Out of stock for pilot trial quantities',
    description: 'Required when transitioning to REJECTED',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @ApiPropertyOptional({
    example: 'Dispatched via BlueDart courier AWB# 12345678',
    description: 'Optional admin notes or tracking remarks',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  remarks?: string;
}

