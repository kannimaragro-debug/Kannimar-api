import { DatabaseService } from '../database/database.service';
import { DashboardMetricsResponseDto, LatestOrderResponseDto } from './dto/dashboard-response.dto';
import { AuditLogsListResponseDto, QueryAuditLogsDto } from './dto/query-audit-logs.dto';
export declare class AdminService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    getDashboardMetrics(): Promise<DashboardMetricsResponseDto>;
    getLatestOrders(limit?: number): Promise<LatestOrderResponseDto[]>;
    getAuditLogs(query: QueryAuditLogsDto): Promise<AuditLogsListResponseDto>;
}
