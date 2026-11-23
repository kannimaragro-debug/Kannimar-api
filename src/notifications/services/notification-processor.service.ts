import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { DatabaseService } from '../../database/database.service';
import { EmailNotificationService } from './email-notification.service';
import { WhatsAppNotificationService } from './whatsapp-notification.service';

export interface ProcessOutboxResult {
  claimed: number;
  succeeded: number;
  failed: number;
}

@Injectable()
export class NotificationProcessorService {
  private readonly logger = new Logger(NotificationProcessorService.name);
  private readonly workerId = crypto.randomUUID();

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly emailService: EmailNotificationService,
    private readonly whatsAppService: WhatsAppNotificationService,
  ) {}

  /**
   * Classify error into a failure category for monitoring
   */
  private classifyFailure(error: any): string {
    const msg = (error?.message || '').toLowerCase();
    if (error?.isRateLimit || error?.status === 429 || msg.includes('rate limit')) {
      return 'RATE_LIMIT';
    }
    if (
      msg.includes('timeout') ||
      msg.includes('econnrefused') ||
      msg.includes('network') ||
      msg.includes('econnreset')
    ) {
      return 'NETWORK_TIMEOUT';
    }
    if (
      msg.includes('invalid recipient') ||
      msg.includes('recipient phone') ||
      msg.includes('email format')
    ) {
      return 'INVALID_RECIPIENT';
    }
    return 'PROVIDER_ERROR';
  }

  /**
   * Atomically claim the next eligible outbox job
   * Supports concurrency safety (SKIP LOCKED) and crashed worker lease recovery
   */
  async claimNextJob(jobId?: string): Promise<{
    id: string;
    orderId: string;
    channel: string;
    recipient: string;
    templateKey: string;
    payload: any;
    attempts: number;
    maxAttempts: number;
  } | null> {
    let sql: string;
    let params: unknown[];

    if (jobId) {
      sql = `
        UPDATE notification_outbox
        SET status = 'PROCESSING',
            lease_id = $1,
            lease_expires_at = now() + interval '5 minutes',
            last_attempted_at = now(),
            attempts = attempts + 1,
            updated_at = now()
        WHERE id = $2 AND (
          (status = 'PENDING' AND next_attempt_at <= now())
          OR (status = 'FAILED' AND attempts < max_attempts AND next_attempt_at <= now())
          OR (status = 'PROCESSING' AND lease_expires_at < now())
        )
        RETURNING id, order_id AS "orderId", channel, recipient,
                  template_key AS "templateKey", payload, attempts, max_attempts AS "maxAttempts"
      `;
      params = [this.workerId, jobId];
    } else {
      sql = `
        UPDATE notification_outbox
        SET status = 'PROCESSING',
            lease_id = $1,
            lease_expires_at = now() + interval '5 minutes',
            last_attempted_at = now(),
            attempts = attempts + 1,
            updated_at = now()
        WHERE id = (
          SELECT id FROM notification_outbox
          WHERE (
            (status = 'PENDING' AND next_attempt_at <= now())
            OR (status = 'FAILED' AND attempts < max_attempts AND next_attempt_at <= now())
            OR (status = 'PROCESSING' AND lease_expires_at < now())
          )
          ORDER BY next_attempt_at ASC, created_at ASC
          FOR UPDATE SKIP LOCKED
          LIMIT 1
        )
        RETURNING id, order_id AS "orderId", channel, recipient,
                  template_key AS "templateKey", payload, attempts, max_attempts AS "maxAttempts"
      `;
      params = [this.workerId];
    }

    const res = await this.databaseService.query(sql, params);

    if (res.rows.length === 0) {
      return null;
    }

    const row = res.rows[0];
    return {
      id: row.id,
      orderId: row.orderId,
      channel: row.channel,
      recipient: row.recipient,
      templateKey: row.templateKey,
      payload:
        typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
      attempts: row.attempts,
      maxAttempts: row.maxAttempts,
    };
  }

  /**
   * Process a single claimed job
   */
  async processJob(job: {
    id: string;
    orderId: string;
    channel: string;
    recipient: string;
    payload: any;
    attempts: number;
    maxAttempts: number;
  }): Promise<boolean> {
    try {
      // Fetch fresh order details if needed for templates
      const orderRes = await this.databaseService.query(
        `SELECT o.order_number, o.total_amount, o.delivery_address, o.status,
                u.full_name, u.email, u.mobile
         FROM orders o
         JOIN users u ON o.user_id = u.id
         WHERE o.id = $1
         LIMIT 1`,
        [job.orderId],
      );

      const orderData = orderRes.rows[0];
      const orderNumber = orderData?.order_number || job.payload?.orderNumber || 'UNKNOWN';
      const customerName = orderData?.full_name || job.payload?.customerName || 'Customer';
      const customerEmail = orderData?.email || job.recipient;
      const customerMobile = orderData?.mobile || '';
      const totalAmount = Number(orderData?.total_amount || job.payload?.totalAmount || 0);
      const deliveryAddress = orderData?.delivery_address
        ? typeof orderData.delivery_address === 'string'
          ? JSON.parse(orderData.delivery_address)
          : orderData.delivery_address
        : {};

      let providerMessageId = '';

      if (job.channel === 'EMAIL') {
        if (!this.emailService.isEnabled) {
          // Email provider is disabled. Mark cleanly as SKIPPED to prevent endless retries and make zero external network calls.
          await this.databaseService.query(
            `UPDATE notification_outbox
             SET status = 'SKIPPED',
                 provider_message_id = 'email_disabled',
                 last_error = 'Email provider is disabled (EMAIL_ENABLED=false)',
                 failure_category = 'PROVIDER_DISABLED',
                 lease_id = NULL,
                 lease_expires_at = NULL,
                 updated_at = now()
             WHERE id = $1`,
            [job.id],
          );
          return true;
        }

        const itemsRes = await this.databaseService.query(
          `SELECT product_name_snapshot AS "productName", quantity, unit_price AS "unitPrice", line_total AS "lineTotal"
           FROM order_items
           WHERE order_id = $1
           ORDER BY id ASC`,
          [job.orderId],
        );

        const emailDetails = {
          orderNumber,
          customerName,
          customerEmail,
          customerMobile,
          totalAmount,
          deliveryAddress,
          items: itemsRes.rows.map((r) => ({
            productName: r.productName,
            quantity: Number(r.quantity),
            unitPrice: Number(r.unitPrice),
            lineTotal: Number(r.lineTotal),
          })),
          status: orderData?.status || 'INITIATED',
          paymentMethod: 'Manual',
        };

        const result = await this.emailService.sendOrderEmail(emailDetails);
        providerMessageId = result.messageId;
      } else if (job.channel === 'WHATSAPP') {
        if (!this.whatsAppService.isEnabled) {
          // WhatsApp provider is disabled. Mark cleanly as SKIPPED to prevent endless retries and make zero external API calls.
          await this.databaseService.query(
            `UPDATE notification_outbox
             SET status = 'SKIPPED',
                 provider_message_id = 'whatsapp_disabled',
                 last_error = 'WhatsApp provider is disabled (WHATSAPP_ENABLED=false)',
                 failure_category = 'PROVIDER_DISABLED',
                 lease_id = NULL,
                 lease_expires_at = NULL,
                 updated_at = now()
             WHERE id = $1`,
            [job.id],
          );
          return true;
        }

        const result = await this.whatsAppService.sendOrderAlert({
          orderNumber,
          customerName,
          totalAmount,
          orderStatus: orderData?.status || 'INITIATED',
          recipientPhone: job.recipient,
        });
        providerMessageId = result.messageId;
      } else {
        throw new Error(`Unsupported channel: ${job.channel}`);
      }

      // Mark SENT
      await this.databaseService.query(
        `UPDATE notification_outbox
         SET status = 'SENT',
             sent_at = now(),
             provider_message_id = $1,
             lease_id = NULL,
             lease_expires_at = NULL,
             last_error = NULL,
             failure_category = NULL,
             updated_at = now()
         WHERE id = $2`,
        [providerMessageId, job.id],
      );

      return true;
    } catch (err: any) {
      const failureCategory = this.classifyFailure(err);
      const errorMessage = err?.message?.substring(0, 500) || 'Unknown error';

      if (job.attempts >= job.maxAttempts) {
        // Permanent failure (no infinite retries)
        await this.databaseService.query(
          `UPDATE notification_outbox
           SET status = 'FAILED',
               last_error = $1,
               failure_category = $2,
               lease_id = NULL,
               lease_expires_at = NULL,
               updated_at = now()
           WHERE id = $3`,
          [errorMessage, failureCategory, job.id],
        );
      } else {
        // Exponential backoff: 2^attempts * 10 seconds capped at 1 hour
        const backoffSeconds = Math.min(3600, Math.pow(2, job.attempts) * 10);
        await this.databaseService.query(
          `UPDATE notification_outbox
           SET status = 'FAILED',
               next_attempt_at = now() + ($1 * interval '1 second'),
               last_error = $2,
               failure_category = $3,
               lease_id = NULL,
               lease_expires_at = NULL,
               updated_at = now()
           WHERE id = $4`,
          [backoffSeconds, errorMessage, failureCategory, job.id],
        );
      }

      return false;
    }
  }

  /**
   * Process a specific job by its ID
   */
  async processJobById(jobId: string): Promise<boolean> {
    const job = await this.claimNextJob(jobId);
    if (!job) return false;
    return this.processJob(job);
  }

  /**
   * Process a batch of pending/failed/expired notification outbox jobs
   */
  async processPendingJobs(batchSize = 10): Promise<ProcessOutboxResult> {
    let claimed = 0;
    let succeeded = 0;
    let failed = 0;

    for (let i = 0; i < batchSize; i++) {
      const job = await this.claimNextJob();
      if (!job) {
        break;
      }

      claimed++;
      const success = await this.processJob(job);
      if (success) {
        succeeded++;
      } else {
        failed++;
      }
    }

    return { claimed, succeeded, failed };
  }
}
