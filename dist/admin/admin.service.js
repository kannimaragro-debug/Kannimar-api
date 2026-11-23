"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../database/database.service");
const timezone_util_1 = require("../common/utils/timezone.util");
let AdminService = class AdminService {
    databaseService;
    constructor(databaseService) {
        this.databaseService = databaseService;
    }
    async getDashboardMetrics() {
        const { startOfCurrentMonthUtc, startOfNextMonthUtc } = (0, timezone_util_1.getKolkataMonthBoundaries)();
        const sql = `
      SELECT
        (SELECT count(*)::int FROM orders) AS total_orders,
        (SELECT coalesce(sum(amount), 0)::numeric(12,2) FROM payments WHERE status = 'RECEIVED') AS total_amount_received,
        (SELECT count(*)::int FROM orders WHERE created_at >= $1 AND created_at < $2) AS this_month_orders,
        (SELECT coalesce(sum(amount), 0)::numeric(12,2) FROM payments WHERE status = 'RECEIVED' AND COALESCE(verified_at, received_at) >= $1 AND COALESCE(verified_at, received_at) < $2) AS this_month_amount_received,
        (SELECT count(*)::int FROM users WHERE role = 'CUSTOMER') AS total_customers,
        (SELECT count(*)::int FROM products) AS total_products
    `;
        const res = await this.databaseService.query(sql, [startOfCurrentMonthUtc, startOfNextMonthUtc]);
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
    async getLatestOrders(limit = 10) {
        const safeLimit = Math.min(Math.max(1, limit), 20);
        const sql = `
      SELECT o.id, o.order_number, u.full_name AS customer_name,
             u.mobile AS customer_mobile, o.total_amount, o.status, o.created_at
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $1
    `;
        const res = await this.databaseService.query(sql, [safeLimit]);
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
    async getAuditLogs(query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
        const offset = (page - 1) * limit;
        const conditions = [];
        const params = [];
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
        const countRes = await this.databaseService.query(countSql, params);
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
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], AdminService);
//# sourceMappingURL=admin.service.js.map