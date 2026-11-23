import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'OldPassword123#Secure',
    description: 'Current account password',
  })
  @IsNotEmpty({ message: 'Current password is required' })
  @IsString({ message: 'Current password must be a string' })
  currentPassword: string;

  @ApiProperty({
    example: 'NewStrongPassword123#Secure',
    description: 'New password (minimum 12 characters)',
    minLength: 12,
  })
  @IsNotEmpty({ message: 'New password is required' })
  @IsString({ message: 'New password must be a string' })
  @MinLength(12, { message: 'New password must be at least 12 characters long' })
  newPassword: string;

  @ApiProperty({
    example: 'NewStrongPassword123#Secure',
    description: 'Confirm new password',
    minLength: 12,
  })
  @IsNotEmpty({ message: 'Confirm password is required' })
  @IsString({ message: 'Confirm password must be a string' })
  confirmPassword: string;
}

