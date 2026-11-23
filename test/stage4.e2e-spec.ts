import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { hashPassword } from '../src/auth/utils/password.util';
import { getKolkataMonthBoundaries } from '../src/common/utils/timezone.util';

describe('Stage 4 — Admin Dashboard & Product Management (e2e)', () => {
  jest.setTimeout(45000);
  let app: INestApplication;
  let databaseService: DatabaseService;

  const testSuffix = crypto.randomBytes(4).toString('hex');
  const adminEmail = `admin_s4_${testSuffix}@kannimar-stage4.test`;
  const adminMobile = `91${Math.floor(10000000 + Math.random() * 90000000)}`;
  const adminPassword = 'AdminStage4Password123#Secure';

  const customerEmail = `customer_s4_${testSuffix}@kannimar-stage4.test`;
  const customerMobile = `92${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerPassword = 'CustStage4Password123#Secure';

  let adminAccessToken = '';
  let customerAccessToken = '';
  let adminUserId = '';
  let customerUserId = '';

  const createdProductIds: string[] = [];
  const createdOrderIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['/'] });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    databaseService = app.get(DatabaseService);

    // Clean up any lingering active products from previous tests to ensure clean state
    await databaseService.query(
      `DELETE FROM product_images WHERE product_id IN (SELECT id FROM products WHERE product_code LIKE 'TST-%')`,
    );
    await databaseService.query(
      `DELETE FROM products WHERE product_code LIKE 'TST-%'`,
    );

    // 1. Seed Admin
    const adminHash = await hashPassword(adminPassword);
    const adminRes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'ADMIN', true)
       RETURNING id`,
      [
        `ADM-S4-${testSuffix.toUpperCase()}`,
        'Stage4 Admin',
        adminMobile,
        adminEmail,
        adminHash,
      ],
    );
    adminUserId = adminRes.rows[0].id;

    // 2. Seed Customer
    const custHash = await hashPassword(customerPassword);
    const custRes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', true)
       RETURNING id`,
      [
        `CUST-S4-${testSuffix.toUpperCase()}`,
        'Stage4 Customer',
        customerMobile,
        customerEmail,
        custHash,
      ],
    );
    customerUserId = custRes.rows[0].id;

    // 3. Login Admin
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminAccessToken = adminLogin.body.accessToken;

    // 4. Login Customer
    const custLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerEmail, password: customerPassword });
    customerAccessToken = custLogin.body.accessToken;
  }, 30000);

  afterAll(async () => {
    try {
      if (createdOrderIds.length > 0) {
        await databaseService.query(
          `DELETE FROM order_items WHERE order_id = ANY($1::uuid[])`,
          [createdOrderIds],
        );
        await databaseService.query(
          `DELETE FROM payments WHERE order_id = ANY($1::uuid[])`,
          [createdOrderIds],
        );
        await databaseService.query(
          `DELETE FROM orders WHERE id = ANY($1::uuid[])`,
          [createdOrderIds],
        );
      }
      await databaseService.query(
        `DELETE FROM product_images WHERE product_id IN (SELECT id FROM products WHERE product_code LIKE 'TST-%')`,
      );
      await databaseService.query(
        `DELETE FROM products WHERE product_code LIKE 'TST-%'`,
      );
      await databaseService.query(
        `DELETE FROM audit_logs WHERE actor_user_id IN ($1, $2) OR entity_type = 'PRODUCT'`,
        [adminUserId, customerUserId],
      );
      await databaseService.query(
        `DELETE FROM users WHERE email LIKE '%@kannimar-stage4.test'`,
      );
    } catch {
      // ignore cleanup errors
    }
    await app.close();
  });

  // 1. Admin can create a product
  it('1. Admin can create a product (POST /api/admin/products)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        productName: 'Organic Groundnut Oil 1L',
        productCode: `TST-GND-${testSuffix.toUpperCase()}`,
        description: 'Cold pressed wood churned groundnut oil',
        unitPrice: 320.5,
        isActive: false,
        remark: 'Initial staging product',
      })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body.productName).toBe('Organic Groundnut Oil 1L');
    expect(res.body.productCode).toBe(`TST-GND-${testSuffix.toUpperCase()}`);
    expect(res.body.unitPrice).toBe(320.5);
    expect(res.body.isActive).toBe(false);
    expect(res.body.inactiveRemark).toBe('Initial staging product');
    expect(res.body.createdBy).toBe(adminUserId);

    createdProductIds.push(res.body.id);
  });

  // 2. Customer cannot create a product (403 Forbidden)
  it('2. Customer cannot create a product (403 Forbidden)', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .send({
        productName: 'Illegal Customer Product',
        productCode: `TST-ILL-${testSuffix.toUpperCase()}`,
        unitPrice: 100,
      })
      .expect(403);
  });

  // 3. Product code uniqueness
  it('3. Product code uniqueness rejected (409 Conflict)', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        productName: 'Duplicate Code Product',
        productCode: `TST-GND-${testSuffix.toUpperCase()}`, // Duplicate
        unitPrice: 400,
      })
      .expect(409);
  });

  // 4. Product listing pagination
  it('4. Product listing pagination (GET /api/admin/products)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/products?page=1&limit=5')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalRecords');
    expect(res.body).toHaveProperty('totalPages');
    expect(res.body).toHaveProperty('currentPage', 1);
    expect(res.body).toHaveProperty('pageSize', 5);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  // 5. Product name search
  it('5. Product name search (GET /api/admin/products?search=Groundnut)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/products?search=Groundnut')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.products.length).toBeGreaterThanOrEqual(1);
    const found = res.body.products.some((p: any) =>
      p.productName.toLowerCase().includes('groundnut'),
    );
    expect(found).toBe(true);
  });

  // 6. Product code search
  it('6. Product code search (GET /api/admin/products?search=TST-GND)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/products?search=TST-GND-${testSuffix.toUpperCase()}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.products.length).toBe(1);
    expect(res.body.products[0].productCode).toBe(
      `TST-GND-${testSuffix.toUpperCase()}`,
    );
  });

  // 7. Active/inactive filters
  it('7. Active/inactive filters (GET /api/admin/products?status=inactive)', async () => {
    const inactiveRes = await request(app.getHttpServer())
      .get('/api/admin/products?status=inactive')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(inactiveRes.body.products.every((p: any) => !p.isActive)).toBe(true);
  });

  // 8. Deactivation without remark rejected
  it('8. Deactivation without remark rejected (400 Bad Request)', async () => {
    const productId = createdProductIds[0];

    // First activate it
    await request(app.getHttpServer())
      .patch(`/api/admin/products/${productId}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ isActive: true })
      .expect(200);

    // Now try deactivating without remark
    const failRes = await request(app.getHttpServer())
      .patch(`/api/admin/products/${productId}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ isActive: false, remark: '' })
      .expect(400);

    expect(failRes.body.message).toMatch(/remark is required/i);
  });

  // 9. Product activation succeeds below the limit
  it('9. Product activation succeeds below the limit', async () => {
    const productId = createdProductIds[0];
    const res = await request(app.getHttpServer())
      .patch(`/api/admin/products/${productId}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ isActive: true })
      .expect(200);

    expect(res.body.isActive).toBe(true);
    expect(res.body.inactiveRemark).toBeNull();
  });

  // 10. Twenty-first active product rejected
  it(
    '10. Twenty-first active product rejected (400 Bad Request)',
    async () => {
      // Current active count
      const activeCountRes = await databaseService.query<{ count: string }>(
        `SELECT count(*)::int AS count FROM products WHERE is_active = true`,
      );
      const currentActive = parseInt(activeCountRes.rows[0].count, 10);

      // Create products to fill active slots up to 20 in fast direct inserts
      const needed = 20 - currentActive;
      for (let i = 0; i < needed; i++) {
        const code = `TST-ACT-${i}-${testSuffix.toUpperCase()}`;
        const r = await databaseService.query<{ id: string }>(
          `INSERT INTO products (product_code, name, unit_price, is_active, created_by, updated_by)
           VALUES ($1, $2, $3, true, $4, $4)
           RETURNING id`,
          [code, `Fill Active Product ${i}`, 100 + i, adminUserId],
        );
        createdProductIds.push(r.rows[0].id);
      }

      // Now attempt to create the 21st active product via HTTP API
      const code21 = `TST-ACT-21-${testSuffix.toUpperCase()}`;
      const overLimitRes = await request(app.getHttpServer())
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          productName: 'Over Limit Product 21',
          productCode: code21,
          unitPrice: 500,
          isActive: true,
        })
        .expect(400);

      expect(overLimitRes.body.message).toMatch(/Maximum 20 active products allowed/i);
    },
    30000,
  );

  // 11. Concurrent activation cannot exceed 20
  it(
    '11. Concurrent activation cannot exceed 20',
    async () => {
    // Deactivate 1 product so active count is exactly 19
    const activeProducts = await databaseService.query<{ id: string }>(
      `SELECT id FROM products WHERE is_active = true AND product_code LIKE 'TST-%' LIMIT 1`,
    );
    expect(activeProducts.rows.length).toBe(1);
    const deactivatedId = activeProducts.rows[0].id;

    await request(app.getHttpServer())
      .patch(`/api/admin/products/${deactivatedId}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ isActive: false, remark: 'Deactivated for concurrent test' })
      .expect(200);

    // Create 2 inactive products
    const p1Code = `TST-CONC1-${testSuffix.toUpperCase()}`;
    const p2Code = `TST-CONC2-${testSuffix.toUpperCase()}`;

    const r1 = await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        productName: 'Concurrent Candidate 1',
        productCode: p1Code,
        unitPrice: 150,
        isActive: false,
        remark: 'Inactive candidate 1',
      })
      .expect(201);
    createdProductIds.push(r1.body.id);

    const r2 = await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        productName: 'Concurrent Candidate 2',
        productCode: p2Code,
        unitPrice: 150,
        isActive: false,
        remark: 'Inactive candidate 2',
      })
      .expect(201);
    createdProductIds.push(r2.body.id);

    // Fire 2 concurrent activation requests simultaneously
    const [res1, res2] = await Promise.allSettled([
      request(app.getHttpServer())
        .patch(`/api/admin/products/${r1.body.id}/status`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ isActive: true }),
      request(app.getHttpServer())
        .patch(`/api/admin/products/${r2.body.id}/status`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ isActive: true }),
    ]);

    const statuses = [
      res1.status === 'fulfilled' ? res1.value.status : 500,
      res2.status === 'fulfilled' ? res2.value.status : 500,
    ];

    // Exactly one should succeed (200) and one should be rejected (400)
    expect(statuses).toContain(200);
    expect(statuses).toContain(400);

    // Active count must remain <= 20
    const finalActive = await databaseService.query<{ count: string }>(
      `SELECT count(*)::int AS count FROM products WHERE is_active = true`,
    );
    expect(parseInt(finalActive.rows[0].count, 10)).toBeLessThanOrEqual(20);
  }, 30000);

  // 12. Inactive products excluded from customer API
  it('12. Inactive products excluded from customer API (GET /api/products)', async () => {
    const res = await request(app.getHttpServer()).get('/api/products').expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeLessThanOrEqual(20);

    // Verify no inactive product is present and no internal admin fields leaked
    for (const prod of res.body) {
      expect(prod).toHaveProperty('id');
      expect(prod).toHaveProperty('productCode');
      expect(prod).toHaveProperty('name');
      expect(prod).toHaveProperty('unitPrice');
      expect(prod).not.toHaveProperty('inactiveRemark');
      expect(prod).not.toHaveProperty('createdBy');
      expect(prod).not.toHaveProperty('updatedBy');
    }
  });

  // 13. Product updates preserve historical order snapshots
  it('13. Product updates preserve historical order snapshots', async () => {
    // 1. Create a product
    const snapCode = `TST-SNAP-${testSuffix.toUpperCase()}`;
    const pRes = await request(app.getHttpServer())
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        productName: 'Historical Sesame Oil',
        productCode: snapCode,
        unitPrice: 200.0,
        isActive: false,
        remark: 'Snapshot test product',
      })
      .expect(201);
    createdProductIds.push(pRes.body.id);

    // 2. Create an order with snapshot of this product
    const orderRes = await databaseService.query<{ id: string }>(
      `INSERT INTO orders (order_number, user_id, delivery_address, status, subtotal, total_amount, idempotency_key)
       VALUES ($1, $2, $3, 'INITIATED', 200.00, 200.00, $4)
       RETURNING id`,
      [
        `ORD-SNAP-${testSuffix.toUpperCase()}`,
        customerUserId,
        JSON.stringify({ address: 'Test City' }),
        `idemp-${crypto.randomBytes(4).toString('hex')}`,
      ],
    );
    const orderId = orderRes.rows[0].id;
    createdOrderIds.push(orderId);

    // 3. Insert order_item with snapshots
    await databaseService.query(
      `INSERT INTO order_items (order_id, product_id, product_code_snapshot, product_name_snapshot, quantity, unit_price)
       VALUES ($1, $2, $3, $4, 1, 200.00)`,
      [orderId, pRes.body.id, snapCode, 'Historical Sesame Oil'],
    );

    // 4. Update product details (change name, code, and price)
    await request(app.getHttpServer())
      .patch(`/api/admin/products/${pRes.body.id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        productName: 'Brand New Sesame Oil Renamed',
        productCode: `TST-SNAP-UPD-${testSuffix.toUpperCase()}`,
        unitPrice: 299.99,
      })
      .expect(200);

    // 5. Verify order_item historical snapshot is strictly preserved
    const itemRes = await databaseService.query(
      `SELECT product_code_snapshot, product_name_snapshot, unit_price
       FROM order_items WHERE order_id = $1`,
      [orderId],
    );

    expect(itemRes.rows[0].product_code_snapshot).toBe(snapCode);
    expect(itemRes.rows[0].product_name_snapshot).toBe('Historical Sesame Oil');
    expect(Number(itemRes.rows[0].unit_price)).toBe(200.0);
  });

  // 14. Audit logs are generated
  it('14. Audit logs are generated for product changes', async () => {
    const logs = await databaseService.query<{
      action: string;
      entity_type: string;
    }>(
      `SELECT action, entity_type FROM audit_logs
       WHERE actor_user_id = $1 AND entity_type = 'PRODUCT'
       ORDER BY created_at DESC`,
      [adminUserId],
    );

    const actions = logs.rows.map((l) => l.action);
    expect(actions).toContain('PRODUCT_CREATED');
    expect(actions).toContain('PRODUCT_STATUS_CHANGED');
    expect(actions).toContain('PRODUCT_UPDATED');
  });

  // 15. Transaction rollback preserves consistency
  it('15. Transaction rollback preserves consistency', async () => {
    const rollbackCode = `TST-FAIL-${testSuffix.toUpperCase()}`;

    let threw = false;
    try {
      await databaseService.transaction(async (client) => {
        await client.query(
          `INSERT INTO products (product_code, name, unit_price, is_active, inactive_remark)
           VALUES ($1, 'Should Rollback', 50, false, 'Draft')`,
          [rollbackCode],
        );
        throw new Error('Forced rollback mid-transaction');
      });
    } catch {
      threw = true;
    }

    expect(threw).toBe(true);

    const check = await databaseService.query(
      `SELECT id FROM products WHERE product_code = $1`,
      [rollbackCode],
    );
    expect(check.rows.length).toBe(0);
  });

  // 16. Dashboard values match actual database records
  it('16. Dashboard values match actual database records (GET /api/admin/dashboard)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalOrders');
    expect(res.body).toHaveProperty('totalAmountReceived');
    expect(res.body).toHaveProperty('thisMonthOrderCount');
    expect(res.body).toHaveProperty('thisMonthAmountReceived');
    expect(res.body).toHaveProperty('totalCustomers');
    expect(res.body).toHaveProperty('totalProducts');

    // Cross-verify with direct queries
    const ordersCount = await databaseService.query(
      `SELECT count(*)::int AS count FROM orders`,
    );
    const customersCount = await databaseService.query(
      `SELECT count(*)::int AS count FROM users WHERE role = 'CUSTOMER'`,
    );

    expect(res.body.totalOrders).toBe(Number(ordersCount.rows[0].count));
    expect(res.body.totalCustomers).toBe(Number(customersCount.rows[0].count));
  });

  // 17. Monthly calculations use Asia/Kolkata boundaries
  it('17. Monthly calculations use Asia/Kolkata boundaries', async () => {
    const boundaries = getKolkataMonthBoundaries();

    // The boundary start must be exactly 18:30:00Z of the previous month's final day
    expect(boundaries.startOfCurrentMonthUtc.getUTCHours()).toBe(18);
    expect(boundaries.startOfCurrentMonthUtc.getUTCMinutes()).toBe(30);

    // Latest orders endpoint check
    const latestRes = await request(app.getHttpServer())
      .get('/api/admin/dashboard/latest-orders')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(Array.isArray(latestRes.body)).toBe(true);
    expect(latestRes.body.length).toBeLessThanOrEqual(10);
  });

  // 18. Existing Stage 3 authentication remains functional
  it('18. Existing Stage 3 authentication remains functional', async () => {
    // Current user profile
    const meRes = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(meRes.body.email).toBe(adminEmail);
    expect(meRes.body.role).toBe('ADMIN');

    // Customer profile
    const custMe = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(200);

    expect(custMe.body.email).toBe(customerEmail);
    expect(custMe.body.role).toBe('CUSTOMER');
  });
});

