import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateProductStatusDto } from './dto/update-product-status.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import {
  AdminProductResponseDto,
  AdminProductsListResponseDto,
  CustomerProductResponseDto,
} from './dto/product-response.dto';
import {
  MulterFile,
  ProductImageResponseDto,
  UpdateProductImageDto,
} from './dto/product-image.dto';
import { sanitizeClientIp } from '../auth/utils/ip.util';

@Injectable()
export class ProductsService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  /**
   * Helper to format database product row to AdminProductResponseDto
   */
  private formatAdminProduct(row: any): AdminProductResponseDto {
    let images: any[] = [];
    if (row.images) {
      images = typeof row.images === 'string' ? JSON.parse(row.images) : row.images;
    }

    return {
      id: row.id,
      productCode: row.product_code,
      productName: row.name,
      description: row.description || '',
      unitPrice: Number(row.unit_price),
      currency: (row.currency || 'INR').trim(),
      gstMode: (row.gst_mode || 'GST_INCLUDED') as 'GST_INCLUDED' | 'GST_EXCLUDED',
      gstPercentage: Number(row.gst_percentage !== undefined && row.gst_percentage !== null ? row.gst_percentage : 5.0),
      hsnCode: row.hsn_code || '1515',
      isActive: Boolean(row.is_active),
      inactiveRemark: row.inactive_remark || null,
      images: Array.isArray(images) ? images : [],
      createdBy: row.created_by || null,
      updatedBy: row.updated_by || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Create a new product (Admin only)
   */
  async createProduct(
    dto: CreateProductDto,
    adminUserId: string,
    ip?: string,
  ): Promise<AdminProductResponseDto> {
    const normalizedCode = dto.productCode.trim().toUpperCase();
    const productName = dto.productName.trim();
    const description = (dto.description || '').trim();
    const isActive = Boolean(dto.isActive);
    const sanitizedIp = sanitizeClientIp(ip);

    // Inactive remark check
    let inactiveRemark: string | null = null;
    if (!isActive) {
      inactiveRemark = (dto.remark || 'Draft product').trim();
    }

    // Check unique product code
    const existing = await this.databaseService.query(
      `SELECT id FROM products WHERE lower(product_code) = lower($1) LIMIT 1`,
      [normalizedCode],
    );
    if (existing.rows.length > 0) {
      throw new ConflictException(`Product with code '${normalizedCode}' already exists`);
    }

    try {
      return await this.databaseService.transaction(async (client) => {
        // Enforce 20 active products limit with advisory lock
        if (isActive) {
          await client.query('SELECT pg_advisory_xact_lock(41824, 20)');
          const countRes = await client.query<{ count: string }>(
            `SELECT count(*)::int AS count FROM products WHERE is_active = true`,
          );
          if (parseInt(countRes.rows[0].count, 10) >= 20) {
            throw new BadRequestException('Maximum 20 active products allowed');
          }
        }

        const gstMode = dto.gstMode || 'GST_INCLUDED';
        const gstPercentage =
          dto.gstPercentage !== undefined ? dto.gstPercentage : 5.0;
        const hsnCode =
          dto.hsnCode !== undefined ? dto.hsnCode.trim() || null : '1515';

        const insertRes = await client.query(
          `INSERT INTO products (
             product_code, name, description, unit_price,
             gst_mode, gst_percentage, hsn_code,
             is_active, inactive_remark, created_by, updated_by
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)
           RETURNING id, product_code, name, description, unit_price,
                     gst_mode, gst_percentage, hsn_code,
                     currency, is_active, inactive_remark, created_by,
                     updated_by, created_at, updated_at`,
          [
            normalizedCode,
            productName,
            description,
            dto.unitPrice,
            gstMode,
            gstPercentage,
            hsnCode,
            isActive,
            inactiveRemark,
            adminUserId,
          ],
        );

        const newProduct = insertRes.rows[0];

        // If an initial image is provided
        if (dto.image && dto.image.trim()) {
          const imgPublicId = `prod_${newProduct.id}_init`;
          await client.query(
            `INSERT INTO product_images (product_id, cloudinary_public_id, image_url, sort_order)
             VALUES ($1, $2, $3, 0)`,
            [newProduct.id, imgPublicId, dto.image.trim()],
          );
        }

        // Audit log in the same transaction
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'PRODUCT_CREATED', 'PRODUCT', $2, $3, $4)`,
          [
            adminUserId,
            newProduct.id,
            JSON.stringify({
              productCode: newProduct.product_code,
              name: newProduct.name,
              unitPrice: newProduct.unit_price,
              isActive: newProduct.is_active,
              inactiveRemark: newProduct.inactive_remark,
            }),
            sanitizedIp,
          ],
        );

        // Fetch image list
        const imagesRes = await client.query(
          `SELECT id, cloudinary_public_id AS "cloudinaryPublicId",
                  image_url AS "imageUrl", sort_order AS "sortOrder"
           FROM product_images
           WHERE product_id = $1
           ORDER BY sort_order ASC`,
          [newProduct.id],
        );

        return this.formatAdminProduct({
          ...newProduct,
          images: imagesRes.rows,
        });
      });
    } catch (err: any) {
      if (err.code === '23505') {
        throw new ConflictException(`Product with code '${normalizedCode}' already exists`);
      }
      if (err.code === '23514' && err.message?.includes('Maximum 20 active products allowed')) {
        throw new BadRequestException('Maximum 20 active products allowed');
      }
      throw err;
    }
  }

  /**
   * List products with pagination, search and status filtering (Admin only)
   */
  async getAdminProducts(query: QueryProductsDto): Promise<AdminProductsListResponseDto> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(10, Math.max(1, Number(query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (query.status === 'active') {
      conditions.push('p.is_active = true');
    } else if (query.status === 'inactive') {
      conditions.push('p.is_active = false');
    }

    if (query.search && query.search.trim()) {
      params.push(`%${query.search.trim()}%`);
      const pIdx = params.length;
      conditions.push(`(p.name ILIKE $${pIdx} OR p.product_code ILIKE $${pIdx})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Total records count
    const countSql = `SELECT count(*)::int AS total FROM products p ${whereClause}`;
    const countRes = await this.databaseService.query<{ total: number }>(countSql, params);
    const totalRecords = Number(countRes.rows[0]?.total || 0);

    // Products query
    params.push(limit);
    const limitIdx = params.length;
    params.push(offset);
    const offsetIdx = params.length;

    const dataSql = `
      SELECT p.id, p.product_code, p.name, p.description, p.unit_price, p.currency,
             p.gst_mode, p.gst_percentage, p.hsn_code,
             p.is_active, p.inactive_remark, p.created_by, p.updated_by, p.created_at, p.updated_at,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', pi.id,
                   'cloudinaryPublicId', pi.cloudinary_public_id,
                   'imageUrl', pi.image_url,
                   'sortOrder', pi.sort_order
                 ) ORDER BY pi.sort_order ASC
               ) FILTER (WHERE pi.id IS NOT NULL),
               '[]'
             ) AS images
      FROM products p
      LEFT JOIN product_images pi ON p.id = pi.product_id
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const dataRes = await this.databaseService.query(dataSql, params);

    return {
      totalRecords,
      totalPages: Math.ceil(totalRecords / limit) || 1,
      currentPage: page,
      pageSize: limit,
      products: dataRes.rows.map((row) => this.formatAdminProduct(row)),
    };
  }

  /**
   * View single product by ID (Admin only)
   */
  async getProductById(id: string): Promise<AdminProductResponseDto> {
    const res = await this.databaseService.query(
      `SELECT p.id, p.product_code, p.name, p.description, p.unit_price, p.currency,
              p.gst_mode, p.gst_percentage, p.hsn_code,
              p.is_active, p.inactive_remark, p.created_by, p.updated_by, p.created_at, p.updated_at,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', pi.id,
                    'cloudinaryPublicId', pi.cloudinary_public_id,
                    'imageUrl', pi.image_url,
                    'sortOrder', pi.sort_order
                  ) ORDER BY pi.sort_order ASC
                ) FILTER (WHERE pi.id IS NOT NULL),
                '[]'
              ) AS images
       FROM products p
       LEFT JOIN product_images pi ON p.id = pi.product_id
       WHERE p.id = $1
       GROUP BY p.id
       LIMIT 1`,
      [id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Product with ID '${id}' not found`);
    }

    return this.formatAdminProduct(res.rows[0]);
  }

  /**
   * Edit product details (Admin only)
   * Preserves order_item snapshots
   */
  async updateProduct(
    id: string,
    dto: UpdateProductDto,
    adminUserId: string,
    ip?: string,
  ): Promise<AdminProductResponseDto> {
    const sanitizedIp = sanitizeClientIp(ip);

    return await this.databaseService.transaction(async (client) => {
      const currentRes = await client.query(
        `SELECT * FROM products WHERE id = $1 FOR UPDATE`,
        [id],
      );

      if (currentRes.rows.length === 0) {
        throw new NotFoundException(`Product with ID '${id}' not found`);
      }

      const current = currentRes.rows[0];

      // New values or existing
      const updatedName = dto.productName !== undefined ? dto.productName.trim() : current.name;
      const updatedCode =
        dto.productCode !== undefined ? dto.productCode.trim().toUpperCase() : current.product_code;
      const updatedDescription =
        dto.description !== undefined ? dto.description.trim() : current.description;
      const updatedPrice = dto.unitPrice !== undefined ? dto.unitPrice : current.unit_price;
      const updatedGstMode = dto.gstMode !== undefined ? dto.gstMode : current.gst_mode;
      const updatedGstPercentage =
        dto.gstPercentage !== undefined ? dto.gstPercentage : current.gst_percentage;
      const updatedHsnCode =
        dto.hsnCode !== undefined ? dto.hsnCode.trim() || null : current.hsn_code;

      // Check code uniqueness if code changed
      if (updatedCode !== current.product_code) {
        const conflictCheck = await client.query(
          `SELECT id FROM products WHERE lower(product_code) = lower($1) AND id <> $2 LIMIT 1`,
          [updatedCode, id],
        );
        if (conflictCheck.rows.length > 0) {
          throw new ConflictException(`Product with code '${updatedCode}' already exists`);
        }
      }

      const updateRes = await client.query(
        `UPDATE products
         SET name = $1, product_code = $2, description = $3,
             unit_price = $4, gst_mode = $5, gst_percentage = $6, hsn_code = $7,
             updated_by = $8, updated_at = now()
         WHERE id = $9
         RETURNING id, product_code, name, description, unit_price,
                   gst_mode, gst_percentage, hsn_code,
                   currency, is_active, inactive_remark, created_by,
                   updated_by, created_at, updated_at`,
        [
          updatedName,
          updatedCode,
          updatedDescription,
          updatedPrice,
          updatedGstMode,
          updatedGstPercentage,
          updatedHsnCode,
          adminUserId,
          id,
        ],
      );

      const updated = updateRes.rows[0];

      // Audit log old and new values
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
         VALUES ($1, 'PRODUCT_UPDATED', 'PRODUCT', $2, $3, $4, $5)`,
        [
          adminUserId,
          id,
          JSON.stringify({
            productCode: current.product_code,
            name: current.name,
            description: current.description,
            unitPrice: current.unit_price,
          }),
          JSON.stringify({
            productCode: updated.product_code,
            name: updated.name,
            description: updated.description,
            unitPrice: updated.unit_price,
          }),
          sanitizedIp,
        ],
      );

      const imagesRes = await client.query(
        `SELECT id, cloudinary_public_id AS "cloudinaryPublicId",
                image_url AS "imageUrl", sort_order AS "sortOrder"
         FROM product_images
         WHERE product_id = $1
         ORDER BY sort_order ASC`,
        [id],
      );

      return this.formatAdminProduct({
        ...updated,
        images: imagesRes.rows,
      });
    });
  }

  /**
   * Activate or deactivate product (Admin only)
   */
  async updateProductStatus(
    id: string,
    dto: UpdateProductStatusDto,
    adminUserId: string,
    ip?: string,
  ): Promise<AdminProductResponseDto> {
    const sanitizedIp = sanitizeClientIp(ip);

    // Deactivation requires a nonempty remark
    if (!dto.isActive && (!dto.remark || dto.remark.trim().length === 0)) {
      throw new BadRequestException('A remark is required when deactivating a product');
    }

    try {
      return await this.databaseService.transaction(async (client) => {
        // Concurrency lock for status updates
        await client.query('SELECT pg_advisory_xact_lock(41824, 20)');

        const currentRes = await client.query(
          `SELECT * FROM products WHERE id = $1 FOR UPDATE`,
          [id],
        );

        if (currentRes.rows.length === 0) {
          throw new NotFoundException(`Product with ID '${id}' not found`);
        }

        const current = currentRes.rows[0];

        // No-op check: if status is unchanged, avoid redundant audit logs unless remark changes
        if (Boolean(current.is_active) === Boolean(dto.isActive)) {
          const imagesRes = await client.query(
            `SELECT id, cloudinary_public_id AS "cloudinaryPublicId",
                    image_url AS "imageUrl", sort_order AS "sortOrder"
             FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC`,
            [id],
          );
          return this.formatAdminProduct({ ...current, images: imagesRes.rows });
        }

        let newInactiveRemark: string | null = null;

        if (dto.isActive) {
          // Check 20 active products limit
          const countRes = await client.query<{ count: string }>(
            `SELECT count(*)::int AS count FROM products WHERE is_active = true`,
          );
          if (parseInt(countRes.rows[0].count, 10) >= 20) {
            throw new BadRequestException('Maximum 20 active products allowed');
          }
          newInactiveRemark = null;
        } else {
          newInactiveRemark = dto.remark!.trim();
        }

        const updateRes = await client.query(
          `UPDATE products
           SET is_active = $1, inactive_remark = $2, updated_by = $3, updated_at = now()
           WHERE id = $4
           RETURNING id, product_code, name, description, unit_price,
                     gst_mode, gst_percentage, hsn_code,
                     currency, is_active, inactive_remark, created_by,
                     updated_by, created_at, updated_at`,
          [dto.isActive, newInactiveRemark, adminUserId, id],
        );

        const updated = updateRes.rows[0];

        // Audit log
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
           VALUES ($1, 'PRODUCT_STATUS_CHANGED', 'PRODUCT', $2, $3, $4, $5)`,
          [
            adminUserId,
            id,
            JSON.stringify({
              isActive: current.is_active,
              inactiveRemark: current.inactive_remark,
            }),
            JSON.stringify({
              isActive: updated.is_active,
              inactiveRemark: updated.inactive_remark,
            }),
            sanitizedIp,
          ],
        );

        const imagesRes = await client.query(
          `SELECT id, cloudinary_public_id AS "cloudinaryPublicId",
                  image_url AS "imageUrl", sort_order AS "sortOrder"
           FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC`,
          [id],
        );

        return this.formatAdminProduct({ ...updated, images: imagesRes.rows });
      });
    } catch (err: any) {
      if (err.code === '23514' && err.message?.includes('Maximum 20 active products allowed')) {
        throw new BadRequestException('Maximum 20 active products allowed');
      }
      throw err;
    }
  }

  /**
   * Customer Products API (Public)
   * Returns maximum 20 active products without administrative metadata.
   */
  async getCustomerProducts(): Promise<CustomerProductResponseDto[]> {
    const res = await this.databaseService.query(
      `SELECT p.id, p.product_code, p.name, p.description, p.unit_price, p.currency,
              p.gst_mode, p.gst_percentage, p.hsn_code,
              COALESCE(
                json_agg(pi.image_url ORDER BY pi.sort_order ASC) FILTER (WHERE pi.image_url IS NOT NULL),
                '[]'
              ) AS images
       FROM products p
       LEFT JOIN product_images pi ON p.id = pi.product_id
       WHERE p.is_active = true
       GROUP BY p.id
       ORDER BY p.created_at DESC
       LIMIT 20`,
    );

    return res.rows.map((row) => {
      let images: string[] = [];
      if (row.images) {
        images = typeof row.images === 'string' ? JSON.parse(row.images) : row.images;
      }

      return {
        id: row.id,
        productCode: row.product_code,
        name: row.name,
        description: row.description || '',
        unitPrice: Number(row.unit_price),
        currency: (row.currency || 'INR').trim(),
        gstMode: (row.gst_mode || 'GST_INCLUDED') as 'GST_INCLUDED' | 'GST_EXCLUDED',
        gstPercentage: Number(row.gst_percentage !== undefined && row.gst_percentage !== null ? row.gst_percentage : 5.0),
        hsnCode: row.hsn_code || '1515',
        images: Array.isArray(images) ? images : [],
      };
    });
  }

  private isValidUuid(id: string): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return !!id && uuidRegex.test(id);
  }

  private validateImageFile(file: MulterFile): void {
    if (!file || !file.buffer) {
      throw new BadRequestException('Image file is required');
    }

    // Maximum 5 MB
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE || file.buffer.length > MAX_SIZE) {
      throw new BadRequestException(
        'Image size exceeds maximum allowed limit of 5 MB',
      );
    }

    const mime = file.mimetype.toLowerCase();
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(mime)) {
      throw new BadRequestException(
        `Unsupported image type '${file.mimetype}'. Only JPEG, PNG, and WebP are allowed.`,
      );
    }

    const buf = file.buffer;
    if (buf.length < 12) {
      throw new BadRequestException('Corrupted or invalid image file content');
    }

    // Check magic bytes
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isWebp =
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      throw new BadRequestException(
        'File content does not match allowed image formats (JPEG, PNG, WebP)',
      );
    }
  }

  /**
   * Upload an image for a product (Admin only)
   * Max 5 images per product. Concurrency-safe via row locking.
   */
  async uploadProductImage(
    productId: string,
    file: MulterFile,
    isPrimary?: boolean,
    adminUserId?: string,
    ip?: string,
  ): Promise<ProductImageResponseDto> {
    if (!this.isValidUuid(productId)) {
      throw new NotFoundException(`Product with ID '${productId}' not found`);
    }

    this.validateImageFile(file);
    const sanitizedIp = sanitizeClientIp(ip);

    // Upload to Cloudinary
    const uploadRes = await this.cloudinaryService.uploadImage(file.buffer, {
      folder: 'kannimar/products',
      mimeType: file.mimetype,
    });

    try {
      return await this.databaseService.transaction(async (client) => {
        // Lock product row to prevent race conditions exceeding 5 images
        const prodRes = await client.query(
          `SELECT id, name, product_code FROM products WHERE id = $1 FOR UPDATE`,
          [productId],
        );
        if (prodRes.rows.length === 0) {
          throw new NotFoundException(`Product with ID '${productId}' not found`);
        }

        // Check image count under lock - strictly enforce 1 image per product
        const countRes = await client.query<{ count: string }>(
          `SELECT count(*)::int AS count FROM product_images WHERE product_id = $1`,
          [productId],
        );
        const currentCount = parseInt(countRes.rows[0].count, 10);
        if (currentCount >= 1) {
          throw new BadRequestException(
            'Product already has an image. Only 1 image is permitted per product. Please delete the existing image before uploading a new one.',
          );
        }

        // Determine if this image should be primary
        let shouldBePrimary = Boolean(isPrimary);
        if (currentCount === 0) {
          shouldBePrimary = true;
        }

        if (shouldBePrimary) {
          await client.query(
            `UPDATE product_images SET is_primary = false WHERE product_id = $1`,
            [productId],
          );
        }

        const nextSortOrder = currentCount;

        const insertRes = await client.query<{
          id: string;
          created_at: Date;
        }>(
          `INSERT INTO product_images (
             product_id, cloudinary_public_id, image_url, sort_order, is_primary
           )
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id, created_at`,
          [
            productId,
            uploadRes.publicId,
            uploadRes.secureUrl,
            nextSortOrder,
            shouldBePrimary,
          ],
        );

        const newImageId = insertRes.rows[0].id;

        // Audit log
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'PRODUCT_IMAGE_UPLOADED', 'PRODUCT_IMAGE', $2, $3, $4)`,
          [
            adminUserId,
            newImageId,
            JSON.stringify({
              productId,
              cloudinaryPublicId: uploadRes.publicId,
              imageUrl: uploadRes.secureUrl,
              isPrimary: shouldBePrimary,
              sortOrder: nextSortOrder,
            }),
            sanitizedIp,
          ],
        );

        return {
          id: newImageId,
          productId,
          cloudinaryPublicId: uploadRes.publicId,
          imageUrl: uploadRes.secureUrl,
          sortOrder: nextSortOrder,
          isPrimary: shouldBePrimary,
          createdAt: insertRes.rows[0].created_at,
        };
      });
    } catch (err) {
      // Clean up Cloudinary asset if DB transaction failed
      await this.cloudinaryService.deleteImage(uploadRes.publicId);
      throw err;
    }
  }

  /**
   * List images for a product (Admin only)
   */
  async getProductImages(productId: string): Promise<ProductImageResponseDto[]> {
    if (!this.isValidUuid(productId)) {
      throw new NotFoundException(`Product with ID '${productId}' not found`);
    }

    const prodCheck = await this.databaseService.query(
      `SELECT id FROM products WHERE id = $1`,
      [productId],
    );
    if (prodCheck.rows.length === 0) {
      throw new NotFoundException(`Product with ID '${productId}' not found`);
    }

    const res = await this.databaseService.query<{
      id: string;
      product_id: string;
      cloudinary_public_id: string;
      image_url: string;
      sort_order: number;
      is_primary: boolean;
      created_at: Date;
    }>(
      `SELECT id, product_id, cloudinary_public_id, image_url, sort_order, is_primary, created_at
       FROM product_images
       WHERE product_id = $1
       ORDER BY is_primary DESC, sort_order ASC, created_at ASC`,
      [productId],
    );

    return res.rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      cloudinaryPublicId: row.cloudinary_public_id,
      imageUrl: row.image_url,
      sortOrder: row.sort_order,
      isPrimary: row.is_primary,
      createdAt: row.created_at,
    }));
  }

  /**
   * Update an image (set primary, reorder sortOrder)
   */
  async updateProductImage(
    productId: string,
    imageId: string,
    dto: UpdateProductImageDto,
    adminUserId?: string,
    ip?: string,
  ): Promise<ProductImageResponseDto> {
    if (!this.isValidUuid(productId) || !this.isValidUuid(imageId)) {
      throw new NotFoundException('Product or image ID not found');
    }

    const sanitizedIp = sanitizeClientIp(ip);

    return await this.databaseService.transaction(async (client) => {
      // Lock product & image
      const imgRes = await client.query<{
        id: string;
        product_id: string;
        cloudinary_public_id: string;
        image_url: string;
        sort_order: number;
        is_primary: boolean;
        created_at: Date;
      }>(
        `SELECT id, product_id, cloudinary_public_id, image_url, sort_order, is_primary, created_at
         FROM product_images
         WHERE id = $1 AND product_id = $2
         FOR UPDATE`,
        [imageId, productId],
      );

      if (imgRes.rows.length === 0) {
        throw new NotFoundException(
          `Image with ID '${imageId}' not found for product '${productId}'`,
        );
      }

      const img = imgRes.rows[0];

      if (dto.isPrimary === true) {
        await client.query(
          `UPDATE product_images SET is_primary = false WHERE product_id = $1`,
          [productId],
        );
        await client.query(
          `UPDATE product_images SET is_primary = true WHERE id = $1`,
          [imageId],
        );
      }

      if (dto.sortOrder !== undefined) {
        await client.query(
          `UPDATE product_images SET sort_order = $1 WHERE id = $2`,
          [dto.sortOrder, imageId],
        );
      }

      const updatedRes = await client.query<{
        id: string;
        product_id: string;
        cloudinary_public_id: string;
        image_url: string;
        sort_order: number;
        is_primary: boolean;
        created_at: Date;
      }>(
        `SELECT id, product_id, cloudinary_public_id, image_url, sort_order, is_primary, created_at
         FROM product_images WHERE id = $1`,
        [imageId],
      );

      const updated = updatedRes.rows[0];

      // Audit log
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
         VALUES ($1, 'PRODUCT_IMAGE_UPDATED', 'PRODUCT_IMAGE', $2, $3, $4, $5)`,
        [
          adminUserId,
          imageId,
          JSON.stringify({ isPrimary: img.is_primary, sortOrder: img.sort_order }),
          JSON.stringify({ isPrimary: updated.is_primary, sortOrder: updated.sort_order }),
          sanitizedIp,
        ],
      );

      return {
        id: updated.id,
        productId: updated.product_id,
        cloudinaryPublicId: updated.cloudinary_public_id,
        imageUrl: updated.image_url,
        sortOrder: updated.sort_order,
        isPrimary: updated.is_primary,
        createdAt: updated.created_at,
      };
    });
  }

  /**
   * Delete product image with durable cleanup
   */
  async deleteProductImage(
    productId: string,
    imageId: string,
    adminUserId?: string,
    ip?: string,
  ): Promise<{ success: boolean; message: string }> {
    if (!this.isValidUuid(productId) || !this.isValidUuid(imageId)) {
      throw new NotFoundException('Product or image ID not found');
    }

    const sanitizedIp = sanitizeClientIp(ip);

    const deletedImage = await this.databaseService.transaction(async (client) => {
      const imgRes = await client.query<{
        id: string;
        product_id: string;
        cloudinary_public_id: string;
        is_primary: boolean;
      }>(
        `SELECT id, product_id, cloudinary_public_id, is_primary
         FROM product_images
         WHERE id = $1 AND product_id = $2
         FOR UPDATE`,
        [imageId, productId],
      );

      if (imgRes.rows.length === 0) {
        throw new NotFoundException(
          `Image with ID '${imageId}' not found for product '${productId}'`,
        );
      }

      const img = imgRes.rows[0];

      await client.query(`DELETE FROM product_images WHERE id = $1`, [imageId]);

      // If deleted was primary, promote next lowest sort_order image
      if (img.is_primary) {
        const nextImgRes = await client.query<{ id: string }>(
          `SELECT id FROM product_images
           WHERE product_id = $1
           ORDER BY sort_order ASC, created_at ASC
           LIMIT 1`,
          [productId],
        );
        if (nextImgRes.rows.length > 0) {
          await client.query(
            `UPDATE product_images SET is_primary = true WHERE id = $1`,
            [nextImgRes.rows[0].id],
          );
        }
      }

      // Audit log
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, old_values, ip_address)
         VALUES ($1, 'PRODUCT_IMAGE_DELETED', 'PRODUCT_IMAGE', $2, $3, $4)`,
        [
          adminUserId,
          imageId,
          JSON.stringify({
            productId,
            cloudinaryPublicId: img.cloudinary_public_id,
            isPrimary: img.is_primary,
          }),
          sanitizedIp,
        ],
      );

      return img;
    });

    // Attempt Cloudinary deletion
    const deleted = await this.cloudinaryService.deleteImage(
      deletedImage.cloudinary_public_id,
    );
    if (!deleted) {
      await this.cloudinaryService.queueForDeletion(
        deletedImage.cloudinary_public_id,
        'Failed to delete via Cloudinary API',
      );
    }

    return {
      success: true,
      message: 'Product image deleted successfully',
    };
  }
}

