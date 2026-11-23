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
exports.AdminOrdersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const orders_service_1 = require("./orders.service");
const order_response_dto_1 = require("./dto/order-response.dto");
const admin_query_orders_dto_1 = require("./dto/admin-query-orders.dto");
const update_order_items_dto_1 = require("./dto/update-order-items.dto");
const update_order_status_dto_1 = require("./dto/update-order-status.dto");
const payment_dto_1 = require("./dto/payment.dto");
const jwt_auth_guard_1 = require("../auth/guards/jwt-auth.guard");
const roles_guard_1 = require("../auth/guards/roles.guard");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
let AdminOrdersController = class AdminOrdersController {
    ordersService;
    constructor(ordersService) {
        this.ordersService = ordersService;
    }
    async getOrders(query) {
        return this.ordersService.getAdminOrders(query);
    }
    async getOrderDetails(id) {
        return this.ordersService.getOrderDetails(id);
    }
    async updateOrderItems(id, dto, adminId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress;
        return this.ordersService.updateOrderItems(id, dto, adminId, ip);
    }
    async updateOrderStatus(id, dto, adminId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress;
        return this.ordersService.updateOrderStatus(id, dto, adminId, ip);
    }
    async getOrderPayments(id) {
        return this.ordersService.getOrderPayments(id);
    }
    async getWhatsAppClickToChatLink(id) {
        return this.ordersService.getWhatsAppClickToChatLink(id);
    }
    async createPayment(id, dto, adminId, req) {
        const ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress;
        return this.ordersService.createPayment(id, dto, adminId, ip);
    }
};
exports.AdminOrdersController = AdminOrdersController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: 'List orders with pagination, search, and filters (Admin only)',
        description: 'Search by order number or customer. Filter by order status, payment status, and creation date range.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Paginated admin order listing',
        type: order_response_dto_1.AdminOrderListResponseDto,
    }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_query_orders_dto_1.AdminQueryOrdersDto]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "getOrders", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({
        summary: 'View full order details (Admin only)',
        description: 'Returns customer info, order item snapshots, status history, live payment status, amount received, and delivery address.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Full order details',
        type: order_response_dto_1.OrderDetailsResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Order not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "getOrderDetails", null);
__decorate([
    (0, common_1.Patch)(':id/items'),
    (0, swagger_1.ApiOperation)({
        summary: 'Edit order item quantities (Admin only)',
        description: 'Allowed only for INITIATED or CONFIRMED orders. Recalculates subtotal and total. Rejects if total becomes less than verified payments.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Updated order details with recalculated totals',
        type: order_response_dto_1.OrderDetailsResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Invalid status, invalid quantity, or reduction below verified payments',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Order not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_order_items_dto_1.UpdateOrderItemsDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "updateOrderItems", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    (0, swagger_1.ApiOperation)({
        summary: 'Update order status (Admin only)',
        description: 'Transition order status according to permitted state workflow. Cancellation requires a non-empty remark.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'Updated order details with new status',
        type: order_response_dto_1.OrderDetailsResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Invalid status transition or missing cancellation remark',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Order not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_order_status_dto_1.UpdateOrderStatusDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "updateOrderStatus", null);
__decorate([
    (0, common_1.Get)(':id/payments'),
    (0, swagger_1.ApiOperation)({
        summary: 'List payment receipts for an order (Admin only)',
        description: 'Returns all recorded payment receipts with method, status, reference, recorded by, and verified by details.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'List of payment receipts',
        type: [payment_dto_1.PaymentResponseDto],
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Order not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "getOrderPayments", null);
__decorate([
    (0, common_1.Get)(':id/whatsapp-link'),
    (0, swagger_1.ApiOperation)({
        summary: 'Generate WhatsApp click-to-chat link for manual admin messaging (Admin only)',
        description: 'Generates a pre-filled wa.me URL for an administrator to open WhatsApp and message the customer manually. This is NOT automated message delivery and does not invoke WhatsApp Cloud API.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.OK,
        description: 'WhatsApp click-to-chat link generated successfully',
        type: order_response_dto_1.WhatsAppClickToChatResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Invalid order ID format',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Order not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "getWhatsAppClickToChatLink", null);
__decorate([
    (0, common_1.Post)(':id/payments'),
    (0, swagger_1.ApiOperation)({
        summary: 'Record manual payment receipt (Admin only)',
        description: 'Records a manual payment receipt in status PENDING until verified by an administrator.',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.CREATED,
        description: 'Payment receipt recorded successfully',
        type: payment_dto_1.PaymentResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.BAD_REQUEST,
        description: 'Invalid payment amount or order is cancelled',
    }),
    (0, swagger_1.ApiResponse)({
        status: common_1.HttpStatus.NOT_FOUND,
        description: 'Order not found',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, payment_dto_1.CreatePaymentDto, String, Object]),
    __metadata("design:returntype", Promise)
], AdminOrdersController.prototype, "createPayment", null);
exports.AdminOrdersController = AdminOrdersController = __decorate([
    (0, swagger_1.ApiTags)('Orders (Admin)'),
    (0, swagger_1.ApiBearerAuth)('JWT-auth'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('admin/orders'),
    __metadata("design:paramtypes", [orders_service_1.OrdersService])
], AdminOrdersController);
//# sourceMappingURL=admin-orders.controller.js.map