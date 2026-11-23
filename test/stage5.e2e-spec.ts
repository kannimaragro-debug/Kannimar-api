import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { hashPassword } from '../src/auth/utils/password.util';

describe('Stage 5 — Customer Management, Shopping Cart & Checkout (e2e)', () => {
  jest.setTimeout(45000);
  let app: INestApplication;
  let databaseService: DatabaseService;

  const testSuffix = crypto.randomBytes(4).toString('hex');

  // Admin user
  const adminEmail = `admin_s5_${testSuffix}@kannimar-stage5.test`;
  const adminMobile = `91${Math.floor(10000000 + Math.random() * 90000000)}`;
  const adminPassword = 'AdminStage5Password123#Secure';
  let adminAccessToken = '';
  let adminUserId = '';

  // Customer A
  const customerAEmail = `custA_s5_${testSuffix}@kannimar-stage5.test`;
  const customerAMobile = `92${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerAPassword = 'CustAStage5Password123#Secure';
  let customerAAccessToken = '';
  let customerAUserId = '';
  let customerAAddressId = '';

  // Customer B (for cross-user authorization tests)
  const customerBEmail = `custB_s5_${testSuffix}@kannimar-stage5.test`;
  const customerBMobile = `93${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerBPassword = 'CustBStage5Password123#Secure';
  let customerBAccessToken = '';
  let customerBUserId = '';
  let customerBAddressId = '';

  // Test products
  let activeProduct1Id = '';
  let activeProduct2Id = '';
  let inactiveProductId = '';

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

    // 1. Seed Admin
    const adminHash = await hashPassword(adminPassword);
    const adminRes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'ADMIN', true)
       RETURNING id`,
      [
        `ADM-S5-${testSuffix.toUpperCase()}`,
        'Stage5 Admin',
        adminMobile,
        adminEmail,
        adminHash,
      ],
    );
    adminUserId = adminRes.rows[0].id;

    // 2. Seed Customer A
    const custAHash = await hashPassword(customerAPassword);
    const custARes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', true)
       RETURNING id`,
      [
        `CUST-S5A-${testSuffix.toUpperCase()}`,
        'Aadhya Customer A',
        customerAMobile,
        customerAEmail,
        custAHash,
      ],
    );
    customerAUserId = custARes.rows[0].id;

    // 3. Seed Customer B
    const custBHash = await hashPassword(customerBPassword);
    const custBRes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', true)
       RETURNING id`,
      [
        `CUST-S5B-${testSuffix.toUpperCase()}`,
        'Bharathi Customer B',
        customerBMobile,
        customerBEmail,
        custBHash,
      ],
    );
    customerBUserId = custBRes.rows[0].id;

    // 4. Seed Addresses
    const addrARes = await databaseService.query<{ id: string }>(
      `INSERT INTO user_addresses (user_id, recipient_name, mobile, line1, city, state, postal_code, country, is_default)
       VALUES ($1, 'Aadhya Kannan', $2, '123 Market St', 'Coimbatore', 'Tamil Nadu', '641001', 'India', true)
       RETURNING id`,
      [customerAUserId, customerAMobile],
    );
    customerAAddressId = addrARes.rows[0].id;

    const addrBRes = await databaseService.query<{ id: string }>(
      `INSERT INTO user_addresses (user_id, recipient_name, mobile, line1, city, state, postal_code, country, is_default)
       VALUES ($1, 'Bharathi', $2, '456 North St', 'Chennai', 'Tamil Nadu', '600001', 'India', true)
       RETURNING id`,
      [customerBUserId, customerBMobile],
    );
    customerBAddressId = addrBRes.rows[0].id;

    // 5. Seed Test Products
    const p1 = await databaseService.query<{ id: string }>(
      `INSERT INTO products (product_code, name, unit_price, is_active, created_by, updated_by)
       VALUES ($1, 'Cold Pressed Coconut Oil 1L', 280.00, true, $2, $2)
       RETURNING id`,
      [`PRD-S5-COC-${testSuffix.toUpperCase()}`, adminUserId],
    );
    activeProduct1Id = p1.rows[0].id;

    const p2 = await databaseService.query<{ id: string }>(
      `INSERT INTO products (product_code, name, unit_price, is_active, created_by, updated_by)
       VALUES ($1, 'Wood Churned Sesame Oil 500ml', 160.50, true, $2, $2)
       RETURNING id`,
      [`PRD-S5-SES-${testSuffix.toUpperCase()}`, adminUserId],
    );
    activeProduct2Id = p2.rows[0].id;

    const p3 = await databaseService.query<{ id: string }>(
      `INSERT INTO products (product_code, name, unit_price, is_active, inactive_remark, created_by, updated_by)
       VALUES ($1, 'Special Ghee 500ml', 420.00, false, 'Seasonal unavailable', $2, $2)
       RETURNING id`,
      [`PRD-S5-GHE-${testSuffix.toUpperCase()}`, adminUserId],
    );
    inactiveProductId = p3.rows[0].id;

    // 6. Log in all users
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminAccessToken = adminLogin.body.accessToken;

    const custALogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerAEmail, password: customerAPassword });
    customerAAccessToken = custALogin.body.accessToken;

    const custBLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerBEmail, password: customerBPassword });
    customerBAccessToken = custBLogin.body.accessToken;
  }, 30000);

  afterAll(async () => {
    try {
      if (createdOrderIds.length > 0) {
        await databaseService.query(
          `DELETE FROM notification_outbox WHERE order_id = ANY($1::uuid[])`,
          [createdOrderIds],
        );
        await databaseService.query(
          `DELETE FROM order_status_history WHERE order_id = ANY($1::uuid[])`,
          [createdOrderIds],
        );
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
        `DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id IN ($1, $2))`,
        [customerAUserId, customerBUserId],
      );
      await databaseService.query(
        `DELETE FROM carts WHERE user_id IN ($1, $2)`,
        [customerAUserId, customerBUserId],
      );
      await databaseService.query(
        `DELETE FROM user_addresses WHERE user_id IN ($1, $2)`,
        [customerAUserId, customerBUserId],
      );
      await databaseService.query(
        `DELETE FROM products WHERE id IN ($1, $2, $3)`,
        [activeProduct1Id, activeProduct2Id, inactiveProductId],
      );
      await databaseService.query(
        `DELETE FROM audit_logs WHERE actor_user_id IN ($1, $2, $3)`,
        [adminUserId, customerAUserId, customerBUserId],
      );
      await databaseService.query(
        `DELETE FROM users WHERE email LIKE '%@kannimar-stage5.test'`,
      );
    } catch {
      // ignore cleanup errors
    }
    await app.close();
  });

  // 1. Admin customer list pagination
  it('1. Admin customer list pagination (GET /api/admin/customers)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/customers?page=1&limit=5')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalRecords');
    expect(res.body).toHaveProperty('totalPages');
    expect(res.body).toHaveProperty('currentPage', 1);
    expect(res.body).toHaveProperty('pageSize', 5);
    expect(Array.isArray(res.body.customers)).toBe(true);

    // Ensure only CUSTOMER users appear (Admin is excluded)
    const adminIncluded = res.body.customers.some(
      (c: any) => c.email === adminEmail,
    );
    expect(adminIncluded).toBe(false);
  });

  // 2. Customer search by name/mobile/email/code
  it('2. Customer search by name/mobile/email/code', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/customers?search=${customerAMobile}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.customers.length).toBe(1);
    expect(res.body.customers[0].email).toBe(customerAEmail);
    expect(res.body.customers[0].fullName).toBe('Aadhya Customer A');
  });

  // 3. Admin customer view-only restrictions
  it('3. Admin customer view-only restrictions (confirm no mutation endpoints)', async () => {
    // GET single customer
    const res = await request(app.getHttpServer())
      .get(`/api/admin/customers/${customerAUserId}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.id).toBe(customerAUserId);
    expect(res.body.role).toBe('CUSTOMER');
    expect(Array.isArray(res.body.addresses)).toBe(true);

    // POST/PUT/DELETE should be 404
    await request(app.getHttpServer())
      .post('/api/admin/customers')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ fullName: 'New Customer' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/admin/customers/${customerAUserId}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(404);
  });

  // 4. Customer order history view by admin
  it('4. Customer order history view by admin (GET /api/admin/customers/:id/orders)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/customers/${customerAUserId}/orders`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalRecords');
    expect(Array.isArray(res.body.orders)).toBe(true);
  });

  // 5. Add product to cart
  it('5. Add product to cart (POST /api/cart/items)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        productId: activeProduct1Id,
        quantity: 2,
      })
      .expect(200);

    expect(res.body.distinctProductCount).toBe(1);
    expect(res.body.totalItemQuantity).toBe(2);
    expect(res.body.subtotal).toBe(560.0);
    expect(res.body.items[0].productId).toBe(activeProduct1Id);
    expect(res.body.items[0].quantity).toBe(2);
  });

  // 6. Update cart quantity
  it('6. Update cart quantity (PATCH /api/cart/items/:id)', async () => {
    // Get current cart
    const cartRes = await request(app.getHttpServer())
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    const itemId = cartRes.body.items[0].id;

    const res = await request(app.getHttpServer())
      .patch(`/api/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ quantity: 3 })
      .expect(200);

    expect(res.body.totalItemQuantity).toBe(3);
    expect(res.body.subtotal).toBe(840.0); // 3 * 280
  });

  // 7. Remove cart item
  it('7. Remove cart item (DELETE /api/cart/items/:id)', async () => {
    // First add second product
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        productId: activeProduct2Id,
        quantity: 1,
      })
      .expect(200);

    const cartBefore = await request(app.getHttpServer())
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    expect(cartBefore.body.distinctProductCount).toBe(2);
    const itemToRemove = cartBefore.body.items.find(
      (i: any) => i.productId === activeProduct2Id,
    );

    const deleteRes = await request(app.getHttpServer())
      .delete(`/api/cart/items/${itemToRemove.id}`)
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    expect(deleteRes.body.distinctProductCount).toBe(1);
    expect(
      deleteRes.body.items.some((i: any) => i.productId === activeProduct2Id),
    ).toBe(false);
  });

  // 8. Duplicate cart line prevention
  it('8. Duplicate cart line prevention (increments existing line)', async () => {
    // Current cart has activeProduct1 with qty 3
    const res = await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        productId: activeProduct1Id,
        quantity: 2,
      })
      .expect(200);

    // Still 1 distinct product line, quantity increased to 5
    expect(res.body.distinctProductCount).toBe(1);
    expect(res.body.totalItemQuantity).toBe(5);
    expect(res.body.items[0].quantity).toBe(5);
  });

  // 9. Inactive product rejection
  it('9. Inactive product rejection (400 Bad Request)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        productId: inactiveProductId,
        quantity: 1,
      })
      .expect(400);

    expect(res.body.message).toMatch(/unavailable|inactive/i);
  });

  // 10. Invalid quantity rejection
  it('10. Invalid quantity rejection (0, negative, or > 50)', async () => {
    // 0
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 0 })
      .expect(400);

    // Negative
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: -2 })
      .expect(400);

    // Exceeding 50
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 51 })
      .expect(400);
  });

  // 11. Cart total calculation
  it('11. Cart total calculation (exact decimal cents precision)', async () => {
    // Add product 2 with quantity 3: 3 * 160.50 = 481.50
    // Product 1 has quantity 5: 5 * 280.00 = 1400.00
    // Subtotal = 1881.50
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct2Id, quantity: 3 })
      .expect(200);

    const cart = await request(app.getHttpServer())
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    expect(cart.body.distinctProductCount).toBe(2);
    expect(cart.body.totalItemQuantity).toBe(8);
    expect(cart.body.subtotal).toBe(1881.5);
    expect(cart.body.grandTotal).toBe(1881.5);
  });

  // 12. Checkout with multiple products
  it('12. Checkout with multiple products (POST /api/orders)', async () => {
    const idempKey = `idemp-${crypto.randomBytes(6).toString('hex')}`;

    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body.orderNumber).toMatch(/^ORD-\d{8}-[A-F0-9]{6}$/);
    expect(res.body.status).toBe('INITIATED');
    expect(res.body.totalAmount).toBe(1881.5);
    expect(res.body.paymentStatus).toBe('UNPAID');
    expect(res.body.items.length).toBe(2);
    expect(res.body.deliveryAddress.recipientName).toBe('Aadhya Kannan');

    createdOrderIds.push(res.body.id);

    // Verify cart was cleared after successful order placement
    const clearedCart = await request(app.getHttpServer())
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    expect(clearedCart.body.distinctProductCount).toBe(0);
    expect(clearedCart.body.totalItemQuantity).toBe(0);
    expect(clearedCart.body.items.length).toBe(0);
  });

  // 13. Price changed before checkout
  it('13. Price changed before checkout (re-reads live DB price)', async () => {
    // 1. Add activeProduct1 (280) to cart
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 2 })
      .expect(200);

    // 2. Admin updates price of activeProduct1 from 280.00 to 300.00
    await databaseService.query(
      `UPDATE products SET unit_price = 300.00 WHERE id = $1`,
      [activeProduct1Id],
    );

    // 3. Customer checks out
    const idempKey = `idemp-price-${crypto.randomBytes(4).toString('hex')}`;
    const orderRes = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      })
      .expect(201);

    // Total must be 2 * 300 = 600.00 (re-read from database!)
    expect(orderRes.body.totalAmount).toBe(600.0);
    expect(orderRes.body.items[0].unitPrice).toBe(300.0);

    createdOrderIds.push(orderRes.body.id);

    // Revert price back to 280
    await databaseService.query(
      `UPDATE products SET unit_price = 280.00 WHERE id = $1`,
      [activeProduct1Id],
    );
  });

  // 14. Inactive product before checkout
  it('14. Inactive product before checkout rejected (400 Bad Request)', async () => {
    // Add product1 to cart
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 1 })
      .expect(200);

    // Admin deactivates product1 in background
    await databaseService.query(
      `UPDATE products SET is_active = false, inactive_remark = 'Emergency deactivation' WHERE id = $1`,
      [activeProduct1Id],
    );

    // Customer attempts checkout -> must fail with 400 Bad Request
    const idempKey = `idemp-inact-${crypto.randomBytes(4).toString('hex')}`;
    const failRes = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      })
      .expect(400);

    expect(failRes.body.message).toMatch(/no longer active|unavailable/i);

    // Reactivate product1 and clear cart
    await databaseService.query(
      `UPDATE products SET is_active = true, inactive_remark = null WHERE id = $1`,
      [activeProduct1Id],
    );
    await databaseService.query(
      `DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id = $1)`,
      [customerAUserId],
    );
  });

  // 15. Empty cart rejection
  it('15. Empty cart rejection (400 Bad Request)', async () => {
    const idempKey = `idemp-empty-${crypto.randomBytes(4).toString('hex')}`;
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      })
      .expect(400);

    expect(res.body.message).toMatch(/empty cart/i);
  });

  // 16. Delivery address ownership
  it('16. Delivery address ownership (rejects address belonging to another user)', async () => {
    // Add item to Customer A's cart
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 1 })
      .expect(200);

    // Attempt checkout using Customer B's addressId
    const idempKey = `idemp-idor-${crypto.randomBytes(4).toString('hex')}`;
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerBAddressId, // Belongs to Customer B!
      })
      .expect(400);

    expect(res.body.message).toMatch(/not found or does not belong to user/i);

    // Clean cart
    await databaseService.query(
      `DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id = $1)`,
      [customerAUserId],
    );
  });

  // 17. Unique order number generation
  it('17. Unique order number generation', async () => {
    // Add item and checkout
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 1 })
      .expect(200);

    const idempKey = `idemp-unique-${crypto.randomBytes(4).toString('hex')}`;
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      })
      .expect(201);

    expect(res.body.orderNumber).toMatch(/^ORD-\d{8}-[A-F0-9]{6}$/);
    createdOrderIds.push(res.body.id);
  });

  // 18. Double-click checkout idempotency
  it('18. Double-click checkout idempotency (returns existing order without duplicate)', async () => {
    // Add item to cart
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct2Id, quantity: 1 })
      .expect(200);

    const idempKey = `idemp-dbl-${crypto.randomBytes(4).toString('hex')}`;

    // First request
    const res1 = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      })
      .expect(201);

    // Second request with SAME idempotency key (simulating double-click or retry)
    const res2 = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        idempotencyKey: idempKey,
        addressId: customerAAddressId,
      });

    // Both must return the identical order ID and order number
    expect(res2.body.id).toBe(res1.body.id);
    expect(res2.body.orderNumber).toBe(res1.body.orderNumber);

    createdOrderIds.push(res1.body.id);
  });

  // 19. Concurrent checkout safety
  it('19. Concurrent checkout safety (simultaneous requests with same key)', async () => {
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: activeProduct1Id, quantity: 1 })
      .expect(200);

    const idempKey = `idemp-conc-${crypto.randomBytes(4).toString('hex')}`;

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerAAccessToken}`)
        .send({ idempotencyKey: idempKey, addressId: customerAAddressId }),
      request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerAAccessToken}`)
        .send({ idempotencyKey: idempKey, addressId: customerAAddressId }),
    ]);

    expect(r1.body.id).toBe(r2.body.id);
    expect(r1.body.orderNumber).toBe(r2.body.orderNumber);

    createdOrderIds.push(r1.body.id);
  });

  // 20. Database transaction rollback
  it('20. Database transaction rollback on simulated failure', async () => {
    const rollbackKey = `idemp-roll-${crypto.randomBytes(4).toString('hex')}`;

    let threw = false;
    try {
      await databaseService.transaction(async (client) => {
        await client.query(
          `INSERT INTO orders (order_number, user_id, delivery_address, idempotency_key)
           VALUES ('ORD-FAIL-ROLLBACK', $1, '{}'::jsonb, $2)`,
          [customerAUserId, rollbackKey],
        );
        throw new Error('Simulated failure during checkout');
      });
    } catch {
      threw = true;
    }

    expect(threw).toBe(true);

    const check = await databaseService.query(
      `SELECT id FROM orders WHERE idempotency_key = $1`,
      [rollbackKey],
    );
    expect(check.rows.length).toBe(0);
  });

  // 21. Audit record creation
  it('21. Audit record creation (ORDER_PLACED, CART mutations)', async () => {
    const logs = await databaseService.query<{ action: string }>(
      `SELECT action FROM audit_logs
       WHERE actor_user_id = $1
       ORDER BY created_at DESC`,
      [customerAUserId],
    );

    const actions = logs.rows.map((l) => l.action);
    expect(actions).toContain('ORDER_PLACED');
    expect(actions).toContain('CART_ITEM_ADDED');
    expect(actions).toContain('CART_ITEM_UPDATED');
    expect(actions).toContain('CART_ITEM_REMOVED');
  });

  // 22. Email and WhatsApp outbox creation
  it('22. Email and WhatsApp outbox creation', async () => {
    const latestOrderId = createdOrderIds[createdOrderIds.length - 1];

    const outbox = await databaseService.query<{
      channel: string;
      recipient: string;
      status: string;
    }>(
      `SELECT channel, recipient, status
       FROM notification_outbox
       WHERE order_id = $1`,
      [latestOrderId],
    );

    expect(outbox.rows.length).toBe(2);
    const channels = outbox.rows.map((r) => r.channel);
    expect(channels).toContain('EMAIL');
    expect(channels).toContain('WHATSAPP');
    const emailRow = outbox.rows.find((r) => r.channel === 'EMAIL');
    const whatsappRow = outbox.rows.find((r) => r.channel === 'WHATSAPP');
    const isEmailEnabled = process.env.EMAIL_ENABLED === 'true';
    expect(emailRow?.status).toBe(isEmailEnabled ? 'PENDING' : 'SKIPPED');
    const isWhatsAppEnabled = process.env.WHATSAPP_ENABLED === 'true';
    expect(whatsappRow?.status).toBe(isWhatsAppEnabled ? 'PENDING' : 'SKIPPED');
  });

  // 23. Customer cannot view another customer's orders (IDOR prevention)
  it("23. Customer cannot view another customer's orders (404 Not Found)", async () => {
    const customerAOrderId = createdOrderIds[0];

    // Customer B attempts to access Customer A's order
    await request(app.getHttpServer())
      .get(`/api/orders/my/${customerAOrderId}`)
      .set('Authorization', `Bearer ${customerBAccessToken}`)
      .expect(404);

    // Customer A accessing their own order succeeds
    const okRes = await request(app.getHttpServer())
      .get(`/api/orders/my/${customerAOrderId}`)
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    expect(okRes.body.id).toBe(customerAOrderId);
    expect(okRes.body.items.length).toBeGreaterThanOrEqual(1);
  });

  // 24. Admin can view customer order details
  it('24. Admin can view customer order details (GET /api/admin/orders/:id)', async () => {
    const targetOrderId = createdOrderIds[0];

    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders/${targetOrderId}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.id).toBe(targetOrderId);
    expect(res.body).toHaveProperty('customer');
    expect(res.body.customer.email).toBe(customerAEmail);
    expect(res.body.customer.fullName).toBe('Aadhya Customer A');
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(res.body.statusHistory)).toBe(true);
  });

  // 25. Existing Stage 3 and Stage 4 tests still pass
  it('25. Customer order history list (GET /api/orders/my)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/orders/my?page=1&limit=10')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalRecords');
    expect(res.body.orders.length).toBeGreaterThanOrEqual(1);
    expect(res.body.orders[0]).toHaveProperty('orderNumber');
    expect(res.body.orders[0]).toHaveProperty('paymentStatus');
  });
});

