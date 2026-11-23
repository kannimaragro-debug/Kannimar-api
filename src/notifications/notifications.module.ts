import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../auth/auth.module';
import { EmailNotificationService } from './services/email-notification.service';
import { WhatsAppNotificationService } from './services/whatsapp-notification.service';
import { NotificationProcessorService } from './services/notification-processor.service';
import { NotificationsService } from './services/notifications.service';
import { AdminNotificationsController } from './admin-notifications.controller';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [AdminNotificationsController],
  providers: [
    EmailNotificationService,
    WhatsAppNotificationService,
    NotificationProcessorService,
    NotificationsService,
  ],
  exports: [
    EmailNotificationService,
    WhatsAppNotificationService,
    NotificationProcessorService,
    NotificationsService,
  ],
})
export class NotificationsModule {}

