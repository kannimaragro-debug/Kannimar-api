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
exports.UpdateSampleRequestStatusDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const query_sample_requests_dto_1 = require("./query-sample-requests.dto");
class UpdateSampleRequestStatusDto {
    status;
    reason;
    remarks;
}
exports.UpdateSampleRequestStatusDto = UpdateSampleRequestStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: query_sample_requests_dto_1.SampleRequestStatus,
        example: query_sample_requests_dto_1.SampleRequestStatus.ACCEPTED,
        description: 'Target status to transition to',
    }),
    (0, class_validator_1.IsEnum)(query_sample_requests_dto_1.SampleRequestStatus, {
        message: 'Status must be one of: OPEN, ACCEPTED, CLOSED, REJECTED',
    }),
    (0, class_validator_1.IsNotEmpty)({ message: 'Status is required' }),
    __metadata("design:type", String)
], UpdateSampleRequestStatusDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Out of stock for pilot trial quantities',
        description: 'Required when transitioning to REJECTED',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], UpdateSampleRequestStatusDto.prototype, "reason", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'Dispatched via BlueDart courier AWB# 12345678',
        description: 'Optional admin notes or tracking remarks',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], UpdateSampleRequestStatusDto.prototype, "remarks", void 0);
//# sourceMappingURL=update-sample-request-status.dto.js.map