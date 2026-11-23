import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { QueryNotificationsDto } from '../dto/query-notifications.dto';
import {
  NotificationDetailsDto,
  NotificationListResponseDto,
  NotificationSummaryDto,
} from '../dto/notification-response.dto';
import { sanitizeClientIp } from '../../auth/utils/ip.util';

@Injectable()
export class NotificationsService {
  constructor(private readonly databaseService: DatabaseService) {}

  private isValidUuid(id: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return !!id && uuidRegex.test(id);
  }

  /**
   * List paginated notification outbox jobs with filtering (Admin only)
   */
  async getNotifications(
    query: QueryNotificationsDto,
  ): Promise<NotificationListResponseDto> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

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
      conditions.push(
        `(lower(o.order_number) LIKE $${idx} OR lower(n.recipient) LIKE $${idx})`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countSql = `
      SELECT count(*)::int AS total
      FROM notification_outbox n
      LEFT JOIN orders o ON n.order_id = o.id
      ${whereClause}
    `;

    const countRes = await this.databaseService.query<{ total: number }>(
      countSql,
      params,
    );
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

    const notifications: NotificationSummaryDto[] = dataRes.rows.map((row) => ({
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

  /**
   * Retrieve notification details by ID (Admin only)
   */
  async getNotificationById(id: string): Promise<NotificationDetailsDto> {
    if (!this.isValidUuid(id)) {
      throw new NotFoundException(`Notification with ID '${id}' not found`);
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
      throw new NotFoundException(`Notification with ID '${id}' not found`);
    }

    const row = res.rows[0];
    return {
      id: row.id,
      orderId: row.orderId,
      orderNumber: row.orderNumber || undefined,
      channel: row.channel,
      recipient: row.recipient,
      templateKey: row.templateKey,
      payload:
        typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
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

  /**
   * Manually retry an eligible failed notification (Admin only)
   */
  async retryNotification(
    id: string,
    adminUserId?: string,
    ip?: string,
  ): Promise<NotificationDetailsDto> {
    if (!this.isValidUuid(id)) {
      throw new NotFoundException(`Notification with ID '${id}' not found`);
    }

    const sanitizedIp = sanitizeClientIp(ip);

    const checkRes = await this.databaseService.query<{
      status: string;
      channel: string;
      order_id: string;
    }>(`SELECT status, channel, order_id FROM notification_outbox WHERE id = $1`, [
      id,
    ]);

    if (checkRes.rows.length === 0) {
      throw new NotFoundException(`Notification with ID '${id}' not found`);
    }

    const current = checkRes.rows[0];
    if (current.status !== 'FAILED') {
      throw new BadRequestException(
        `Only FAILED notifications can be manually retried. Current status is '${current.status}'`,
      );
    }

    // Reset status to PENDING and next_attempt_at to now
    await this.databaseService.query(
      `UPDATE notification_outbox
       SET status = 'PENDING',
           next_attempt_at = now(),
           lease_id = NULL,
           lease_expires_at = NULL,
           updated_at = now()
       WHERE id = $1`,
      [id],
    );

    // Audit log
    await this.databaseService.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
       VALUES ($1, 'NOTIFICATION_RETRY_REQUESTED', 'NOTIFICATION_OUTBOX', $2, $3, $4, $5)`,
      [
        adminUserId,
        id,
        JSON.stringify({ status: 'FAILED' }),
        JSON.stringify({ status: 'PENDING', resetBy: adminUserId }),
        sanitizedIp,
      ],
    );

    return this.getNotificationById(id);
  }
}

