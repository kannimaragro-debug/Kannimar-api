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
exports.CreateProductDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class CreateProductDto {
    productName;
    productCode;
    description;
    unitPrice;
    gstMode;
    gstPercentage;
    hsnCode;
    isActive;
    remark;
    image;
}
exports.CreateProductDto = CreateProductDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'Organic Coconut Oil',
        description: 'Name of the product',
    }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Product name is required' }),
    (0, class_validator_1.IsString)({ message: 'Product name must be a string' }),
    (0, class_validator_1.MinLength)(1, { message: 'Product name cannot be empty' }),
    (0, class_validator_1.MaxLength)(200, { message: 'Product name cannot exceed 200 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], CreateProductDto.prototype, "productName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'OIL-COC-500',
        description: 'Unique product SKU or code',
    }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Product code is required' }),
    (0, class_validator_1.IsString)({ message: 'Product code must be a string' }),
    (0, class_validator_1.MinLength)(1, { message: 'Product code cannot be empty' }),
    (0, class_validator_1.MaxLength)(50, { message: 'Product code cannot exceed 50 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value),
    __metadata("design:type", String)
], CreateProductDto.prototype, "productCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Pure cold-pressed virgin coconut oil 500ml',
        description: 'Product description',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Description must be a string' }),
    (0, class_validator_1.MaxLength)(2000, { message: 'Description cannot exceed 2000 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], CreateProductDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 249.5,
        description: 'Unit price in INR (non-negative decimal)',
    }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Unit price is required' }),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'Unit price must be a valid number with at most 2 decimal places' }),
    (0, class_validator_1.Min)(0, { message: 'Unit price must be non-negative' }),
    __metadata("design:type", Number)
], CreateProductDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'GST_INCLUDED',
        enum: ['GST_INCLUDED', 'GST_EXCLUDED'],
        default: 'GST_INCLUDED',
        description: 'Whether unit price includes or excludes GST',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['GST_INCLUDED', 'GST_EXCLUDED'], {
        message: 'GST mode must be GST_INCLUDED or GST_EXCLUDED',
    }),
    __metadata("design:type", String)
], CreateProductDto.prototype, "gstMode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 5,
        default: 5,
        description: 'GST tax rate percentage (e.g. 0, 5, 12, 18, 28)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }, { message: 'GST percentage must be a valid number' }),
    (0, class_validator_1.Min)(0, { message: 'GST percentage must be non-negative' }),
    (0, class_validator_1.Max)(100, { message: 'GST percentage cannot exceed 100' }),
    __metadata("design:type", Number)
], CreateProductDto.prototype, "gstPercentage", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: '1515',
        description: 'Harmonized System of Nomenclature (HSN) code',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'HSN code must be a string' }),
    (0, class_validator_1.MaxLength)(20, { message: 'HSN code cannot exceed 20 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], CreateProductDto.prototype, "hsnCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: false,
        default: false,
        description: 'Whether the product is immediately active (max 20 active)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)({ message: 'isActive must be a boolean' }),
    __metadata("design:type", Boolean)
], CreateProductDto.prototype, "isActive", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Draft product',
        description: 'Remark required if created as inactive',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Remark must be a string' }),
    (0, class_validator_1.MaxLength)(500, { message: 'Remark cannot exceed 500 characters' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    __metadata("design:type", String)
], CreateProductDto.prototype, "remark", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'https://res.cloudinary.com/...',
        description: 'Optional initial image URL (until Cloudinary integration)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Image must be a string URL' }),
    __metadata("design:type", String)
], CreateProductDto.prototype, "image", void 0);
//# sourceMappingURL=create-product.dto.js.map