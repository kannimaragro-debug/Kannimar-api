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
exports.UpdateOrderStatusDto = exports.ValidOrderStatus = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
var ValidOrderStatus;
(function (ValidOrderStatus) {
    ValidOrderStatus["INITIATED"] = "INITIATED";
    ValidOrderStatus["CONFIRMED"] = "CONFIRMED";
    ValidOrderStatus["READY_TRANSIT"] = "READY_TRANSIT";
    ValidOrderStatus["SHIPPED"] = "SHIPPED";
    ValidOrderStatus["CLOSED"] = "CLOSED";
    ValidOrderStatus["CANCELLED"] = "CANCELLED";
})(ValidOrderStatus || (exports.ValidOrderStatus = ValidOrderStatus = {}));
class UpdateOrderStatusDto {
    status;
    remark;
}
exports.UpdateOrderStatusDto = UpdateOrderStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Target order status',
        enum: ValidOrderStatus,
        example: 'CONFIRMED',
    }),
    (0, class_validator_1.IsEnum)(ValidOrderStatus, {
        message: 'Status must be one of: INITIATED, CONFIRMED, READY_TRANSIT, SHIPPED, CLOSED, CANCELLED',
    }),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], UpdateOrderStatusDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Status change remark (Mandatory when status is CANCELLED)',
        example: 'Customer requested cancellation before shipment',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateOrderStatusDto.prototype, "remark", void 0);
//# sourceMappingURL=update-order-status.dto.js.map