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
exports.PaymentResponseDto = exports.PaymentActorDto = exports.VerifyPaymentDto = exports.CreatePaymentDto = exports.PaymentStatus = exports.PaymentMethod = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
var PaymentMethod;
(function (PaymentMethod) {
    PaymentMethod["UPI"] = "UPI";
    PaymentMethod["BANK_TRANSFER"] = "BANK_TRANSFER";
    PaymentMethod["CASH"] = "CASH";
    PaymentMethod["OTHER"] = "OTHER";
})(PaymentMethod || (exports.PaymentMethod = PaymentMethod = {}));
var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["PENDING"] = "PENDING";
    PaymentStatus["RECEIVED"] = "RECEIVED";
    PaymentStatus["REJECTED"] = "REJECTED";
    PaymentStatus["REFUNDED"] = "REFUNDED";
})(PaymentStatus || (exports.PaymentStatus = PaymentStatus = {}));
class CreatePaymentDto {
    amount;
    method;
    referenceNumber;
    receivedAt;
    remark;
}
exports.CreatePaymentDto = CreatePaymentDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Payment amount (must be positive number)',
        example: 2500.0,
        minimum: 0.01,
    }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'Amount must be a number with up to 2 decimal places' }),
    (0, class_validator_1.Min)(0.01, { message: 'Amount must be greater than zero' }),
    __metadata("design:type", Number)
], CreatePaymentDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Payment method',
        enum: PaymentMethod,
        example: PaymentMethod.UPI,
    }),
    (0, class_validator_1.IsEnum)(PaymentMethod, {
        message: 'Method must be one of: UPI, BANK_TRANSFER, CASH, OTHER',
    }),
    __metadata("design:type", String)
], CreatePaymentDto.prototype, "method", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Transaction reference number (e.g., UPI ref or bank UTR)',
        example: 'UPI1234567890',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePaymentDto.prototype, "referenceNumber", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Received date/timestamp (ISO format). Defaults to current time if omitted.',
        example: '2026-11-03T10:00:00.000Z',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePaymentDto.prototype, "receivedAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Optional remark or note for this payment entry',
        example: 'Advance payment received via PhonePe',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePaymentDto.prototype, "remark", void 0);
class VerifyPaymentDto {
    remark;
}
exports.VerifyPaymentDto = VerifyPaymentDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Optional verification remark or note',
        example: 'Verified against bank statement',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], VerifyPaymentDto.prototype, "remark", void 0);
class PaymentActorDto {
    id;
    fullName;
    email;
}
exports.PaymentActorDto = PaymentActorDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], PaymentActorDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Admin User' }),
    __metadata("design:type", String)
], PaymentActorDto.prototype, "fullName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'admin@kannimar.com' }),
    __metadata("design:type", String)
], PaymentActorDto.prototype, "email", void 0);
class PaymentResponseDto {
    id;
    orderId;
    amount;
    method;
    status;
    referenceNumber;
    receivedAt;
    recordedBy;
    verifiedBy;
    verifiedAt;
    remark;
    createdAt;
    updatedAt;
}
exports.PaymentResponseDto = PaymentResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], PaymentResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9bb29c81-8e0b-4db4-bb14-222a0ce12345' }),
    __metadata("design:type", String)
], PaymentResponseDto.prototype, "orderId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], PaymentResponseDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: PaymentMethod, example: PaymentMethod.UPI }),
    __metadata("design:type", String)
], PaymentResponseDto.prototype, "method", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: PaymentStatus, example: PaymentStatus.PENDING }),
    __metadata("design:type", String)
], PaymentResponseDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'UPI1234567890' }),
    __metadata("design:type", Object)
], PaymentResponseDto.prototype, "referenceNumber", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-11-03T10:00:00.000Z' }),
    __metadata("design:type", Object)
], PaymentResponseDto.prototype, "receivedAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: PaymentActorDto }),
    __metadata("design:type", Object)
], PaymentResponseDto.prototype, "recordedBy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: PaymentActorDto }),
    __metadata("design:type", Object)
], PaymentResponseDto.prototype, "verifiedBy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-11-03T10:30:00.000Z' }),
    __metadata("design:type", Object)
], PaymentResponseDto.prototype, "verifiedAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Advance payment received' }),
    __metadata("design:type", Object)
], PaymentResponseDto.prototype, "remark", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-03T10:00:00.000Z' }),
    __metadata("design:type", Date)
], PaymentResponseDto.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-03T10:30:00.000Z' }),
    __metadata("design:type", Date)
], PaymentResponseDto.prototype, "updatedAt", void 0);
//# sourceMappingURL=payment.dto.js.map