import type { Request } from 'express';
import { NotificationsService } from './services/notifications.service';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { NotificationDetailsDto, NotificationListResponseDto } from './dto/notification-response.dto';
export declare class AdminNotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    getNotifications(query: QueryNotificationsDto): Promise<NotificationListResponseDto>;
    getNotificationById(id: string): Promise<NotificationDetailsDto>;
    retryNotification(id: string, adminUserId: string, req: Request): Promise<NotificationDetailsDto>;
}
