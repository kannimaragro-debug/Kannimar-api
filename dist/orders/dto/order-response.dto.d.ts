export declare class OrderItemSnapshotDto {
    id: string;
    productId: string | null;
    productCodeSnapshot: string;
    productNameSnapshot: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    gstModeSnapshot?: string | null;
    gstPercentageSnapshot?: number | null;
    hsnCodeSnapshot?: string | null;
    taxableAmount?: number | null;
    gstAmount?: number | null;
}
export declare class OrderStatusHistoryDto {
    id: string;
    oldStatus: string | null;
    newStatus: string;
    remark: string | null;
    changedAt: Date;
}
export declare class OrderSummaryResponseDto {
    id: string;
    orderNumber: string;
    status: string;
    currency: string;
    subtotal: number;
    totalAmount: number;
    totalTaxableAmount?: number | null;
    totalGstAmount?: number | null;
    paymentStatus: string;
    itemsCount: number;
    createdAt: Date;
}
export declare class OrderCustomerInfoDto {
    id: string;
    userCode: string;
    fullName: string;
    email: string;
    mobile: string;
}
export declare class OrderDetailsResponseDto {
    id: string;
    orderNumber: string;
    userId: string;
    customer?: OrderCustomerInfoDto;
    status: string;
    currency: string;
    subtotal: number;
    totalAmount: number;
    totalTaxableAmount?: number | null;
    totalGstAmount?: number | null;
    amountReceived: number;
    outstandingBalance: number;
    paymentStatus: string;
    idempotencyKey: string;
    deliveryAddress: any;
    items: OrderItemSnapshotDto[];
    statusHistory: OrderStatusHistoryDto[];
    deliveredAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare class OrderListResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    orders: OrderSummaryResponseDto[];
}
export declare class AdminOrderSummaryDto {
    id: string;
    orderNumber: string;
    customerName: string;
    customerMobile: string;
    createdAt: Date;
    totalAmount: number;
    totalTaxableAmount?: number | null;
    totalGstAmount?: number | null;
    amountReceived: number;
    outstandingBalance: number;
    status: string;
    paymentStatus: string;
}
export declare class AdminOrderListResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    orders: AdminOrderSummaryDto[];
}
export declare class WhatsAppClickToChatResponseDto {
    orderId: string;
    orderNumber: string;
    customerName: string;
    recipientPhone: string;
    clickToChatUrl: string;
    messageText: string;
    isAutomated: boolean;
    notice: string;
}
