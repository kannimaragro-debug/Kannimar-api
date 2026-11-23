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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminSampleRequestsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const sample_requests_service_1 = require("./sample-requests.service");
const query_sample_requests_dto_1 = require("./dto/query-sample-requests.dto");
const update_sample_request_dto_1 = require("./dto/update-sample-request.dto");
const update_sample_request_status_dto_1 = require("./dto/update-sample-request-status.dto");
const sample_request_response_dto_1 = require("./dto/sample-request-response.dto");
let AdminSampleRequestsController = class AdminSampleRequestsController {
    sampleRequestsService;
    constructor(sampleRequestsService) {
        this.sampleRequestsService = sampleRequestsService;
    }
    async findAll(query) {
        return this.sampleRequestsService.findAll(query);
    }
    async findOne(id) {
        return this.sampleRequestsService.findOne(id);
    }
    async update(id, dto, req) {
        const adminUser = req.user;
        return this.sampleRequestsService.update(id, dto, adminUser?.id);
    }
    async updateStatus(id, dto, req) {
        const adminUser = req.user;
        return this.sampleRequestsService.updateStatus(id, dto, adminUser?.id);
    }
};
exports.AdminSampleRequestsController = AdminSampleRequestsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: 'List sample requests (Admin)',
        description: 'Returns paginated sample requests with server-side filtering by status, category, date, and text search.',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        type: sample_request_response_dto_1.PaginatedSampleRequestsResponseDto,
    }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_sample_requests_dto_1.QuerySampleRequestsDto]),
    __metadata("design:returntype", Promise)
], AdminSampleRequestsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({
        summary: 'Get sample request details by ID (Admin)',
        description: 'Returns complete submission details, admin remarks, and status history audit timeline.',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        type: sample_request_response_dto_1.SampleRequestItemDto,
    }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Sample request not found' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminSampleRequestsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Update customer contact or details (Admin)',
        description: 'Allows authorized admins to edit customer contact coordinates, address, and admin remarks. Re-applies duplicate validation if mobile, email or category is modified.',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        type: sample_request_response_dto_1.SampleRequestItemDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: 409,
        description: 'Duplicate collision with another existing request (SAMPLE_ALREADY_REQUESTED).',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_sample_request_dto_1.UpdateSampleRequestDto, Object]),
    __metadata("design:returntype", Promise)
], AdminSampleRequestsController.prototype, "update", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({
        summary: 'Transition request status (Admin)',
        description: 'Performs validated status transitions (OPEN->ACCEPTED, OPEN->REJECTED, ACCEPTED->CLOSED, ACCEPTED->REJECTED) and appends to audit history.',
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        type: sample_request_response_dto_1.SampleRequestItemDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: 409,
        description: 'Invalid transition or terminal state modification attempt.',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_sample_request_status_dto_1.UpdateSampleRequestStatusDto, Object]),
    __metadata("design:returntype", Promise)
], AdminSampleRequestsController.prototype, "updateStatus", null);
exports.AdminSampleRequestsController = AdminSampleRequestsController = __decorate([
    (0, swagger_1.ApiTags)('Sample Requests (Admin)'),
    (0, swagger_1.ApiBearerAuth)('JWT-auth'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('admin/sample-requests'),
    __metadata("design:paramtypes", [sample_requests_service_1.SampleRequestsService])
], AdminSampleRequestsController);
//# sourceMappingURL=admin-sample-requests.controller.js.map