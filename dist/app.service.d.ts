import { DatabaseService } from './database/database.service';
export declare class AppService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    getHello(): string;
    getHealth(): {
        status: string;
        uptime: number;
        timestamp: string;
        service: string;
        version: string;
    };
    checkReadiness(): Promise<{
        status: string;
        database: string;
        uptime: number;
        timestamp: string;
    }>;
}
