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
exports.CreateSampleRequestDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class CreateSampleRequestDto {
    fullName;
    companyName;
    email;
    phone;
    categoryId;
    product;
    quantity;
    quantityUnit;
    country;
    state;
    city;
    address;
    intendedApplication;
    additionalRequirements;
    message;
    company_website_hp;
    website_hp;
}
exports.CreateSampleRequestDto = CreateSampleRequestDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Dr. Priya Sundaram', description: 'Contact person name' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Contact person name is required' }),
    (0, class_validator_1.MinLength)(2, { message: 'Contact person name must be at least 2 characters' }),
    (0, class_validator_1.MaxLength)(150, { message: 'Name cannot exceed 150 characters' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "fullName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Apex Nutrition Formulations' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150, { message: 'Company name cannot exceed 150 characters' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "companyName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'priya@apexnutrition.com' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    (0, class_validator_1.IsEmail)({}, { message: 'Please enter a valid corporate email address' }),
    (0, class_validator_1.MaxLength)(150, { message: 'Email cannot exceed 150 characters' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '+91 98765 43210' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Phone or mobile number is required' }),
    (0, class_validator_1.MinLength)(7, { message: 'Phone number must be at least 7 characters' }),
    (0, class_validator_1.MaxLength)(50, { message: 'Phone number cannot exceed 50 characters' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'cat-1', description: 'Authoritative Category ID or slug' }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' ? value.trim() : value)),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Product category is required' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "categoryId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'spinach-powder', description: 'Target Product code or name' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "product", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '250g' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(50),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Grams' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(50),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "quantityUnit", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'India' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "country", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Karnataka' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "state", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Bengaluru' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Plot 45, Peenya Industrial Area, Phase II' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Dry Seasoning Premix, Bakery' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "intendedApplication", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Standard Lab Formulation Trial notes...' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "additionalRequirements", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'General requirements message...' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Spam honeypot field - must remain empty' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(0, { message: 'Spam detected' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "company_website_hp", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Alternative honeypot field' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(0, { message: 'Spam detected' }),
    __metadata("design:type", String)
], CreateSampleRequestDto.prototype, "website_hp", void 0);
//# sourceMappingURL=create-sample-request.dto.js.map