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
exports.LogoutResponseDto = exports.TokenRefreshResponseDto = exports.LoginResponseDto = exports.SafeUserProfileDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class SafeUserProfileDto {
    id;
    userCode;
    fullName;
    mobile;
    email;
    role;
    isActive;
    createdAt;
    updatedAt;
}
exports.SafeUserProfileDto = SafeUserProfileDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], SafeUserProfileDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CUST-A1B2C3D4' }),
    __metadata("design:type", String)
], SafeUserProfileDto.prototype, "userCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    __metadata("design:type", String)
], SafeUserProfileDto.prototype, "fullName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    __metadata("design:type", String)
], SafeUserProfileDto.prototype, "mobile", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'customer@kannimar.com' }),
    __metadata("design:type", String)
], SafeUserProfileDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CUSTOMER', enum: ['ADMIN', 'CUSTOMER'] }),
    __metadata("design:type", String)
], SafeUserProfileDto.prototype, "role", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], SafeUserProfileDto.prototype, "isActive", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Object)
], SafeUserProfileDto.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Object)
], SafeUserProfileDto.prototype, "updatedAt", void 0);
class LoginResponseDto {
    accessToken;
    refreshToken;
    user;
}
exports.LoginResponseDto = LoginResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }),
    __metadata("design:type", String)
], LoginResponseDto.prototype, "accessToken", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'f8d38096f2a...80chars' }),
    __metadata("design:type", String)
], LoginResponseDto.prototype, "refreshToken", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: SafeUserProfileDto }),
    __metadata("design:type", SafeUserProfileDto)
], LoginResponseDto.prototype, "user", void 0);
class TokenRefreshResponseDto {
    accessToken;
    refreshToken;
}
exports.TokenRefreshResponseDto = TokenRefreshResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }),
    __metadata("design:type", String)
], TokenRefreshResponseDto.prototype, "accessToken", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'd4e5f6...80chars' }),
    __metadata("design:type", String)
], TokenRefreshResponseDto.prototype, "refreshToken", void 0);
class LogoutResponseDto {
    success;
    message;
}
exports.LogoutResponseDto = LogoutResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], LogoutResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Logged out successfully' }),
    __metadata("design:type", String)
], LogoutResponseDto.prototype, "message", void 0);
//# sourceMappingURL=auth-response.dto.js.map