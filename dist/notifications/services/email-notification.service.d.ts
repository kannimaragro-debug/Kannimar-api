import { OnModuleInit } from '@nestjs/common';
import { Transporter } from 'nodemailer';
export interface OrderItemEmailDetail {
    productName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
}
export interface OrderEmailDetails {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    customerMobile: string;
    totalAmount: number;
    deliveryAddress: {
        recipientName?: string;
        mobile?: string;
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        country?: string;
    };
    items: OrderItemEmailDetail[];
    orderDate?: Date | string;
    status?: string;
    paymentMethod?: string;
}
export declare class EmailNotificationService implements OnModuleInit {
    private readonly logger;
    private transporter;
    private isConfigured;
    onModuleInit(): void;
    get isEnabled(): boolean;
    setTransporter(customTransporter: Transporter): void;
    generateOrderEmailHtml(data: OrderEmailDetails): string;
    sendOrderEmail(data: OrderEmailDetails): Promise<{
        messageId: string;
    }>;
}
