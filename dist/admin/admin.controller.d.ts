import { AdminService } from './admin.service';
import { DashboardMetricsResponseDto, LatestOrderResponseDto } from './dto/dashboard-response.dto';
import { AuditLogsListResponseDto, QueryAuditLogsDto } from './dto/query-audit-logs.dto';
export declare class AdminController {
    private readonly adminService;
    constructor(adminService: AdminService);
    getDashboard(): Promise<DashboardMetricsResponseDto>;
    getLatestOrders(): Promise<LatestOrderResponseDto[]>;
    getAuditLogs(query: QueryAuditLogsDto): Promise<AuditLogsListResponseDto>;
}
