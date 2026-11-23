export declare enum NotificationChannelFilter {
    EMAIL = "EMAIL",
    WHATSAPP = "WHATSAPP"
}
export declare enum NotificationStatusFilter {
    PENDING = "PENDING",
    PROCESSING = "PROCESSING",
    SENT = "SENT",
    FAILED = "FAILED"
}
export declare class QueryNotificationsDto {
    page?: number;
    limit?: number;
    channel?: NotificationChannelFilter;
    status?: NotificationStatusFilter;
    search?: string;
}
