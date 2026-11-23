import type { Request } from 'express';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { OrderDetailsResponseDto, OrderListResponseDto } from './dto/order-response.dto';
export declare class OrdersController {
    private readonly ordersService;
    constructor(ordersService: OrdersService);
    createOrder(userId: string, dto: CreateOrderDto, req: Request): Promise<OrderDetailsResponseDto>;
    getMyOrders(userId: string, query: QueryOrdersDto): Promise<OrderListResponseDto>;
    getMyOrderDetails(userId: string, id: string): Promise<OrderDetailsResponseDto>;
}
