export declare class DashboardMetricsResponseDto {
    totalOrders: number;
    totalAmountReceived: number;
    thisMonthOrderCount: number;
    thisMonthAmountReceived: number;
    totalCustomers: number;
    totalProducts: number;
}
export declare class LatestOrderResponseDto {
    id: string;
    orderNumber: string;
    customerName: string;
    customerMobile: string;
    totalAmount: number;
    status: string;
    createdAt: Date;
}
