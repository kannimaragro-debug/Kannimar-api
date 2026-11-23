"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsModule = void 0;
const common_1 = require("@nestjs/common");
const database_module_1 = require("../database/database.module");
const auth_module_1 = require("../auth/auth.module");
const email_notification_service_1 = require("./services/email-notification.service");
const whatsapp_notification_service_1 = require("./services/whatsapp-notification.service");
const notification_processor_service_1 = require("./services/notification-processor.service");
const notifications_service_1 = require("./services/notifications.service");
const admin_notifications_controller_1 = require("./admin-notifications.controller");
let NotificationsModule = class NotificationsModule {
};
exports.NotificationsModule = NotificationsModule;
exports.NotificationsModule = NotificationsModule = __decorate([
    (0, common_1.Module)({
        imports: [database_module_1.DatabaseModule, auth_module_1.AuthModule],
        controllers: [admin_notifications_controller_1.AdminNotificationsController],
        providers: [
            email_notification_service_1.EmailNotificationService,
            whatsapp_notification_service_1.WhatsAppNotificationService,
            notification_processor_service_1.NotificationProcessorService,
            notifications_service_1.NotificationsService,
        ],
        exports: [
            email_notification_service_1.EmailNotificationService,
            whatsapp_notification_service_1.WhatsAppNotificationService,
            notification_processor_service_1.NotificationProcessorService,
            notifications_service_1.NotificationsService,
        ],
    })
], NotificationsModule);
//# sourceMappingURL=notifications.module.js.map