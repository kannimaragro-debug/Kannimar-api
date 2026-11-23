import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { QueryCustomersDto } from './dto/query-customers.dto';
import {
  CustomerAddressDto,
  CustomerDetailDto,
  CustomerListResponseDto,
  CustomerOrdersResponseDto,
  CustomerSummaryDto,
} from './dto/customer-response.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly databaseService: DatabaseService) {}

  /**
   * List customers with pagination and multi-field search (Admin only)
   */
  async getCustomers(query: QueryCustomersDto): Promise<CustomerListResponseDto> {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(20, Math.max(1, Number(query.limit) || 10));
    const offset = (page - 1) * limit;

    const conditions: string[] = ["role = 'CUSTOMER'"];
    const params: unknown[] = [];

    if (query.search && query.search.trim()) {
      const searchParam = `%${query.search.trim()}%`;
      params.push(searchParam);
      const pIdx = params.length;
      conditions.push(
        `(full_name ILIKE $${pIdx} OR mobile ILIKE $${pIdx} OR email ILIKE $${pIdx} OR user_code ILIKE $${pIdx})`,
      );
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    // Total records count
    const countSql = `SELECT count(*)::int AS total FROM users ${whereClause}`;
    const countRes = await this.databaseService.query<{ total: number }>(countSql, params);
    const totalRecords = Number(countRes.rows[0]?.total || 0);

    // Data query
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

    const dataRes = await this.databaseService.query<{
      id: string;
      user_code: string;
      full_name: string;
      mobile: string;
      email: string;
      is_active: boolean;
      created_at: Date;
    }>(dataSql, params);

    const customers: CustomerSummaryDto[] = dataRes.rows.map((row) => ({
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

  /**
   * View customer details by ID (Admin only)
   */
  async getCustomerById(id: string): Promise<CustomerDetailDto> {
    const userRes = await this.databaseService.query<{
      id: string;
      user_code: string;
      full_name: string;
      mobile: string;
      email: string;
      role: 'CUSTOMER';
      is_active: boolean;
      created_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, user_code, full_name, mobile, email, role, is_active, created_at, updated_at
       FROM users
       WHERE id = $1 AND role = 'CUSTOMER'
       LIMIT 1`,
      [id],
    );

    if (userRes.rows.length === 0) {
      throw new NotFoundException(`Customer with ID '${id}' not found`);
    }

    const user = userRes.rows[0];

    const addrRes = await this.databaseService.query<{
      id: string;
      recipient_name: string;
      mobile: string;
      line1: string;
      line2: string | null;
      city: string;
      state: string;
      postal_code: string;
      country: string;
      is_default: boolean;
    }>(
      `SELECT id, recipient_name, mobile, line1, line2, city, state, postal_code, country, is_default
       FROM user_addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [id],
    );

    const addresses: CustomerAddressDto[] = addrRes.rows.map((a) => ({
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

  /**
   * View customer order history (Admin only)
   */
  async getCustomerOrders(
    customerId: string,
    page = 1,
    limit = 10,
  ): Promise<CustomerOrdersResponseDto> {
    // Verify customer exists
    const userCheck = await this.databaseService.query(
      `SELECT id FROM users WHERE id = $1 AND role = 'CUSTOMER'`,
      [customerId],
    );
    if (userCheck.rows.length === 0) {
      throw new NotFoundException(`Customer with ID '${customerId}' not found`);
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(20, Math.max(1, Number(limit) || 10));
    const offset = (safePage - 1) * safeLimit;

    const countRes = await this.databaseService.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM orders WHERE user_id = $1`,
      [customerId],
    );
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

    const dataRes = await this.databaseService.query<{
      id: string;
      order_number: string;
      status: string;
      total_amount: string;
      currency: string;
      created_at: Date;
      items_count: number;
    }>(dataSql, [customerId, safeLimit, offset]);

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
}

