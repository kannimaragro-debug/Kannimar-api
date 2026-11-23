"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const crypto = __importStar(require("crypto"));
const database_service_1 = require("../database/database.service");
const ip_util_1 = require("../auth/utils/ip.util");
const whatsapp_notification_service_1 = require("../notifications/services/whatsapp-notification.service");
let OrdersService = class OrdersService {
    databaseService;
    whatsAppService;
    constructor(databaseService, whatsAppService) {
        this.databaseService = databaseService;
        this.whatsAppService = whatsAppService;
    }
    formatAddress(addr) {
        return {
            recipientName: addr.recipientName || addr.recipient_name,
            mobile: addr.mobile,
            line1: addr.line1,
            line2: addr.line2 || null,
            city: addr.city,
            state: addr.state,
            postalCode: addr.postalCode || addr.postal_code,
            country: addr.country || 'India',
        };
    }
    isValidUuid(id) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return !!id && uuidRegex.test(id);
    }
    async createOrder(userId, dto, ip) {
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        const existingOrder = await this.databaseService.query(`SELECT id FROM orders WHERE user_id = $1 AND idempotency_key = $2 LIMIT 1`, [userId, dto.idempotencyKey.trim()]);
        if (existingOrder.rows.length > 0) {
            return this.getOrderDetails(existingOrder.rows[0].id, userId);
        }
        let deliveryAddressSnapshot;
        if (dto.addressId) {
            const addrRes = await this.databaseService.query(`SELECT recipient_name, mobile, line1, line2, city, state, postal_code, country
         FROM user_addresses
         WHERE id = $1 AND user_id = $2
         LIMIT 1`, [dto.addressId, userId]);
            if (addrRes.rows.length === 0) {
                throw new common_1.BadRequestException('Invalid delivery address: Address not found or does not belong to user');
            }
            deliveryAddressSnapshot = this.formatAddress(addrRes.rows[0]);
        }
        else if (dto.deliveryAddress) {
            deliveryAddressSnapshot = this.formatAddress(dto.deliveryAddress);
        }
        else {
            throw new common_1.BadRequestException('Delivery address is required (provide addressId or deliveryAddress)');
        }
        try {
            const committedOrderId = await this.databaseService.transaction(async (client) => {
                const cartRes = await client.query(`SELECT id FROM carts WHERE user_id = $1 FOR UPDATE`, [userId]);
                if (cartRes.rows.length === 0) {
                    throw new common_1.BadRequestException('Cannot checkout with an empty cart');
                }
                const cartId = cartRes.rows[0].id;
                const lockedCheck = await client.query(`SELECT id FROM orders WHERE user_id = $1 AND idempotency_key = $2 LIMIT 1`, [userId, dto.idempotencyKey.trim()]);
                if (lockedCheck.rows.length > 0) {
                    return lockedCheck.rows[0].id;
                }
                const itemsRes = await client.query(`SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity,
                    p.product_code, p.name AS product_name, p.unit_price, p.is_active,
                    p.gst_mode, p.gst_percentage, p.hsn_code
             FROM cart_items ci
             JOIN products p ON ci.product_id = p.id
             WHERE ci.cart_id = $1
             FOR SHARE OF p`, [cartId]);
                if (itemsRes.rows.length === 0) {
                    const doubleCheck = await client.query(`SELECT id FROM orders WHERE user_id = $1 AND idempotency_key = $2 LIMIT 1`, [userId, dto.idempotencyKey.trim()]);
                    if (doubleCheck.rows.length > 0) {
                        return doubleCheck.rows[0].id;
                    }
                    throw new common_1.BadRequestException('Cannot checkout with an empty cart');
                }
                for (const item of itemsRes.rows) {
                    if (!item.is_active) {
                        throw new common_1.BadRequestException(`Product '${item.product_name}' (${item.product_code}) is no longer active or available`);
                    }
                }
                let orderTotalTaxableCents = 0;
                let orderTotalGstCents = 0;
                let orderTotalAmountCents = 0;
                const processedItems = itemsRes.rows.map((item) => {
                    const unitPriceNum = Number(item.unit_price);
                    const qty = item.quantity;
                    const gstMode = (item.gst_mode || 'GST_INCLUDED');
                    const gstPercentage = Number(item.gst_percentage !== undefined && item.gst_percentage !== null
                        ? item.gst_percentage
                        : 5.0);
                    const hsnCode = item.hsn_code || '1515';
                    let lineTotal;
                    let taxableAmount;
                    let gstAmount;
                    if (gstMode === 'GST_INCLUDED') {
                        lineTotal = Math.round(qty * Math.round(unitPriceNum * 100)) / 100;
                        taxableAmount =
                            Math.round((lineTotal / (1 + gstPercentage / 100)) * 100) / 100;
                        gstAmount = Math.round((lineTotal - taxableAmount) * 100) / 100;
                    }
                    else {
                        const baseAmount = Math.round(qty * Math.round(unitPriceNum * 100)) / 100;
                        taxableAmount = baseAmount;
                        gstAmount =
                            Math.round((baseAmount * (gstPercentage / 100)) * 100) / 100;
                        lineTotal = Math.round((baseAmount + gstAmount) * 100) / 100;
                    }
                    orderTotalTaxableCents += Math.round(taxableAmount * 100);
                    orderTotalGstCents += Math.round(gstAmount * 100);
                    orderTotalAmountCents += Math.round(lineTotal * 100);
                    return {
                        productId: item.product_id,
                        productCodeSnapshot: item.product_code,
                        productNameSnapshot: item.product_name,
                        quantity: item.quantity,
                        unitPrice: unitPriceNum,
                        lineTotal,
                        gstModeSnapshot: gstMode,
                        gstPercentageSnapshot: gstPercentage,
                        hsnCodeSnapshot: hsnCode,
                        taxableAmount,
                        gstAmount,
                    };
                });
                const totalTaxableAmount = orderTotalTaxableCents / 100;
                const totalGstAmount = orderTotalGstCents / 100;
                const totalAmount = orderTotalAmountCents / 100;
                const subtotal = totalAmount;
                const dateStr = new Date()
                    .toISOString()
                    .slice(0, 10)
                    .replace(/-/g, '');
                const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
                const orderNumber = `ORD-${dateStr}-${randomHex}`;
                const insertOrderRes = await client.query(`INSERT INTO orders (
               order_number, user_id, delivery_address, status,
               currency, subtotal, total_amount, idempotency_key,
               total_taxable_amount, total_gst_amount
             )
             VALUES ($1, $2, $3, 'INITIATED', 'INR', $4, $5, $6, $7, $8)
             RETURNING id, created_at`, [
                    orderNumber,
                    userId,
                    JSON.stringify(deliveryAddressSnapshot),
                    subtotal,
                    totalAmount,
                    dto.idempotencyKey.trim(),
                    totalTaxableAmount,
                    totalGstAmount,
                ]);
                const newOrderId = insertOrderRes.rows[0].id;
                for (const item of processedItems) {
                    await client.query(`INSERT INTO order_items (
                 order_id, product_id, product_code_snapshot,
                 product_name_snapshot, quantity, unit_price,
                 gst_mode_snapshot, gst_percentage_snapshot, hsn_code_snapshot,
                 taxable_amount, gst_amount
               )
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`, [
                        newOrderId,
                        item.productId,
                        item.productCodeSnapshot,
                        item.productNameSnapshot,
                        item.quantity,
                        item.unitPrice,
                        item.gstModeSnapshot,
                        item.gstPercentageSnapshot,
                        item.hsnCodeSnapshot,
                        item.taxableAmount,
                        item.gstAmount,
                    ]);
                }
                await client.query(`INSERT INTO order_status_history (order_id, old_status, new_status, remark, changed_by)
             VALUES ($1, NULL, 'INITIATED', 'Order placed by customer', $2)`, [newOrderId, userId]);
                const userRes = await client.query(`SELECT email, mobile, full_name FROM users WHERE id = $1`, [
                    userId,
                ]);
                const user = userRes.rows[0];
                const notificationPayload = JSON.stringify({
                    orderNumber,
                    customerName: user.full_name,
                    totalAmount,
                    itemCount: processedItems.length,
                });
                const isEmailEnabled = process.env.EMAIL_ENABLED === 'true';
                const emailInitialStatus = isEmailEnabled ? 'PENDING' : 'SKIPPED';
                await client.query(`INSERT INTO notification_outbox (order_id, channel, recipient, template_key, payload, status)
             VALUES ($1, 'EMAIL', $2, 'ORDER_CONFIRMATION', $3, $4)`, [newOrderId, user.email, notificationPayload, emailInitialStatus]);
                const isWhatsAppEnabled = process.env.WHATSAPP_ENABLED === 'true';
                const whatsappInitialStatus = isWhatsAppEnabled ? 'PENDING' : 'SKIPPED';
                await client.query(`INSERT INTO notification_outbox (order_id, channel, recipient, template_key, payload, status)
             VALUES ($1, 'WHATSAPP', $2, 'ORDER_CONFIRMATION', $3, $4)`, [newOrderId, user.mobile, notificationPayload, whatsappInitialStatus]);
                await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
             VALUES ($1, 'ORDER_PLACED', 'ORDER', $2, $3, $4)`, [
                    userId,
                    newOrderId,
                    JSON.stringify({
                        orderNumber,
                        totalAmount,
                        itemCount: processedItems.length,
                    }),
                    sanitizedIp,
                ]);
                await client.query(`DELETE FROM cart_items WHERE cart_id = $1`, [
                    cartId,
                ]);
                return newOrderId;
            });
            return this.getOrderDetails(committedOrderId, userId);
        }
        catch (err) {
            if (err.code === '23505' &&
                (err.constraint?.includes('idempotency') ||
                    err.detail?.includes('idempotency'))) {
                const existing = await this.databaseService.query(`SELECT id FROM orders WHERE user_id = $1 AND idempotency_key = $2 LIMIT 1`, [userId, dto.idempotencyKey.trim()]);
                if (existing.rows.length > 0) {
                    return this.getOrderDetails(existing.rows[0].id, userId);
                }
            }
            throw err;
        }
    }
    async getMyOrders(userId, query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(20, Math.max(1, Number(query.limit) || 10));
        const offset = (page - 1) * limit;
        const countRes = await this.databaseService.query(`SELECT count(*)::int AS total FROM orders WHERE user_id = $1`, [userId]);
        const totalRecords = Number(countRes.rows[0]?.total || 0);
        const dataSql = `
      SELECT o.id, o.order_number, o.status, o.currency,
             o.subtotal, o.total_amount, o.created_at,
             COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'RECEIVED'), 0)::numeric(12,2) AS verified_received,
             count(oi.id)::int AS items_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $2 OFFSET $3
    `;
        const dataRes = await this.databaseService.query(dataSql, [userId, limit, offset]);
        const orders = dataRes.rows.map((row) => {
            const totalAmount = Number(row.total_amount);
            const verified = Number(row.verified_received);
            let paymentStatus = 'UNPAID';
            if (verified >= totalAmount && totalAmount > 0) {
                paymentStatus = 'PAID';
            }
            else if (verified > 0) {
                paymentStatus = 'PARTIALLY_PAID';
            }
            return {
                id: row.id,
                orderNumber: row.order_number,
                status: row.status,
                currency: row.currency.trim(),
                subtotal: Number(row.subtotal),
                totalAmount,
                paymentStatus,
                itemsCount: Number(row.items_count),
                createdAt: row.created_at,
            };
        });
        return {
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit) || 1,
            currentPage: page,
            pageSize: limit,
            orders,
        };
    }
    async getOrderDetails(orderId, userId) {
        if (!this.isValidUuid(orderId)) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const params = [orderId];
        let userFilter = '';
        if (userId) {
            params.push(userId);
            userFilter = 'AND o.user_id = $2';
        }
        const orderSql = `
      SELECT o.id, o.order_number, o.user_id, o.delivery_address,
             o.status, o.currency, o.subtotal, o.total_amount,
             o.total_taxable_amount, o.total_gst_amount,
             o.idempotency_key, o.delivered_at, o.created_at, o.updated_at,
             u.user_code AS customer_user_code,
             u.full_name AS customer_name,
             u.email AS customer_email,
             u.mobile AS customer_mobile
      FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE o.id = $1 ${userFilter}
      LIMIT 1
    `;
        const orderRes = await this.databaseService.query(orderSql, params);
        if (orderRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const o = orderRes.rows[0];
        const itemsRes = await this.databaseService.query(`SELECT id, product_id, product_code_snapshot,
              product_name_snapshot, quantity, unit_price, line_total,
              gst_mode_snapshot, gst_percentage_snapshot, hsn_code_snapshot,
              taxable_amount, gst_amount
       FROM order_items
       WHERE order_id = $1
       ORDER BY id ASC`, [orderId]);
        const items = itemsRes.rows.map((i) => ({
            id: i.id,
            productId: i.product_id,
            productCodeSnapshot: i.product_code_snapshot,
            productNameSnapshot: i.product_name_snapshot,
            quantity: Number(i.quantity),
            unitPrice: Number(i.unit_price),
            lineTotal: Number(i.line_total ||
                Math.round(Number(i.quantity) * Number(i.unit_price) * 100) / 100),
            gstModeSnapshot: i.gst_mode_snapshot || null,
            gstPercentageSnapshot: i.gst_percentage_snapshot !== null &&
                i.gst_percentage_snapshot !== undefined
                ? Number(i.gst_percentage_snapshot)
                : null,
            hsnCodeSnapshot: i.hsn_code_snapshot || null,
            taxableAmount: i.taxable_amount !== null && i.taxable_amount !== undefined
                ? Number(i.taxable_amount)
                : null,
            gstAmount: i.gst_amount !== null && i.gst_amount !== undefined
                ? Number(i.gst_amount)
                : null,
        }));
        const historyRes = await this.databaseService.query(`SELECT id, old_status, new_status, remark, changed_at
       FROM order_status_history
       WHERE order_id = $1
       ORDER BY changed_at ASC`, [orderId]);
        const statusHistory = historyRes.rows.map((h) => ({
            id: h.id,
            oldStatus: h.old_status,
            newStatus: h.new_status,
            remark: h.remark,
            changedAt: h.changed_at,
        }));
        const paymentsRes = await this.databaseService.query(`SELECT coalesce(sum(amount), 0)::numeric(12,2) AS verified_total
       FROM payments
       WHERE order_id = $1 AND status = 'RECEIVED'`, [orderId]);
        const totalAmount = Number(o.total_amount);
        const amountReceived = Number(paymentsRes.rows[0]?.verified_total || 0);
        const balanceCents = Math.max(0, Math.round(totalAmount * 100) - Math.round(amountReceived * 100));
        const outstandingBalance = balanceCents / 100;
        let paymentStatus = 'UNPAID';
        if (amountReceived >= totalAmount && totalAmount > 0) {
            paymentStatus = 'PAID';
        }
        else if (amountReceived > 0) {
            paymentStatus = 'PARTIALLY_PAID';
        }
        const result = {
            id: o.id,
            orderNumber: o.order_number,
            userId: o.user_id,
            status: o.status,
            currency: o.currency.trim(),
            subtotal: Number(o.subtotal),
            totalAmount,
            totalTaxableAmount: o.total_taxable_amount !== null && o.total_taxable_amount !== undefined
                ? Number(o.total_taxable_amount)
                : null,
            totalGstAmount: o.total_gst_amount !== null && o.total_gst_amount !== undefined
                ? Number(o.total_gst_amount)
                : null,
            amountReceived,
            outstandingBalance,
            paymentStatus,
            idempotencyKey: o.idempotency_key,
            deliveredAt: o.delivered_at || null,
            deliveryAddress: typeof o.delivery_address === 'string'
                ? JSON.parse(o.delivery_address)
                : o.delivery_address,
            items,
            statusHistory,
            createdAt: o.created_at,
            updatedAt: o.updated_at,
        };
        if (!userId) {
            result.customer = {
                id: o.user_id,
                userCode: o.customer_user_code,
                fullName: o.customer_name,
                email: o.customer_email,
                mobile: o.customer_mobile,
            };
        }
        return result;
    }
    async getAdminOrders(query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(10, Math.max(1, Number(query.limit) || 10));
        const offset = (page - 1) * limit;
        const conditions = [];
        const params = [];
        if (query.search && query.search.trim()) {
            params.push(`%${query.search.trim().toLowerCase()}%`);
            const idx = params.length;
            conditions.push(`(lower(o.order_number) LIKE $${idx} OR lower(u.full_name) LIKE $${idx} OR u.mobile LIKE $${idx})`);
        }
        if (query.status && query.status.trim()) {
            params.push(query.status.trim());
            conditions.push(`o.status = $${params.length}`);
        }
        if (query.startDate) {
            params.push(new Date(query.startDate));
            conditions.push(`o.created_at >= $${params.length}`);
        }
        if (query.endDate) {
            params.push(new Date(query.endDate));
            conditions.push(`o.created_at <= $${params.length}`);
        }
        if (query.paymentStatus) {
            if (query.paymentStatus === 'PAID') {
                conditions.push(`(
          COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'RECEIVED'), 0) >= o.total_amount
          AND o.total_amount > 0
        )`);
            }
            else if (query.paymentStatus === 'PARTIALLY_PAID') {
                conditions.push(`(
          COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'RECEIVED'), 0) > 0
          AND COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'RECEIVED'), 0) < o.total_amount
        )`);
            }
            else if (query.paymentStatus === 'UNPAID') {
                conditions.push(`(
          COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'RECEIVED'), 0) = 0
        )`);
            }
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const countSql = `
      SELECT count(*)::int AS total
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ${whereClause}
    `;
        const countRes = await this.databaseService.query(countSql, params);
        const totalRecords = Number(countRes.rows[0]?.total || 0);
        params.push(limit);
        const limitIdx = params.length;
        params.push(offset);
        const offsetIdx = params.length;
        const dataSql = `
      SELECT o.id, o.order_number, o.created_at, o.total_amount, o.status,
             u.full_name AS customer_name, u.mobile AS customer_mobile,
             COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.order_id = o.id AND p.status = 'RECEIVED'), 0)::numeric(12,2) AS amount_received
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ${whereClause}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;
        const dataRes = await this.databaseService.query(dataSql, params);
        const orders = dataRes.rows.map((row) => {
            const totalAmount = Number(row.total_amount);
            const amountReceived = Number(row.amount_received);
            const balanceCents = Math.max(0, Math.round(totalAmount * 100) - Math.round(amountReceived * 100));
            const outstandingBalance = balanceCents / 100;
            let paymentStatus = 'UNPAID';
            if (amountReceived >= totalAmount && totalAmount > 0) {
                paymentStatus = 'PAID';
            }
            else if (amountReceived > 0) {
                paymentStatus = 'PARTIALLY_PAID';
            }
            return {
                id: row.id,
                orderNumber: row.order_number,
                customerName: row.customer_name,
                customerMobile: row.customer_mobile,
                createdAt: row.created_at,
                totalAmount,
                amountReceived,
                outstandingBalance,
                status: row.status,
                paymentStatus,
            };
        });
        return {
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit) || 1,
            currentPage: page,
            pageSize: limit,
            orders,
        };
    }
    async updateOrderItems(orderId, dto, adminId, ip) {
        if (!this.isValidUuid(orderId)) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        await this.databaseService.transaction(async (client) => {
            const orderRes = await client.query(`SELECT id, status, subtotal, total_amount FROM orders WHERE id = $1 FOR UPDATE`, [orderId]);
            if (orderRes.rows.length === 0) {
                throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
            }
            const order = orderRes.rows[0];
            if (order.status !== 'INITIATED' && order.status !== 'CONFIRMED') {
                throw new common_1.BadRequestException(`Cannot edit items for order in status '${order.status}'. Only INITIATED or CONFIRMED orders can be edited.`);
            }
            const existingItemsRes = await client.query(`SELECT * FROM order_items WHERE order_id = $1`, [orderId]);
            const existingItemsMap = new Map();
            for (const item of existingItemsRes.rows) {
                existingItemsMap.set(item.id, item);
            }
            const quantityUpdates = new Map();
            for (const update of dto.items) {
                const itemId = update.orderItemId || update.id;
                if (!itemId) {
                    throw new common_1.BadRequestException('Each item must specify orderItemId or id');
                }
                if (!existingItemsMap.has(itemId)) {
                    throw new common_1.BadRequestException(`Order item '${itemId}' does not belong to order '${orderId}'`);
                }
                if (!Number.isInteger(update.quantity) || update.quantity <= 0) {
                    throw new common_1.BadRequestException(`Quantity for item '${itemId}' must be a positive integer`);
                }
                quantityUpdates.set(itemId, update.quantity);
            }
            let newTotalTaxableCents = 0;
            let newTotalGstCents = 0;
            let newTotalAmountCents = 0;
            const oldSnapshots = [];
            const newSnapshots = [];
            const calculatedItemUpdates = [];
            for (const item of existingItemsRes.rows) {
                const oldQty = item.quantity;
                const newQty = quantityUpdates.has(item.id)
                    ? quantityUpdates.get(item.id)
                    : oldQty;
                const unitPriceNum = Number(item.unit_price);
                const gstMode = item.gst_mode_snapshot || 'GST_INCLUDED';
                const gstPercentage = Number(item.gst_percentage_snapshot !== null &&
                    item.gst_percentage_snapshot !== undefined
                    ? item.gst_percentage_snapshot
                    : 5.0);
                let lineTotal;
                let taxableAmount;
                let gstAmount;
                if (gstMode === 'GST_INCLUDED') {
                    lineTotal = Math.round(newQty * Math.round(unitPriceNum * 100)) / 100;
                    taxableAmount =
                        Math.round((lineTotal / (1 + gstPercentage / 100)) * 100) / 100;
                    gstAmount = Math.round((lineTotal - taxableAmount) * 100) / 100;
                }
                else {
                    const baseAmount = Math.round(newQty * Math.round(unitPriceNum * 100)) / 100;
                    taxableAmount = baseAmount;
                    gstAmount =
                        Math.round((baseAmount * (gstPercentage / 100)) * 100) / 100;
                    lineTotal = Math.round((baseAmount + gstAmount) * 100) / 100;
                }
                newTotalTaxableCents += Math.round(taxableAmount * 100);
                newTotalGstCents += Math.round(gstAmount * 100);
                newTotalAmountCents += Math.round(lineTotal * 100);
                oldSnapshots.push({
                    itemId: item.id,
                    productCode: item.product_code_snapshot,
                    quantity: oldQty,
                    unitPrice: unitPriceNum,
                    lineTotal: Number(item.line_total),
                });
                newSnapshots.push({
                    itemId: item.id,
                    productCode: item.product_code_snapshot,
                    quantity: newQty,
                    unitPrice: unitPriceNum,
                    lineTotal,
                    taxableAmount,
                    gstAmount,
                });
                if (quantityUpdates.has(item.id)) {
                    calculatedItemUpdates.push({
                        itemId: item.id,
                        quantity: newQty,
                        lineTotal,
                        taxableAmount,
                        gstAmount,
                    });
                }
            }
            const newTotalAmount = newTotalAmountCents / 100;
            const newSubtotal = newTotalAmount;
            const newTotalTaxable = newTotalTaxableCents / 100;
            const newTotalGst = newTotalGstCents / 100;
            const paymentsRes = await client.query(`SELECT coalesce(sum(amount), 0)::numeric(12,2) AS verified_total
         FROM payments
         WHERE order_id = $1 AND status = 'RECEIVED'`, [orderId]);
            const verifiedTotal = Number(paymentsRes.rows[0]?.verified_total || 0);
            if (newTotalAmount < verifiedTotal) {
                throw new common_1.BadRequestException(`New order total (${newTotalAmount}) cannot be less than already verified payments (${verifiedTotal})`);
            }
            for (const update of calculatedItemUpdates) {
                await client.query(`UPDATE order_items
           SET quantity = $1, taxable_amount = $2, gst_amount = $3
           WHERE id = $4 AND order_id = $5`, [
                    update.quantity,
                    update.taxableAmount,
                    update.gstAmount,
                    update.itemId,
                    orderId,
                ]);
            }
            await client.query(`UPDATE orders
         SET subtotal = $1, total_amount = $2, total_taxable_amount = $3, total_gst_amount = $4, updated_at = now()
         WHERE id = $5`, [newSubtotal, newTotalAmount, newTotalTaxable, newTotalGst, orderId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
         VALUES ($1, 'ORDER_ITEMS_UPDATED', 'ORDER', $2, $3, $4, $5)`, [
                adminId,
                orderId,
                JSON.stringify({
                    subtotal: Number(order.subtotal),
                    totalAmount: Number(order.total_amount),
                    items: oldSnapshots,
                }),
                JSON.stringify({
                    subtotal: newSubtotal,
                    totalAmount: newTotalAmount,
                    items: newSnapshots,
                }),
                sanitizedIp,
            ]);
        });
        return this.getOrderDetails(orderId);
    }
    async updateOrderStatus(orderId, dto, adminId, ip) {
        if (!this.isValidUuid(orderId)) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        await this.databaseService.transaction(async (client) => {
            const orderRes = await client.query(`SELECT id, status, total_amount, cancellation_remark FROM orders WHERE id = $1 FOR UPDATE`, [orderId]);
            if (orderRes.rows.length === 0) {
                throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
            }
            const order = orderRes.rows[0];
            const oldStatus = order.status;
            const newStatus = dto.status;
            if (oldStatus === newStatus) {
                throw new common_1.BadRequestException(`Order is already in status '${newStatus}'`);
            }
            if (oldStatus === 'CLOSED' || oldStatus === 'CANCELLED') {
                throw new common_1.BadRequestException(`Cannot change status of an order that is already '${oldStatus}'`);
            }
            const allowedTransitions = {
                INITIATED: ['CONFIRMED', 'CANCELLED'],
                CONFIRMED: ['READY_TRANSIT', 'CANCELLED'],
                READY_TRANSIT: ['SHIPPED', 'CANCELLED'],
                SHIPPED: ['CLOSED'],
            };
            const allowed = allowedTransitions[oldStatus] || [];
            if (!allowed.includes(newStatus)) {
                throw new common_1.BadRequestException(`Invalid status transition from '${oldStatus}' to '${newStatus}'`);
            }
            let cancellationRemark = null;
            let deliveredAtSql = '';
            if (newStatus === 'CANCELLED') {
                if (!dto.remark || !dto.remark.trim()) {
                    throw new common_1.BadRequestException('Cancellation requires a non-empty remark');
                }
                const paymentsRes = await client.query(`SELECT coalesce(sum(amount), 0)::numeric(12,2) AS verified_total
           FROM payments
           WHERE order_id = $1 AND status = 'RECEIVED'`, [orderId]);
                const verifiedTotal = Number(paymentsRes.rows[0]?.verified_total || 0);
                cancellationRemark = dto.remark.trim();
                if (verifiedTotal > 0) {
                    cancellationRemark = `${cancellationRemark} [REFUND_REQUIRED: Verified payments of ${verifiedTotal} exist]`;
                }
            }
            else if (newStatus === 'CLOSED') {
                deliveredAtSql = ', delivered_at = now()';
            }
            if (newStatus === 'CANCELLED') {
                await client.query(`UPDATE orders
           SET status = 'CANCELLED', cancellation_remark = $1, updated_at = now()
           WHERE id = $2`, [cancellationRemark, orderId]);
            }
            else {
                await client.query(`UPDATE orders
           SET status = $1, updated_at = now() ${deliveredAtSql}
           WHERE id = $2`, [newStatus, orderId]);
            }
            await client.query(`INSERT INTO order_status_history (order_id, old_status, new_status, remark, changed_by, changed_at)
         VALUES ($1, $2, $3, $4, $5, now())`, [orderId, oldStatus, newStatus, dto.remark?.trim() || null, adminId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
         VALUES ($1, 'ORDER_STATUS_CHANGED', 'ORDER', $2, $3, $4, $5)`, [
                adminId,
                orderId,
                JSON.stringify({ status: oldStatus }),
                JSON.stringify({
                    status: newStatus,
                    remark: cancellationRemark || dto.remark?.trim() || null,
                }),
                sanitizedIp,
            ]);
        });
        return this.getOrderDetails(orderId);
    }
    async getOrderPayments(orderId) {
        if (!this.isValidUuid(orderId)) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const orderRes = await this.databaseService.query(`SELECT id FROM orders WHERE id = $1`, [orderId]);
        if (orderRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const sql = `
      SELECT p.id, p.order_id, p.amount, p.method, p.status,
             p.reference_number, p.received_at, p.verified_at, p.remark,
             p.created_at, p.updated_at,
             p.recorded_by, ru.full_name AS recorded_by_name, ru.email AS recorded_by_email,
             p.verified_by, vu.full_name AS verified_by_name, vu.email AS verified_by_email
      FROM payments p
      LEFT JOIN users ru ON p.recorded_by = ru.id
      LEFT JOIN users vu ON p.verified_by = vu.id
      WHERE p.order_id = $1
      ORDER BY p.created_at DESC, p.id DESC
    `;
        const res = await this.databaseService.query(sql, [orderId]);
        return res.rows.map((row) => ({
            id: row.id,
            orderId: row.order_id,
            amount: Number(row.amount),
            method: row.method,
            status: row.status,
            referenceNumber: row.reference_number || null,
            receivedAt: row.received_at || null,
            recordedBy: row.recorded_by
                ? {
                    id: row.recorded_by,
                    fullName: row.recorded_by_name,
                    email: row.recorded_by_email,
                }
                : null,
            verifiedBy: row.verified_by
                ? {
                    id: row.verified_by,
                    fullName: row.verified_by_name,
                    email: row.verified_by_email,
                }
                : null,
            verifiedAt: row.verified_at || null,
            remark: row.remark || null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    }
    async createPayment(orderId, dto, adminId, ip) {
        if (!this.isValidUuid(orderId)) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        if (dto.amount <= 0) {
            throw new common_1.BadRequestException('Payment amount must be greater than zero');
        }
        const orderRes = await this.databaseService.query(`SELECT id, status, total_amount FROM orders WHERE id = $1`, [orderId]);
        if (orderRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        if (orderRes.rows[0].status === 'CANCELLED') {
            throw new common_1.BadRequestException('Cannot record payment for a CANCELLED order');
        }
        const receivedAt = dto.receivedAt ? new Date(dto.receivedAt) : new Date();
        const insertRes = await this.databaseService.query(`INSERT INTO payments (
         order_id, amount, method, status, reference_number,
         received_at, recorded_by, remark
       )
       VALUES ($1, $2, $3, 'PENDING', $4, $5, $6, $7)
       RETURNING id`, [
            orderId,
            dto.amount,
            dto.method,
            dto.referenceNumber?.trim() || null,
            receivedAt,
            adminId,
            dto.remark?.trim() || null,
        ]);
        const newPaymentId = insertRes.rows[0].id;
        await this.databaseService.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
       VALUES ($1, 'PAYMENT_RECEIPT_CREATED', 'PAYMENT', $2, $3, $4)`, [
            adminId,
            newPaymentId,
            JSON.stringify({
                orderId,
                amount: dto.amount,
                method: dto.method,
                referenceNumber: dto.referenceNumber?.trim() || null,
            }),
            sanitizedIp,
        ]);
        const payments = await this.getOrderPayments(orderId);
        return payments.find((p) => p.id === newPaymentId);
    }
    async verifyPayment(paymentId, dto, adminId, ip) {
        if (!this.isValidUuid(paymentId)) {
            throw new common_1.NotFoundException(`Payment with ID '${paymentId}' not found`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        const targetOrderId = await this.databaseService.transaction(async (client) => {
            const paymentRes = await client.query(`SELECT id, order_id, amount, method, status, reference_number, received_at
           FROM payments
           WHERE id = $1
           FOR UPDATE`, [paymentId]);
            if (paymentRes.rows.length === 0) {
                throw new common_1.NotFoundException(`Payment receipt with ID '${paymentId}' not found`);
            }
            const payment = paymentRes.rows[0];
            if (payment.status === 'RECEIVED') {
                return payment.order_id;
            }
            if (payment.status === 'REJECTED' || payment.status === 'REFUNDED') {
                throw new common_1.BadRequestException(`Cannot verify payment in status '${payment.status}'`);
            }
            const orderRes = await client.query(`SELECT id, total_amount, status FROM orders WHERE id = $1 FOR UPDATE`, [payment.order_id]);
            if (orderRes.rows.length === 0) {
                throw new common_1.NotFoundException('Associated order not found');
            }
            const order = orderRes.rows[0];
            const verifiedRes = await client.query(`SELECT coalesce(sum(amount), 0)::numeric(12,2) AS verified_total
           FROM payments
           WHERE order_id = $1 AND status = 'RECEIVED' AND id <> $2`, [payment.order_id, paymentId]);
            const currentVerifiedCents = Math.round(Number(verifiedRes.rows[0]?.verified_total || 0) * 100);
            const thisAmountCents = Math.round(Number(payment.amount) * 100);
            const orderTotalCents = Math.round(Number(order.total_amount) * 100);
            if (currentVerifiedCents + thisAmountCents > orderTotalCents) {
                const remainingBalance = (orderTotalCents - currentVerifiedCents) / 100;
                throw new common_1.BadRequestException(`Payment amount of ${Number(payment.amount)} exceeds remaining order balance of ${remainingBalance}. Overpayment rejected.`);
            }
            if (payment.reference_number && payment.reference_number.trim()) {
                const dupRes = await client.query(`SELECT id FROM payments
             WHERE status = 'RECEIVED' AND lower(reference_number) = lower($1) AND id <> $2
             LIMIT 1`, [payment.reference_number.trim(), paymentId]);
                if (dupRes.rows.length > 0) {
                    throw new common_1.BadRequestException(`A verified payment with transaction reference '${payment.reference_number}' already exists`);
                }
            }
            await client.query(`UPDATE payments
           SET status = 'RECEIVED',
               verified_by = $1,
               verified_at = now(),
               received_at = COALESCE(received_at, now()),
               remark = COALESCE($2, remark),
               updated_at = now()
           WHERE id = $3`, [adminId, dto.remark?.trim() || null, paymentId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
           VALUES ($1, 'PAYMENT_VERIFIED', 'PAYMENT', $2, $3, $4, $5)`, [
                adminId,
                paymentId,
                JSON.stringify({ status: 'PENDING' }),
                JSON.stringify({
                    status: 'RECEIVED',
                    verifiedBy: adminId,
                    amount: Number(payment.amount),
                    remark: dto.remark?.trim() || null,
                }),
                sanitizedIp,
            ]);
            return payment.order_id;
        });
        const payments = await this.getOrderPayments(targetOrderId);
        return payments.find((p) => p.id === paymentId);
    }
    async getWhatsAppClickToChatLink(orderId) {
        if (!this.isValidUuid(orderId)) {
            throw new common_1.BadRequestException('Invalid order ID format');
        }
        const orderRes = await this.databaseService.query(`SELECT o.id, o.order_number, o.status, o.total_amount, o.delivery_address,
              u.full_name AS customer_name,
              u.mobile AS customer_mobile
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE o.id = $1
       LIMIT 1`, [orderId]);
        if (orderRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Order with ID '${orderId}' not found`);
        }
        const row = orderRes.rows[0];
        const deliveryAddr = typeof row.delivery_address === 'string'
            ? JSON.parse(row.delivery_address)
            : row.delivery_address;
        const rawPhone = deliveryAddr?.mobile || row.customer_mobile;
        const customerName = row.customer_name || deliveryAddr?.recipientName || 'Valued Customer';
        const totalAmount = Number(row.total_amount) || 0;
        const messageText = this.whatsAppService.generateManualOrderAlertText({
            orderNumber: row.order_number,
            customerName,
            totalAmount,
            status: row.status,
        });
        const clickToChatUrl = this.whatsAppService.generateClickToChatLink(rawPhone, messageText);
        return {
            orderId: row.id,
            orderNumber: row.order_number,
            customerName,
            recipientPhone: this.whatsAppService.formatRecipient(rawPhone),
            clickToChatUrl,
            messageText,
            isAutomated: false,
            notice: 'This link is for manual administrative messaging only. It is not an automated WhatsApp delivery.',
        };
    }
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        whatsapp_notification_service_1.WhatsAppNotificationService])
], OrdersService);
//# sourceMappingURL=orders.service.js.map