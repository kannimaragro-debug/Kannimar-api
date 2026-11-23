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
exports.LatestOrderResponseDto = exports.DashboardMetricsResponseDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class DashboardMetricsResponseDto {
    totalOrders;
    totalAmountReceived;
    thisMonthOrderCount;
    thisMonthAmountReceived;
    totalCustomers;
    totalProducts;
}
exports.DashboardMetricsResponseDto = DashboardMetricsResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 120, description: 'Total customer orders, including cancelled' }),
    __metadata("design:type", Number)
], DashboardMetricsResponseDto.prototype, "totalOrders", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 45250.0, description: 'Total amount received from successful payments' }),
    __metadata("design:type", Number)
], DashboardMetricsResponseDto.prototype, "totalAmountReceived", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 35, description: 'Orders created in the current month (Asia/Kolkata boundary)' }),
    __metadata("design:type", Number)
], DashboardMetricsResponseDto.prototype, "thisMonthOrderCount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 14200.0, description: 'Payments received in the current month (Asia/Kolkata boundary)' }),
    __metadata("design:type", Number)
], DashboardMetricsResponseDto.prototype, "thisMonthAmountReceived", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 85, description: 'Total registered customers' }),
    __metadata("design:type", Number)
], DashboardMetricsResponseDto.prototype, "totalCustomers", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 18, description: 'Total products (both active and inactive)' }),
    __metadata("design:type", Number)
], DashboardMetricsResponseDto.prototype, "totalProducts", void 0);
class LatestOrderResponseDto {
    id;
    orderNumber;
    customerName;
    customerMobile;
    totalAmount;
    status;
    createdAt;
}
exports.LatestOrderResponseDto = LatestOrderResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], LatestOrderResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORD-20261102-001' }),
    __metadata("design:type", String)
], LatestOrderResponseDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    __metadata("design:type", String)
], LatestOrderResponseDto.prototype, "customerName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    __metadata("design:type", String)
], LatestOrderResponseDto.prototype, "customerMobile", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], LatestOrderResponseDto.prototype, "totalAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CONFIRMED' }),
    __metadata("design:type", String)
], LatestOrderResponseDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T12:00:00.000Z' }),
    __metadata("design:type", Date)
], LatestOrderResponseDto.prototype, "createdAt", void 0);
//# sourceMappingURL=dashboard-response.dto.js.map