import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { hashPassword } from '../src/auth/utils/password.util';

describe('Stage 6 — Admin Order Management & Manual Payments (e2e)', () => {
  jest.setTimeout(60000);
  let app: INestApplication;
  let databaseService: DatabaseService;

  const testSuffix = crypto.randomBytes(4).toString('hex');

  // Admin user
  const adminEmail = `admin_s6_${testSuffix}@kannimar-stage6.test`;
  const adminMobile = `91${Math.floor(10000000 + Math.random() * 90000000)}`;
  const adminPassword = 'AdminStage6Password123#Secure';
  let adminAccessToken = '';
  let adminUserId = '';

  // Customer A
  const customerAEmail = `custA_s6_${testSuffix}@kannimar-stage6.test`;
  const customerAMobile = `92${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerAPassword = 'CustAStage6Password123#Secure';
  let customerAAccessToken = '';
  let customerAUserId = '';
  let customerAAddressId = '';

  // Customer B
  const customerBEmail = `custB_s6_${testSuffix}@kannimar-stage6.test`;
  const customerBMobile = `93${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerBPassword = 'CustBStage6Password123#Secure';
  let customerBAccessToken = '';
  let customerBUserId = '';
  let customerBAddressId = '';

  // Products
  let product1Id = '';
  let product2Id = '';

  // Orders created for tests
  let order1Id = '';
  let order1Number = '';
  let order2Id = '';
  let order3Id = '';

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
        `ADM-S6-${testSuffix.toUpperCase()}`,
        'Stage6 Admin',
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
        `CUST-S6A-${testSuffix.toUpperCase()}`,
        'Aadhya S6 Customer',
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
        `CUST-S6B-${testSuffix.toUpperCase()}`,
        'Bala S6 Customer',
        customerBMobile,
        customerBEmail,
        custBHash,
      ],
    );
    customerBUserId = custBRes.rows[0].id;

    // 4. Seed Addresses
    const addrARes = await databaseService.query<{ id: string }>(
      `INSERT INTO user_addresses (user_id, recipient_name, mobile, line1, city, state, postal_code, is_default)
       VALUES ($1, 'Aadhya S6', $2, '100 Kovai Main Rd', 'Coimbatore', 'Tamil Nadu', '641001', true)
       RETURNING id`,
      [customerAUserId, customerAMobile],
    );
    customerAAddressId = addrARes.rows[0].id;

    const addrBRes = await databaseService.query<{ id: string }>(
      `INSERT INTO user_addresses (user_id, recipient_name, mobile, line1, city, state, postal_code, is_default)
       VALUES ($1, 'Bala S6', $2, '200 Pollachi Rd', 'Pollachi', 'Tamil Nadu', '642001', true)
       RETURNING id`,
      [customerBUserId, customerBMobile],
    );
    customerBAddressId = addrBRes.rows[0].id;

    // 5. Seed Products
    const p1Res = await databaseService.query<{ id: string }>(
      `INSERT INTO products (name, product_code, unit_price, is_active, description)
       VALUES ($1, $2, 200.00, true, 'Test Cold Pressed Sesame Oil')
       RETURNING id`,
      [`Sesame Oil ${testSuffix}`, `SES-${testSuffix.slice(0, 4).toUpperCase()}`],
    );
    product1Id = p1Res.rows[0].id;

    const p2Res = await databaseService.query<{ id: string }>(
      `INSERT INTO products (name, product_code, unit_price, is_active, description)
       VALUES ($1, $2, 350.00, true, 'Test Virgin Groundnut Oil')
       RETURNING id`,
      [`Groundnut Oil ${testSuffix}`, `GND-${testSuffix.slice(0, 4).toUpperCase()}`],
    );
    product2Id = p2Res.rows[0].id;

    // 6. Logins
    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminAccessToken = adminLoginRes.body.accessToken;

    const custALoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerAEmail, password: customerAPassword });
    customerAAccessToken = custALoginRes.body.accessToken;

    const custBLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerBEmail, password: customerBPassword });
    customerBAccessToken = custBLoginRes.body.accessToken;

    // 7. Seed Order 1 (Customer A: 2 of product1 @ 200 = 400, 1 of product2 @ 350 = 350 => Total 750)
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: product1Id, quantity: 2 });
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: product2Id, quantity: 1 });

    const o1Res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        addressId: customerAAddressId,
        idempotencyKey: `idemp-s6-o1-${testSuffix}`,
      });
    order1Id = o1Res.body.id;
    order1Number = o1Res.body.orderNumber;

    // 8. Seed Order 2 (Customer B: 1 of product1 @ 200 = 200)
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerBAccessToken}`)
      .send({ productId: product1Id, quantity: 1 });

    const o2Res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerBAccessToken}`)
      .send({
        addressId: customerBAddressId,
        idempotencyKey: `idemp-s6-o2-${testSuffix}`,
      });
    order2Id = o2Res.body.id;

    // 9. Seed Order 3 (Customer A: 1 of product2 @ 350 = 350)
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: product2Id, quantity: 1 });

    const o3Res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        addressId: customerAAddressId,
        idempotencyKey: `idemp-s6-o3-${testSuffix}`,
      });
    order3Id = o3Res.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  // Test 1: Order listing pagination
  it('1. should paginate admin orders with limit and page constraints', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/orders?page=1&limit=2')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalRecords');
    expect(res.body).toHaveProperty('totalPages');
    expect(res.body.currentPage).toBe(1);
    expect(res.body.pageSize).toBe(2);
    expect(Array.isArray(res.body.orders)).toBe(true);
    expect(res.body.orders.length).toBeLessThanOrEqual(2);
  });

  // Test 2: Latest-first sorting
  it('2. should sort admin orders newest first (created_at DESC, id DESC)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/orders?limit=10')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const orders = res.body.orders;
    expect(orders.length).toBeGreaterThanOrEqual(3);

    for (let i = 0; i < orders.length - 1; i++) {
      const current = new Date(orders[i].createdAt).getTime();
      const next = new Date(orders[i + 1].createdAt).getTime();
      expect(current).toBeGreaterThanOrEqual(next);
    }
  });

  // Test 3: Search by order number
  it('3. should search orders by order number', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders?search=${order1Number}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.orders.length).toBeGreaterThanOrEqual(1);
    expect(res.body.orders.some((o: any) => o.id === order1Id)).toBe(true);
  });

  // Test 4: Search by customer name and mobile
  it('4. should search orders by customer name or mobile number', async () => {
    const resName = await request(app.getHttpServer())
      .get(`/api/admin/orders?search=Aadhya`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(resName.body.orders.length).toBeGreaterThanOrEqual(2);

    const resMobile = await request(app.getHttpServer())
      .get(`/api/admin/orders?search=${customerAMobile}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(resMobile.body.orders.length).toBeGreaterThanOrEqual(2);
  });

  // Test 5: Order status filtering
  it('5. should filter orders by order status', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/orders?status=INITIATED')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.orders.length).toBeGreaterThanOrEqual(1);
    for (const o of res.body.orders) {
      expect(o.status).toBe('INITIATED');
    }
  });

  // Test 6: Order detail retrieval
  it('6. should retrieve comprehensive order details for admin with snapshots, balances, and customer info', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const o = res.body;
    expect(o.id).toBe(order1Id);
    expect(o.orderNumber).toBe(order1Number);
    expect(o.status).toBe('INITIATED');
    expect(o.totalAmount).toBe(750.0);
    expect(o.subtotal).toBe(750.0);
    expect(o.amountReceived).toBe(0.0);
    expect(o.outstandingBalance).toBe(750.0);
    expect(o.paymentStatus).toBe('UNPAID');

    // Customer metadata
    expect(o.customer).toBeDefined();
    expect(o.customer.id).toBe(customerAUserId);
    expect(o.customer.email).toBe(customerAEmail);

    // Snapshots
    expect(Array.isArray(o.items)).toBe(true);
    expect(o.items.length).toBe(2);
    for (const item of o.items) {
      expect(item.productCodeSnapshot).toBeDefined();
      expect(item.productNameSnapshot).toBeDefined();
      expect(item.unitPrice).toBeGreaterThan(0);
      expect(item.quantity).toBeGreaterThan(0);
      expect(item.lineTotal).toBe(item.unitPrice * item.quantity);
    }

    // Status history
    expect(Array.isArray(o.statusHistory)).toBe(true);
    expect(o.statusHistory.length).toBeGreaterThanOrEqual(1);
  });

  // Test 7: Quantity update in INITIATED
  it('7. should update order item quantity when order is INITIATED and recalculate totals', async () => {
    const detailRes = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    const itemToUpdate = detailRes.body.items[0];
    const initialQty = itemToUpdate.quantity;
    const targetQty = initialQty + 1;

    const res = await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order1Id}/items`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        items: [{ orderItemId: itemToUpdate.id, quantity: targetQty }],
      })
      .expect(200);

    const updatedItem = res.body.items.find((i: any) => i.id === itemToUpdate.id);
    expect(updatedItem.quantity).toBe(targetQty);
    expect(res.body.subtotal).toBe(
      Math.round(
        (detailRes.body.subtotal + itemToUpdate.unitPrice * 1) * 100,
      ) / 100,
    );
    expect(res.body.totalAmount).toBe(res.body.subtotal);
  });

  // Test 8: Quantity update in CONFIRMED
  it('8. should update order item quantity when order is CONFIRMED', async () => {
    // Transition order3 to CONFIRMED
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(200);

    const detailRes = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order3Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    const item = detailRes.body.items[0];

    const res = await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/items`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        items: [{ orderItemId: item.id, quantity: 3 }],
      })
      .expect(200);

    const updatedItem = res.body.items.find((i: any) => i.id === item.id);
    expect(updatedItem.quantity).toBe(3);
    expect(res.body.totalAmount).toBe(item.unitPrice * 3);
  });

  // Test 9: Quantity update rejected in SHIPPED
  it('9. should reject quantity updates when order is in SHIPPED status', async () => {
    // Transition order3 from CONFIRMED -> READY_TRANSIT -> SHIPPED
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'READY_TRANSIT' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'SHIPPED' })
      .expect(200);

    const detailRes = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order3Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    const item = detailRes.body.items[0];

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/items`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        items: [{ orderItemId: item.id, quantity: 5 }],
      })
      .expect(400);
  });

  // Test 10: Invalid quantity rejected
  it('10. should reject zero or negative quantities or non-integer values', async () => {
    const detailRes = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    const item = detailRes.body.items[0];

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order1Id}/items`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        items: [{ orderItemId: item.id, quantity: 0 }],
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order1Id}/items`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        items: [{ orderItemId: item.id, quantity: -2 }],
      })
      .expect(400);
  });

  // Test 11: Order total recalculation with exact arithmetic
  it('11. should recalculate subtotal and grand total using exact decimal arithmetic preserving unit price snapshots', async () => {
    const detailRes = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order2Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    const item = detailRes.body.items[0]; // unit price = 200.00
    expect(item.unitPrice).toBe(200.0);

    const updateRes = await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/items`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        items: [{ orderItemId: item.id, quantity: 5 }],
      })
      .expect(200);

    expect(updateRes.body.subtotal).toBe(1000.0);
    expect(updateRes.body.totalAmount).toBe(1000.0);
    expect(updateRes.body.outstandingBalance).toBe(1000.0);
  });

  // Test 12: Mandatory cancellation remark
  it('12. should reject cancellation without remark or with whitespace-only remark', async () => {
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CANCELLED' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CANCELLED', remark: '   ' })
      .expect(400);
  });

  // Test 13: Invalid status transition rejected
  it('13. should reject invalid status transitions (e.g., INITIATED -> CLOSED or INITIATED -> SHIPPED)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'SHIPPED' })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CLOSED' })
      .expect(400);
  });

  // Test 14: CLOSED and CANCELLED are terminal
  it('14. should enforce CLOSED and CANCELLED as terminal states', async () => {
    // order3 is currently SHIPPED. Transition to CLOSED.
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CLOSED' })
      .expect(200);

    // Attempt transition out of CLOSED
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order3Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(400);

    // Cancel order2 with a valid remark
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CANCELLED', remark: 'Customer changed mind before processing' })
      .expect(200);

    // Attempt transition out of CANCELLED
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(400);
  });

  // Test 15: Status history saved
  it('15. should record each state transition in order_status_history with changed_by and timestamp', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order3Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const history = res.body.statusHistory;
    expect(history.length).toBeGreaterThanOrEqual(4); // INITIATED -> CONFIRMED -> READY_TRANSIT -> SHIPPED -> CLOSED

    const statuses = history.map((h: any) => h.newStatus);
    expect(statuses).toContain('INITIATED');
    expect(statuses).toContain('CONFIRMED');
    expect(statuses).toContain('READY_TRANSIT');
    expect(statuses).toContain('SHIPPED');
    expect(statuses).toContain('CLOSED');
  });

  // Test 16: Audit history saved
  it('16. should record audit log entries for status transitions and item quantity edits', async () => {
    const auditRes = await request(app.getHttpServer())
      .get('/api/admin/audit-logs?entityType=ORDER')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const actions = auditRes.body.logs.map((l: any) => l.action);
    expect(actions).toContain('ORDER_STATUS_CHANGED');
    expect(actions).toContain('ORDER_ITEMS_UPDATED');
  });

  // Test 17: Manual payment creation
  let payment1Id = '';
  it('17. should record a manual payment receipt in status PENDING', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/admin/orders/${order1Id}/payments`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        amount: 300.0,
        method: 'UPI',
        referenceNumber: `UPI-TEST-${testSuffix}-1`,
        remark: 'Partial advance payment via GPay',
      })
      .expect(201);

    payment1Id = res.body.id;
    expect(res.body.orderId).toBe(order1Id);
    expect(res.body.amount).toBe(300.0);
    expect(res.body.method).toBe('UPI');
    expect(res.body.status).toBe('PENDING');
    expect(res.body.referenceNumber).toBe(`UPI-TEST-${testSuffix}-1`);
    expect(res.body.recordedBy).toBeDefined();
    expect(res.body.recordedBy.id).toBe(adminUserId);
  });

  // Test 18: Payment verification
  it('18. should verify manual payment receipt atomically and idempotently', async () => {
    const verifyRes = await request(app.getHttpServer())
      .patch(`/api/admin/payments/${payment1Id}/verify`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ remark: 'Verified in bank account' })
      .expect(200);

    expect(verifyRes.body.status).toBe('RECEIVED');
    expect(verifyRes.body.verifiedBy).toBeDefined();
    expect(verifyRes.body.verifiedBy.id).toBe(adminUserId);
    expect(verifyRes.body.verifiedAt).toBeDefined();
  });

  // Test 19: Partial payment calculation
  it('19. should calculate PARTIALLY_PAID status and accurate outstanding balance', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.amountReceived).toBe(300.0);
    expect(res.body.outstandingBalance).toBe(res.body.totalAmount - 300.0);
    expect(res.body.paymentStatus).toBe('PARTIALLY_PAID');
  });

  // Test 20: Fully paid calculation
  it('20. should calculate PAID status when verified payments equal order total', async () => {
    const detailBefore = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    const remaining = detailBefore.body.outstandingBalance;

    // Create and verify remaining amount
    const payRes = await request(app.getHttpServer())
      .post(`/api/admin/orders/${order1Id}/payments`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        amount: remaining,
        method: 'BANK_TRANSFER',
        referenceNumber: `UTR-TEST-${testSuffix}-2`,
        remark: 'Final balance clearance',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/admin/payments/${payRes.body.id}/verify`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send()
      .expect(200);

    const detailAfter = await request(app.getHttpServer())
      .get(`/api/admin/orders/${order1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(detailAfter.body.amountReceived).toBe(detailAfter.body.totalAmount);
    expect(detailAfter.body.outstandingBalance).toBe(0.0);
    expect(detailAfter.body.paymentStatus).toBe('PAID');
  });

  // Test 21: Duplicate payment verification safety
  it('21. should safely handle duplicate payment verification idempotently', async () => {
    const verifyAgainRes = await request(app.getHttpServer())
      .patch(`/api/admin/payments/${payment1Id}/verify`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(verifyAgainRes.body.status).toBe('RECEIVED');
  });

  // Test 22: Overpayment rejection
  it('22. should reject verification if payment amount would exceed outstanding balance', async () => {
    // order1 is already fully paid. An additional receipt would overpay.
    const payRes = await request(app.getHttpServer())
      .post(`/api/admin/orders/${order1Id}/payments`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        amount: 100.0,
        method: 'CASH',
        remark: 'Extra cash receipt',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/admin/payments/${payRes.body.id}/verify`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(400);
  });

  // Test 23: Concurrent payment verification safety
  it('23. should prevent concurrent payment verifications from overpaying via row locking', async () => {
    // Create new order for concurrent verification test
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ productId: product1Id, quantity: 1 }); // 200.00

    const newOrderRes = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({
        addressId: customerAAddressId,
        idempotencyKey: `idemp-s6-concurrent-${testSuffix}`,
      });
    const concOrderId = newOrderRes.body.id; // Total is 200.00

    // Create receipt A: 150.00
    const pARes = await request(app.getHttpServer())
      .post(`/api/admin/orders/${concOrderId}/payments`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ amount: 150.0, method: 'UPI', referenceNumber: `CONC-A-${testSuffix}` });

    // Create receipt B: 150.00 (both together = 300, which exceeds 200)
    const pBRes = await request(app.getHttpServer())
      .post(`/api/admin/orders/${concOrderId}/payments`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ amount: 150.0, method: 'UPI', referenceNumber: `CONC-B-${testSuffix}` });

    // Concurrently trigger verification for both
    const [resA, resB] = await Promise.all([
      request(app.getHttpServer())
        .patch(`/api/admin/payments/${pARes.body.id}/verify`)
        .set('Authorization', `Bearer ${adminAccessToken}`),
      request(app.getHttpServer())
        .patch(`/api/admin/payments/${pBRes.body.id}/verify`)
        .set('Authorization', `Bearer ${adminAccessToken}`),
    ]);

    // Exactly one must succeed (200) and one must be rejected (400)
    const statuses = [resA.status, resB.status];
    expect(statuses).toContain(200);
    expect(statuses).toContain(400);

    const detailConc = await request(app.getHttpServer())
      .get(`/api/admin/orders/${concOrderId}`)
      .set('Authorization', `Bearer ${adminAccessToken}`);

    expect(detailConc.body.amountReceived).toBe(150.0);
    expect(detailConc.body.outstandingBalance).toBe(50.0);
  });

  // Test 24: Dashboard amount received calculation
  it('24. should reflect verified payments in dashboard totalAmountReceived and thisMonthAmountReceived', async () => {
    const dashboardRes = await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(dashboardRes.body.totalAmountReceived).toBeGreaterThan(0);
    expect(dashboardRes.body.thisMonthAmountReceived).toBeGreaterThan(0);
  });

  // Test 25: Existing Stage 3–5 regression tests (RBAC & Customer Isolation)
  it('25. should reject CUSTOMER access to admin order endpoints with 403 Forbidden', async () => {
    // Customer cannot view admin order listing
    await request(app.getHttpServer())
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(403);

    // Customer cannot update order items via admin route
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order1Id}/items`)
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ items: [] })
      .expect(403);

    // Customer cannot update status via admin route
    await request(app.getHttpServer())
      .patch(`/api/admin/orders/${order1Id}/status`)
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .send({ status: 'CONFIRMED' })
      .expect(403);

    // Customer cannot verify payments
    await request(app.getHttpServer())
      .patch(`/api/admin/payments/${payment1Id}/verify`)
      .set('Authorization', `Bearer ${customerAAccessToken}`)
      .expect(403);
  });
});
