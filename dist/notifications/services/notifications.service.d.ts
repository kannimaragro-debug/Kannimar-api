import { DatabaseService } from '../../database/database.service';
import { QueryNotificationsDto } from '../dto/query-notifications.dto';
import { NotificationDetailsDto, NotificationListResponseDto } from '../dto/notification-response.dto';
export declare class NotificationsService {
    private readonly databaseService;
    constructor(databaseService: DatabaseService);
    private isValidUuid;
    getNotifications(query: QueryNotificationsDto): Promise<NotificationListResponseDto>;
    getNotificationById(id: string): Promise<NotificationDetailsDto>;
    retryNotification(id: string, adminUserId?: string, ip?: string): Promise<NotificationDetailsDto>;
}
