import {
  Body,
  Controller,
  HttpStatus,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { OrdersService } from './orders.service';
import {
  PaymentResponseDto,
  VerifyPaymentDto,
} from './dto/payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Payments (Admin)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/payments')
export class AdminPaymentsController {
  constructor(private readonly ordersService: OrdersService) {}

  @Patch(':id/verify')
  @ApiOperation({
    summary: 'Verify manual payment receipt (Admin only)',
    description:
      'Verifies a pending payment receipt, enforces balance limits, checks for duplicate transaction references, and updates order payment status.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment receipt verified successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Payment exceeds order balance, duplicate reference exists, or payment already rejected/refunded',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Payment receipt not found',
  })
  async verifyPayment(
    @Param('id') id: string,
    @Body() dto: VerifyPaymentDto,
    @CurrentUser('id') adminId: string,
    @Req() req: Request,
  ): Promise<PaymentResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress;
    return this.ordersService.verifyPayment(id, dto, adminId, ip);
  }
}
