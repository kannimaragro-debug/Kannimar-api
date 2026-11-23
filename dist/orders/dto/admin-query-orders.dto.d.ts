export declare enum OrderStatusFilter {
    INITIATED = "INITIATED",
    CONFIRMED = "CONFIRMED",
    READY_TRANSIT = "READY_TRANSIT",
    SHIPPED = "SHIPPED",
    CLOSED = "CLOSED",
    CANCELLED = "CANCELLED"
}
export declare enum PaymentStatusFilter {
    UNPAID = "UNPAID",
    PARTIALLY_PAID = "PARTIALLY_PAID",
    PAID = "PAID"
}
export declare class AdminQueryOrdersDto {
    page?: number;
    limit?: number;
    search?: string;
    status?: OrderStatusFilter;
    paymentStatus?: PaymentStatusFilter;
    startDate?: string;
    endDate?: string;
}
