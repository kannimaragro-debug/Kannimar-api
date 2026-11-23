import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartItemResponseDto, CartResponseDto } from './dto/cart-response.dto';
import { sanitizeClientIp } from '../auth/utils/ip.util';

export const MAX_CART_ITEM_QUANTITY = 50;

@Injectable()
export class CartService {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * Ensure an active cart exists for the customer and return its ID
   */
  async getOrCreateCartId(userId: string): Promise<string> {
    const res = await this.databaseService.query<{ id: string }>(
      `INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
       RETURNING id`,
      [userId],
    );
    return res.rows[0].id;
  }

  /**
   * Retrieve active shopping cart with exact decimal financial calculations
   */
  async getCart(userId: string): Promise<CartResponseDto> {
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

    const res = await this.databaseService.query<{
      id: string;
      product_id: string;
      quantity: number;
      product_code: string;
      product_name: string;
      unit_price: string;
      is_active: boolean;
      gst_mode: 'GST_INCLUDED' | 'GST_EXCLUDED' | null;
      gst_percentage: string | null;
      hsn_code: string | null;
      image_url: string | null;
    }>(sql, [cartId]);

    let totalLineCents = 0;
    let totalTaxableCents = 0;
    let totalGstCents = 0;
    let totalQuantity = 0;

    const items: CartItemResponseDto[] = res.rows.map((row) => {
      const unitPrice = Number(row.unit_price);
      const qty = Number(row.quantity);
      const gstMode = (row.gst_mode || 'GST_INCLUDED') as 'GST_INCLUDED' | 'GST_EXCLUDED';
      const gstPercentage = Number(row.gst_percentage !== undefined && row.gst_percentage !== null ? row.gst_percentage : 5.0);
      const hsnCode = row.hsn_code || '1515';

      let lineTotal: number;
      let taxableAmount: number;
      let gstAmount: number;

      if (gstMode === 'GST_INCLUDED') {
        lineTotal = Math.round(qty * Math.round(unitPrice * 100)) / 100;
        taxableAmount = Math.round((lineTotal / (1 + gstPercentage / 100)) * 100) / 100;
        gstAmount = Math.round((lineTotal - taxableAmount) * 100) / 100;
      } else {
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

  /**
   * Add a product to the cart or increment quantity if already present
   */
  async addItem(
    userId: string,
    dto: AddCartItemDto,
    ip?: string,
  ): Promise<CartResponseDto> {
    if (dto.quantity <= 0) {
      throw new BadRequestException('Quantity must be greater than zero');
    }
    if (dto.quantity > MAX_CART_ITEM_QUANTITY) {
      throw new BadRequestException(
        `Quantity cannot exceed ${MAX_CART_ITEM_QUANTITY}`,
      );
    }

    // Verify product exists and is active
    const prodRes = await this.databaseService.query<{
      id: string;
      name: string;
      is_active: boolean;
      unit_price: string;
    }>(
      `SELECT id, name, is_active, unit_price FROM products WHERE id = $1 LIMIT 1`,
      [dto.productId],
    );

    if (prodRes.rows.length === 0) {
      throw new NotFoundException(`Product with ID '${dto.productId}' not found`);
    }

    const product = prodRes.rows[0];
    if (!product.is_active) {
      throw new BadRequestException(
        `Product '${product.name}' is currently unavailable/inactive`,
      );
    }

    const sanitizedIp = sanitizeClientIp(ip);

    await this.databaseService.transaction(async (client) => {
      // Get or create cart
      const cartRes = await client.query<{ id: string }>(
        `INSERT INTO carts (user_id)
         VALUES ($1)
         ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
         RETURNING id`,
        [userId],
      );
      const cartId = cartRes.rows[0].id;

      // Check existing line
      const existingRes = await client.query<{ id: string; quantity: number }>(
        `SELECT id, quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2 FOR UPDATE`,
        [cartId, dto.productId],
      );

      if (existingRes.rows.length > 0) {
        const existing = existingRes.rows[0];
        const newQty = existing.quantity + dto.quantity;
        if (newQty > MAX_CART_ITEM_QUANTITY) {
          throw new BadRequestException(
            `Total quantity for this item cannot exceed ${MAX_CART_ITEM_QUANTITY} (currently ${existing.quantity})`,
          );
        }

        await client.query(
          `UPDATE cart_items SET quantity = $1, updated_at = now() WHERE id = $2`,
          [newQty, existing.id],
        );

        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'CART_ITEM_UPDATED', 'CART', $2, $3, $4)`,
          [
            userId,
            cartId,
            JSON.stringify({
              productId: dto.productId,
              previousQuantity: existing.quantity,
              newQuantity: newQty,
            }),
            sanitizedIp,
          ],
        );
      } else {
        await client.query(
          `INSERT INTO cart_items (cart_id, product_id, quantity)
           VALUES ($1, $2, $3)`,
          [cartId, dto.productId, dto.quantity],
        );

        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'CART_ITEM_ADDED', 'CART', $2, $3, $4)`,
          [
            userId,
            cartId,
            JSON.stringify({
              productId: dto.productId,
              quantity: dto.quantity,
            }),
            sanitizedIp,
          ],
        );
      }
    });

    return this.getCart(userId);
  }

  /**
   * Update quantity of an existing item in the cart
   */
  async updateItemQuantity(
    userId: string,
    itemId: string,
    dto: UpdateCartItemDto,
    ip?: string,
  ): Promise<CartResponseDto> {
    if (dto.quantity <= 0) {
      throw new BadRequestException('Quantity must be greater than zero');
    }
    if (dto.quantity > MAX_CART_ITEM_QUANTITY) {
      throw new BadRequestException(
        `Quantity cannot exceed ${MAX_CART_ITEM_QUANTITY}`,
      );
    }

    const sanitizedIp = sanitizeClientIp(ip);

    await this.databaseService.transaction(async (client) => {
      // Find item and verify ownership
      const itemRes = await client.query<{
        id: string;
        cart_id: string;
        product_id: string;
        quantity: number;
        is_active: boolean;
        product_name: string;
      }>(
        `SELECT ci.id, ci.cart_id, ci.product_id, ci.quantity,
                p.is_active, p.name AS product_name
         FROM cart_items ci
         JOIN carts c ON ci.cart_id = c.id
         JOIN products p ON ci.product_id = p.id
         WHERE ci.id = $1 AND c.user_id = $2
         FOR UPDATE OF ci`,
        [itemId, userId],
      );

      if (itemRes.rows.length === 0) {
        throw new NotFoundException(`Cart item with ID '${itemId}' not found`);
      }

      const item = itemRes.rows[0];
      if (!item.is_active) {
        throw new BadRequestException(
          `Product '${item.product_name}' is currently unavailable/inactive`,
        );
      }

      await client.query(
        `UPDATE cart_items SET quantity = $1, updated_at = now() WHERE id = $2`,
        [dto.quantity, itemId],
      );

      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'CART_ITEM_UPDATED', 'CART', $2, $3, $4)`,
        [
          userId,
          item.cart_id,
          JSON.stringify({
            itemId,
            productId: item.product_id,
            previousQuantity: item.quantity,
            newQuantity: dto.quantity,
          }),
          sanitizedIp,
        ],
      );
    });

    return this.getCart(userId);
  }

  /**
   * Remove an item from the cart
   */
  async removeItem(
    userId: string,
    itemId: string,
    ip?: string,
  ): Promise<CartResponseDto> {
    const sanitizedIp = sanitizeClientIp(ip);

    await this.databaseService.transaction(async (client) => {
      const itemRes = await client.query<{
        id: string;
        cart_id: string;
        product_id: string;
        quantity: number;
      }>(
        `SELECT ci.id, ci.cart_id, ci.product_id, ci.quantity
         FROM cart_items ci
         JOIN carts c ON ci.cart_id = c.id
         WHERE ci.id = $1 AND c.user_id = $2`,
        [itemId, userId],
      );

      if (itemRes.rows.length === 0) {
        throw new NotFoundException(`Cart item with ID '${itemId}' not found`);
      }

      const item = itemRes.rows[0];

      await client.query(`DELETE FROM cart_items WHERE id = $1`, [itemId]);

      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'CART_ITEM_REMOVED', 'CART', $2, $3, $4)`,
        [
          userId,
          item.cart_id,
          JSON.stringify({
            itemId,
            productId: item.product_id,
            removedQuantity: item.quantity,
          }),
          sanitizedIp,
        ],
      );
    });

    return this.getCart(userId);
  }
}

