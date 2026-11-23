import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { CloudinaryService } from '../src/cloudinary/cloudinary.service';
import { EmailNotificationService } from '../src/notifications/services/email-notification.service';
import { WhatsAppNotificationService } from '../src/notifications/services/whatsapp-notification.service';
import { NotificationProcessorService } from '../src/notifications/services/notification-processor.service';
import { hashPassword } from '../src/auth/utils/password.util';

describe('Stage 7 — Cloudinary & Notification Services (e2e)', () => {
  jest.setTimeout(60000);
  let app: INestApplication;
  let databaseService: DatabaseService;
  let cloudinaryService: CloudinaryService;
  let emailService: EmailNotificationService;
  let whatsAppService: WhatsAppNotificationService;
  let notificationProcessor: NotificationProcessorService;

  const testSuffix = crypto.randomBytes(4).toString('hex');

  // Admin user
  const adminEmail = `admin_s7_${testSuffix}@kannimar-stage7.test`;
  const adminMobile = `91${Math.floor(10000000 + Math.random() * 90000000)}`;
  const adminPassword = 'AdminStage7Password123#Secure';
  let adminAccessToken = '';

  // Customer
  const customerEmail = `cust_s7_${testSuffix}@kannimar-stage7.test`;
  const customerMobile = `92${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerPassword = 'CustStage7Password123#Secure';
  let customerAccessToken = '';
  let customerAddressId = '';

  // Products
  let product1Id = '';
  let product2Id = '';

  // Sample image buffers
  const validJpegBuffer = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x01, 0x00, 0x60, 0x00, 0x60, 0x00, 0x00,
  ]);
  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01,
  ]);
  const unsupportedBuffer = Buffer.from('Plain text file content, not an image');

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
    cloudinaryService = app.get(CloudinaryService);
    emailService = app.get(EmailNotificationService);
    whatsAppService = app.get(WhatsAppNotificationService);
    notificationProcessor = app.get(NotificationProcessorService);

    // Enable email channel for Stage 7 delivery and retry pipeline tests
    process.env.EMAIL_ENABLED = 'true';
    emailService.setTransporter({
      sendMail: jest.fn().mockResolvedValue({ messageId: 'mock_stage7_email_id' }),
    } as any);

    // 1. Seed Admin
    const adminHash = await hashPassword(adminPassword);
    await databaseService.query(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, 'Stage7 Admin', $2, $3, $4, 'ADMIN', true)`,
      [`ADM-S7-${testSuffix.toUpperCase()}`, adminMobile, adminEmail, adminHash],
    );

    // 2. Seed Customer
    const custHash = await hashPassword(customerPassword);
    const custRes = await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, 'Aadhya S7 Customer', $2, $3, $4, 'CUSTOMER', true)
       RETURNING id`,
      [`CUST-S7-${testSuffix.toUpperCase()}`, customerMobile, customerEmail, custHash],
    );
    const customerUserId = custRes.rows[0].id;

    // 3. Seed Address
    const addrRes = await databaseService.query<{ id: string }>(
      `INSERT INTO user_addresses (user_id, recipient_name, mobile, line1, city, state, postal_code, is_default)
       VALUES ($1, 'Aadhya S7', $2, '500 Trichy Rd', 'Coimbatore', 'Tamil Nadu', '641005', true)
       RETURNING id`,
      [customerUserId, customerMobile],
    );
    customerAddressId = addrRes.rows[0].id;

    // 4. Reset previous test products to keep active count safely under 20
    await databaseService.query(
      `UPDATE products SET is_active = false, inactive_remark = 'Test suite reset' WHERE is_active = true`,
    );

    // Seed Products
    const p1Res = await databaseService.query<{ id: string }>(
      `INSERT INTO products (name, product_code, unit_price, is_active, description)
       VALUES ($1, $2, 280.00, true, 'Test S7 Wood Pressed Castor Oil')
       RETURNING id`,
      [`Castor Oil ${testSuffix}`, `CAS-${testSuffix.slice(0, 4).toUpperCase()}`],
    );
    product1Id = p1Res.rows[0].id;

    const p2Res = await databaseService.query<{ id: string }>(
      `INSERT INTO products (name, product_code, unit_price, is_active, description)
       VALUES ($1, $2, 450.00, true, 'Test S7 Organic Mustard Oil')
       RETURNING id`,
      [`Mustard Oil ${testSuffix}`, `MUS-${testSuffix.slice(0, 4).toUpperCase()}`],
    );
    product2Id = p2Res.rows[0].id;

    // 5. Logins
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: adminPassword });
    adminAccessToken = adminLogin.body.accessToken;

    const custLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: customerEmail, password: customerPassword });
    customerAccessToken = custLogin.body.accessToken;

    // Clean up any lingering outbox entries from earlier test suites
    await databaseService.query(
      `UPDATE notification_outbox SET status = 'SENT' WHERE status <> 'SENT'`,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  // Test 1: ADMIN image upload success
  let uploadedImage1Id = '';
  it('1. should allow ADMIN to upload a valid product image (JPEG)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .attach('file', validJpegBuffer, 'product1.jpg')
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body.productId).toBe(product1Id);
    expect(res.body).toHaveProperty('cloudinaryPublicId');
    expect(res.body).toHaveProperty('imageUrl');
    expect(res.body.isPrimary).toBe(true); // First image becomes primary automatically
    expect(res.body.sortOrder).toBe(0);

    uploadedImage1Id = res.body.id;
  });

  // Test 2: CUSTOMER upload rejected
  it('2. should reject CUSTOMER role from uploading product images with 403 Forbidden', async () => {
    await request(app.getHttpServer())
      .post(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .attach('file', validJpegBuffer, 'product.jpg')
      .expect(403);
  });

  // Test 3: Unsupported image rejected
  it('3. should reject unsupported file formats and invalid magic bytes with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .attach('file', unsupportedBuffer, 'readme.txt')
      .expect(400);
  });

  // Test 4: Oversized image rejected
  it('4. should reject images exceeding the 5 MB limit with 400 Bad Request', async () => {
    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 50); // > 5 MB
    // Set JPEG header so it passes format check but fails size check
    oversizedBuffer[0] = 0xff;
    oversizedBuffer[1] = 0xd8;
    oversizedBuffer[2] = 0xff;

    await request(app.getHttpServer())
      .post(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .attach('file', oversizedBuffer, 'oversized.jpg')
      .expect(400);
  });

  // Test 5: More than five images rejected
  it('5. should reject uploading more than 5 images per product with 400 Bad Request', async () => {
    // product1 currently has 1 image. Upload 4 more to reach the 5-image limit.
    for (let i = 2; i <= 5; i++) {
      await request(app.getHttpServer())
        .post(`/api/admin/products/${product1Id}/images`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .attach('file', validPngBuffer, `img_${i}.png`)
        .expect(201);
    }

    // Attempt to upload a 6th image
    const res = await request(app.getHttpServer())
      .post(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .attach('file', validJpegBuffer, 'img_6.jpg')
      .expect(400);

    expect(res.body.message).toContain('Maximum limit of 5 images per product reached');
  });

  // Test 6: Concurrent image upload limit
  it('6. should serialize concurrent image uploads and strictly prevent exceeding 5 images', async () => {
    // For product2, launch 7 simultaneous uploads
    const uploadPromises = Array.from({ length: 7 }).map((_, idx) =>
      request(app.getHttpServer())
        .post(`/api/admin/products/${product2Id}/images`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .attach('file', validJpegBuffer, `concurrent_${idx}.jpg`),
    );

    const responses = await Promise.all(uploadPromises);
    const successful = responses.filter((r) => r.status === 201);
    const rejected = responses.filter((r) => r.status === 400);

    expect(successful.length).toBe(5);
    expect(rejected.length).toBe(2);

    const listRes = await request(app.getHttpServer())
      .get(`/api/admin/products/${product2Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(listRes.body.length).toBe(5);
  });

  // Test 7: Primary image uniqueness
  it('7. should guarantee exactly one primary image when primary flag is updated', async () => {
    const listRes = await request(app.getHttpServer())
      .get(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const image2 = listRes.body[1];

    // Set image2 as primary
    await request(app.getHttpServer())
      .patch(`/api/admin/products/${product1Id}/images/${image2.id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ isPrimary: true })
      .expect(200);

    const updatedListRes = await request(app.getHttpServer())
      .get(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const primaryImages = updatedListRes.body.filter((img: any) => img.isPrimary === true);
    expect(primaryImages.length).toBe(1);
    expect(primaryImages[0].id).toBe(image2.id);
  });

  // Test 8: Image deletion failure recovery (durable cleanup queue)
  it('8. should queue orphaned assets in cloudinary_deletion_queue if Cloudinary API call fails during deletion', async () => {
    // Spy on cloudinaryService.deleteImage to simulate provider failure
    const deleteSpy = jest
      .spyOn(cloudinaryService, 'deleteImage')
      .mockResolvedValueOnce(false);

    const delRes = await request(app.getHttpServer())
      .delete(`/api/admin/products/${product1Id}/images/${uploadedImage1Id}`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(delRes.body.success).toBe(true);

    // Verify row was deleted from product_images
    const checkRes = await databaseService.query(
      `SELECT id FROM product_images WHERE id = $1`,
      [uploadedImage1Id],
    );
    expect(checkRes.rows.length).toBe(0);

    // Verify entry was inserted into durable cleanup queue
    const queueRes = await databaseService.query(
      `SELECT id, cloudinary_public_id, status FROM cloudinary_deletion_queue WHERE status = 'PENDING'`,
    );
    expect(queueRes.rows.length).toBeGreaterThanOrEqual(1);

    deleteSpy.mockRestore();
  });

  // Test 9: Email template generation
  it('9. should generate an escaped HTML email template containing order details and no sensitive data', () => {
    const testDetails = {
      orderNumber: 'ORD-20261103-T9',
      customerName: 'Aadhya <script>alert("xss")</script>',
      customerEmail: 'customer@kannimar.test',
      customerMobile: '9876543210',
      totalAmount: 1250.0,
      deliveryAddress: {
        recipientName: 'Aadhya',
        line1: '123 Market St',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        postalCode: '641001',
      },
      items: [
        {
          productName: 'Organic Sesame Oil <b>Cold Pressed</b>',
          quantity: 2,
          unitPrice: 500.0,
          lineTotal: 1000.0,
        },
      ],
      status: 'INITIATED',
    };

    const html = emailService.generateOrderEmailHtml(testDetails);
    expect(html).toContain('ORD-20261103-T9');
    expect(html).toContain('&lt;script&gt;'); // Properly escaped
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;b&gt;Cold Pressed&lt;/b&gt;');
    expect(html).toContain('₹1250.00');
    expect(html).not.toContain('password');
    expect(html).not.toContain('token');
  });

  // Test 10: WhatsApp template payload generation
  it('10. should generate a structured WhatsApp template payload with E.164 phone formatting', () => {
    const testDetails = {
      orderNumber: 'ORD-20261103-T10',
      customerName: 'Bala Kannan',
      totalAmount: 750.0,
      orderStatus: 'INITIATED',
    };

    const payload = whatsAppService.generateTemplatePayload(testDetails, '9876543210');
    expect(payload.messaging_product).toBe('whatsapp');
    expect(payload.type).toBe('template');
    expect(payload.to).toBe('919876543210'); // Formats Indian 10 digits to 91...
    expect(payload.template.components[0].parameters).toHaveLength(4);
    expect(payload.template.components[0].parameters[0].text).toBe('ORD-20261103-T10');
    expect(payload.template.components[0].parameters[1].text).toBe('Bala Kannan');
  });

  // Test 11: Order creates two notification jobs
  let orderCreatedId = '';
  it('11. should automatically create separate EMAIL and WHATSAPP outbox records when an order is placed', async () => {
    // Add to cart
    await request(app.getHttpServer())
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .send({ productId: product1Id, quantity: 1 });

    const orderRes = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .send({
        addressId: customerAddressId,
        idempotencyKey: `idemp-s7-outbox-${testSuffix}`,
      })
      .expect(201);

    orderCreatedId = orderRes.body.id;

    // Check outbox entries in database
    const outboxRes = await databaseService.query<{
      channel: string;
      status: string;
      attempts: number;
    }>(
      `SELECT channel, status, attempts FROM notification_outbox WHERE order_id = $1 ORDER BY channel ASC`,
      [orderCreatedId],
    );

    expect(outboxRes.rows).toHaveLength(2);
    expect(outboxRes.rows[0].channel).toBe('EMAIL');
    expect(outboxRes.rows[0].status).toBe('PENDING');
    expect(outboxRes.rows[1].channel).toBe('WHATSAPP');
    // When WHATSAPP_ENABLED=false, outbox record is marked SKIPPED immediately to prevent endless retries
    expect(outboxRes.rows[1].status).toBe('SKIPPED');
  });

  // Test 12: Email and WhatsApp processed independently
  it('12. should process EMAIL notification to SENT and keep disabled WHATSAPP as SKIPPED without retries', async () => {
    const jobsRes = await databaseService.query<{ id: string; channel: string }>(
      `SELECT id, channel FROM notification_outbox WHERE order_id = $1 ORDER BY channel ASC`,
      [orderCreatedId],
    );
    expect(jobsRes.rows).toHaveLength(2);

    const emailJob = jobsRes.rows.find((j) => j.channel === 'EMAIL')!;
    const whatsappJob = jobsRes.rows.find((j) => j.channel === 'WHATSAPP')!;

    // 1. Process EMAIL job
    const success = await notificationProcessor.processJobById(emailJob.id);
    expect(success).toBe(true);

    // 2. Disabled WHATSAPP job is SKIPPED, so claimNextJob ignores it
    const claimedWhatsapp = await notificationProcessor.claimNextJob(whatsappJob.id);
    expect(claimedWhatsapp).toBeNull();

    const outboxRes = await databaseService.query<{
      channel: string;
      status: string;
      provider_message_id: string;
      sent_at: Date;
    }>(
      `SELECT channel, status, provider_message_id, sent_at FROM notification_outbox WHERE order_id = $1 ORDER BY channel ASC`,
      [orderCreatedId],
    );

    expect(outboxRes.rows).toHaveLength(2);
    const emailRow = outboxRes.rows.find((r) => r.channel === 'EMAIL')!;
    const whatsappRow = outboxRes.rows.find((r) => r.channel === 'WHATSAPP')!;

    expect(emailRow.status).toBe('SENT');
    expect(emailRow.provider_message_id).toBeDefined();
    expect(emailRow.sent_at).toBeDefined();

    expect(whatsappRow.status).toBe('SKIPPED');
  });

  // Test 13: Provider timeout handling
  let failedJobId = '';
  it('13. should categorize network timeouts and mark job FAILED with failureCategory NETWORK_TIMEOUT', async () => {
    // Seed a job that will fail with a timeout
    const insertRes = await databaseService.query<{ id: string }>(
      `INSERT INTO notification_outbox (order_id, channel, recipient, template_key, payload, status)
       VALUES ($1, 'EMAIL', 'timeout@kannimar.test', 'ORDER_CONFIRMATION', '{"orderNumber":"TEST-TIMEOUT"}', 'PENDING')
       RETURNING id`,
      [orderCreatedId],
    );
    failedJobId = insertRes.rows[0].id;

    const emailSpy = jest
      .spyOn(emailService, 'sendOrderEmail')
      .mockRejectedValueOnce(new Error('Connection timeout to SMTP server'));

    await notificationProcessor.processJobById(failedJobId);

    const checkRes = await databaseService.query<{
      status: string;
      attempts: number;
      failure_category: string;
      last_error: string;
    }>(`SELECT status, attempts, failure_category, last_error FROM notification_outbox WHERE id = $1`, [
      failedJobId,
    ]);

    expect(checkRes.rows[0].status).toBe('FAILED');
    expect(checkRes.rows[0].attempts).toBe(1);
    expect(checkRes.rows[0].failure_category).toBe('NETWORK_TIMEOUT');
    expect(checkRes.rows[0].last_error).toContain('Connection timeout');

    emailSpy.mockRestore();
  });

  // Test 14: Retry backoff
  it('14. should apply exponential backoff by scheduling next_attempt_at into the future', async () => {
    const checkRes = await databaseService.query<{
      next_attempt_at: Date;
    }>(`SELECT next_attempt_at FROM notification_outbox WHERE id = $1`, [
      failedJobId,
    ]);

    const nextAttempt = new Date(checkRes.rows[0].next_attempt_at).getTime();
    const now = Date.now();
    // After attempt 1, backoff should be around 2^1 * 10 = 20 seconds into the future
    expect(nextAttempt).toBeGreaterThan(now);
  });

  // Test 15: Maximum retry exhaustion
  it('15. should permanently cap retries once max_attempts is reached (no infinite retries)', async () => {
    // Set attempts to 5 on the failed job and next_attempt_at to past
    await databaseService.query(
      `UPDATE notification_outbox
       SET attempts = 4, max_attempts = 5, status = 'FAILED', next_attempt_at = now() - interval '1 second'
       WHERE id = $1`,
      [failedJobId],
    );

    const emailSpy = jest
      .spyOn(emailService, 'sendOrderEmail')
      .mockRejectedValueOnce(new Error('Persistent provider failure'));

    await notificationProcessor.processJobById(failedJobId);

    const checkRes = await databaseService.query<{
      status: string;
      attempts: number;
      max_attempts: number;
    }>(`SELECT status, attempts, max_attempts FROM notification_outbox WHERE id = $1`, [
      failedJobId,
    ]);

    expect(checkRes.rows[0].status).toBe('FAILED');
    expect(checkRes.rows[0].attempts).toBe(5);

    // Job should no longer be claimed by claimNextJob
    const job = await notificationProcessor.claimNextJob();
    expect(job?.id).not.toBe(failedJobId);

    emailSpy.mockRestore();
  });

  // Test 16: Concurrent worker safety
  it('16. should process multiple pending outbox jobs concurrently without contention or double-processing', async () => {
    // Seed 4 pending jobs
    for (let i = 0; i < 4; i++) {
      await databaseService.query(
        `INSERT INTO notification_outbox (order_id, channel, recipient, template_key, payload, status)
         VALUES ($1, 'WHATSAPP', $2, 'ORDER_CONFIRMATION', '{"orderNumber":"CONC-TEST"}', 'PENDING')`,
        [orderCreatedId, `91987654321${i}`],
      );
    }

    // Launch two parallel batch workers
    const [w1, w2] = await Promise.all([
      notificationProcessor.processPendingJobs(2),
      notificationProcessor.processPendingJobs(2),
    ]);

    const totalProcessed = w1.claimed + w2.claimed;
    expect(totalProcessed).toBe(4);
    expect(w1.succeeded + w2.succeeded).toBe(4);
  });

  // Test 17: Worker crash recovery
  it('17. should recover crashed worker jobs whose lease has expired', async () => {
    // Clear other jobs so crashedId is claimed
    await databaseService.query(
      `UPDATE notification_outbox SET status = 'SENT' WHERE status IN ('PENDING', 'PROCESSING')`,
    );

    // Insert a job in PROCESSING state whose lease expired in the past
    const crashedRes = await databaseService.query<{ id: string }>(
      `INSERT INTO notification_outbox (
         order_id, channel, recipient, template_key, payload, status, lease_expires_at, attempts
       )
       VALUES ($1, 'EMAIL', 'crashed@kannimar.test', 'ORDER_CONFIRMATION', '{"orderNumber":"CRASHED"}', 'PROCESSING', now() - interval '2 minutes', 1)
       RETURNING id`,
      [orderCreatedId],
    );
    const crashedId = crashedRes.rows[0].id;

    // claimNextJob should reclaim it
    const reclaimedJob = await notificationProcessor.claimNextJob();
    expect(reclaimedJob).not.toBeNull();
    expect(reclaimedJob!.id).toBe(crashedId);
    expect(reclaimedJob!.attempts).toBe(2);

    await notificationProcessor.processJob(reclaimedJob!);

    const afterRes = await databaseService.query<{ status: string }>(
      `SELECT status FROM notification_outbox WHERE id = $1`,
      [crashedId],
    );
    expect(afterRes.rows[0].status).toBe('SENT');
  });

  // Test 18: Notification status tracking (Admin API)
  it('18. should filter notifications by channel and status in GET /api/admin/notifications', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/notifications?channel=EMAIL&status=SENT')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body).toHaveProperty('totalRecords');
    expect(res.body).toHaveProperty('notifications');
    expect(Array.isArray(res.body.notifications)).toBe(true);

    for (const n of res.body.notifications) {
      expect(n.channel).toBe('EMAIL');
      expect(n.status).toBe('SENT');
    }
  });

  // Test 19: Manual retry authorization
  it('19. should allow ADMIN to manually retry a failed notification and reject CUSTOMER access', async () => {
    // Customer cannot retry
    await request(app.getHttpServer())
      .post(`/api/admin/notifications/${failedJobId}/retry`)
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(403);

    // Admin can retry
    const res = await request(app.getHttpServer())
      .post(`/api/admin/notifications/${failedJobId}/retry`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.id).toBe(failedJobId);
    expect(res.body.status).toBe('PENDING');

    // Reprocess the retried job
    const outcome = await notificationProcessor.processJobById(failedJobId);
    expect(outcome).toBe(true);
  });

  // Test 20: Audit log creation
  it('20. should record audit log entries for image uploads, image updates, image deletions, and notification retries', async () => {
    const auditRes = await request(app.getHttpServer())
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const actions = auditRes.body.logs.map((l: any) => l.action);
    expect(actions).toContain('PRODUCT_IMAGE_UPLOADED');
    expect(actions).toContain('PRODUCT_IMAGE_UPDATED');
    expect(actions).toContain('PRODUCT_IMAGE_DELETED');
    expect(actions).toContain('NOTIFICATION_RETRY_REQUESTED');
  });

  // Test 21: No credentials exposed in responses or logs
  it('21. should never expose API secrets, SMTP passwords, or WhatsApp tokens in responses', async () => {
    const notifRes = await request(app.getHttpServer())
      .get('/api/admin/notifications')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const str = JSON.stringify(notifRes.body);
    expect(str).not.toContain('WHATSAPP_ACCESS_TOKEN');
    expect(str).not.toContain('SMTP_PASSWORD');
    expect(str).not.toContain('CLOUDINARY_API_SECRET');

    const prodRes = await request(app.getHttpServer())
      .get(`/api/admin/products/${product1Id}/images`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    const prodStr = JSON.stringify(prodRes.body);
    expect(prodStr).not.toContain('api_secret');
    expect(prodStr).not.toContain('CLOUDINARY_API_SECRET');
  });

  // Test 22: Existing Stage 3–6 regression tests
  it('22. should verify public product catalog still returns active products with safe image URLs', async () => {
    const catalogRes = await request(app.getHttpServer())
      .get('/api/products')
      .expect(200);

    expect(Array.isArray(catalogRes.body)).toBe(true);
    expect(catalogRes.body.length).toBeGreaterThanOrEqual(1);

    const p = catalogRes.body.find((item: any) => item.id === product1Id);
    expect(p).toBeDefined();
    expect(p).toHaveProperty('images');
    expect(Array.isArray(p.images)).toBe(true);
    // Public catalog returns only string URLs, never internal Cloudinary public IDs
    for (const img of p.images) {
      expect(typeof img).toBe('string');
      expect(img).toMatch(/^https?:\/\//);
    }
  });

  // Test 23: WhatsApp provider safely disabled by default
  it('23. should verify WhatsApp provider is safely disabled without external API calls', () => {
    expect(whatsAppService.isEnabled).toBe(false);
    expect(whatsAppService.providerName).toBe('none');
  });

  // Test 24: WhatsApp manual click-to-chat URL formatting
  it('24. should generate standard WhatsApp click-to-chat URL with proper phone and message encoding', () => {
    const link = whatsAppService.generateClickToChatLink(
      '9876543210',
      'Hello Customer, your order is ready!',
    );
    expect(link).toBe(
      'https://wa.me/919876543210?text=Hello%20Customer%2C%20your%20order%20is%20ready!',
    );
  });

  // Test 25: Admin WhatsApp Click-to-Chat endpoint
  it('25. should generate click-to-chat link via GET /api/admin/orders/:id/whatsapp-link with isAutomated: false', async () => {
    // 1. Customer cannot access
    await request(app.getHttpServer())
      .get(`/api/admin/orders/${orderCreatedId}/whatsapp-link`)
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(403);

    // 2. Unauthenticated cannot access
    await request(app.getHttpServer())
      .get(`/api/admin/orders/${orderCreatedId}/whatsapp-link`)
      .expect(401);

    // 3. Invalid UUID returns 400
    await request(app.getHttpServer())
      .get('/api/admin/orders/not-a-uuid/whatsapp-link')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(400);

    // 4. Non-existent order returns 404
    const nonexistentOrderId = crypto.randomUUID();
    await request(app.getHttpServer())
      .get(`/api/admin/orders/${nonexistentOrderId}/whatsapp-link`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(404);

    // 5. Admin can access and gets click-to-chat link
    const res = await request(app.getHttpServer())
      .get(`/api/admin/orders/${orderCreatedId}/whatsapp-link`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);

    expect(res.body.orderId).toBe(orderCreatedId);
    expect(res.body.orderNumber).toBeDefined();
    expect(res.body.customerName).toBe('Aadhya S7 Customer');
    expect(res.body.recipientPhone).toMatch(/^91\d{10}$/);
    expect(res.body.clickToChatUrl).toMatch(/^https:\/\/wa\.me\/91\d{10}\?text=/);
    expect(res.body.messageText).toContain(res.body.orderNumber);
    expect(res.body.isAutomated).toBe(false);
    expect(res.body.notice).toContain('manual administrative messaging only');
  });

  // Test 26: WhatsApp outbox processor handles legacy pending WhatsApp job cleanly
  it('26. should safely mark any claimed pending WhatsApp job as SKIPPED without external API calls', async () => {
    // Insert a pending WhatsApp job directly with a unique recipient to satisfy unique constraint
    const insertRes = await databaseService.query<{ id: string }>(
      `INSERT INTO notification_outbox (order_id, channel, recipient, template_key, payload, status)
       VALUES ($1, 'WHATSAPP', '919999888877', 'ORDER_CONFIRMATION', '{"orderNumber":"LEGACY-WHATSAPP"}', 'PENDING')
       RETURNING id`,
      [orderCreatedId],
    );
    const legacyJobId = insertRes.rows[0].id;

    // Process it with the notification processor
    const result = await notificationProcessor.processJobById(legacyJobId);
    expect(result).toBe(true);

    const checkRes = await databaseService.query<{
      status: string;
      failure_category: string;
      provider_message_id: string;
    }>(
      `SELECT status, failure_category, provider_message_id FROM notification_outbox WHERE id = $1`,
      [legacyJobId],
    );

    expect(checkRes.rows[0].status).toBe('SKIPPED');
    expect(checkRes.rows[0].failure_category).toBe('PROVIDER_DISABLED');
    expect(checkRes.rows[0].provider_message_id).toBe('whatsapp_disabled');
  });

  afterAll(async () => {
    process.env.EMAIL_ENABLED = 'false';
    if (app) {
      await app.close();
    }
  });
});

