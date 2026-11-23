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
exports.AdminProductsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const platform_express_1 = require("@nestjs/platform-express");
const products_service_1 = require("./products.service");
const create_product_dto_1 = require("./dto/create-product.dto");
const update_product_dto_1 = require("./dto/update-product.dto");
const update_product_status_dto_1 = require("./dto/update-product-status.dto");
const query_products_dto_1 = require("./dto/query-products.dto");
const product_response_dto_1 = require("./dto/product-response.dto");
const product_image_dto_1 = require("./dto/product-image.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
let AdminProductsController = class AdminProductsController {
    productsService;
    constructor(productsService) {
        this.productsService = productsService;
    }
    async listProducts(query) {
        return this.productsService.getAdminProducts(query);
    }
    async createProduct(dto, adminUserId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        return this.productsService.createProduct(dto, adminUserId, ip);
    }
    async getProduct(id) {
        return this.productsService.getProductById(id);
    }
    async updateProduct(id, dto, adminUserId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        return this.productsService.updateProduct(id, dto, adminUserId, ip);
    }
    async updateStatus(id, dto, adminUserId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        return this.productsService.updateProductStatus(id, dto, adminUserId, ip);
    }
    async uploadImage(id, file, isPrimaryQuery, isPrimaryBody, adminUserId, req) {
        const isPrimary = isPrimaryQuery === 'true' ||
            isPrimaryBody === true ||
            isPrimaryBody === 'true';
        const ip = req?.headers?.['x-forwarded-for'] || req?.socket?.remoteAddress;
        return this.productsService.uploadProductImage(id, file, isPrimary, adminUserId, ip);
    }
    async getImages(id) {
        return this.productsService.getProductImages(id);
    }
    async updateImage(id, imageId, dto, adminUserId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        return this.productsService.updateProductImage(id, imageId, dto, adminUserId, ip);
    }
    async deleteImage(id, imageId, adminUserId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        return this.productsService.deleteProductImage(id, imageId, adminUserId, ip);
    }
};
exports.AdminProductsController = AdminProductsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: 'List products with search, status filters and pagination',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Paginated list of products',
        type: product_response_dto_1.AdminProductsListResponseDto,
    }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [query_products_dto_1.QueryProductsDto]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "listProducts", null);
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({
        summary: 'Add a new product (enforces maximum 20 active products)',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.CREATED,
        description: 'Product created successfully',
        type: product_response_dto_1.AdminProductResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Validation failed or 20 active product limit exceeded',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.CONFLICT,
        description: 'Product code already exists',
    }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_product_dto_1.CreateProductDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "createProduct", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'View product details by ID' }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Product details',
        type: product_response_dto_1.AdminProductResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "getProduct", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Edit product details' }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Product updated successfully',
        type: product_response_dto_1.AdminProductResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product not found',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.CONFLICT,
        description: 'New product code already in use',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_product_dto_1.UpdateProductDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "updateProduct", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    (0, swagger_1.ApiOperation)({
        summary: 'Activate or deactivate product with remark validation',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Product status updated',
        type: product_response_dto_1.AdminProductResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Missing deactivation remark or active product limit exceeded',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_product_status_dto_1.UpdateProductStatusDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "updateStatus", null);
__decorate([
    (0, common_1.Post)(':id/images'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file')),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiOperation)({
        summary: 'Upload product image (Admin only)',
        description: 'Uploads an image (JPEG, PNG, WebP up to 5 MB) to Cloudinary and saves metadata. Max 5 images per product.',
    }),
    (0, swagger_1.ApiBody)({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
                isPrimary: {
                    type: 'boolean',
                },
            },
            required: ['file'],
        },
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.CREATED,
        description: 'Product image uploaded successfully',
        type: product_image_dto_1.ProductImageResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Invalid MIME type, invalid magic bytes, size > 5MB, or image limit exceeded',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.UploadedFile)()),
    __param(2, (0, common_1.Query)('isPrimary')),
    __param(3, (0, common_1.Body)('isPrimary')),
    __param(4, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(5, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, Object, String, Object]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "uploadImage", null);
__decorate([
    (0, common_1.Get)(':id/images'),
    (0, swagger_1.ApiOperation)({
        summary: 'List product images (Admin only)',
        description: 'Returns all images for a product ordered by sort order.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'List of product images',
        type: [product_image_dto_1.ProductImageResponseDto],
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "getImages", null);
__decorate([
    (0, common_1.Patch)(':id/images/:imageId'),
    (0, swagger_1.ApiOperation)({
        summary: 'Update product image (Admin only)',
        description: 'Set an image as primary or update its display sort order.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Updated product image details',
        type: product_image_dto_1.ProductImageResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product or image not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('imageId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, product_image_dto_1.UpdateProductImageDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "updateImage", null);
__decorate([
    (0, common_1.Delete)(':id/images/:imageId'),
    (0, swagger_1.ApiOperation)({
        summary: 'Delete product image (Admin only)',
        description: 'Deletes image record and purges asset from Cloudinary with durable cleanup.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Image deleted successfully',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Product or image not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('imageId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], AdminProductsController.prototype, "deleteImage", null);
exports.AdminProductsController = AdminProductsController = __decorate([
    (0, swagger_1.ApiTags)('Products (Admin)'),
    (0, swagger_1.ApiBearerAuth)('JWT-auth'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('admin/products'),
    __metadata("design:paramtypes", [products_service_1.ProductsService])
], AdminProductsController);
//# sourceMappingURL=admin-products.controller.js.map