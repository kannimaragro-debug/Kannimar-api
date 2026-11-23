export declare class QueryAuditLogsDto {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
    entityId?: string;
    actorUserId?: string;
}
export declare class AuditLogEntryDto {
    id: string;
    actorUserId: string | null;
    actorName: string | null;
    actorEmail: string | null;
    action: string;
    entityType: string;
    entityId: string | null;
    oldValues: any;
    newValues: any;
    requestId: string | null;
    ipAddress: string | null;
    createdAt: Date;
}
export declare class AuditLogsListResponseDto {
    totalRecords: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    logs: AuditLogEntryDto[];
}
