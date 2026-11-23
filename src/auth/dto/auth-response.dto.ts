import { ApiProperty } from '@nestjs/swagger';

export class SafeUserProfileDto {
  @ApiProperty({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' })
  id: string;

  @ApiProperty({ example: 'CUST-A1B2C3D4' })
  userCode: string;

  @ApiProperty({ example: 'Aadhya Kannan' })
  fullName: string;

  @ApiProperty({ example: '9876543210' })
  mobile: string;

  @ApiProperty({ example: 'customer@kannimar.com' })
  email: string;

  @ApiProperty({ example: 'CUSTOMER', enum: ['ADMIN', 'CUSTOMER'] })
  role: 'ADMIN' | 'CUSTOMER';

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  createdAt: Date | string;

  @ApiProperty({ example: '2026-11-02T10:00:00.000Z' })
  updatedAt: Date | string;
}

export class LoginResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'f8d38096f2a...80chars' })
  refreshToken: string;

  @ApiProperty({ type: SafeUserProfileDto })
  user: SafeUserProfileDto;
}

export class TokenRefreshResponseDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'd4e5f6...80chars' })
  refreshToken: string;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Logged out successfully' })
  message: string;
}

