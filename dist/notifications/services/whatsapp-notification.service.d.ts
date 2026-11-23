import { OnModuleInit } from '@nestjs/common';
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
        language: {
            code: string;
        };
        components: Array<{
            type: string;
            parameters: Array<{
                type: string;
                text: string;
            }>;
        }>;
    };
}
export interface IWhatsAppProvider {
    readonly name: string;
    readonly isEnabled: boolean;
    sendOrderAlert(details: WhatsAppOrderDetails, recipient: string): Promise<{
        messageId: string;
    }>;
}
export declare class DisabledWhatsAppProvider implements IWhatsAppProvider {
    readonly name = "none";
    readonly isEnabled = false;
    sendOrderAlert(_details: WhatsAppOrderDetails, _recipient: string): Promise<{
        messageId: string;
    }>;
}
export declare class MetaWhatsAppCloudProvider implements IWhatsAppProvider {
    private readonly token;
    private readonly phoneId;
    private readonly templateName;
    private readonly templateLanguage;
    readonly name = "meta";
    readonly isEnabled = true;
    private readonly logger;
    constructor(token: string, phoneId: string, templateName?: string, templateLanguage?: string);
    sendOrderAlert(details: WhatsAppOrderDetails, recipient: string): Promise<{
        messageId: string;
    }>;
}
export declare class WhatsAppNotificationService implements OnModuleInit {
    private readonly logger;
    private provider;
    onModuleInit(): void;
    get isEnabled(): boolean;
    get providerName(): string;
    setProvider(provider: IWhatsAppProvider): void;
    formatRecipient(phone: string): string;
    generateTemplatePayload(details: WhatsAppOrderDetails, recipient: string): WhatsAppMessagePayload;
    generateClickToChatLink(phone: string, text: string): string;
    generateManualOrderAlertText(order: {
        orderNumber: string;
        customerName: string;
        totalAmount: number;
        status: string;
    }): string;
    sendOrderAlert(details: WhatsAppOrderDetails, recipientOverride?: string): Promise<{
        messageId: string;
    }>;
}
