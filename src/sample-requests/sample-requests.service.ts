import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { DatabaseService } from '../database/database.service';
import { CreateSampleRequestDto } from './dto/create-sample-request.dto';
import {
  QuerySampleRequestsDto,
  SampleRequestStatus,
} from './dto/query-sample-requests.dto';
import { UpdateSampleRequestDto } from './dto/update-sample-request.dto';
import { UpdateSampleRequestStatusDto } from './dto/update-sample-request-status.dto';
import {
  PaginatedSampleRequestsResponseDto,
  SampleRequestItemDto,
  StatusHistoryItemDto,
} from './dto/sample-request-response.dto';
import { normalizeEmail, normalizeMobile } from './utils/normalization.util';

export const DUPLICATE_SAMPLE_ERROR = {
  statusCode: 409,
  error: 'Conflict',
  code: 'SAMPLE_ALREADY_REQUESTED',
  message:
    'Dear Customer, you have already requested a sample for this category. Our team will contact you regarding your existing request.',
};

@Injectable()
export class SampleRequestsService {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * Helper to format a database row to SampleRequestItemDto
   */
  private formatItem(row: any, statusHistory?: StatusHistoryItemDto[]): SampleRequestItemDto {
    return {
      id: row.id,
      requestNumber: row.request_number,
      customerName: row.customer_name,
      companyName: row.company_name || null,
      email: row.email,
      mobile: row.mobile,
      categoryId: row.category_id,
      categoryName: row.category_name_snapshot,
      productName: row.product_name || null,
      quantity: row.quantity || null,
      quantityUnit: row.quantity_unit || null,
      intendedApplication: row.intended_application || null,
      address: row.address || null,
      country: row.country || null,
      state: row.state || null,
      city: row.city || null,
      message: row.message || null,
      status: row.status,
      rejectionReason: row.rejection_reason || null,
      adminRemarks: row.admin_remarks || null,
      acceptedAt: row.accepted_at ? new Date(row.accepted_at).toISOString() : null,
      deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
      rejectedAt: row.rejected_at ? new Date(row.rejected_at).toISOString() : null,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
      statusHistory,
    };
  }

  /**
   * Generates unique request number: SMP-YYYYMMDD-XXXX
   */
  private generateRequestNumber(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `SMP-${yyyy}${mm}${dd}-${randomHex}`;
  }

  /**
   * Public submission of a new Sample Request
   */
  async create(dto: CreateSampleRequestDto, userId?: string) {
    // 1. Anti-spam honeypot verification
    if (dto.company_website_hp || dto.website_hp) {
      throw new BadRequestException('Spam submission detected');
    }

    // 2. Validate & normalize category
    const catQuery = await this.databaseService.query(
      `SELECT id, name, slug FROM sample_categories 
       WHERE (id = $1 OR slug = $1) AND is_active = true 
       LIMIT 1`,
      [dto.categoryId.trim()],
    );

    if (catQuery.rows.length === 0) {
      throw new BadRequestException(`Category '${dto.categoryId}' is invalid or inactive`);
    }

    const category = catQuery.rows[0];
    const categoryId = category.id;
    const categoryName = category.name;

    // 3. Normalization
    const normEmail = normalizeEmail(dto.email);
    const normMobile = normalizeMobile(dto.phone);

    if (!normEmail || !normMobile || normMobile.replace(/\D/g, '').length < 7) {
      throw new BadRequestException('Valid email and phone number are required');
    }

    // 4. Duplicate Check (Phase 3: independent mobile OR email uniqueness per category)
    const duplicateCheck = await this.databaseService.query(
      `SELECT id FROM sample_requests 
       WHERE category_id = $1 
         AND (normalized_mobile = $2 OR normalized_email = $3)
       LIMIT 1`,
      [categoryId, normMobile, normEmail],
    );

    if (duplicateCheck.rows.length > 0) {
      throw new ConflictException(DUPLICATE_SAMPLE_ERROR);
    }

    // 5. Generate Request Number
    const requestNumber = this.generateRequestNumber();

    // 6. Address aggregation if separate fields provided
    let fullAddress = dto.address ? dto.address.trim() : '';
    if (!fullAddress && (dto.city || dto.state || dto.country)) {
      fullAddress = [dto.city, dto.state, dto.country].filter(Boolean).join(', ');
    }

    const combinedMessage = dto.additionalRequirements || dto.message || null;

    return this.databaseService.transaction(async (client) => {
      try {
        const insertRes = await client.query(
          `INSERT INTO sample_requests (
            request_number,
            customer_name,
            company_name,
            email,
            normalized_email,
            mobile,
            normalized_mobile,
            category_id,
            category_name_snapshot,
            product_name,
            quantity,
            quantity_unit,
            intended_application,
            address,
            country,
            state,
            city,
            message,
            status,
            created_by_user_id
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
            $11, $12, $13, $14, $15, $16, $17, $18, 'OPEN', $19
          ) RETURNING *`,
          [
            requestNumber,
            dto.fullName.trim(),
            dto.companyName ? dto.companyName.trim() : null,
            dto.email.trim(),
            normEmail,
            dto.phone.trim(),
            normMobile,
            categoryId,
            categoryName,
            dto.product ? dto.product.trim() : null,
            dto.quantity || '250g',
            dto.quantityUnit || 'Grams',
            dto.intendedApplication ? dto.intendedApplication.trim() : null,
            fullAddress || null,
            dto.country || 'India',
            dto.state || null,
            dto.city || null,
            combinedMessage,
            userId || null,
          ],
        );

        const newRequest = insertRes.rows[0];

        // Record initial status history
        await client.query(
          `INSERT INTO sample_request_status_history (
            sample_request_id,
            previous_status,
            new_status,
            remarks
          ) VALUES ($1, NULL, 'OPEN', 'Public sample request submitted')`,
          [newRequest.id],
        );

        return {
          success: true,
          requestNumber: newRequest.request_number,
          referenceId: newRequest.request_number,
          message:
            'Your sample request has been registered successfully. Our technical team will review your application and coordinate dispatch.',
          data: this.formatItem(newRequest),
        };
      } catch (err: any) {
        // Handle concurrent collision on database unique index
        if (
          err.code === '23505' &&
          (err.constraint?.includes('cat_mobile') ||
            err.constraint?.includes('cat_email') ||
            err.detail?.includes('category_id'))
        ) {
          throw new ConflictException(DUPLICATE_SAMPLE_ERROR);
        }
        throw err;
      }
    });
  }

  /**
   * Admin: List sample requests with server-side pagination (10/page), multi-criteria filtering & search
   */
  async findAll(query: QuerySampleRequestsDto): Promise<PaginatedSampleRequestsResponseDto> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 10));
    const offset = (page - 1) * limit;

    const whereClauses: string[] = [];
    const params: any[] = [];
    let pIdx = 1;

    // Search filter (customer name, email, mobile, or request number)
    if (query.search && query.search.trim()) {
      const term = `%${query.search.trim()}%`;
      whereClauses.push(
        `(lower(customer_name) LIKE lower($${pIdx}) 
          OR lower(email) LIKE lower($${pIdx}) 
          OR mobile LIKE $${pIdx} 
          OR normalized_mobile LIKE $${pIdx}
          OR replace(mobile, ' ', '') LIKE $${pIdx}
          OR lower(request_number) LIKE lower($${pIdx})
          OR lower(company_name) LIKE lower($${pIdx}))`,
      );
      params.push(term);
      pIdx++;
    }

    // Status filter
    if (query.status) {
      whereClauses.push(`status = $${pIdx}`);
      params.push(query.status);
      pIdx++;
    }

    // Category filter
    if (query.categoryId && query.categoryId.trim()) {
      whereClauses.push(`category_id = $${pIdx}`);
      params.push(query.categoryId.trim());
      pIdx++;
    }

    // Date range filter
    if (query.fromDate) {
      whereClauses.push(`created_at >= $${pIdx}::timestamptz`);
      params.push(query.fromDate);
      pIdx++;
    }

    if (query.toDate) {
      // Include whole day if YYYY-MM-DD
      const toVal = query.toDate.length === 10 ? `${query.toDate} 23:59:59.999Z` : query.toDate;
      whereClauses.push(`created_at <= $${pIdx}::timestamptz`);
      params.push(toVal);
      pIdx++;
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Total count
    const countSql = `SELECT COUNT(*)::int AS total FROM sample_requests ${whereSql}`;
    const countRes = await this.databaseService.query(countSql, params);
    const total = countRes.rows[0]?.total || 0;

    // Data query (Latest first: created_at DESC)
    const dataSql = `
      SELECT * FROM sample_requests 
      ${whereSql}
      ORDER BY created_at DESC
      LIMIT $${pIdx} OFFSET $${pIdx + 1}
    `;
    const dataRes = await this.databaseService.query(dataSql, [...params, limit, offset]);

    const items = dataRes.rows.map((row) => this.formatItem(row));
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Admin: Get sample request by ID with complete status history timeline
   */
  async findOne(id: string): Promise<SampleRequestItemDto> {
    const res = await this.databaseService.query(
      `SELECT * FROM sample_requests WHERE id = $1 LIMIT 1`,
      [id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Sample request '${id}' not found`);
    }

    const row = res.rows[0];

    // Fetch status history with admin name
    const historyRes = await this.databaseService.query(
      `SELECT h.*, u.full_name AS admin_name 
       FROM sample_request_status_history h
       LEFT JOIN users u ON h.changed_by_admin_id = u.id
       WHERE h.sample_request_id = $1
       ORDER BY h.created_at ASC`,
      [id],
    );

    const statusHistory: StatusHistoryItemDto[] = historyRes.rows.map((h) => ({
      id: h.id,
      sampleRequestId: h.sample_request_id,
      previousStatus: h.previous_status,
      newStatus: h.new_status,
      remarks: h.remarks,
      changedByAdminId: h.changed_by_admin_id,
      adminName: h.admin_name || null,
      createdAt: new Date(h.created_at).toISOString(),
    }));

    return this.formatItem(row, statusHistory);
  }

  /**
   * Admin: Edit customer details with duplicate prevention re-applied
   */
  async update(id: string, dto: UpdateSampleRequestDto, adminId?: string): Promise<SampleRequestItemDto> {
    const current = await this.databaseService.query(
      `SELECT * FROM sample_requests WHERE id = $1 LIMIT 1`,
      [id],
    );

    if (current.rows.length === 0) {
      throw new NotFoundException(`Sample request '${id}' not found`);
    }

    const row = current.rows[0];

    // Determine target category
    let targetCatId = row.category_id;
    let targetCatName = row.category_name_snapshot;
    if (dto.categoryId && dto.categoryId.trim() !== row.category_id) {
      const catCheck = await this.databaseService.query(
        `SELECT id, name FROM sample_categories WHERE (id = $1 OR slug = $1) AND is_active = true LIMIT 1`,
        [dto.categoryId.trim()],
      );
      if (catCheck.rows.length === 0) {
        throw new BadRequestException(`Category '${dto.categoryId}' is invalid`);
      }
      targetCatId = catCheck.rows[0].id;
      targetCatName = catCheck.rows[0].name;
    }

    // Determine target mobile and email
    const targetMobile = dto.mobile ? dto.mobile.trim() : row.mobile;
    const targetEmail = dto.email ? dto.email.trim() : row.email;
    const normMobile = normalizeMobile(targetMobile);
    const normEmail = normalizeEmail(targetEmail);

    // If mobile, email, or category changed, check duplicate against other records
    if (
      normMobile !== row.normalized_mobile ||
      normEmail !== row.normalized_email ||
      targetCatId !== row.category_id
    ) {
      const dup = await this.databaseService.query(
        `SELECT id FROM sample_requests 
         WHERE id != $1 
           AND category_id = $2 
           AND (normalized_mobile = $3 OR normalized_email = $4)
         LIMIT 1`,
        [id, targetCatId, normMobile, normEmail],
      );

      if (dup.rows.length > 0) {
        throw new ConflictException(DUPLICATE_SAMPLE_ERROR);
      }
    }

    const updateRes = await this.databaseService.query(
      `UPDATE sample_requests SET
        customer_name = COALESCE($2, customer_name),
        company_name = COALESCE($3, company_name),
        email = $4,
        normalized_email = $5,
        mobile = $6,
        normalized_mobile = $7,
        category_id = $8,
        category_name_snapshot = $9,
        address = COALESCE($10, address),
        country = COALESCE($11, country),
        state = COALESCE($12, state),
        city = COALESCE($13, city),
        intended_application = COALESCE($14, intended_application),
        admin_remarks = COALESCE($15, admin_remarks),
        updated_by_admin_id = $16,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *`,
      [
        id,
        dto.customerName ? dto.customerName.trim() : null,
        dto.companyName !== undefined ? dto.companyName.trim() : null,
        targetEmail,
        normEmail,
        targetMobile,
        normMobile,
        targetCatId,
        targetCatName,
        dto.address !== undefined ? dto.address.trim() : null,
        dto.country !== undefined ? dto.country.trim() : null,
        dto.state !== undefined ? dto.state.trim() : null,
        dto.city !== undefined ? dto.city.trim() : null,
        dto.intendedApplication !== undefined ? dto.intendedApplication.trim() : null,
        dto.adminRemarks !== undefined ? dto.adminRemarks.trim() : null,
        adminId || null,
      ],
    );

    return this.findOne(updateRes.rows[0].id);
  }

  /**
   * Admin: Transition request status through validated state machine (Phase 11)
   */
  async updateStatus(
    id: string,
    dto: UpdateSampleRequestStatusDto,
    adminId?: string,
  ): Promise<SampleRequestItemDto> {
    return this.databaseService.transaction(async (client) => {
      // 1. Fetch current record FOR UPDATE
      const res = await client.query(
        `SELECT * FROM sample_requests WHERE id = $1 FOR UPDATE`,
        [id],
      );

      if (res.rows.length === 0) {
        throw new NotFoundException(`Sample request '${id}' not found`);
      }

      const current = res.rows[0];
      const curStatus: SampleRequestStatus = current.status;
      const targetStatus: SampleRequestStatus = dto.status;

      // 2. Terminal state check
      if (curStatus === SampleRequestStatus.CLOSED || curStatus === SampleRequestStatus.REJECTED) {
        throw new ConflictException(
          `Cannot change status: sample request is in terminal state '${curStatus}'`,
        );
      }

      // 3. State transition validation
      const validTransitions: Record<SampleRequestStatus, SampleRequestStatus[]> = {
        [SampleRequestStatus.OPEN]: [SampleRequestStatus.ACCEPTED, SampleRequestStatus.REJECTED],
        [SampleRequestStatus.ACCEPTED]: [SampleRequestStatus.CLOSED, SampleRequestStatus.REJECTED],
        [SampleRequestStatus.CLOSED]: [],
        [SampleRequestStatus.REJECTED]: [],
      };

      const allowed = validTransitions[curStatus] || [];
      if (!allowed.includes(targetStatus)) {
        throw new ConflictException(
          `Invalid status transition from '${curStatus}' to '${targetStatus}'. Allowed: [${allowed.join(', ')}]`,
        );
      }

      // 4. Rejection requirement: reason is mandatory
      if (targetStatus === SampleRequestStatus.REJECTED) {
        if (!dto.reason || !dto.reason.trim()) {
          throw new BadRequestException('A reason is required when rejecting a sample request');
        }
      }

      // 5. Update timestamps according to target state
      let acceptedAt = current.accepted_at;
      let deliveredAt = current.delivered_at;
      let rejectedAt = current.rejected_at;
      let rejectionReason = current.rejection_reason;

      if (targetStatus === SampleRequestStatus.ACCEPTED && !acceptedAt) {
        acceptedAt = new Date();
      } else if (targetStatus === SampleRequestStatus.CLOSED && !deliveredAt) {
        deliveredAt = new Date();
      } else if (targetStatus === SampleRequestStatus.REJECTED) {
        rejectedAt = new Date();
        rejectionReason = dto.reason ? dto.reason.trim() : null;
      }

      const updateRes = await client.query(
        `UPDATE sample_requests SET
          status = $2,
          rejection_reason = $3,
          accepted_at = $4,
          delivered_at = $5,
          rejected_at = $6,
          admin_remarks = COALESCE($7, admin_remarks),
          updated_by_admin_id = $8,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
        [
          id,
          targetStatus,
          rejectionReason,
          acceptedAt,
          deliveredAt,
          rejectedAt,
          dto.remarks ? dto.remarks.trim() : null,
          adminId || null,
        ],
      );

      // 6. Record status history audit trail
      const historyRemarks = dto.remarks || (targetStatus === SampleRequestStatus.REJECTED ? dto.reason : null);
      await client.query(
        `INSERT INTO sample_request_status_history (
          sample_request_id,
          previous_status,
          new_status,
          remarks,
          changed_by_admin_id
        ) VALUES ($1, $2, $3, $4, $5)`,
        [id, curStatus, targetStatus, historyRemarks, adminId || null],
      );

      return this.formatItem(updateRes.rows[0]);
    });
  }

  /**
   * Fetch active categories
   */
  async getCategories() {
    const res = await this.databaseService.query(
      `SELECT id, name, slug, display_order 
       FROM sample_categories 
       WHERE is_active = true 
       ORDER BY display_order ASC`,
    );
    return res.rows;
  }
}
