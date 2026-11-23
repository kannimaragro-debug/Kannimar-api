import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateSampleRequestDto {
  @ApiPropertyOptional({ example: 'Dr. Priya Sundaram' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  customerName?: string;

  @ApiPropertyOptional({ example: 'Apex Nutrition Formulations' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  companyName?: string;

  @ApiPropertyOptional({ example: 'priya@apexnutrition.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: '+91 98765 43210' })
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(50)
  mobile?: string;

  @ApiPropertyOptional({ example: 'cat-1' })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'India' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @ApiPropertyOptional({ example: 'Karnataka' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @ApiPropertyOptional({ example: 'Bengaluru' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @ApiPropertyOptional({ example: 'Plot 45, Peenya Industrial Area' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Dry Seasoning Premix' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  intendedApplication?: string;

  @ApiPropertyOptional({ example: 'Admin notes regarding laboratory evaluation dispatch' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminRemarks?: string;
}

