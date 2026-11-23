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
exports.CustomerProductResponseDto = exports.AdminProductsListResponseDto = exports.AdminProductResponseDto = exports.ProductImageDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class ProductImageDto {
    id;
    cloudinaryPublicId;
    imageUrl;
    sortOrder;
}
exports.ProductImageDto = ProductImageDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], ProductImageDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'cloudinary_pub_123' }),
    __metadata("design:type", String)
], ProductImageDto.prototype, "cloudinaryPublicId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'https://res.cloudinary.com/sample/image/upload/sample.jpg' }),
    __metadata("design:type", String)
], ProductImageDto.prototype, "imageUrl", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 0 }),
    __metadata("design:type", Number)
], ProductImageDto.prototype, "sortOrder", void 0);
class AdminProductResponseDto {
    id;
    productCode;
    productName;
    description;
    unitPrice;
    currency;
    gstMode;
    gstPercentage;
    hsnCode;
    isActive;
    inactiveRemark;
    images;
    createdBy;
    updatedBy;
    createdAt;
    updatedAt;
}
exports.AdminProductResponseDto = AdminProductResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], AdminProductResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'OIL-COC-500' }),
    __metadata("design:type", String)
], AdminProductResponseDto.prototype, "productCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Organic Coconut Oil' }),
    __metadata("design:type", String)
], AdminProductResponseDto.prototype, "productName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Pure cold-pressed virgin coconut oil 500ml' }),
    __metadata("design:type", String)
], AdminProductResponseDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 249.5 }),
    __metadata("design:type", Number)
], AdminProductResponseDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INR' }),
    __metadata("design:type", String)
], AdminProductResponseDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] }),
    __metadata("design:type", String)
], AdminProductResponseDto.prototype, "gstMode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5.0 }),
    __metadata("design:type", Number)
], AdminProductResponseDto.prototype, "gstPercentage", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '1515' }),
    __metadata("design:type", Object)
], AdminProductResponseDto.prototype, "hsnCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], AdminProductResponseDto.prototype, "isActive", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Temporarily out of stock' }),
    __metadata("design:type", Object)
], AdminProductResponseDto.prototype, "inactiveRemark", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [ProductImageDto] }),
    __metadata("design:type", Array)
], AdminProductResponseDto.prototype, "images", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", Object)
], AdminProductResponseDto.prototype, "createdBy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", Object)
], AdminProductResponseDto.prototype, "updatedBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], AdminProductResponseDto.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], AdminProductResponseDto.prototype, "updatedAt", void 0);
class AdminProductsListResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    products;
}
exports.AdminProductsListResponseDto = AdminProductsListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 15 }),
    __metadata("design:type", Number)
], AdminProductsListResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], AdminProductsListResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], AdminProductsListResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    __metadata("design:type", Number)
], AdminProductsListResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [AdminProductResponseDto] }),
    __metadata("design:type", Array)
], AdminProductsListResponseDto.prototype, "products", void 0);
class CustomerProductResponseDto {
    id;
    productCode;
    name;
    description;
    unitPrice;
    currency;
    gstMode;
    gstPercentage;
    hsnCode;
    images;
}
exports.CustomerProductResponseDto = CustomerProductResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CustomerProductResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'OIL-COC-500' }),
    __metadata("design:type", String)
], CustomerProductResponseDto.prototype, "productCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Organic Coconut Oil' }),
    __metadata("design:type", String)
], CustomerProductResponseDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Pure cold-pressed virgin coconut oil 500ml' }),
    __metadata("design:type", String)
], CustomerProductResponseDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 249.5 }),
    __metadata("design:type", Number)
], CustomerProductResponseDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INR' }),
    __metadata("design:type", String)
], CustomerProductResponseDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] }),
    __metadata("design:type", String)
], CustomerProductResponseDto.prototype, "gstMode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5.0 }),
    __metadata("design:type", Number)
], CustomerProductResponseDto.prototype, "gstPercentage", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '1515' }),
    __metadata("design:type", Object)
], CustomerProductResponseDto.prototype, "hsnCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: ['https://res.cloudinary.com/sample/image/upload/sample.jpg'] }),
    __metadata("design:type", Array)
], CustomerProductResponseDto.prototype, "images", void 0);
//# sourceMappingURL=product-response.dto.js.map