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
exports.EnquiriesCompatibilityController = exports.SampleRequestsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const sample_requests_service_1 = require("./sample-requests.service");
const create_sample_request_dto_1 = require("./dto/create-sample-request.dto");
let SampleRequestsController = class SampleRequestsController {
    sampleRequestsService;
    constructor(sampleRequestsService) {
        this.sampleRequestsService = sampleRequestsService;
    }
    async create(dto, req) {
        const user = req.user;
        return this.sampleRequestsService.create(dto, user?.id);
    }
    async getCategories() {
        return this.sampleRequestsService.getCategories();
    }
};
exports.SampleRequestsController = SampleRequestsController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Submit a new product evaluation sample request',
        description: 'Public endpoint allowing potential clients to submit a sample request for a specific product category. Enforces strict category-level duplicate prevention for mobile and email.',
    }),
    (0, swagger_1.ApiResponse)({
        status: 201,
        description: 'Sample request successfully registered and assigned reference ID.',
    }),
    (0, swagger_1.ApiResponse)({
        status: 409,
        description: 'Duplicate request for this category (SAMPLE_ALREADY_REQUESTED).',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_sample_request_dto_1.CreateSampleRequestDto, Object]),
    __metadata("design:returntype", Promise)
], SampleRequestsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('categories'),
    (0, swagger_1.ApiOperation)({
        summary: 'Get active sample categories',
        description: 'Retrieves authoritative master categories for sample requests.',
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SampleRequestsController.prototype, "getCategories", null);
exports.SampleRequestsController = SampleRequestsController = __decorate([
    (0, swagger_1.ApiTags)('Sample Requests'),
    (0, common_1.Controller)('sample-requests'),
    __metadata("design:paramtypes", [sample_requests_service_1.SampleRequestsService])
], SampleRequestsController);
let EnquiriesCompatibilityController = class EnquiriesCompatibilityController {
    sampleRequestsService;
    constructor(sampleRequestsService) {
        this.sampleRequestsService = sampleRequestsService;
    }
    async createSample(dto, req) {
        const user = req.user;
        return this.sampleRequestsService.create(dto, user?.id);
    }
    async createContact(body, req) {
        const dto = {
            fullName: body.fullName,
            companyName: body.companyName,
            email: body.email,
            phone: body.phone,
            categoryId: body.categoryId || 'cat-1',
            intendedApplication: body.subject || 'Commercial General Inquiry',
            message: body.message,
            company_website_hp: body.website_hp,
        };
        const user = req.user;
        return this.sampleRequestsService.create(dto, user?.id);
    }
};
exports.EnquiriesCompatibilityController = EnquiriesCompatibilityController;
__decorate([
    (0, common_1.Post)('sample'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({ summary: 'Legacy sample submission endpoint' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_sample_request_dto_1.CreateSampleRequestDto, Object]),
    __metadata("design:returntype", Promise)
], EnquiriesCompatibilityController.prototype, "createSample", null);
__decorate([
    (0, common_1.Post)('contact'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({ summary: 'Commercial contact enquiry submission' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], EnquiriesCompatibilityController.prototype, "createContact", null);
exports.EnquiriesCompatibilityController = EnquiriesCompatibilityController = __decorate([
    (0, swagger_1.ApiTags)('Enquiries'),
    (0, common_1.Controller)('v1/enquiries'),
    __metadata("design:paramtypes", [sample_requests_service_1.SampleRequestsService])
], EnquiriesCompatibilityController);
//# sourceMappingURL=sample-requests.controller.js.map