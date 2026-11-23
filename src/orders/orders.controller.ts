import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import {
  OrderDetailsResponseDto,
  OrderListResponseDto,
} from './dto/order-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Orders (Customer)')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Checkout / Place Order from active cart',
    description:
      'Creates order with status INITIATED, immutable item snapshots, delivery address snapshot, audit record, outbox notifications, and clears the cart.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Order placed successfully',
    type: OrderDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Empty cart, inactive product, or invalid delivery address',
  })
  async createOrder(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateOrderDto,
    @Req() req: Request,
  ): Promise<OrderDetailsResponseDto> {
    const ip =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress;
    return this.ordersService.createOrder(userId, dto, ip);
  }

  @Get('my')
  @ApiOperation({
    summary: "Get current customer's order history",
    description:
      'Returns paginated orders for the authenticated customer only, sorted newest first.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated order history',
    type: OrderListResponseDto,
  })
  async getMyOrders(
    @CurrentUser('id') userId: string,
    @Query() query: QueryOrdersDto,
  ): Promise<OrderListResponseDto> {
    return this.ordersService.getMyOrders(userId, query);
  }

  @Get('my/:id')
  @ApiOperation({
    summary: "Get order details by ID for current customer",
    description:
      'Returns full order item snapshots, status history, and delivery address. Ownership is strictly enforced.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Order details',
    type: OrderDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found or does not belong to customer',
  })
  async getMyOrderDetails(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ): Promise<OrderDetailsResponseDto> {
    return this.ordersService.getOrderDetails(id, userId);
  }
}

