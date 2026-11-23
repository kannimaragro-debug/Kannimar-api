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
exports.CartService = exports.MAX_CART_ITEM_QUANTITY = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../database/database.service");
const ip_util_1 = require("../auth/utils/ip.util");
exports.MAX_CART_ITEM_QUANTITY = 50;
let CartService = class CartService {
    databaseService;
    constructor(databaseService) {
        this.databaseService = databaseService;
    }
    async getOrCreateCartId(userId) {
        const res = await this.databaseService.query(`INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
       RETURNING id`, [userId]);
        return res.rows[0].id;
    }
    async getCart(userId) {
        const cartId = await this.getOrCreateCartId(userId);
        const sql = `
      SELECT ci.id, ci.product_id, ci.quantity,
             p.product_code, p.name AS product_name, p.unit_price, p.is_active,
             p.gst_mode, p.gst_percentage, p.hsn_code,
             (
               SELECT image_url
               FROM product_images
               WHERE product_id = p.id
               ORDER BY sort_order ASC
               LIMIT 1
             ) AS image_url
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.cart_id = $1
      ORDER BY ci.created_at ASC
    `;
        const res = await this.databaseService.query(sql, [cartId]);
        let totalLineCents = 0;
        let totalTaxableCents = 0;
        let totalGstCents = 0;
        let totalQuantity = 0;
        const items = res.rows.map((row) => {
            const unitPrice = Number(row.unit_price);
            const qty = Number(row.quantity);
            const gstMode = (row.gst_mode || 'GST_INCLUDED');
            const gstPercentage = Number(row.gst_percentage !== undefined && row.gst_percentage !== null ? row.gst_percentage : 5.0);
            const hsnCode = row.hsn_code || '1515';
            let lineTotal;
            let taxableAmount;
            let gstAmount;
            if (gstMode === 'GST_INCLUDED') {
                lineTotal = Math.round(qty * Math.round(unitPrice * 100)) / 100;
                taxableAmount = Math.round((lineTotal / (1 + gstPercentage / 100)) * 100) / 100;
                gstAmount = Math.round((lineTotal - taxableAmount) * 100) / 100;
            }
            else {
                const baseAmount = Math.round(qty * Math.round(unitPrice * 100)) / 100;
                taxableAmount = baseAmount;
                gstAmount = Math.round((baseAmount * (gstPercentage / 100)) * 100) / 100;
                lineTotal = Math.round((baseAmount + gstAmount) * 100) / 100;
            }
            totalLineCents += Math.round(lineTotal * 100);
            totalTaxableCents += Math.round(taxableAmount * 100);
            totalGstCents += Math.round(gstAmount * 100);
            totalQuantity += qty;
            return {
                id: row.id,
                productId: row.product_id,
                productCode: row.product_code,
                productName: row.product_name,
                imageUrl: row.image_url,
                quantity: qty,
                unitPrice,
                lineTotal,
                gstMode,
                gstPercentage,
                hsnCode,
                taxableAmount,
                gstAmount,
                isActive: Boolean(row.is_active),
            };
        });
        const grandTotal = totalLineCents / 100;
        const subtotal = grandTotal;
        const totalTaxableAmount = totalTaxableCents / 100;
        const totalGstAmount = totalGstCents / 100;
        return {
            id: cartId,
            distinctProductCount: items.length,
            totalItemQuantity: totalQuantity,
            subtotal,
            grandTotal,
            totalTaxableAmount,
            totalGstAmount,
            items,
        };
    }
    async addItem(userId, dto, ip) {
        if (dto.quantity <= 0) {
            throw new common_1.BadRequestException('Quantity must be greater than zero');
        }
        if (dto.quantity > exports.MAX_CART_ITEM_QUANTITY) {
            throw new common_1.BadRequestException(`Quantity cannot exceed ${exports.MAX_CART_ITEM_QUANTITY}`);
        }
        const prodRes = await this.databaseService.query(`SELECT id, name, is_active, unit_price FROM products WHERE id = $1 LIMIT 1`, [dto.productId]);
        if (prodRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Product with ID '${dto.productId}' not found`);
        }
        const product = prodRes.rows[0];
        if (!product.is_active) {
            throw new common_1.BadRequestException(`Product '${product.name}' is currently unavailable/inactive`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        await this.databaseService.transaction(async (client) => {
            const cartRes = await client.query(`INSERT INTO carts (user_id)
         VALUES ($1)
         ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
         RETURNING id`, [userId]);
            const cartId = cartRes.rows[0].id;
            const existingRes = await client.query(`SELECT id, quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2 FOR UPDATE`, [cartId, dto.productId]);
            if (existingRes.rows.length > 0) {
                const existing = existingRes.rows[0];
                const newQty = existing.quantity + dto.quantity;
                if (newQty > exports.MAX_CART_ITEM_QUANTITY) {
                    throw new common_1.BadRequestException(`Total quantity for this item cannot exceed ${exports.MAX_CART_ITEM_QUANTITY} (currently ${existing.quantity})`);
                }
                await client.query(`UPDATE cart_items SET quantity = $1, updated_at = now() WHERE id = $2`, [newQty, existing.id]);
                await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'CART_ITEM_UPDATED', 'CART', $2, $3, $4)`, [
                    userId,
                    cartId,
                    JSON.stringify({
                        productId: dto.productId,
                        previousQuantity: existing.quantity,
                        newQuantity: newQty,
                    }),
                    sanitizedIp,
                ]);
            }
            else {
                await client.query(`INSERT INTO cart_items (cart_id, product_id, quantity)
           VALUES ($1, $2, $3)`, [cartId, dto.productId, dto.quantity]);
                await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'CART_ITEM_ADDED', 'CART', $2, $3, $4)`, [
                    userId,
                    cartId,
                    JSON.stringify({
                        productId: dto.productId,
                        quantity: dto.quantity,
                    }),
                    sanitizedIp,
                ]);
            }
        });
        return this.getCart(userId);
    }
    async updateItemQuantity(userId, itemId, dto, ip) {
        if (dto.quantity <= 0) {
            throw new common_1.BadRequestException('Quantity must be greater than zero');
        }
        if (dto.quantity > exports.MAX_CART_ITEM_QUANTITY) {
            throw new common_1.BadRequestException(`Quantity cannot exceed ${exports.MAX_CART_ITEM_QUANTITY}`);
        }
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        await this.databaseService.transaction(async (client) => {
            const itemRes = await client.query(`SELECT ci.id, ci.cart_id, ci.product_id, ci.quantity,
                p.is_active, p.name AS product_name
         FROM cart_items ci
         JOIN carts c ON ci.cart_id = c.id
         JOIN products p ON ci.product_id = p.id
         WHERE ci.id = $1 AND c.user_id = $2
         FOR UPDATE OF ci`, [itemId, userId]);
            if (itemRes.rows.length === 0) {
                throw new common_1.NotFoundException(`Cart item with ID '${itemId}' not found`);
            }
            const item = itemRes.rows[0];
            if (!item.is_active) {
                throw new common_1.BadRequestException(`Product '${item.product_name}' is currently unavailable/inactive`);
            }
            await client.query(`UPDATE cart_items SET quantity = $1, updated_at = now() WHERE id = $2`, [dto.quantity, itemId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'CART_ITEM_UPDATED', 'CART', $2, $3, $4)`, [
                userId,
                item.cart_id,
                JSON.stringify({
                    itemId,
                    productId: item.product_id,
                    previousQuantity: item.quantity,
                    newQuantity: dto.quantity,
                }),
                sanitizedIp,
            ]);
        });
        return this.getCart(userId);
    }
    async removeItem(userId, itemId, ip) {
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        await this.databaseService.transaction(async (client) => {
            const itemRes = await client.query(`SELECT ci.id, ci.cart_id, ci.product_id, ci.quantity
         FROM cart_items ci
         JOIN carts c ON ci.cart_id = c.id
         WHERE ci.id = $1 AND c.user_id = $2`, [itemId, userId]);
            if (itemRes.rows.length === 0) {
                throw new common_1.NotFoundException(`Cart item with ID '${itemId}' not found`);
            }
            const item = itemRes.rows[0];
            await client.query(`DELETE FROM cart_items WHERE id = $1`, [itemId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'CART_ITEM_REMOVED', 'CART', $2, $3, $4)`, [
                userId,
                item.cart_id,
                JSON.stringify({
                    itemId,
                    productId: item.product_id,
                    removedQuantity: item.quantity,
                }),
                sanitizedIp,
            ]);
        });
        return this.getCart(userId);
    }
};
exports.CartService = CartService;
exports.CartService = CartService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], CartService);
//# sourceMappingURL=cart.service.js.map