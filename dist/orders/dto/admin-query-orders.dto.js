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
exports.AdminQueryOrdersDto = exports.PaymentStatusFilter = exports.OrderStatusFilter = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
var OrderStatusFilter;
(function (OrderStatusFilter) {
    OrderStatusFilter["INITIATED"] = "INITIATED";
    OrderStatusFilter["CONFIRMED"] = "CONFIRMED";
    OrderStatusFilter["READY_TRANSIT"] = "READY_TRANSIT";
    OrderStatusFilter["SHIPPED"] = "SHIPPED";
    OrderStatusFilter["CLOSED"] = "CLOSED";
    OrderStatusFilter["CANCELLED"] = "CANCELLED";
})(OrderStatusFilter || (exports.OrderStatusFilter = OrderStatusFilter = {}));
var PaymentStatusFilter;
(function (PaymentStatusFilter) {
    PaymentStatusFilter["UNPAID"] = "UNPAID";
    PaymentStatusFilter["PARTIALLY_PAID"] = "PARTIALLY_PAID";
    PaymentStatusFilter["PAID"] = "PAID";
})(PaymentStatusFilter || (exports.PaymentStatusFilter = PaymentStatusFilter = {}));
class AdminQueryOrdersDto {
    page = 1;
    limit = 10;
    search;
    status;
    paymentStatus;
    startDate;
    endDate;
}
exports.AdminQueryOrdersDto = AdminQueryOrdersDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Page number (minimum 1, default 1)',
        default: 1,
        minimum: 1,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], AdminQueryOrdersDto.prototype, "page", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Number of items per page (default 10, maximum 10)',
        default: 10,
        maximum: 10,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(10),
    __metadata("design:type", Number)
], AdminQueryOrdersDto.prototype, "limit", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Search string matching order number, customer name, or customer mobile',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AdminQueryOrdersDto.prototype, "search", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Filter by order status',
        enum: OrderStatusFilter,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(OrderStatusFilter),
    __metadata("design:type", String)
], AdminQueryOrdersDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Filter by payment status',
        enum: PaymentStatusFilter,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(PaymentStatusFilter),
    __metadata("design:type", String)
], AdminQueryOrdersDto.prototype, "paymentStatus", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Filter orders created on or after this ISO date',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], AdminQueryOrdersDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Filter orders created on or before this ISO date',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], AdminQueryOrdersDto.prototype, "endDate", void 0);
//# sourceMappingURL=admin-query-orders.dto.js.map