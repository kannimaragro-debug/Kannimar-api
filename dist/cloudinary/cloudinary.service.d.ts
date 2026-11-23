import { OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
export declare class CloudinaryService implements OnModuleInit {
    private readonly databaseService;
    private readonly logger;
    private isConfigured;
    constructor(databaseService: DatabaseService);
    onModuleInit(): void;
    get isEnabled(): boolean;
    uploadImage(fileBuffer: Buffer, options?: {
        folder?: string;
        publicId?: string;
        mimeType?: string;
    }): Promise<{
        publicId: string;
        secureUrl: string;
    }>;
    deleteImage(publicId: string): Promise<boolean>;
    queueForDeletion(publicId: string, error?: string): Promise<void>;
    processDeletionQueue(limit?: number): Promise<number>;
}
