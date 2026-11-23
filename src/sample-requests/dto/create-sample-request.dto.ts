import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateSampleRequestDto {
  @ApiProperty({ example: 'Dr. Priya Sundaram', description: 'Contact person name' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Contact person name is required' })
  @MinLength(2, { message: 'Contact person name must be at least 2 characters' })
  @MaxLength(150, { message: 'Name cannot exceed 150 characters' })
  fullName: string;

  @ApiPropertyOptional({ example: 'Apex Nutrition Formulations' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(150, { message: 'Company name cannot exceed 150 characters' })
  companyName?: string;

  @ApiProperty({ example: 'priya@apexnutrition.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Please enter a valid corporate email address' })
  @MaxLength(150, { message: 'Email cannot exceed 150 characters' })
  email: string;

  @ApiProperty({ example: '+91 98765 43210' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Phone or mobile number is required' })
  @MinLength(7, { message: 'Phone number must be at least 7 characters' })
  @MaxLength(50, { message: 'Phone number cannot exceed 50 characters' })
  phone: string;

  @ApiProperty({ example: 'cat-1', description: 'Authoritative Category ID or slug' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Product category is required' })
  categoryId: string;

  @ApiPropertyOptional({ example: 'spinach-powder', description: 'Target Product code or name' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  product?: string;

  @ApiPropertyOptional({ example: '250g' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  quantity?: string;

  @ApiPropertyOptional({ example: 'Grams' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  quantityUnit?: string;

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

  @ApiPropertyOptional({ example: 'Plot 45, Peenya Industrial Area, Phase II' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Dry Seasoning Premix, Bakery' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  intendedApplication?: string;

  @ApiPropertyOptional({ example: 'Standard Lab Formulation Trial notes...' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  additionalRequirements?: string;

  @ApiPropertyOptional({ example: 'General requirements message...' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  // Honeypot field for anti-spam
  @ApiPropertyOptional({ description: 'Spam honeypot field - must remain empty' })
  @IsOptional()
  @IsString()
  @MaxLength(0, { message: 'Spam detected' })
  company_website_hp?: string;

  @ApiPropertyOptional({ description: 'Alternative honeypot field' })
  @IsOptional()
  @IsString()
  @MaxLength(0, { message: 'Spam detected' })
  website_hp?: string;
}
