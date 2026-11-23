export declare class NotificationSummaryDto {
    id: string;
    orderId: string;
    orderNumber?: string;
    channel: string;
    recipient: string;
    templateKey: string;
    status: string;
    attempts: number;
    maxAttempts: number;
    failureCategory?: string | null;
    lastError?: string | null;
    providerMessageId?: string | null;
    lastAttemptedAt?: Date | null;
    sentAt?: Date | null;
    nextAttemptAt: Date;
    createdAt: Date;
}
export declare class NotificationDetailsDto extends NotificationSummaryDto {
    payload: Record<string, any>;
}
export declare class NotificationListResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    notifications: NotificationSummaryDto[];
}
