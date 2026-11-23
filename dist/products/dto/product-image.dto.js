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
exports.UpdateProductImageDto = exports.ProductImageResponseDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class ProductImageResponseDto {
    id;
    productId;
    cloudinaryPublicId;
    imageUrl;
    sortOrder;
    isPrimary;
    createdAt;
}
exports.ProductImageResponseDto = ProductImageResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], ProductImageResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9bb29c81-8e0b-4db4-bb14-222a0ce12345' }),
    __metadata("design:type", String)
], ProductImageResponseDto.prototype, "productId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'kannimar/products/oil_12345' }),
    __metadata("design:type", String)
], ProductImageResponseDto.prototype, "cloudinaryPublicId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'https://res.cloudinary.com/cloud/image/upload/v1/kannimar/products/oil_12345.jpg' }),
    __metadata("design:type", String)
], ProductImageResponseDto.prototype, "imageUrl", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 0 }),
    __metadata("design:type", Number)
], ProductImageResponseDto.prototype, "sortOrder", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], ProductImageResponseDto.prototype, "isPrimary", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-03T10:00:00.000Z' }),
    __metadata("design:type", Date)
], ProductImageResponseDto.prototype, "createdAt", void 0);
class UpdateProductImageDto {
    isPrimary;
    sortOrder;
}
exports.UpdateProductImageDto = UpdateProductImageDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Set as primary image for product (unsets existing primary)',
        example: true,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    (0, class_transformer_1.Type)(() => Boolean),
    __metadata("design:type", Boolean)
], UpdateProductImageDto.prototype, "isPrimary", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Display sort order (lower appears first)',
        example: 1,
        minimum: 0,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    (0, class_transformer_1.Type)(() => Number),
    __metadata("design:type", Number)
], UpdateProductImageDto.prototype, "sortOrder", void 0);
//# sourceMappingURL=product-image.dto.js.map