import type { Request } from 'express';
import { OrdersService } from './orders.service';
import { AdminOrderListResponseDto, OrderDetailsResponseDto, WhatsAppClickToChatResponseDto } from './dto/order-response.dto';
import { AdminQueryOrdersDto } from './dto/admin-query-orders.dto';
import { UpdateOrderItemsDto } from './dto/update-order-items.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { CreatePaymentDto, PaymentResponseDto } from './dto/payment.dto';
export declare class AdminOrdersController {
    private readonly ordersService;
    constructor(ordersService: OrdersService);
    getOrders(query: AdminQueryOrdersDto): Promise<AdminOrderListResponseDto>;
    getOrderDetails(id: string): Promise<OrderDetailsResponseDto>;
    updateOrderItems(id: string, dto: UpdateOrderItemsDto, adminId: string, req: Request): Promise<OrderDetailsResponseDto>;
    updateOrderStatus(id: string, dto: UpdateOrderStatusDto, adminId: string, req: Request): Promise<OrderDetailsResponseDto>;
    getOrderPayments(id: string): Promise<PaymentResponseDto[]>;
    getWhatsAppClickToChatLink(id: string): Promise<WhatsAppClickToChatResponseDto>;
    createPayment(id: string, dto: CreatePaymentDto, adminId: string, req: Request): Promise<PaymentResponseDto>;
}
