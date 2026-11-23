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
exports.CartResponseDto = exports.CartItemResponseDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class CartItemResponseDto {
    id;
    productId;
    productCode;
    productName;
    imageUrl;
    quantity;
    unitPrice;
    lineTotal;
    gstMode;
    gstPercentage;
    hsnCode;
    taxableAmount;
    gstAmount;
    isActive;
}
exports.CartItemResponseDto = CartItemResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CartItemResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CartItemResponseDto.prototype, "productId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'OIL-COC-500' }),
    __metadata("design:type", String)
], CartItemResponseDto.prototype, "productCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Organic Coconut Oil' }),
    __metadata("design:type", String)
], CartItemResponseDto.prototype, "productName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'https://res.cloudinary.com/sample/image.jpg' }),
    __metadata("design:type", Object)
], CartItemResponseDto.prototype, "imageUrl", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], CartItemResponseDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 250.0 }),
    __metadata("design:type", Number)
], CartItemResponseDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 500.0 }),
    __metadata("design:type", Number)
], CartItemResponseDto.prototype, "lineTotal", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] }),
    __metadata("design:type", String)
], CartItemResponseDto.prototype, "gstMode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 5.0 }),
    __metadata("design:type", Number)
], CartItemResponseDto.prototype, "gstPercentage", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '1515' }),
    __metadata("design:type", Object)
], CartItemResponseDto.prototype, "hsnCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 476.19 }),
    __metadata("design:type", Number)
], CartItemResponseDto.prototype, "taxableAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 23.81 }),
    __metadata("design:type", Number)
], CartItemResponseDto.prototype, "gstAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], CartItemResponseDto.prototype, "isActive", void 0);
class CartResponseDto {
    id;
    distinctProductCount;
    totalItemQuantity;
    subtotal;
    grandTotal;
    totalTaxableAmount;
    totalGstAmount;
    items;
}
exports.CartResponseDto = CartResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CartResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2, description: 'Count of unique product lines in cart' }),
    __metadata("design:type", Number)
], CartResponseDto.prototype, "distinctProductCount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5, description: 'Sum of all item quantities in cart' }),
    __metadata("design:type", Number)
], CartResponseDto.prototype, "totalItemQuantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], CartResponseDto.prototype, "subtotal", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], CartResponseDto.prototype, "grandTotal", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1190.48 }),
    __metadata("design:type", Number)
], CartResponseDto.prototype, "totalTaxableAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 59.52 }),
    __metadata("design:type", Number)
], CartResponseDto.prototype, "totalGstAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CartItemResponseDto] }),
    __metadata("design:type", Array)
], CartResponseDto.prototype, "items", void 0);
//# sourceMappingURL=cart-response.dto.js.map