import { DatabaseService } from '../../database/database.service';
import { EmailNotificationService } from './email-notification.service';
import { WhatsAppNotificationService } from './whatsapp-notification.service';
export interface ProcessOutboxResult {
    claimed: number;
    succeeded: number;
    failed: number;
}
export declare class NotificationProcessorService {
    private readonly databaseService;
    private readonly emailService;
    private readonly whatsAppService;
    private readonly logger;
    private readonly workerId;
    constructor(databaseService: DatabaseService, emailService: EmailNotificationService, whatsAppService: WhatsAppNotificationService);
    private classifyFailure;
    claimNextJob(jobId?: string): Promise<{
        id: string;
        orderId: string;
        channel: string;
        recipient: string;
        templateKey: string;
        payload: any;
        attempts: number;
        maxAttempts: number;
    } | null>;
    processJob(job: {
        id: string;
        orderId: string;
        channel: string;
        recipient: string;
        payload: any;
        attempts: number;
        maxAttempts: number;
    }): Promise<boolean>;
    processJobById(jobId: string): Promise<boolean>;
    processPendingJobs(batchSize?: number): Promise<ProcessOutboxResult>;
}
