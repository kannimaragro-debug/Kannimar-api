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
exports.SampleRequestsService = exports.DUPLICATE_SAMPLE_ERROR = void 0;
const common_1 = require("@nestjs/common");
const crypto = __importStar(require("crypto"));
const database_service_1 = require("../database/database.service");
const query_sample_requests_dto_1 = require("./dto/query-sample-requests.dto");
const normalization_util_1 = require("./utils/normalization.util");
exports.DUPLICATE_SAMPLE_ERROR = {
    statusCode: 409,
    error: 'Conflict',
    code: 'SAMPLE_ALREADY_REQUESTED',
    message: 'Dear Customer, you have already requested a sample for this category. Our team will contact you regarding your existing request.',
};
let SampleRequestsService = class SampleRequestsService {
    databaseService;
    constructor(databaseService) {
        this.databaseService = databaseService;
    }
    formatItem(row, statusHistory) {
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
    generateRequestNumber() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
        return `SMP-${yyyy}${mm}${dd}-${randomHex}`;
    }
    async create(dto, userId) {
        if (dto.company_website_hp || dto.website_hp) {
            throw new common_1.BadRequestException('Spam submission detected');
        }
        const catQuery = await this.databaseService.query(`SELECT id, name, slug FROM sample_categories 
       WHERE (id = $1 OR slug = $1) AND is_active = true 
       LIMIT 1`, [dto.categoryId.trim()]);
        if (catQuery.rows.length === 0) {
            throw new common_1.BadRequestException(`Category '${dto.categoryId}' is invalid or inactive`);
        }
        const category = catQuery.rows[0];
        const categoryId = category.id;
        const categoryName = category.name;
        const normEmail = (0, normalization_util_1.normalizeEmail)(dto.email);
        const normMobile = (0, normalization_util_1.normalizeMobile)(dto.phone);
        if (!normEmail || !normMobile || normMobile.replace(/\D/g, '').length < 7) {
            throw new common_1.BadRequestException('Valid email and phone number are required');
        }
        const duplicateCheck = await this.databaseService.query(`SELECT id FROM sample_requests 
       WHERE category_id = $1 
         AND (normalized_mobile = $2 OR normalized_email = $3)
       LIMIT 1`, [categoryId, normMobile, normEmail]);
        if (duplicateCheck.rows.length > 0) {
            throw new common_1.ConflictException(exports.DUPLICATE_SAMPLE_ERROR);
        }
        const requestNumber = this.generateRequestNumber();
        let fullAddress = dto.address ? dto.address.trim() : '';
        if (!fullAddress && (dto.city || dto.state || dto.country)) {
            fullAddress = [dto.city, dto.state, dto.country].filter(Boolean).join(', ');
        }
        const combinedMessage = dto.additionalRequirements || dto.message || null;
        return this.databaseService.transaction(async (client) => {
            try {
                const insertRes = await client.query(`INSERT INTO sample_requests (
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
          ) RETURNING *`, [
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
                ]);
                const newRequest = insertRes.rows[0];
                await client.query(`INSERT INTO sample_request_status_history (
            sample_request_id,
            previous_status,
            new_status,
            remarks
          ) VALUES ($1, NULL, 'OPEN', 'Public sample request submitted')`, [newRequest.id]);
                return {
                    success: true,
                    requestNumber: newRequest.request_number,
                    referenceId: newRequest.request_number,
                    message: 'Your sample request has been registered successfully. Our technical team will review your application and coordinate dispatch.',
                    data: this.formatItem(newRequest),
                };
            }
            catch (err) {
                if (err.code === '23505' &&
                    (err.constraint?.includes('cat_mobile') ||
                        err.constraint?.includes('cat_email') ||
                        err.detail?.includes('category_id'))) {
                    throw new common_1.ConflictException(exports.DUPLICATE_SAMPLE_ERROR);
                }
                throw err;
            }
        });
    }
    async findAll(query) {
        const page = Math.max(1, query.page || 1);
        const limit = Math.min(100, Math.max(1, query.limit || 10));
        const offset = (page - 1) * limit;
        const whereClauses = [];
        const params = [];
        let pIdx = 1;
        if (query.search && query.search.trim()) {
            const term = `%${query.search.trim()}%`;
            whereClauses.push(`(lower(customer_name) LIKE lower($${pIdx}) 
          OR lower(email) LIKE lower($${pIdx}) 
          OR mobile LIKE $${pIdx} 
          OR normalized_mobile LIKE $${pIdx}
          OR replace(mobile, ' ', '') LIKE $${pIdx}
          OR lower(request_number) LIKE lower($${pIdx})
          OR lower(company_name) LIKE lower($${pIdx}))`);
            params.push(term);
            pIdx++;
        }
        if (query.status) {
            whereClauses.push(`status = $${pIdx}`);
            params.push(query.status);
            pIdx++;
        }
        if (query.categoryId && query.categoryId.trim()) {
            whereClauses.push(`category_id = $${pIdx}`);
            params.push(query.categoryId.trim());
            pIdx++;
        }
        if (query.fromDate) {
            whereClauses.push(`created_at >= $${pIdx}::timestamptz`);
            params.push(query.fromDate);
            pIdx++;
        }
        if (query.toDate) {
            const toVal = query.toDate.length === 10 ? `${query.toDate} 23:59:59.999Z` : query.toDate;
            whereClauses.push(`created_at <= $${pIdx}::timestamptz`);
            params.push(toVal);
            pIdx++;
        }
        const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
        const countSql = `SELECT COUNT(*)::int AS total FROM sample_requests ${whereSql}`;
        const countRes = await this.databaseService.query(countSql, params);
        const total = countRes.rows[0]?.total || 0;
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
    async findOne(id) {
        const res = await this.databaseService.query(`SELECT * FROM sample_requests WHERE id = $1 LIMIT 1`, [id]);
        if (res.rows.length === 0) {
            throw new common_1.NotFoundException(`Sample request '${id}' not found`);
        }
        const row = res.rows[0];
        const historyRes = await this.databaseService.query(`SELECT h.*, u.full_name AS admin_name 
       FROM sample_request_status_history h
       LEFT JOIN users u ON h.changed_by_admin_id = u.id
       WHERE h.sample_request_id = $1
       ORDER BY h.created_at ASC`, [id]);
        const statusHistory = historyRes.rows.map((h) => ({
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
    async update(id, dto, adminId) {
        const current = await this.databaseService.query(`SELECT * FROM sample_requests WHERE id = $1 LIMIT 1`, [id]);
        if (current.rows.length === 0) {
            throw new common_1.NotFoundException(`Sample request '${id}' not found`);
        }
        const row = current.rows[0];
        let targetCatId = row.category_id;
        let targetCatName = row.category_name_snapshot;
        if (dto.categoryId && dto.categoryId.trim() !== row.category_id) {
            const catCheck = await this.databaseService.query(`SELECT id, name FROM sample_categories WHERE (id = $1 OR slug = $1) AND is_active = true LIMIT 1`, [dto.categoryId.trim()]);
            if (catCheck.rows.length === 0) {
                throw new common_1.BadRequestException(`Category '${dto.categoryId}' is invalid`);
            }
            targetCatId = catCheck.rows[0].id;
            targetCatName = catCheck.rows[0].name;
        }
        const targetMobile = dto.mobile ? dto.mobile.trim() : row.mobile;
        const targetEmail = dto.email ? dto.email.trim() : row.email;
        const normMobile = (0, normalization_util_1.normalizeMobile)(targetMobile);
        const normEmail = (0, normalization_util_1.normalizeEmail)(targetEmail);
        if (normMobile !== row.normalized_mobile ||
            normEmail !== row.normalized_email ||
            targetCatId !== row.category_id) {
            const dup = await this.databaseService.query(`SELECT id FROM sample_requests 
         WHERE id != $1 
           AND category_id = $2 
           AND (normalized_mobile = $3 OR normalized_email = $4)
         LIMIT 1`, [id, targetCatId, normMobile, normEmail]);
            if (dup.rows.length > 0) {
                throw new common_1.ConflictException(exports.DUPLICATE_SAMPLE_ERROR);
            }
        }
        const updateRes = await this.databaseService.query(`UPDATE sample_requests SET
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
      RETURNING *`, [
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
        ]);
        return this.findOne(updateRes.rows[0].id);
    }
    async updateStatus(id, dto, adminId) {
        return this.databaseService.transaction(async (client) => {
            const res = await client.query(`SELECT * FROM sample_requests WHERE id = $1 FOR UPDATE`, [id]);
            if (res.rows.length === 0) {
                throw new common_1.NotFoundException(`Sample request '${id}' not found`);
            }
            const current = res.rows[0];
            const curStatus = current.status;
            const targetStatus = dto.status;
            if (curStatus === query_sample_requests_dto_1.SampleRequestStatus.CLOSED || curStatus === query_sample_requests_dto_1.SampleRequestStatus.REJECTED) {
                throw new common_1.ConflictException(`Cannot change status: sample request is in terminal state '${curStatus}'`);
            }
            const validTransitions = {
                [query_sample_requests_dto_1.SampleRequestStatus.OPEN]: [query_sample_requests_dto_1.SampleRequestStatus.ACCEPTED, query_sample_requests_dto_1.SampleRequestStatus.REJECTED],
                [query_sample_requests_dto_1.SampleRequestStatus.ACCEPTED]: [query_sample_requests_dto_1.SampleRequestStatus.CLOSED, query_sample_requests_dto_1.SampleRequestStatus.REJECTED],
                [query_sample_requests_dto_1.SampleRequestStatus.CLOSED]: [],
                [query_sample_requests_dto_1.SampleRequestStatus.REJECTED]: [],
            };
            const allowed = validTransitions[curStatus] || [];
            if (!allowed.includes(targetStatus)) {
                throw new common_1.ConflictException(`Invalid status transition from '${curStatus}' to '${targetStatus}'. Allowed: [${allowed.join(', ')}]`);
            }
            if (targetStatus === query_sample_requests_dto_1.SampleRequestStatus.REJECTED) {
                if (!dto.reason || !dto.reason.trim()) {
                    throw new common_1.BadRequestException('A reason is required when rejecting a sample request');
                }
            }
            let acceptedAt = current.accepted_at;
            let deliveredAt = current.delivered_at;
            let rejectedAt = current.rejected_at;
            let rejectionReason = current.rejection_reason;
            if (targetStatus === query_sample_requests_dto_1.SampleRequestStatus.ACCEPTED && !acceptedAt) {
                acceptedAt = new Date();
            }
            else if (targetStatus === query_sample_requests_dto_1.SampleRequestStatus.CLOSED && !deliveredAt) {
                deliveredAt = new Date();
            }
            else if (targetStatus === query_sample_requests_dto_1.SampleRequestStatus.REJECTED) {
                rejectedAt = new Date();
                rejectionReason = dto.reason ? dto.reason.trim() : null;
            }
            const updateRes = await client.query(`UPDATE sample_requests SET
          status = $2,
          rejection_reason = $3,
          accepted_at = $4,
          delivered_at = $5,
          rejected_at = $6,
          admin_remarks = COALESCE($7, admin_remarks),
          updated_by_admin_id = $8,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *`, [
                id,
                targetStatus,
                rejectionReason,
                acceptedAt,
                deliveredAt,
                rejectedAt,
                dto.remarks ? dto.remarks.trim() : null,
                adminId || null,
            ]);
            const historyRemarks = dto.remarks || (targetStatus === query_sample_requests_dto_1.SampleRequestStatus.REJECTED ? dto.reason : null);
            await client.query(`INSERT INTO sample_request_status_history (
          sample_request_id,
          previous_status,
          new_status,
          remarks,
          changed_by_admin_id
        ) VALUES ($1, $2, $3, $4, $5)`, [id, curStatus, targetStatus, historyRemarks, adminId || null]);
            return this.formatItem(updateRes.rows[0]);
        });
    }
    async getCategories() {
        const res = await this.databaseService.query(`SELECT id, name, slug, display_order 
       FROM sample_categories 
       WHERE is_active = true 
       ORDER BY display_order ASC`);
        return res.rows;
    }
};
exports.SampleRequestsService = SampleRequestsService;
exports.SampleRequestsService = SampleRequestsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], SampleRequestsService);
//# sourceMappingURL=sample-requests.service.js.map