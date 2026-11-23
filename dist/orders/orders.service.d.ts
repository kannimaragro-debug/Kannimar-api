import { DatabaseService } from '../database/database.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';
import { AdminOrderListResponseDto, OrderDetailsResponseDto, OrderListResponseDto, WhatsAppClickToChatResponseDto } from './dto/order-response.dto';
import { AdminQueryOrdersDto } from './dto/admin-query-orders.dto';
import { UpdateOrderItemsDto } from './dto/update-order-items.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { CreatePaymentDto, PaymentResponseDto, VerifyPaymentDto } from './dto/payment.dto';
import { WhatsAppNotificationService } from '../notifications/services/whatsapp-notification.service';
export declare class OrdersService {
    private readonly databaseService;
    private readonly whatsAppService;
    constructor(databaseService: DatabaseService, whatsAppService: WhatsAppNotificationService);
    private formatAddress;
    private isValidUuid;
    createOrder(userId: string, dto: CreateOrderDto, ip?: string): Promise<OrderDetailsResponseDto>;
    getMyOrders(userId: string, query: QueryOrdersDto): Promise<OrderListResponseDto>;
    getOrderDetails(orderId: string, userId?: string): Promise<OrderDetailsResponseDto>;
    getAdminOrders(query: AdminQueryOrdersDto): Promise<AdminOrderListResponseDto>;
    updateOrderItems(orderId: string, dto: UpdateOrderItemsDto, adminId: string, ip?: string): Promise<OrderDetailsResponseDto>;
    updateOrderStatus(orderId: string, dto: UpdateOrderStatusDto, adminId: string, ip?: string): Promise<OrderDetailsResponseDto>;
    getOrderPayments(orderId: string): Promise<PaymentResponseDto[]>;
    createPayment(orderId: string, dto: CreatePaymentDto, adminId: string, ip?: string): Promise<PaymentResponseDto>;
    verifyPayment(paymentId: string, dto: VerifyPaymentDto, adminId: string, ip?: string): Promise<PaymentResponseDto>;
    getWhatsAppClickToChatLink(orderId: string): Promise<WhatsAppClickToChatResponseDto>;
}
