export declare enum ValidOrderStatus {
    INITIATED = "INITIATED",
    CONFIRMED = "CONFIRMED",
    READY_TRANSIT = "READY_TRANSIT",
    SHIPPED = "SHIPPED",
    CLOSED = "CLOSED",
    CANCELLED = "CANCELLED"
}
export declare class UpdateOrderStatusDto {
    status: ValidOrderStatus;
    remark?: string;
}
