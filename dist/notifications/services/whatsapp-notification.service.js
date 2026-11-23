"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var WhatsAppNotificationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsAppNotificationService = exports.MetaWhatsAppCloudProvider = exports.DisabledWhatsAppProvider = void 0;
const common_1 = require("@nestjs/common");
class DisabledWhatsAppProvider {
    name = 'none';
    isEnabled = false;
    async sendOrderAlert(_details, _recipient) {
        throw new Error('WhatsApp integration is disabled (WHATSAPP_ENABLED=false, WHATSAPP_PROVIDER=none)');
    }
}
exports.DisabledWhatsAppProvider = DisabledWhatsAppProvider;
class MetaWhatsAppCloudProvider {
    token;
    phoneId;
    templateName;
    templateLanguage;
    name = 'meta';
    isEnabled = true;
    logger = new common_1.Logger(MetaWhatsAppCloudProvider.name);
    constructor(token, phoneId, templateName = 'kannimar_order_alert', templateLanguage = 'en_US') {
        this.token = token;
        this.phoneId = phoneId;
        this.templateName = templateName;
        this.templateLanguage = templateLanguage;
    }
    async sendOrderAlert(details, recipient) {
        const url = `https://graph.facebook.com/v21.0/${this.phoneId}/messages`;
        const payload = {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipient,
            type: 'template',
            template: {
                name: this.templateName,
                language: { code: this.templateLanguage },
                components: [
                    {
                        type: 'body',
                        parameters: [
                            { type: 'text', text: String(details.orderNumber) },
                            { type: 'text', text: String(details.customerName) },
                            {
                                type: 'text',
                                text: `₹${(Number(details.totalAmount) || 0).toFixed(2)}`,
                            },
                            { type: 'text', text: String(details.orderStatus || 'INITIATED') },
                        ],
                    },
                ],
            },
        };
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.token}`,
            },
            body: JSON.stringify(payload),
        });
        const resData = await response.json();
        if (!response.ok) {
            const errorMsg = resData?.error?.message || `WhatsApp API error HTTP ${response.status}`;
            const isRateLimit = response.status === 429 ||
                resData?.error?.code === 130429 ||
                resData?.error?.code === 80007;
            const err = new Error(errorMsg);
            err.status = response.status;
            err.isRateLimit = isRateLimit;
            throw err;
        }
        const wamid = resData?.messages?.[0]?.id || `wamid_${Date.now()}`;
        return { messageId: wamid };
    }
}
exports.MetaWhatsAppCloudProvider = MetaWhatsAppCloudProvider;
let WhatsAppNotificationService = WhatsAppNotificationService_1 = class WhatsAppNotificationService {
    logger = new common_1.Logger(WhatsAppNotificationService_1.name);
    provider = new DisabledWhatsAppProvider();
    onModuleInit() {
        const isEnabled = process.env.WHATSAPP_ENABLED === 'true';
        const providerType = (process.env.WHATSAPP_PROVIDER || 'none').toLowerCase();
        const token = process.env.WHATSAPP_ACCESS_TOKEN;
        const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
        if (isEnabled && providerType === 'meta' && token && phoneId && token !== 'none') {
            const templateName = process.env.WHATSAPP_TEMPLATE_NAME || 'kannimar_order_alert';
            const templateLang = process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US';
            this.provider = new MetaWhatsAppCloudProvider(token, phoneId, templateName, templateLang);
            this.logger.log('WhatsApp Cloud API integration enabled and configured');
        }
        else {
            this.provider = new DisabledWhatsAppProvider();
            this.logger.log('WhatsApp notifications are disabled (WHATSAPP_ENABLED=false, WHATSAPP_PROVIDER=none). Zero external API calls will be made.');
        }
    }
    get isEnabled() {
        return this.provider.isEnabled;
    }
    get providerName() {
        return this.provider.name;
    }
    setProvider(provider) {
        this.provider = provider;
    }
    formatRecipient(phone) {
        const cleaned = (phone || '').replace(/\D/g, '');
        if (!cleaned || cleaned.length < 10) {
            throw new Error(`Invalid recipient phone number format: '${phone}'`);
        }
        if (cleaned.length === 10) {
            return `91${cleaned}`;
        }
        return cleaned;
    }
    generateTemplatePayload(details, recipient) {
        const templateName = process.env.WHATSAPP_TEMPLATE_NAME || 'kannimar_order_alert';
        const languageCode = process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US';
        const formattedTo = this.formatRecipient(recipient);
        const orderNum = String(details.orderNumber);
        const customer = String(details.customerName);
        const total = `₹${(Number(details.totalAmount) || 0).toFixed(2)}`;
        const status = String(details.orderStatus || 'INITIATED');
        return {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: formattedTo,
            type: 'template',
            template: {
                name: templateName,
                language: { code: languageCode },
                components: [
                    {
                        type: 'body',
                        parameters: [
                            { type: 'text', text: orderNum },
                            { type: 'text', text: customer },
                            { type: 'text', text: total },
                            { type: 'text', text: status },
                        ],
                    },
                ],
            },
        };
    }
    generateClickToChatLink(phone, text) {
        const formattedPhone = this.formatRecipient(phone);
        const encodedText = encodeURIComponent(text);
        return `https://wa.me/${formattedPhone}?text=${encodedText}`;
    }
    generateManualOrderAlertText(order) {
        const total = (Number(order.totalAmount) || 0).toFixed(2);
        return `Hello ${order.customerName}, this is KANNIMAR regarding your order #${order.orderNumber}. Total: ₹${total}. Status: ${order.status}. Thank you!`;
    }
    async sendOrderAlert(details, recipientOverride) {
        if (!this.provider.isEnabled) {
            throw new Error('WhatsApp provider is disabled (WHATSAPP_ENABLED=false, WHATSAPP_PROVIDER=none)');
        }
        const adminTo = recipientOverride ||
            process.env.WHATSAPP_ADMIN_TO ||
            details.recipientPhone ||
            '919876543210';
        const formattedRecipient = this.formatRecipient(adminTo);
        return this.provider.sendOrderAlert(details, formattedRecipient);
    }
};
exports.WhatsAppNotificationService = WhatsAppNotificationService;
exports.WhatsAppNotificationService = WhatsAppNotificationService = WhatsAppNotificationService_1 = __decorate([
    (0, common_1.Injectable)()
], WhatsAppNotificationService);
//# sourceMappingURL=whatsapp-notification.service.js.map