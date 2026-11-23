"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var NotificationProcessorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationProcessorService = void 0;
const common_1 = require("@nestjs/common");
const crypto = __importStar(require("crypto"));
const database_service_1 = require("../../database/database.service");
const email_notification_service_1 = require("./email-notification.service");
const whatsapp_notification_service_1 = require("./whatsapp-notification.service");
let NotificationProcessorService = NotificationProcessorService_1 = class NotificationProcessorService {
    databaseService;
    emailService;
    whatsAppService;
    logger = new common_1.Logger(NotificationProcessorService_1.name);
    workerId = crypto.randomUUID();
    constructor(databaseService, emailService, whatsAppService) {
        this.databaseService = databaseService;
        this.emailService = emailService;
        this.whatsAppService = whatsAppService;
    }
    classifyFailure(error) {
        const msg = (error?.message || '').toLowerCase();
        if (error?.isRateLimit || error?.status === 429 || msg.includes('rate limit')) {
            return 'RATE_LIMIT';
        }
        if (msg.includes('timeout') ||
            msg.includes('econnrefused') ||
            msg.includes('network') ||
            msg.includes('econnreset')) {
            return 'NETWORK_TIMEOUT';
        }
        if (msg.includes('invalid recipient') ||
            msg.includes('recipient phone') ||
            msg.includes('email format')) {
            return 'INVALID_RECIPIENT';
        }
        return 'PROVIDER_ERROR';
    }
    async claimNextJob(jobId) {
        let sql;
        let params;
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
        }
        else {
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
            payload: typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
            attempts: row.attempts,
            maxAttempts: row.maxAttempts,
        };
    }
    async processJob(job) {
        try {
            const orderRes = await this.databaseService.query(`SELECT o.order_number, o.total_amount, o.delivery_address, o.status,
                u.full_name, u.email, u.mobile
         FROM orders o
         JOIN users u ON o.user_id = u.id
         WHERE o.id = $1
         LIMIT 1`, [job.orderId]);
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
                    await this.databaseService.query(`UPDATE notification_outbox
             SET status = 'SKIPPED',
                 provider_message_id = 'email_disabled',
                 last_error = 'Email provider is disabled (EMAIL_ENABLED=false)',
                 failure_category = 'PROVIDER_DISABLED',
                 lease_id = NULL,
                 lease_expires_at = NULL,
                 updated_at = now()
             WHERE id = $1`, [job.id]);
                    return true;
                }
                const itemsRes = await this.databaseService.query(`SELECT product_name_snapshot AS "productName", quantity, unit_price AS "unitPrice", line_total AS "lineTotal"
           FROM order_items
           WHERE order_id = $1
           ORDER BY id ASC`, [job.orderId]);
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
            }
            else if (job.channel === 'WHATSAPP') {
                if (!this.whatsAppService.isEnabled) {
                    await this.databaseService.query(`UPDATE notification_outbox
             SET status = 'SKIPPED',
                 provider_message_id = 'whatsapp_disabled',
                 last_error = 'WhatsApp provider is disabled (WHATSAPP_ENABLED=false)',
                 failure_category = 'PROVIDER_DISABLED',
                 lease_id = NULL,
                 lease_expires_at = NULL,
                 updated_at = now()
             WHERE id = $1`, [job.id]);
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
            }
            else {
                throw new Error(`Unsupported channel: ${job.channel}`);
            }
            await this.databaseService.query(`UPDATE notification_outbox
         SET status = 'SENT',
             sent_at = now(),
             provider_message_id = $1,
             lease_id = NULL,
             lease_expires_at = NULL,
             last_error = NULL,
             failure_category = NULL,
             updated_at = now()
         WHERE id = $2`, [providerMessageId, job.id]);
            return true;
        }
        catch (err) {
            const failureCategory = this.classifyFailure(err);
            const errorMessage = err?.message?.substring(0, 500) || 'Unknown error';
            if (job.attempts >= job.maxAttempts) {
                await this.databaseService.query(`UPDATE notification_outbox
           SET status = 'FAILED',
               last_error = $1,
               failure_category = $2,
               lease_id = NULL,
               lease_expires_at = NULL,
               updated_at = now()
           WHERE id = $3`, [errorMessage, failureCategory, job.id]);
            }
            else {
                const backoffSeconds = Math.min(3600, Math.pow(2, job.attempts) * 10);
                await this.databaseService.query(`UPDATE notification_outbox
           SET status = 'FAILED',
               next_attempt_at = now() + ($1 * interval '1 second'),
               last_error = $2,
               failure_category = $3,
               lease_id = NULL,
               lease_expires_at = NULL,
               updated_at = now()
           WHERE id = $4`, [backoffSeconds, errorMessage, failureCategory, job.id]);
            }
            return false;
        }
    }
    async processJobById(jobId) {
        const job = await this.claimNextJob(jobId);
        if (!job)
            return false;
        return this.processJob(job);
    }
    async processPendingJobs(batchSize = 10) {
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
            }
            else {
                failed++;
            }
        }
        return { claimed, succeeded, failed };
    }
};
exports.NotificationProcessorService = NotificationProcessorService;
exports.NotificationProcessorService = NotificationProcessorService = NotificationProcessorService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        email_notification_service_1.EmailNotificationService,
        whatsapp_notification_service_1.WhatsAppNotificationService])
], NotificationProcessorService);
//# sourceMappingURL=notification-processor.service.js.map