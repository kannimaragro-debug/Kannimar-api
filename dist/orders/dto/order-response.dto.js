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
exports.WhatsAppClickToChatResponseDto = exports.AdminOrderListResponseDto = exports.AdminOrderSummaryDto = exports.OrderListResponseDto = exports.OrderDetailsResponseDto = exports.OrderCustomerInfoDto = exports.OrderSummaryResponseDto = exports.OrderStatusHistoryDto = exports.OrderItemSnapshotDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class OrderItemSnapshotDto {
    id;
    productId;
    productCodeSnapshot;
    productNameSnapshot;
    quantity;
    unitPrice;
    lineTotal;
    gstModeSnapshot;
    gstPercentageSnapshot;
    hsnCodeSnapshot;
    taxableAmount;
    gstAmount;
}
exports.OrderItemSnapshotDto = OrderItemSnapshotDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], OrderItemSnapshotDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", Object)
], OrderItemSnapshotDto.prototype, "productId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'OIL-COC-500' }),
    __metadata("design:type", String)
], OrderItemSnapshotDto.prototype, "productCodeSnapshot", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Organic Coconut Oil' }),
    __metadata("design:type", String)
], OrderItemSnapshotDto.prototype, "productNameSnapshot", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], OrderItemSnapshotDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 250.0 }),
    __metadata("design:type", Number)
], OrderItemSnapshotDto.prototype, "unitPrice", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 500.0 }),
    __metadata("design:type", Number)
], OrderItemSnapshotDto.prototype, "lineTotal", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'GST_INCLUDED', enum: ['GST_INCLUDED', 'GST_EXCLUDED'] }),
    __metadata("design:type", Object)
], OrderItemSnapshotDto.prototype, "gstModeSnapshot", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 5.0 }),
    __metadata("design:type", Object)
], OrderItemSnapshotDto.prototype, "gstPercentageSnapshot", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '1515' }),
    __metadata("design:type", Object)
], OrderItemSnapshotDto.prototype, "hsnCodeSnapshot", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 476.19 }),
    __metadata("design:type", Object)
], OrderItemSnapshotDto.prototype, "taxableAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 23.81 }),
    __metadata("design:type", Object)
], OrderItemSnapshotDto.prototype, "gstAmount", void 0);
class OrderStatusHistoryDto {
    id;
    oldStatus;
    newStatus;
    remark;
    changedAt;
}
exports.OrderStatusHistoryDto = OrderStatusHistoryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], OrderStatusHistoryDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: null }),
    __metadata("design:type", Object)
], OrderStatusHistoryDto.prototype, "oldStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INITIATED' }),
    __metadata("design:type", String)
], OrderStatusHistoryDto.prototype, "newStatus", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Order placed by customer' }),
    __metadata("design:type", Object)
], OrderStatusHistoryDto.prototype, "remark", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], OrderStatusHistoryDto.prototype, "changedAt", void 0);
class OrderSummaryResponseDto {
    id;
    orderNumber;
    status;
    currency;
    subtotal;
    totalAmount;
    totalTaxableAmount;
    totalGstAmount;
    paymentStatus;
    itemsCount;
    createdAt;
}
exports.OrderSummaryResponseDto = OrderSummaryResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], OrderSummaryResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORD-20261102-A1B2' }),
    __metadata("design:type", String)
], OrderSummaryResponseDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INITIATED' }),
    __metadata("design:type", String)
], OrderSummaryResponseDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INR' }),
    __metadata("design:type", String)
], OrderSummaryResponseDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], OrderSummaryResponseDto.prototype, "subtotal", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], OrderSummaryResponseDto.prototype, "totalAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1190.48 }),
    __metadata("design:type", Object)
], OrderSummaryResponseDto.prototype, "totalTaxableAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 59.52 }),
    __metadata("design:type", Object)
], OrderSummaryResponseDto.prototype, "totalGstAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'UNPAID', description: 'UNPAID, PARTIALLY_PAID, or PAID' }),
    __metadata("design:type", String)
], OrderSummaryResponseDto.prototype, "paymentStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], OrderSummaryResponseDto.prototype, "itemsCount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], OrderSummaryResponseDto.prototype, "createdAt", void 0);
class OrderCustomerInfoDto {
    id;
    userCode;
    fullName;
    email;
    mobile;
}
exports.OrderCustomerInfoDto = OrderCustomerInfoDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], OrderCustomerInfoDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'CUST-A1B2C3D4' }),
    __metadata("design:type", String)
], OrderCustomerInfoDto.prototype, "userCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    __metadata("design:type", String)
], OrderCustomerInfoDto.prototype, "fullName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'customer@kannimar.com' }),
    __metadata("design:type", String)
], OrderCustomerInfoDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    __metadata("design:type", String)
], OrderCustomerInfoDto.prototype, "mobile", void 0);
class OrderDetailsResponseDto {
    id;
    orderNumber;
    userId;
    customer;
    status;
    currency;
    subtotal;
    totalAmount;
    totalTaxableAmount;
    totalGstAmount;
    amountReceived;
    outstandingBalance;
    paymentStatus;
    idempotencyKey;
    deliveryAddress;
    items;
    statusHistory;
    deliveredAt;
    createdAt;
    updatedAt;
}
exports.OrderDetailsResponseDto = OrderDetailsResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORD-20261102-A1B2' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "userId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: OrderCustomerInfoDto }),
    __metadata("design:type", OrderCustomerInfoDto)
], OrderDetailsResponseDto.prototype, "customer", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INITIATED' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INR' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], OrderDetailsResponseDto.prototype, "subtotal", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], OrderDetailsResponseDto.prototype, "totalAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1190.48 }),
    __metadata("design:type", Object)
], OrderDetailsResponseDto.prototype, "totalTaxableAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 59.52 }),
    __metadata("design:type", Object)
], OrderDetailsResponseDto.prototype, "totalGstAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 0.0, description: 'Sum of verified payment receipts' }),
    __metadata("design:type", Number)
], OrderDetailsResponseDto.prototype, "amountReceived", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0, description: 'Outstanding balance payable' }),
    __metadata("design:type", Number)
], OrderDetailsResponseDto.prototype, "outstandingBalance", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'UNPAID', description: 'UNPAID | PARTIALLY_PAID | PAID' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "paymentStatus", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'idemp-12345678' }),
    __metadata("design:type", String)
], OrderDetailsResponseDto.prototype, "idempotencyKey", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: {
            recipientName: 'Aadhya Kannan',
            mobile: '9876543210',
            line1: '123 Market St',
            city: 'Coimbatore',
            state: 'Tamil Nadu',
            postalCode: '641001',
            country: 'India',
        },
    }),
    __metadata("design:type", Object)
], OrderDetailsResponseDto.prototype, "deliveryAddress", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [OrderItemSnapshotDto] }),
    __metadata("design:type", Array)
], OrderDetailsResponseDto.prototype, "items", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [OrderStatusHistoryDto] }),
    __metadata("design:type", Array)
], OrderDetailsResponseDto.prototype, "statusHistory", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2026-11-03T12:00:00.000Z' }),
    __metadata("design:type", Object)
], OrderDetailsResponseDto.prototype, "deliveredAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], OrderDetailsResponseDto.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], OrderDetailsResponseDto.prototype, "updatedAt", void 0);
class OrderListResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    orders;
}
exports.OrderListResponseDto = OrderListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 15 }),
    __metadata("design:type", Number)
], OrderListResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 2 }),
    __metadata("design:type", Number)
], OrderListResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], OrderListResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    __metadata("design:type", Number)
], OrderListResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [OrderSummaryResponseDto] }),
    __metadata("design:type", Array)
], OrderListResponseDto.prototype, "orders", void 0);
class AdminOrderSummaryDto {
    id;
    orderNumber;
    customerName;
    customerMobile;
    createdAt;
    totalAmount;
    totalTaxableAmount;
    totalGstAmount;
    amountReceived;
    outstandingBalance;
    status;
    paymentStatus;
}
exports.AdminOrderSummaryDto = AdminOrderSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], AdminOrderSummaryDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORD-20261102-A1B2' }),
    __metadata("design:type", String)
], AdminOrderSummaryDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Aadhya Kannan' }),
    __metadata("design:type", String)
], AdminOrderSummaryDto.prototype, "customerName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '9876543210' }),
    __metadata("design:type", String)
], AdminOrderSummaryDto.prototype, "customerMobile", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2026-11-02T10:00:00.000Z' }),
    __metadata("design:type", Date)
], AdminOrderSummaryDto.prototype, "createdAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1250.0 }),
    __metadata("design:type", Number)
], AdminOrderSummaryDto.prototype, "totalAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1190.48 }),
    __metadata("design:type", Object)
], AdminOrderSummaryDto.prototype, "totalTaxableAmount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 59.52 }),
    __metadata("design:type", Object)
], AdminOrderSummaryDto.prototype, "totalGstAmount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 500.0 }),
    __metadata("design:type", Number)
], AdminOrderSummaryDto.prototype, "amountReceived", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 750.0 }),
    __metadata("design:type", Number)
], AdminOrderSummaryDto.prototype, "outstandingBalance", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'INITIATED' }),
    __metadata("design:type", String)
], AdminOrderSummaryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'PARTIALLY_PAID' }),
    __metadata("design:type", String)
], AdminOrderSummaryDto.prototype, "paymentStatus", void 0);
class AdminOrderListResponseDto {
    totalRecords;
    totalPages;
    currentPage;
    pageSize;
    orders;
}
exports.AdminOrderListResponseDto = AdminOrderListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 25 }),
    __metadata("design:type", Number)
], AdminOrderListResponseDto.prototype, "totalRecords", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 3 }),
    __metadata("design:type", Number)
], AdminOrderListResponseDto.prototype, "totalPages", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1 }),
    __metadata("design:type", Number)
], AdminOrderListResponseDto.prototype, "currentPage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 10 }),
    __metadata("design:type", Number)
], AdminOrderListResponseDto.prototype, "pageSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [AdminOrderSummaryDto] }),
    __metadata("design:type", Array)
], AdminOrderListResponseDto.prototype, "orders", void 0);
class WhatsAppClickToChatResponseDto {
    orderId;
    orderNumber;
    customerName;
    recipientPhone;
    clickToChatUrl;
    messageText;
    isAutomated;
    notice;
}
exports.WhatsAppClickToChatResponseDto = WhatsAppClickToChatResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "orderId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'ORD-20261103-A1B2C3' }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "orderNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Ravi Kumar' }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "customerName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '919876543210' }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "recipientPhone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'https://wa.me/919876543210?text=Hello%20Ravi%20Kumar%2C%20this%20is%20KANNIMAR...',
        description: 'WhatsApp Click-to-Chat URL formatted according to standard wa.me protocol',
    }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "clickToChatUrl", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'Hello Ravi Kumar, this is KANNIMAR regarding your order #ORD-20261103-A1B2C3. Total: ₹500.00. Status: INITIATED. Thank you!',
        description: 'Unencoded message text included in the click-to-chat URL',
    }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "messageText", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: false,
        description: 'Always false. Explicitly indicates this link is for manual administrative messaging, NOT automated delivery.',
    }),
    __metadata("design:type", Boolean)
], WhatsAppClickToChatResponseDto.prototype, "isAutomated", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'This link is for manual administrative messaging only. It is not an automated WhatsApp delivery.',
        description: 'Notice confirming manual usage',
    }),
    __metadata("design:type", String)
], WhatsAppClickToChatResponseDto.prototype, "notice", void 0);
//# sourceMappingURL=order-response.dto.js.map