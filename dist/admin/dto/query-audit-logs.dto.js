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
exports.AuditLogsListResponseDto = exports.AuditLogEntryDto = exports.QueryAuditLogsDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class QueryAuditLogsDto {
    page = 1;
    limit = 20;
    action;
    entityType;
    entityId;
    actorUserId;
}
exports.QueryAuditLogsDto = QueryAuditLogsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1, default: 1, description: 'Page number' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'Page must be an integer' }),
    (0, class_validator_1.Min)(1, { message: 'Page must be at least 1' }),
    __metadata("design:type", Number)
], QueryAuditLogsDto.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 20, default: 20, maximum: 50, description: 'Items per page' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)({ message: 'Limit must be an integer' }),
    (0, class_validator_1.Min)(1, { message: 'Limit must be at least 1' }),
    (0, class_validator_1.Max)(50, { message: 'Maximum limit is 50' }),
    __metadata("design:type", Number)
], QueryAuditLogsDto.prototype, "limit", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'PRODUCT_CREATED', description: 'Filter by action' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], QueryAuditLogsDto.prototype, "action", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'PRODUCT', description: 'Filter by entity type' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], QueryAuditLogsDto.prototype, "entityType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6', description: 'Filter by entity ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], QueryAuditLogsDto.prototype, "entityId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6', description: 'Filter by actor user ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], QueryAuditLogsDto.prototype, "actorUserId", void 0);
class AuditLogEntryDto {
    id;
    actorUserId;
    actorName;
    actorEmail;
    action;
    entityType;
    entityId;
    oldValues;
    newValues;
    requestId;
    ipAddress;
    createdAt;
}
exports.AuditLogEntryDto = AuditLogEntryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 101 }),
    __metadata("design:type", String)
], AuditLogEntryDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "actorUserId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Admin User' }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "actorName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'admin@kannimar.com' }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "actorEmail", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'PRODUCT_STATUS_CHANGED' }),
    __metadata("design:type", String)
], AuditLogEntryDto.prototype, "action", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'PRODUCT' }),
    __metadata("design:type", String)
], AuditLogEntryDto.prototype, "entityType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "entityId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: { isActive: true } }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "oldValues", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: { isActive: false, inactiveRemark: 'Out of stock' } }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "newValues", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'req-12345' }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "requestId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '127.0.0.1' }),
    __metadata("design:type", Object)
], AuditLogEntryDto.prototype, "ipAddress", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], AuditLogEntryDto.prototype, "createdAt", void 0);
class AuditLogsListResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    logs;
}
exports.AuditLogsListResponseDto = AuditLogsListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 40 }),
    __metadata("design:type", Number)
], AuditLogsListResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], AuditLogsListResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], AuditLogsListResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 20 }),
    __metadata("design:type", Number)
], AuditLogsListResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [AuditLogEntryDto] }),
    __metadata("design:type", Array)
], AuditLogsListResponseDto.prototype, "logs", void 0);
//# sourceMappingURL=query-audit-logs.dto.js.map