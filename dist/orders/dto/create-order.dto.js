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
exports.CreateOrderDto = exports.DeliveryAddressInputDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class DeliveryAddressInputDto {
    recipientName;
    mobile;
    line1;
    line2;
    city;
    state;
    postalCode;
    country = 'India';
}
exports.DeliveryAddressInputDto = DeliveryAddressInputDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Recipient name is required' }),
    (0, class_validator_1.IsString)({ message: 'Recipient name must be a string' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "recipientName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Mobile number is required' }),
    (0, class_validator_1.IsString)({ message: 'Mobile number must be a string' }),
    (0, class_validator_1.Matches)(/^\+?[0-9]{10,15}$/, {
        message: 'Mobile number must be 10-15 digits',
    }),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "mobile", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123 Market Road' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Address line 1 is required' }),
    (0, class_validator_1.IsString)({ message: 'Address line 1 must be a string' }),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "line1", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Suite 4B' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Address line 2 must be a string' }),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "line2", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Coimbatore' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'City is required' }),
    (0, class_validator_1.IsString)({ message: 'City must be a string' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Tamil Nadu' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'State is required' }),
    (0, class_validator_1.IsString)({ message: 'State must be a string' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "state", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '641001' }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Postal code is required' }),
    (0, class_validator_1.IsString)({ message: 'Postal code must be a string' }),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "postalCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'India', default: 'India' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Country must be a string' }),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], DeliveryAddressInputDto.prototype, "country", void 0);
class CreateOrderDto {
    idempotencyKey;
    addressId;
    deliveryAddress;
}
exports.CreateOrderDto = CreateOrderDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'idemp-550e8400-e29b-41d4-a716-446655440000',
        description: 'Unique client-generated idempotency key to prevent double submits or retries',
    }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Idempotency key is required' }),
    (0, class_validator_1.IsString)({ message: 'Idempotency key must be a string' }),
    (0, class_validator_1.MinLength)(8, { message: 'Idempotency key must be at least 8 characters' }),
    (0, class_validator_1.MaxLength)(100, { message: 'Idempotency key cannot exceed 100 characters' }),
    __metadata("design:type", String)
], CreateOrderDto.prototype, "idempotencyKey", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        description: 'Saved address ID from user_addresses (either addressId or deliveryAddress must be provided)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4', { message: 'Address ID must be a valid UUID' }),
    __metadata("design:type", String)
], CreateOrderDto.prototype, "addressId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        type: DeliveryAddressInputDto,
        description: 'Direct delivery address object (either addressId or deliveryAddress must be provided)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => DeliveryAddressInputDto),
    __metadata("design:type", DeliveryAddressInputDto)
], CreateOrderDto.prototype, "deliveryAddress", void 0);
//# sourceMappingURL=create-order.dto.js.map