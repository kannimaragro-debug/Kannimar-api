import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { EmailNotificationService } from '../src/notifications/services/email-notification.service';
import { WhatsAppNotificationService } from '../src/notifications/services/whatsapp-notification.service';
import { NotificationProcessorService } from '../src/notifications/services/notification-processor.service';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { SecurityHeadersMiddleware } from '../src/common/middleware/security-headers.middleware';
import { AppService } from '../src/app.service';
import { hashPassword } from '../src/auth/utils/password.util';

describe('Stage 8 — Production Readiness & Disabled Notification Behavior (e2e)', () => {
  jest.setTimeout(60000);
  let app: INestApplication;
  let databaseService: DatabaseService;
  let emailService: EmailNotificationService;
  let whatsAppService: WhatsAppNotificationService;
  let notificationProcessor: NotificationProcessorService;

  const testSuffix = crypto.randomBytes(4).toString('hex');
  const adminEmail = `admin_s8_${testSuffix}@kannimar.test`;
  const adminMobile = `91${Math.floor(10000000 + Math.random() * 90000000)}`;
  const adminPassword = 'AdminStage8Password123#Secure';
  let adminAccessToken = '';

  const customerEmail = `cust_s8_${testSuffix}@kannimar.test`;
  const customerMobile = `92${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerPassword = 'CustStage8Password123#Secure';
  let customerAccessToken = '';
  let customerAddressId = '';
  let productId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Wire production middlewares and pipes matching main.ts
    const securityHeaders = new SecurityHeadersMiddleware();
    app.use(securityHeaders.use.bind(securityHeaders));
    app.setGlobalPrefix('api', {
      exclude: ['/'],
    });
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    const appService = app.get(AppService);
    const httpAdapter = app.getHttpAdapter();
    httpAdapter.get('/health', (_req: any, res: any) => {
      res.json(appService.getHealth());
    });
    httpAdapter.get('/health/ready', async (_req: any, res: any) => {
      try {
        const ready = await appService.checkReadiness();
        res.json(ready);
      } catch (err: any) {
        res.status(503).json(err?.response || { status: 'error', database: 'disconnected' });
      }
    });

    databaseService = app.get(DatabaseService);
    emailService = app.get(EmailNotificationService);
    whatsAppService = app.get(WhatsAppNotificationService);
    notificationProcessor = app.get(NotificationProcessorService);

    // Reset previous test products to ensure active count stays below 20
    await databaseService.query(
      `UPDATE products SET is_active = false, inactive_remark = 'Stage 8 test reset' WHERE is_active = true`,
    );

    // 1. Seed Admin
    const adminHash = await hashPassword(adminPassword);
    await databaseService.query(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, 'Stage 8 Admin', $2, $3, $4, 'ADMIN', true)`,
      [`ADM-S8-${testSuffix.toUpperCase()}`, adminMobile, adminEmail, adminHash],
    );

    // 2. Seed Customer
    const custHash = await hashPassword(customerPassword);
    const custRes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, 'Stage 8 Customer', $2, $3, $4, 'CUSTOMER', true)
       RETURNING id`,
      [`CUST-S8-${testSuffix.toUpperCase()}`, customerMobile, customerEmail, custHash],
    );
    const customerUserId = custRes.rows[0].id;

    // 3. Seed Address
    const addrRes = await databaseService.query<{ id: string }>(
      `INSERT INTO user_addresses (user_id, recipient_name, mobile, line1, city, state, postal_code, is_default)
       VALUES ($1, 'Stage 8 Customer', $2, '100 Kongu Main Rd', 'Tiruppur', 'Tamil Nadu', '641607', true)
       RETURNING id`,
      [customerUserId, customerMobile],
    );
    customerAddressId = addrRes.rows[0].id;

    // 4. Seed Product
    const prodRes = await databaseService.query<{ id: string }>(
      `INSERT INTO products (name, product_code, unit_price, is_active, description)
       VALUES ($1, $2, 320.00, true, 'Test S8 Pure Cold Pressed Sesame Oil')
       RETURNING id`,
      [`Sesame Oil ${testSuffix}`, `SES-${testSuffix.slice(0, 4).toUpperCase()}`],
    );
    productId = prodRes.rows[0].id;

    // 5. Authenticate users
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminAccessToken = adminLogin.body.accessToken;

    const custLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerEmail, password: customerPassword });
    customerAccessToken = custLogin.body.accessToken;
  });

  afterAll(async () => {
    if (databaseService) {
      await databaseService.query(
        `UPDATE products SET is_active = false, inactive_remark = 'Stage 8 teardown' WHERE is_active = true`,
      );
    }
    if (app) {
      await app.close();
    }
  });

  // Test 1: Liveness Health Endpoint
  it('1. should return 200 OK on GET /api/health and GET /health', async () => {
    const res1 = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res1.body).toHaveProperty('status', 'ok');
    expect(res1.body).toHaveProperty('uptime');
    expect(res1.body).toHaveProperty('timestamp');
    expect(res1.body).toHaveProperty('service', 'kannimar-api');

    const res2 = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res2.body).toHaveProperty('status', 'ok');
  });

  // Test 2: Readiness Health Endpoint
  it('2. should verify database connection and return 200 OK on GET /api/health/ready and GET /health/ready', async () => {
    const res1 = await request(app.getHttpServer()).get('/api/health/ready').expect(200);
    expect(res1.body).toHaveProperty('status', 'ok');
    expect(res1.body).toHaveProperty('database', 'connected');

    const res2 = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(res2.body).toHaveProperty('status', 'ok');
    expect(res2.body).toHaveProperty('database', 'connected');
  });

  // Test 3: Security Headers Verification
  it('3. should attach critical HTTP security headers to API responses', async () => {
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-xss-protection']).toBe('0');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  // Test 4: Centralized Global Exception Handling
  it('4. should format uncaught errors consistently with AllExceptionsFilter without secret leakage', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/non-existent-route-for-testing')
      .expect(404);

    expect(res.body).toHaveProperty('statusCode', 404);
    expect(res.body).toHaveProperty('error');
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('path', '/api/non-existent-route-for-testing');
  });

  // Test 5: Verify Notification Channels Disabled
  it('5. should confirm both email and WhatsApp notification services are disabled without errors', () => {
    expect(emailService.isEnabled).toBe(false);
    expect(whatsAppService.isEnabled).toBe(false);
    expect(whatsAppService.providerName).toBe('none');
  });

  // Test 6: Order Placement with Notifications Disabled
  let orderCreatedId = '';
  it('6. should place order successfully and record disabled notification outbox entries as SKIPPED', async () => {
    // Add item to cart
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .send({ productId, quantity: 2 })
      .expect(200);

    // Place order
    const orderRes = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .send({
        addressId: customerAddressId,
        idempotencyKey: `idemp-s8-${testSuffix}`,
      })
      .expect(201);

    expect(orderRes.body).toHaveProperty('id');
    expect(orderRes.body.status).toBe('INITIATED');
    expect(Number(orderRes.body.totalAmount)).toBe(640.0);
    orderCreatedId = orderRes.body.id;

    // Check notification outbox records
    const outboxRes = await databaseService.query<{
      channel: string;
      status: string;
      attempts: number;
    }>(
      `SELECT channel, status, attempts FROM notification_outbox WHERE order_id = $1 ORDER BY channel ASC`,
      [orderCreatedId],
    );

    expect(outboxRes.rows).toHaveLength(2);

    const emailRow = outboxRes.rows.find((r) => r.channel === 'EMAIL');
    const whatsappRow = outboxRes.rows.find((r) => r.channel === 'WHATSAPP');

    expect(emailRow).toBeDefined();
    expect(emailRow!.status).toBe('SKIPPED');

    expect(whatsappRow).toBeDefined();
    expect(whatsappRow!.status).toBe('SKIPPED');
  });

  // Test 7: Outbox Processor Makes Zero Calls for SKIPPED Records
  it('7. should not process or retry SKIPPED notification jobs in the background worker', async () => {
    const workerRes = await notificationProcessor.processPendingJobs(5);
    // No jobs were claimed for the newly placed order because they are SKIPPED
    expect(workerRes.claimed).toBe(0);

    const checkRes = await databaseService.query<{ status: string }>(
      `SELECT status FROM notification_outbox WHERE order_id = $1`,
      [orderCreatedId],
    );
    for (const row of checkRes.rows) {
      expect(row.status).toBe('SKIPPED');
    }
  });

  // Test 8: Legacy Pending Email Job Handled Safely
  it('8. should safely transition any claimed legacy pending EMAIL job to SKIPPED without SMTP calls', async () => {
    const insertRes = await databaseService.query<{ id: string }>(
      `INSERT INTO notification_outbox (order_id, channel, recipient, template_key, payload, status)
       VALUES ($1, 'EMAIL', 'legacy_test@kannimar.test', 'ORDER_CONFIRMATION', '{"orderNumber":"LEGACY-EMAIL"}', 'PENDING')
       RETURNING id`,
      [orderCreatedId],
    );
    const legacyEmailJobId = insertRes.rows[0].id;

    const result = await notificationProcessor.processJobById(legacyEmailJobId);
    expect(result).toBe(true);

    const checkRes = await databaseService.query<{
      status: string;
      failure_category: string;
      provider_message_id: string;
    }>(
      `SELECT status, failure_category, provider_message_id FROM notification_outbox WHERE id = $1`,
      [legacyEmailJobId],
    );

    expect(checkRes.rows[0].status).toBe('SKIPPED');
    expect(checkRes.rows[0].failure_category).toBe('PROVIDER_DISABLED');
    expect(checkRes.rows[0].provider_message_id).toBe('email_disabled');
  });

  // Test 9: Manual Admin WhatsApp Click-to-Chat Works While Automated WhatsApp Is Disabled
  it('9. should return manual click-to-chat URL with isAutomated: false for administrator', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders/${orderCreatedId}/whatsapp-link`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.orderId).toBe(orderCreatedId);
    expect(res.body.isAutomated).toBe(false);
    expect(res.body.clickToChatUrl).toMatch(/^https:\/\/wa\.me\//);
    expect(res.body.notice).toContain('manual administrative messaging only');
  });

  // Test 10: RBAC Admin API Protection
  it('10. should block customer accounts from accessing admin endpoints with 403 Forbidden', async () => {
    await request(app.getHttpServer())
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/admin/customers')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(403);
  });

  // Test 11: Admin Dashboard Aggregation Reflects Database Live
  it('11. should return live dashboard metrics via GET /api/admin/dashboard', async () => {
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
    expect(Number(res.body.totalOrders)).toBeGreaterThanOrEqual(1);
  });

  // Test 12: Manual Payment Recording and Verification
  it('12. should record manual payment and verify it atomically', async () => {
    // 1. Record payment
    const createPayRes = await request(app.getHttpServer())
      .post(`/api/admin/orders/${orderCreatedId}/payments`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        amount: 640.0,
        method: 'UPI',
        referenceNumber: `UPI-S8-${testSuffix}`,
        remark: 'Stage 8 manual payment test',
      })
      .expect(201);

    const paymentId = createPayRes.body.id;
    expect(createPayRes.body.status).toBe('PENDING');

    // 2. Verify payment
    const verifyRes = await request(app.getHttpServer())
      .patch(`/api/admin/payments/${paymentId}/verify`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ remark: 'Verified via bank statement' })
      .expect(200);

    expect(verifyRes.body.id).toBe(paymentId);
    expect(verifyRes.body.status).toBe('RECEIVED');

    // 3. Confirm order payment status updated to PAID
    const orderDetailsRes = await request(app.getHttpServer())
      .get(`/api/admin/orders/${orderCreatedId}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(orderDetailsRes.body.paymentStatus).toBe('PAID');
    expect(orderDetailsRes.body.amountReceived).toBe(640.0);
    expect(orderDetailsRes.body.outstandingBalance).toBe(0.0);
  });
});
