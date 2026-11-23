import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

export interface WhatsAppOrderDetails {
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  orderStatus?: string;
  recipientPhone?: string;
  itemCount?: number;
}

export interface WhatsAppMessagePayload {
  messaging_product: string;
  recipient_type: string;
  to: string;
  type: string;
  template: {
    name: string;
    language: { code: string };
    components: Array<{
      type: string;
      parameters: Array<{ type: string; text: string }>;
    }>;
  };
}

export interface IWhatsAppProvider {
  readonly name: string;
  readonly isEnabled: boolean;
  sendOrderAlert(
    details: WhatsAppOrderDetails,
    recipient: string,
  ): Promise<{ messageId: string }>;
}

export class DisabledWhatsAppProvider implements IWhatsAppProvider {
  readonly name = 'none';
  readonly isEnabled = false;

  async sendOrderAlert(
    _details: WhatsAppOrderDetails,
    _recipient: string,
  ): Promise<{ messageId: string }> {
    throw new Error(
      'WhatsApp integration is disabled (WHATSAPP_ENABLED=false, WHATSAPP_PROVIDER=none)',
    );
  }
}

export class MetaWhatsAppCloudProvider implements IWhatsAppProvider {
  readonly name = 'meta';
  readonly isEnabled = true;
  private readonly logger = new Logger(MetaWhatsAppCloudProvider.name);

  constructor(
    private readonly token: string,
    private readonly phoneId: string,
    private readonly templateName: string = 'kannimar_order_alert',
    private readonly templateLanguage: string = 'en_US',
  ) {}

  async sendOrderAlert(
    details: WhatsAppOrderDetails,
    recipient: string,
  ): Promise<{ messageId: string }> {
    const url = `https://graph.facebook.com/v21.0/${this.phoneId}/messages`;
    const payload: WhatsAppMessagePayload = {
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

    const resData: any = await response.json();

    if (!response.ok) {
      const errorMsg =
        resData?.error?.message || `WhatsApp API error HTTP ${response.status}`;
      const isRateLimit =
        response.status === 429 ||
        resData?.error?.code === 130429 ||
        resData?.error?.code === 80007;

      const err: any = new Error(errorMsg);
      err.status = response.status;
      err.isRateLimit = isRateLimit;
      throw err;
    }

    const wamid = resData?.messages?.[0]?.id || `wamid_${Date.now()}`;
    return { messageId: wamid };
  }
}

@Injectable()
export class WhatsAppNotificationService implements OnModuleInit {
  private readonly logger = new Logger(WhatsAppNotificationService.name);
  private provider: IWhatsAppProvider = new DisabledWhatsAppProvider();

  onModuleInit() {
    const isEnabled = process.env.WHATSAPP_ENABLED === 'true';
    const providerType = (process.env.WHATSAPP_PROVIDER || 'none').toLowerCase();
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (isEnabled && providerType === 'meta' && token && phoneId && token !== 'none') {
      const templateName =
        process.env.WHATSAPP_TEMPLATE_NAME || 'kannimar_order_alert';
      const templateLang =
        process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US';

      this.provider = new MetaWhatsAppCloudProvider(
        token,
        phoneId,
        templateName,
        templateLang,
      );
      this.logger.log('WhatsApp Cloud API integration enabled and configured');
    } else {
      this.provider = new DisabledWhatsAppProvider();
      this.logger.log(
        'WhatsApp notifications are disabled (WHATSAPP_ENABLED=false, WHATSAPP_PROVIDER=none). Zero external API calls will be made.',
      );
    }
  }

  get isEnabled(): boolean {
    return this.provider.isEnabled;
  }

  get providerName(): string {
    return this.provider.name;
  }

  /**
   * Inject or override provider (used for testing or swapping providers)
   */
  setProvider(provider: IWhatsAppProvider) {
    this.provider = provider;
  }

  /**
   * Format recipient to E.164 digits without '+'
   */
  formatRecipient(phone: string): string {
    const cleaned = (phone || '').replace(/\D/g, '');
    if (!cleaned || cleaned.length < 10) {
      throw new Error(`Invalid recipient phone number format: '${phone}'`);
    }
    // If 10 digits without country code, default to Indian country code '91'
    if (cleaned.length === 10) {
      return `91${cleaned}`;
    }
    return cleaned;
  }

  /**
   * Format Meta Cloud API template payload
   */
  generateTemplatePayload(
    details: WhatsAppOrderDetails,
    recipient: string,
  ): WhatsAppMessagePayload {
    const templateName =
      process.env.WHATSAPP_TEMPLATE_NAME || 'kannimar_order_alert';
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

  /**
   * Generate an optional WhatsApp Click-to-Chat link for manual administrative use
   * (e.g. administrator manually sending a message from phone or browser)
   */
  generateClickToChatLink(phone: string, text: string): string {
    const formattedPhone = this.formatRecipient(phone);
    const encodedText = encodeURIComponent(text);
    return `https://wa.me/${formattedPhone}?text=${encodedText}`;
  }

  /**
   * Helper to format a clear manual message text for an order
   */
  generateManualOrderAlertText(order: {
    orderNumber: string;
    customerName: string;
    totalAmount: number;
    status: string;
  }): string {
    const total = (Number(order.totalAmount) || 0).toFixed(2);
    return `Hello ${order.customerName}, this is KANNIMAR regarding your order #${order.orderNumber}. Total: ₹${total}. Status: ${order.status}. Thank you!`;
  }

  /**
   * Send WhatsApp order alert if provider is enabled
   */
  async sendOrderAlert(
    details: WhatsAppOrderDetails,
    recipientOverride?: string,
  ): Promise<{ messageId: string }> {
    if (!this.provider.isEnabled) {
      throw new Error(
        'WhatsApp provider is disabled (WHATSAPP_ENABLED=false, WHATSAPP_PROVIDER=none)',
      );
    }

    const adminTo =
      recipientOverride ||
      process.env.WHATSAPP_ADMIN_TO ||
      details.recipientPhone ||
      '919876543210';

    const formattedRecipient = this.formatRecipient(adminTo);
    return this.provider.sendOrderAlert(details, formattedRecipient);
  }
}
