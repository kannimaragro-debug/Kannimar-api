import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { getKolkataMonthBoundaries } from '../common/utils/timezone.util';
import {
  DashboardMetricsResponseDto,
  LatestOrderResponseDto,
} from './dto/dashboard-response.dto';
import {
  AuditLogsListResponseDto,
  QueryAuditLogsDto,
} from './dto/query-audit-logs.dto';

@Injectable()
export class AdminService {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * Aggregate metrics for the admin dashboard
   * Uses Asia/Kolkata timezone converted to UTC for monthly boundaries.
   */
  async getDashboardMetrics(): Promise<DashboardMetricsResponseDto> {
    const { startOfCurrentMonthUtc, startOfNextMonthUtc } =
      getKolkataMonthBoundaries();

    const sql = `
      SELECT
        (SELECT count(*)::int FROM orders) AS total_orders,
        (SELECT coalesce(sum(amount), 0)::numeric(12,2) FROM payments WHERE status = 'RECEIVED') AS total_amount_received,
        (SELECT count(*)::int FROM orders WHERE created_at >= $1 AND created_at < $2) AS this_month_orders,
        (SELECT coalesce(sum(amount), 0)::numeric(12,2) FROM payments WHERE status = 'RECEIVED' AND COALESCE(verified_at, received_at) >= $1 AND COALESCE(verified_at, received_at) < $2) AS this_month_amount_received,
        (SELECT count(*)::int FROM users WHERE role = 'CUSTOMER') AS total_customers,
        (SELECT count(*)::int FROM products) AS total_products
    `;

    const res = await this.databaseService.query<{
      total_orders: number;
      total_amount_received: string;
      this_month_orders: number;
      this_month_amount_received: string;
      total_customers: number;
      total_products: number;
    }>(sql, [startOfCurrentMonthUtc, startOfNextMonthUtc]);

    const row = res.rows[0];

    return {
      totalOrders: Number(row?.total_orders || 0),
      totalAmountReceived: Number(row?.total_amount_received || 0),
      thisMonthOrderCount: Number(row?.this_month_orders || 0),
      thisMonthAmountReceived: Number(row?.this_month_amount_received || 0),
      totalCustomers: Number(row?.total_customers || 0),
      totalProducts: Number(row?.total_products || 0),
    };
  }

  /**
   * Retrieve latest 10 orders sorted by created_at DESC, id DESC
   */
  async getLatestOrders(limit = 10): Promise<LatestOrderResponseDto[]> {
    const safeLimit = Math.min(Math.max(1, limit), 20);

    const sql = `
      SELECT o.id, o.order_number, u.full_name AS customer_name,
             u.mobile AS customer_mobile, o.total_amount, o.status, o.created_at
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $1
    `;

    const res = await this.databaseService.query<{
      id: string;
      order_number: string;
      customer_name: string;
      customer_mobile: string;
      total_amount: string;
      status: string;
      created_at: Date;
    }>(sql, [safeLimit]);

    return res.rows.map((row) => ({
      id: row.id,
      orderNumber: row.order_number,
      customerName: row.customer_name,
      customerMobile: row.customer_mobile,
      totalAmount: Number(row.total_amount),
      status: row.status,
      createdAt: row.created_at,
    }));
  }

  /**
   * Retrieve paginated audit logs with filtering (Admin only)
   */
  async getAuditLogs(query: QueryAuditLogsDto): Promise<AuditLogsListResponseDto> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (query.action && query.action.trim()) {
      params.push(query.action.trim().toUpperCase());
      conditions.push(`a.action = $${params.length}`);
    }

    if (query.entityType && query.entityType.trim()) {
      params.push(query.entityType.trim().toUpperCase());
      conditions.push(`a.entity_type = $${params.length}`);
    }

    if (query.entityId && query.entityId.trim()) {
      params.push(query.entityId.trim());
      conditions.push(`a.entity_id = $${params.length}`);
    }

    if (query.actorUserId && query.actorUserId.trim()) {
      params.push(query.actorUserId.trim());
      conditions.push(`a.actor_user_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countSql = `SELECT count(*)::int AS total FROM audit_logs a ${whereClause}`;
    const countRes = await this.databaseService.query<{ total: number }>(countSql, params);
    const totalRecords = Number(countRes.rows[0]?.total || 0);

    params.push(limit);
    const limitIdx = params.length;
    params.push(offset);
    const offsetIdx = params.length;

    const dataSql = `
      SELECT a.id, a.actor_user_id AS "actorUserId",
             u.full_name AS "actorName", u.email AS "actorEmail",
             a.action, a.entity_type AS "entityType", a.entity_id AS "entityId",
             a.old_values AS "oldValues", a.new_values AS "newValues",
             a.request_id AS "requestId", a.ip_address::text AS "ipAddress",
             a.created_at AS "createdAt"
      FROM audit_logs a
      LEFT JOIN users u ON a.actor_user_id = u.id
      ${whereClause}
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const dataRes = await this.databaseService.query(dataSql, params);

    return {
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit) || 1,
      currentPage: page,
      pageSize: limit,
      logs: dataRes.rows.map((row) => ({
        id: String(row.id),
        actorUserId: row.actorUserId,
        actorName: row.actorName,
        actorEmail: row.actorEmail,
        action: row.action,
        entityType: row.entityType,
        entityId: row.entityId,
        oldValues: row.oldValues,
        newValues: row.newValues,
        requestId: row.requestId,
        ipAddress: row.ipAddress,
        createdAt: row.createdAt,
      })),
    };
  }
}

