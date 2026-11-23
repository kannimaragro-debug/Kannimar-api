"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationListResponseDto = exports.NotificationDetailsDto = exports.NotificationSummaryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class NotificationSummaryDto {
    id;
    orderId;
    orderNumber;
    channel;
    recipient;
    templateKey;
    status;
    attempts;
    maxAttempts;
    failureCategory;
    lastError;
    providerMessageId;
    lastAttemptedAt;
    sentAt;
    nextAttemptAt;
    createdAt;
}
exports.NotificationSummaryDto = NotificationSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9bb29c81-8e0b-4db4-bb14-222a0ce12345' }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "orderId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'ORD-20261103-A1B2' }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['EMAIL', 'WHATSAPP'], example: 'EMAIL' }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "channel", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'customer@kannimar.com' }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "recipient", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORDER_CONFIRMATION' }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "templateKey", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: ['PENDING', 'PROCESSING', 'SENT', 'FAILED'],
        example: 'SENT',
    }),
    __metadata("design:type", String)
], NotificationSummaryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], NotificationSummaryDto.prototype, "attempts", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5 }),
    __metadata("design:type", Number)
], NotificationSummaryDto.prototype, "maxAttempts", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'RATE_LIMIT' }),
    __metadata("design:type", Object)
], NotificationSummaryDto.prototype, "failureCategory", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'SMTP connection timeout' }),
    __metadata("design:type", Object)
], NotificationSummaryDto.prototype, "lastError", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'msg_123456789' }),
    __metadata("design:type", Object)
], NotificationSummaryDto.prototype, "providerMessageId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-11-03T10:00:00.000Z' }),
    __metadata("design:type", Object)
], NotificationSummaryDto.prototype, "lastAttemptedAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-11-03T10:00:05.000Z' }),
    __metadata("design:type", Object)
], NotificationSummaryDto.prototype, "sentAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-03T10:00:00.000Z' }),
    __metadata("design:type", Date)
], NotificationSummaryDto.prototype, "nextAttemptAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-03T10:00:00.000Z' }),
    __metadata("design:type", Date)
], NotificationSummaryDto.prototype, "createdAt", void 0);
class NotificationDetailsDto extends NotificationSummaryDto {
    payload;
}
exports.NotificationDetailsDto = NotificationDetailsDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        example: {
            orderNumber: 'ORD-20261103-A1B2',
            customerName: 'Aadhya Kannan',
            totalAmount: 1250,
            itemCount: 2,
        },
    }),
    __metadata("design:type", Object)
], NotificationDetailsDto.prototype, "payload", void 0);
class NotificationListResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    notifications;
}
exports.NotificationListResponseDto = NotificationListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 45 }),
    __metadata("design:type", Number)
], NotificationListResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5 }),
    __metadata("design:type", Number)
], NotificationListResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], NotificationListResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    __metadata("design:type", Number)
], NotificationListResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [NotificationSummaryDto] }),
    __metadata("design:type", Array)
], NotificationListResponseDto.prototype, "notifications", void 0);
//# sourceMappingURL=notification-response.dto.js.map