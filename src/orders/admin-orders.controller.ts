import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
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
  AdminOrderListResponseDto,
  OrderDetailsResponseDto,
  WhatsAppClickToChatResponseDto,
} from './dto/order-response.dto';
import { AdminQueryOrdersDto } from './dto/admin-query-orders.dto';
import { UpdateOrderItemsDto } from './dto/update-order-items.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import {
  CreatePaymentDto,
  PaymentResponseDto,
} from './dto/payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Orders (Admin)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({
    summary: 'List orders with pagination, search, and filters (Admin only)',
    description:
      'Search by order number or customer. Filter by order status, payment status, and creation date range.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated admin order listing',
    type: AdminOrderListResponseDto,
  })
  async getOrders(
    @Query() query: AdminQueryOrdersDto,
  ): Promise<AdminOrderListResponseDto> {
    return this.ordersService.getAdminOrders(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'View full order details (Admin only)',
    description:
      'Returns customer info, order item snapshots, status history, live payment status, amount received, and delivery address.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Full order details',
    type: OrderDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async getOrderDetails(
    @Param('id') id: string,
  ): Promise<OrderDetailsResponseDto> {
    return this.ordersService.getOrderDetails(id);
  }

  @Patch(':id/items')
  @ApiOperation({
    summary: 'Edit order item quantities (Admin only)',
    description:
      'Allowed only for INITIATED or CONFIRMED orders. Recalculates subtotal and total. Rejects if total becomes less than verified payments.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated order details with recalculated totals',
    type: OrderDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid status, invalid quantity, or reduction below verified payments',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async updateOrderItems(
    @Param('id') id: string,
    @Body() dto: UpdateOrderItemsDto,
    @CurrentUser('id') adminId: string,
    @Req() req: Request,
  ): Promise<OrderDetailsResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress;
    return this.ordersService.updateOrderItems(id, dto, adminId, ip);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Update order status (Admin only)',
    description:
      'Transition order status according to permitted state workflow. Cancellation requires a non-empty remark.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Updated order details with new status',
    type: OrderDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid status transition or missing cancellation remark',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser('id') adminId: string,
    @Req() req: Request,
  ): Promise<OrderDetailsResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress;
    return this.ordersService.updateOrderStatus(id, dto, adminId, ip);
  }

  @Get(':id/payments')
  @ApiOperation({
    summary: 'List payment receipts for an order (Admin only)',
    description:
      'Returns all recorded payment receipts with method, status, reference, recorded by, and verified by details.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of payment receipts',
    type: [PaymentResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async getOrderPayments(
    @Param('id') id: string,
  ): Promise<PaymentResponseDto[]> {
    return this.ordersService.getOrderPayments(id);
  }

  @Get(':id/whatsapp-link')
  @ApiOperation({
    summary:
      'Generate WhatsApp click-to-chat link for manual admin messaging (Admin only)',
    description:
      'Generates a pre-filled wa.me URL for an administrator to open WhatsApp and message the customer manually. This is NOT automated message delivery and does not invoke WhatsApp Cloud API.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'WhatsApp click-to-chat link generated successfully',
    type: WhatsAppClickToChatResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid order ID format',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async getWhatsAppClickToChatLink(
    @Param('id') id: string,
  ): Promise<WhatsAppClickToChatResponseDto> {
    return this.ordersService.getWhatsAppClickToChatLink(id);
  }

  @Post(':id/payments')
  @ApiOperation({
    summary: 'Record manual payment receipt (Admin only)',
    description:
      'Records a manual payment receipt in status PENDING until verified by an administrator.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Payment receipt recorded successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid payment amount or order is cancelled',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found',
  })
  async createPayment(
    @Param('id') id: string,
    @Body() dto: CreatePaymentDto,
    @CurrentUser('id') adminId: string,
    @Req() req: Request,
  ): Promise<PaymentResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress;
    return this.ordersService.createPayment(id, dto, adminId, ip);
  }
}
