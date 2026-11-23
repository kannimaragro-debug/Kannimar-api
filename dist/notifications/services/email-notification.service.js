"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var EmailNotificationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailNotificationService = void 0;
const common_1 = require("@nestjs/common");
const nodemailer_1 = __importDefault(require("nodemailer"));
function escapeHtml(str) {
    if (str === null || str === undefined)
        return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
let EmailNotificationService = EmailNotificationService_1 = class EmailNotificationService {
    logger = new common_1.Logger(EmailNotificationService_1.name);
    transporter = null;
    isConfigured = false;
    onModuleInit() {
        const isEnabled = process.env.EMAIL_ENABLED === 'true';
        if (!isEnabled) {
            this.isConfigured = false;
            this.transporter = null;
            this.logger.log('Email notifications are disabled (EMAIL_ENABLED=false). Zero external SMTP connections will be made.');
            return;
        }
        const host = process.env.SMTP_HOST;
        const port = Number(process.env.SMTP_PORT) || 587;
        const secure = process.env.SMTP_SECURE === 'true';
        const user = process.env.SMTP_USER;
        const pass = process.env.SMTP_PASSWORD;
        if (host && user && pass) {
            this.transporter = nodemailer_1.default.createTransport({
                host,
                port,
                secure,
                auth: { user, pass },
            });
            this.isConfigured = true;
            this.logger.log(`SMTP transporter configured for ${host}:${port}`);
        }
        else {
            this.logger.warn('EMAIL_ENABLED=true but SMTP credentials are incomplete; EmailNotificationService running in mock/offline mode.');
            this.isConfigured = false;
        }
    }
    get isEnabled() {
        return (process.env.EMAIL_ENABLED === 'true' || !!this.transporter) && this.isConfigured;
    }
    setTransporter(customTransporter) {
        this.transporter = customTransporter;
        this.isConfigured = true;
    }
    generateOrderEmailHtml(data) {
        const safeOrderNumber = escapeHtml(data.orderNumber);
        const safeCustomerName = escapeHtml(data.customerName);
        const safeCustomerEmail = escapeHtml(data.customerEmail);
        const safeCustomerMobile = escapeHtml(data.customerMobile);
        const safeTotal = (Number(data.totalAmount) || 0).toFixed(2);
        const safeStatus = escapeHtml(data.status || 'INITIATED');
        const safePaymentMethod = escapeHtml(data.paymentMethod || 'Manual');
        const safeDate = escapeHtml(data.orderDate ? new Date(data.orderDate).toUTCString() : new Date().toUTCString());
        const addr = data.deliveryAddress || {};
        const safeAddress = escapeHtml([
            addr.recipientName,
            addr.line1,
            addr.line2,
            `${addr.city || ''}, ${addr.state || ''} ${addr.postalCode || ''}`.trim(),
            addr.country || 'India',
            addr.mobile ? `Phone: ${addr.mobile}` : '',
        ]
            .filter(Boolean)
            .join(', '));
        const itemsRows = (data.items || [])
            .map((item) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(item.productName)}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${Number(item.quantity)}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">₹${Number(item.unitPrice).toFixed(2)}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">₹${Number(item.lineTotal).toFixed(2)}</td>
        </tr>`)
            .join('');
        return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Confirmation - ${safeOrderNumber}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: #fff; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
    <h2 style="color: #2c5e2e;">KANNIMAR Order Confirmation</h2>
    <p>Dear <strong>${safeCustomerName}</strong>,</p>
    <p>Thank you for your order! Your order has been recorded with status <strong>${safeStatus}</strong>.</p>
    
    <div style="background: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0;">
      <p style="margin: 4px 0;"><strong>Order Number:</strong> ${safeOrderNumber}</p>
      <p style="margin: 4px 0;"><strong>Order Date:</strong> ${safeDate}</p>
      <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${safePaymentMethod}</p>
      <p style="margin: 4px 0;"><strong>Order Status:</strong> ${safeStatus}</p>
      <p style="margin: 4px 0;"><strong>Customer Mobile:</strong> ${safeCustomerMobile}</p>
      <p style="margin: 4px 0;"><strong>Customer Email:</strong> ${safeCustomerEmail}</p>
      <p style="margin: 4px 0;"><strong>Delivery Address:</strong> ${safeAddress}</p>
    </div>

    <h3>Order Items</h3>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
      <thead>
        <tr style="background: #f2f2f2;">
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Product</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: center;">Qty</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Unit Price</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Line Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRows}
      </tbody>
      <tfoot>
        <tr style="font-weight: bold; background: #fdfdfd;">
          <td colspan="3" style="padding: 8px; border: 1px solid #ddd; text-align: right;">Total Amount:</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">₹${safeTotal}</td>
        </tr>
      </tfoot>
    </table>

    <p style="font-size: 13px; color: #777;">
      If you have questions regarding manual payment or shipping, please reply to this email or contact support.
    </p>
  </div>
</body>
</html>`;
    }
    async sendOrderEmail(data) {
        const fromAddress = process.env.MAIL_FROM || 'no-reply@kannimar.com';
        const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
        const recipients = [data.customerEmail];
        if (adminEmail && adminEmail !== data.customerEmail) {
            recipients.push(adminEmail);
        }
        const html = this.generateOrderEmailHtml(data);
        const subject = `Order Confirmation #${data.orderNumber} - KANNIMAR`;
        if (!this.transporter) {
            if (process.env.EMAIL_ENABLED !== 'true') {
                throw new Error('Email notifications are disabled (EMAIL_ENABLED=false)');
            }
            const mockId = `mock_smtp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
            this.logger.log(`[MOCK SMTP] Order email dispatched for #${data.orderNumber} to ${recipients.join(', ')} (ID: ${mockId})`);
            return { messageId: mockId };
        }
        try {
            const info = await this.transporter.sendMail({
                from: fromAddress,
                to: recipients.join(', '),
                subject,
                html,
            });
            return { messageId: info.messageId || `smtp_${Date.now()}` };
        }
        catch (err) {
            this.logger.error(`SMTP delivery failed for #${data.orderNumber}:`, err?.message);
            throw err;
        }
    }
};
exports.EmailNotificationService = EmailNotificationService;
exports.EmailNotificationService = EmailNotificationService = EmailNotificationService_1 = __decorate([
    (0, common_1.Injectable)()
], EmailNotificationService);
//# sourceMappingURL=email-notification.service.js.map