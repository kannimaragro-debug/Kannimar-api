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
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../database/database.service");
const ip_util_1 = require("../../auth/utils/ip.util");
let NotificationsService = class NotificationsService {
    databaseService;
    constructor(databaseService) {
        this.databaseService = databaseService;
    }
    isValidUuid(id) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return !!id && uuidRegex.test(id);
    }
    async getNotifications(query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
        const offset = (page - 1) * limit;
        const conditions = [];
        const params = [];
        if (query.channel) {
            params.push(query.channel);
            conditions.push(`n.channel = $${params.length}`);
        }
        if (query.status) {
            params.push(query.status);
            conditions.push(`n.status = $${params.length}`);
        }
        if (query.search && query.search.trim()) {
            params.push(`%${query.search.trim().toLowerCase()}%`);
            const idx = params.length;
            conditions.push(`(lower(o.order_number) LIKE $${idx} OR lower(n.recipient) LIKE $${idx})`);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const countSql = `
      SELECT count(*)::int AS total
      FROM notification_outbox n
      LEFT JOIN orders o ON n.order_id = o.id
      ${whereClause}
    `;
        const countRes = await this.databaseService.query(countSql, params);
        const totalRecords = Number(countRes.rows[0]?.total || 0);
        params.push(limit);
        const limitIdx = params.length;
        params.push(offset);
        const offsetIdx = params.length;
        const dataSql = `
      SELECT n.id, n.order_id AS "orderId", o.order_number AS "orderNumber",
             n.channel, n.recipient, n.template_key AS "templateKey",
             n.status, n.attempts, n.max_attempts AS "maxAttempts",
             n.failure_category AS "failureCategory", n.last_error AS "lastError",
             n.provider_message_id AS "providerMessageId",
             n.last_attempted_at AS "lastAttemptedAt", n.sent_at AS "sentAt",
             n.next_attempt_at AS "nextAttemptAt", n.created_at AS "createdAt"
      FROM notification_outbox n
      LEFT JOIN orders o ON n.order_id = o.id
      ${whereClause}
      ORDER BY n.created_at DESC, n.id DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;
        const dataRes = await this.databaseService.query(dataSql, params);
        const notifications = dataRes.rows.map((row) => ({
            id: row.id,
            orderId: row.orderId,
            orderNumber: row.orderNumber || undefined,
            channel: row.channel,
            recipient: row.recipient,
            templateKey: row.templateKey,
            status: row.status,
            attempts: Number(row.attempts),
            maxAttempts: Number(row.maxAttempts),
            failureCategory: row.failureCategory || null,
            lastError: row.lastError || null,
            providerMessageId: row.providerMessageId || null,
            lastAttemptedAt: row.lastAttemptedAt || null,
            sentAt: row.sentAt || null,
            nextAttemptAt: row.nextAttemptAt,
            createdAt: row.createdAt,
        }));
        return {
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit) || 1,
            currentPage: page,
            pageSize: limit,
            notifications,
        };
    }
    async getNotificationById(id) {
        if (!this.isValidUuid(id)) {
            throw new common_1.NotFoundException(`Notification with ID '${id}' not found`);
        }
        const sql = `
      SELECT n.id, n.order_id AS "orderId", o.order_number AS "orderNumber",
             n.channel, n.recipient, n.template_key AS "templateKey",
             n.payload, n.status, n.attempts, n.max_attempts AS "maxAttempts",
             n.failure_category AS "failureCategory", n.last_error AS "lastError",
             n.provider_message_id AS "providerMessageId",
             n.last_attempted_at AS "lastAttemptedAt", n.sent_at AS "sentAt",
             n.next_attempt_at AS "nextAttemptAt", n.created_at AS "createdAt"
      FROM notification_outbox n
      LEFT JOIN orders o ON n.order_id = o.id
      WHERE n.id = $1
      LIMIT 1
    `;
        const res = await this.databaseService.query(sql, [id]);
        if (res.rows.length === 0) {
            throw new common_1.NotFoundException(`Notification with ID '${id}' not found`);
        }
        const row = res.rows[0];
        return {
            id: row.id,
            orderId: row.orderId,
            orderNumber: row.orderNumber || undefined,
            channel: row.channel,
            recipient: row.recipient,
            templateKey: row.templateKey,
            payload: typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
            status: row.status,
            attempts: Number(row.attempts),
            maxAttempts: Number(row.maxAttempts),
            failureCategory: row.failureCategory || null,
            lastError: row.lastError || null,
            providerMessageId: row.providerMessageId || null,
            lastAttemptedAt: row.lastAttemptedAt || null,
            sentAt: row.sentAt || null,
            nextAttemptAt: row.nextAttemptAt,
            createdAt: row.createdAt,
        };
    }
    async retryNotification(id, adminUserId, ip) {
        if (!this.isValidUuid(id)) {
            throw new common_1.NotFoundException(`Notification with ID '${id}' not found`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        const checkRes = await this.databaseService.query(`SELECT status, channel, order_id FROM notification_outbox WHERE id = $1`, [
            id,
        ]);
        if (checkRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Notification with ID '${id}' not found`);
        }
        const current = checkRes.rows[0];
        if (current.status !== 'FAILED') {
            throw new common_1.BadRequestException(`Only FAILED notifications can be manually retried. Current status is '${current.status}'`);
        }
        await this.databaseService.query(`UPDATE notification_outbox
       SET status = 'PENDING',
           next_attempt_at = now(),
           lease_id = NULL,
           lease_expires_at = NULL,
           updated_at = now()
       WHERE id = $1`, [id]);
        await this.databaseService.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
       VALUES ($1, 'NOTIFICATION_RETRY_REQUESTED', 'NOTIFICATION_OUTBOX', $2, $3, $4, $5)`, [
            adminUserId,
            id,
            JSON.stringify({ status: 'FAILED' }),
            JSON.stringify({ status: 'PENDING', resetBy: adminUserId }),
            sanitizedIp,
        ]);
        return this.getNotificationById(id);
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map