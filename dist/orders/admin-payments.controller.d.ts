import type { Request } from 'express';
import { OrdersService } from './orders.service';
import { PaymentResponseDto, VerifyPaymentDto } from './dto/payment.dto';
export declare class AdminPaymentsController {
    private readonly ordersService;
    constructor(ordersService: OrdersService);
    verifyPayment(id: string, dto: VerifyPaymentDto, adminId: string, req: Request): Promise<PaymentResponseDto>;
}
