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
exports.CustomersService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../database/database.service");
let CustomersService = class CustomersService {
    databaseService;
    constructor(databaseService) {
        this.databaseService = databaseService;
    }
    async getCustomers(query) {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(20, Math.max(1, Number(query.limit) || 10));
        const offset = (page - 1) * limit;
        const conditions = ["role = 'CUSTOMER'"];
        const params = [];
        if (query.search && query.search.trim()) {
            const searchParam = `%${query.search.trim()}%`;
            params.push(searchParam);
            const pIdx = params.length;
            conditions.push(`(full_name ILIKE $${pIdx} OR mobile ILIKE $${pIdx} OR email ILIKE $${pIdx} OR user_code ILIKE $${pIdx})`);
        }
        const whereClause = `WHERE ${conditions.join(' AND ')}`;
        const countSql = `SELECT count(*)::int AS total FROM users ${whereClause}`;
        const countRes = await this.databaseService.query(countSql, params);
        const totalRecords = Number(countRes.rows[0]?.total || 0);
        params.push(limit);
        const limitIdx = params.length;
        params.push(offset);
        const offsetIdx = params.length;
        const dataSql = `
      SELECT id, user_code, full_name, mobile, email, is_active, created_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;
        const dataRes = await this.databaseService.query(dataSql, params);
        const customers = dataRes.rows.map((row) => ({
            id: row.id,
            userCode: row.user_code,
            fullName: row.full_name,
            mobile: row.mobile,
            email: row.email,
            isActive: row.is_active,
            createdAt: row.created_at,
        }));
        return {
            totalRecords,
            totalPages: Math.ceil(totalRecords / limit) || 1,
            currentPage: page,
            pageSize: limit,
            customers,
        };
    }
    async getCustomerById(id) {
        const userRes = await this.databaseService.query(`SELECT id, user_code, full_name, mobile, email, role, is_active, created_at, updated_at
       FROM users
       WHERE id = $1 AND role = 'CUSTOMER'
       LIMIT 1`, [id]);
        if (userRes.rows.length === 0) {
            throw new common_1.NotFoundException(`Customer with ID '${id}' not found`);
        }
        const user = userRes.rows[0];
        const addrRes = await this.databaseService.query(`SELECT id, recipient_name, mobile, line1, line2, city, state, postal_code, country, is_default
       FROM user_addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`, [id]);
        const addresses = addrRes.rows.map((a) => ({
            id: a.id,
            recipientName: a.recipient_name,
            mobile: a.mobile,
            line1: a.line1,
            line2: a.line2,
            city: a.city,
            state: a.state,
            postalCode: a.postal_code,
            country: a.country,
            isDefault: a.is_default,
        }));
        return {
            id: user.id,
            userCode: user.user_code,
            fullName: user.full_name,
            mobile: user.mobile,
            email: user.email,
            role: user.role,
            isActive: user.is_active,
            createdAt: user.created_at,
            updatedAt: user.updated_at,
            addresses,
        };
    }
    async getCustomerOrders(customerId, page = 1, limit = 10) {
        const userCheck = await this.databaseService.query(`SELECT id FROM users WHERE id = $1 AND role = 'CUSTOMER'`, [customerId]);
        if (userCheck.rows.length === 0) {
            throw new common_1.NotFoundException(`Customer with ID '${customerId}' not found`);
        }
        const safePage = Math.max(1, Number(page) || 1);
        const safeLimit = Math.min(20, Math.max(1, Number(limit) || 10));
        const offset = (safePage - 1) * safeLimit;
        const countRes = await this.databaseService.query(`SELECT count(*)::int AS total FROM orders WHERE user_id = $1`, [customerId]);
        const totalRecords = Number(countRes.rows[0]?.total || 0);
        const dataSql = `
      SELECT o.id, o.order_number, o.status, o.total_amount, o.currency,
             o.created_at, count(oi.id)::int AS items_count
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $2 OFFSET $3
    `;
        const dataRes = await this.databaseService.query(dataSql, [customerId, safeLimit, offset]);
        return {
            totalRecords,
            totalPages: Math.ceil(totalRecords / safeLimit) || 1,
            currentPage: safePage,
            pageSize: safeLimit,
            orders: dataRes.rows.map((row) => ({
                id: row.id,
                orderNumber: row.order_number,
                status: row.status,
                totalAmount: Number(row.total_amount),
                currency: row.currency.trim(),
                itemsCount: Number(row.items_count),
                createdAt: row.created_at,
            })),
        };
    }
};
exports.CustomersService = CustomersService;
exports.CustomersService = CustomersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], CustomersService);
//# sourceMappingURL=customers.service.js.map