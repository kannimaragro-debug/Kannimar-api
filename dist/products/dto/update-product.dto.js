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
exports.UpdateProductDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class UpdateProductDto {
    productName;
    productCode;
    description;
    unitPrice;
    gstMode;
    gstPercentage;
    hsnCode;
}
exports.UpdateProductDto = UpdateProductDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Organic Coconut Oil 500ml',
        description: 'Updated product name',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Product name must be a string' }),
    (0, class_validator_1.MinLength)(1, { message: 'Product name cannot be empty' }),
    (0, class_validator_1.MaxLength)(200, { message: 'Product name cannot exceed 200 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], UpdateProductDto.prototype, "productName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'OIL-COC-500-V2',
        description: 'Updated product SKU / code',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Product code must be a string' }),
    (0, class_validator_1.MinLength)(1, { message: 'Product code cannot be empty' }),
    (0, class_validator_1.MaxLength)(50, { message: 'Product code cannot exceed 50 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value),
    __metadata("design:type", String)
], UpdateProductDto.prototype, "productCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Updated product description',
        description: 'Updated description',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Description must be a string' }),
    (0, class_validator_1.MaxLength)(2000, { message: 'Description cannot exceed 2000 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], UpdateProductDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 259.0,
        description: 'Updated unit price in INR',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'Unit price must be a valid number with at most 2 decimal places' }),
    (0, class_validator_1.Min)(0, { message: 'Unit price must be non-negative' }),
    __metadata("design:type", Number)
], UpdateProductDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'GST_INCLUDED',
        enum: ['GST_INCLUDED', 'GST_EXCLUDED'],
        description: 'Updated GST mode',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['GST_INCLUDED', 'GST_EXCLUDED'], {
        message: 'GST mode must be GST_INCLUDED or GST_EXCLUDED',
    }),
    __metadata("design:type", String)
], UpdateProductDto.prototype, "gstMode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 5,
        description: 'Updated GST percentage rate',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'GST percentage must be a valid number' }),
    (0, class_validator_1.Min)(0, { message: 'GST percentage must be non-negative' }),
    (0, class_validator_1.Max)(100, { message: 'GST percentage cannot exceed 100' }),
    __metadata("design:type", Number)
], UpdateProductDto.prototype, "gstPercentage", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: '1515',
        description: 'Updated HSN code',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'HSN code must be a string' }),
    (0, class_validator_1.MaxLength)(20, { message: 'HSN code cannot exceed 20 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], UpdateProductDto.prototype, "hsnCode", void 0);
//# sourceMappingURL=update-product.dto.js.map