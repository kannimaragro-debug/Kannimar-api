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
exports.CustomerOrdersResponseDto = exports.CustomerOrderSummaryDto = exports.CustomerListResponseDto = exports.CustomerDetailDto = exports.CustomerAddressDto = exports.CustomerSummaryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class CustomerSummaryDto {
    id;
    userCode;
    fullName;
    mobile;
    email;
    isActive;
    createdAt;
}
exports.CustomerSummaryDto = CustomerSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CustomerSummaryDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CUST-A1B2C3D4' }),
    __metadata("design:type", String)
], CustomerSummaryDto.prototype, "userCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    __metadata("design:type", String)
], CustomerSummaryDto.prototype, "fullName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    __metadata("design:type", String)
], CustomerSummaryDto.prototype, "mobile", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'customer@kannimar.com' }),
    __metadata("design:type", String)
], CustomerSummaryDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], CustomerSummaryDto.prototype, "isActive", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], CustomerSummaryDto.prototype, "createdAt", void 0);
class CustomerAddressDto {
    id;
    recipientName;
    mobile;
    line1;
    line2;
    city;
    state;
    postalCode;
    country;
    isDefault;
}
exports.CustomerAddressDto = CustomerAddressDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "recipientName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "mobile", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '123 Market Street' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "line1", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Near Main Temple' }),
    __metadata("design:type", Object)
], CustomerAddressDto.prototype, "line2", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Coimbatore' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Tamil Nadu' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "state", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '641001' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "postalCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'India' }),
    __metadata("design:type", String)
], CustomerAddressDto.prototype, "country", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], CustomerAddressDto.prototype, "isDefault", void 0);
class CustomerDetailDto extends CustomerSummaryDto {
    role;
    updatedAt;
    addresses;
}
exports.CustomerDetailDto = CustomerDetailDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CUSTOMER' }),
    __metadata("design:type", String)
], CustomerDetailDto.prototype, "role", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], CustomerDetailDto.prototype, "updatedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CustomerAddressDto] }),
    __metadata("design:type", Array)
], CustomerDetailDto.prototype, "addresses", void 0);
class CustomerListResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    customers;
}
exports.CustomerListResponseDto = CustomerListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 42 }),
    __metadata("design:type", Number)
], CustomerListResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5 }),
    __metadata("design:type", Number)
], CustomerListResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], CustomerListResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    __metadata("design:type", Number)
], CustomerListResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CustomerSummaryDto] }),
    __metadata("design:type", Array)
], CustomerListResponseDto.prototype, "customers", void 0);
class CustomerOrderSummaryDto {
    id;
    orderNumber;
    status;
    totalAmount;
    currency;
    itemsCount;
    createdAt;
}
exports.CustomerOrderSummaryDto = CustomerOrderSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], CustomerOrderSummaryDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORD-20261102-A1B2' }),
    __metadata("design:type", String)
], CustomerOrderSummaryDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INITIATED' }),
    __metadata("design:type", String)
], CustomerOrderSummaryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], CustomerOrderSummaryDto.prototype, "totalAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INR' }),
    __metadata("design:type", String)
], CustomerOrderSummaryDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 3 }),
    __metadata("design:type", Number)
], CustomerOrderSummaryDto.prototype, "itemsCount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], CustomerOrderSummaryDto.prototype, "createdAt", void 0);
class CustomerOrdersResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    orders;
}
exports.CustomerOrdersResponseDto = CustomerOrdersResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 12 }),
    __metadata("design:type", Number)
], CustomerOrdersResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], CustomerOrdersResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], CustomerOrdersResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    __metadata("design:type", Number)
], CustomerOrdersResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CustomerOrderSummaryDto] }),
    __metadata("design:type", Array)
], CustomerOrdersResponseDto.prototype, "orders", void 0);
//# sourceMappingURL=customer-response.dto.js.map