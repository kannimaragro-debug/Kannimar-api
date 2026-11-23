import {
  Controller,
  Get,
  HttpStatus,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import {
  DashboardMetricsResponseDto,
  LatestOrderResponseDto,
} from './dto/dashboard-response.dto';
import {
  AuditLogsListResponseDto,
  QueryAuditLogsDto,
} from './dto/query-audit-logs.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Admin')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({
    summary: 'Get admin dashboard metrics and KPI aggregates',
    description:
      'Returns total orders, total received payments, month-to-date orders and receipts (Asia/Kolkata timezone boundary), total customers, and total products.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard metrics',
    type: DashboardMetricsResponseDto,
  })
  async getDashboard(): Promise<DashboardMetricsResponseDto> {
    return this.adminService.getDashboardMetrics();
  }

  @Get('dashboard/latest-orders')
  @ApiOperation({
    summary: 'Get latest 10 customer orders',
    description: 'Returns latest 10 orders sorted by created_at DESC, id DESC.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Latest 10 orders',
    type: [LatestOrderResponseDto],
  })
  async getLatestOrders(): Promise<LatestOrderResponseDto[]> {
    return this.adminService.getLatestOrders(10);
  }

  @Get('audit-logs')
  @ApiOperation({
    summary: 'View audit logs with pagination and filters (Admin only)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Paginated audit logs',
    type: AuditLogsListResponseDto,
  })
  async getAuditLogs(
    @Query() query: QueryAuditLogsDto,
  ): Promise<AuditLogsListResponseDto> {
    return this.adminService.getAuditLogs(query);
  }
}

