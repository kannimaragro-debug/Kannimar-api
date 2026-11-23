import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/database/database.service';
import { hashPassword } from '../src/auth/utils/password.util';
import * as crypto from 'crypto';

describe('Authentication API (e2e)', () => {
  let app: INestApplication;
  let databaseService: DatabaseService;

  const testSuffix = crypto.randomBytes(4).toString('hex');
  const customerEmail = `customer_${testSuffix}@kannimar.test`;
  const customerMobile = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerPassword = 'ValidStrongPassword123#Secure';

  const adminEmail = `admin_${testSuffix}@kannimar.test`;
  const adminMobile = `99${Math.floor(10000000 + Math.random() * 90000000)}`;
  const adminPassword = 'AdminStrongPassword123#Secure';

  const inactiveEmail = `inactive_${testSuffix}@kannimar.test`;
  const inactiveMobile = `97${Math.floor(10000000 + Math.random() * 90000000)}`;

  let customerAccessToken = '';
  let customerRefreshToken = '';
  let customerUserId = '';

  let adminAccessToken = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.setGlobalPrefix('api', {
      exclude: ['/'],
    });

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    databaseService = app.get(DatabaseService);

    // Seed Admin account for tests
    const adminHash = await hashPassword(adminPassword);
    await databaseService.query<{ id: string }>(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'ADMIN', true)`,
      [
        `ADM-${testSuffix.toUpperCase()}`,
        'Test Admin',
        adminMobile,
        adminEmail,
        adminHash,
      ],
    );

    // Seed Inactive account for tests
    const inactiveHash = await hashPassword(customerPassword);
    await databaseService.query(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', false)`,
      [
        `CUST-INACT-${testSuffix.toUpperCase()}`,
        'Inactive User',
        inactiveMobile,
        inactiveEmail,
        inactiveHash,
      ],
    );
  }, 30000);

  afterAll(async () => {
    try {
      // Clean up test records safely with FK cascade order
      await databaseService.query(
        `DELETE FROM audit_logs WHERE actor_user_id IN (SELECT id FROM users WHERE email LIKE '%@kannimar.test')`,
      );
      await databaseService.query(
        `DELETE FROM users WHERE email LIKE '%@kannimar.test'`,
      );
    } catch {
      // ignore cleanup errors
    }
    await app.close();
  });

  // 1. Customer registration success
  it('1. Customer registration success (POST /api/auth/register)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Aadhya Kannan',
        mobile: customerMobile,
        email: customerEmail,
        password: customerPassword,
      })
      .expect(201);

    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('userCode');
    expect(res.body.userCode).toMatch(/^CUST-[A-F0-9]{8}$/);
    expect(res.body.fullName).toBe('Aadhya Kannan');
    expect(res.body.email).toBe(customerEmail);
    expect(res.body.mobile).toBe(customerMobile);
    expect(res.body.role).toBe('CUSTOMER');
    expect(res.body.isActive).toBe(true);
    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('password_hash');

    customerUserId = res.body.id;
  });

  // 2. Duplicate email rejection
  it('2. Duplicate email rejection (POST /api/auth/register)', async () => {
    const diffMobile = `91${Math.floor(10000000 + Math.random() * 90000000)}`;
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Another Person',
        mobile: diffMobile,
        email: customerEmail, // duplicate email
        password: customerPassword,
      })
      .expect(409);

    expect(res.body.message).toMatch(/email already exists/i);
  });

  // 3. Duplicate mobile rejection
  it('3. Duplicate mobile rejection (POST /api/auth/register)', async () => {
    const diffEmail = `diff_${crypto.randomBytes(3).toString('hex')}@kannimar.test`;
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Another Person',
        mobile: customerMobile, // duplicate mobile
        email: diffEmail,
        password: customerPassword,
      })
      .expect(409);

    expect(res.body.message).toMatch(/mobile number already exists/i);
  });

  // 4. Invalid password rejection (minimum 12 characters)
  it('4. Invalid password rejection (POST /api/auth/register)', async () => {
    const randomMobile = `93${Math.floor(10000000 + Math.random() * 90000000)}`;
    const randomEmail = `shortpass_${crypto.randomBytes(3).toString('hex')}@kannimar.test`;
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        fullName: 'Short Password User',
        mobile: randomMobile,
        email: randomEmail,
        password: 'short', // less than 12 chars
      })
      .expect(400);

    expect(JSON.stringify(res.body)).toMatch(/at least 12 characters/i);
  });

  // 5. Admin login success
  it('5. Admin login success (POST /api/auth/login)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: adminEmail,
        password: adminPassword,
      })
      .expect(200);

    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body).toHaveProperty('user');
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.user.email).toBe(adminEmail);

    adminAccessToken = res.body.accessToken;
  });

  // 6. Customer login success
  it('6. Customer login success (POST /api/auth/login)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: customerEmail,
        password: customerPassword,
      })
      .expect(200);

    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body).toHaveProperty('user');
    expect(res.body.user.role).toBe('CUSTOMER');
    expect(res.body.user.email).toBe(customerEmail);

    customerAccessToken = res.body.accessToken;
    customerRefreshToken = res.body.refreshToken;
  });

  // 7. Invalid credentials rejection
  it('7. Invalid credentials rejection (POST /api/auth/login)', async () => {
    // Wrong password
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: customerEmail,
        password: 'IncorrectPassword123#',
      })
      .expect(401);

    // Non-existent user
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'nobody@kannimar.test',
        password: customerPassword,
      })
      .expect(401);
  });

  // 8. Inactive user login rejection
  it('8. Inactive user login rejection (POST /api/auth/login)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: inactiveEmail,
        password: customerPassword,
      })
      .expect(401);

    expect(res.body.message).toMatch(/deactivated/i);
  });

  // 9. Token refresh
  it('9. Token refresh (POST /api/auth/refresh)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({
        refreshToken: customerRefreshToken,
      })
      .expect(200);

    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body.refreshToken).not.toBe(customerRefreshToken);

    const newRefreshToken = res.body.refreshToken;
    const newAccessToken = res.body.accessToken;

    // Verify reuse of the old rotated refresh token is detected and rejected
    const reuseRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({
        refreshToken: customerRefreshToken, // Old token
      })
      .expect(401);

    expect(reuseRes.body.message).toMatch(/revoked/i);

    // Update variables to newly rotated tokens
    customerRefreshToken = newRefreshToken;
    customerAccessToken = newAccessToken;
  });

  // 10. Logout and refresh revocation
  it('10. Logout and refresh revocation (POST /api/auth/logout)', async () => {
    // Perform logout with valid access token
    const logoutRes = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .expect(200);

    expect(logoutRes.body.success).toBe(true);

    // Subsequent refresh attempt for this session must fail
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({
        refreshToken: customerRefreshToken,
      })
      .expect(401);
  });

  // 11. Unauthorized API access
  it('11. Unauthorized API access (GET /api/auth/me)', async () => {
    // Missing Authorization header
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);

    // Invalid / garbage Bearer token
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.value')
      .expect(401);
  });

  // 12. Role-based access restrictions
  it('12. Role-based access restrictions (admin-only and customer-only)', async () => {
    // Log customer back in to get active session
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: customerEmail,
        password: customerPassword,
      })
      .expect(200);

    const activeCustomerToken = loginRes.body.accessToken;

    // Customer accessing /api/auth/admin-only -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/auth/admin-only')
      .set('Authorization', `Bearer ${activeCustomerToken}`)
      .expect(403);

    // Admin accessing /api/auth/admin-only -> 200 OK
    const adminRes = await request(app.getHttpServer())
      .get('/api/auth/admin-only')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);
    expect(adminRes.body.message).toBe('Welcome Admin');

    // Customer accessing /api/auth/customer-only -> 200 OK
    const custRes = await request(app.getHttpServer())
      .get('/api/auth/customer-only')
      .set('Authorization', `Bearer ${activeCustomerToken}`)
      .expect(200);
    expect(custRes.body.message).toBe('Welcome Customer');

    // Admin accessing /api/auth/customer-only -> 403 Forbidden
    await request(app.getHttpServer())
      .get('/api/auth/customer-only')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(403);
  });

  // 13. Audit log creation
  it('13. Audit log creation verification', async () => {
    const logs = await databaseService.query<{
      action: string;
      entity_type: string;
      entity_id: string;
      new_values: any;
    }>(
      `SELECT action, entity_type, entity_id, new_values
       FROM audit_logs
       WHERE actor_user_id = $1::uuid OR entity_id = $1::text
       ORDER BY created_at ASC`,
      [customerUserId],
    );

    const actions = logs.rows.map((row) => row.action);
    expect(actions).toContain('USER_REGISTERED');
    expect(actions).toContain('LOGIN_SUCCESS');
    expect(actions).toContain('LOGOUT');

    // Ensure no password or token hashes leaked into audit logs
    for (const row of logs.rows) {
      const valuesStr = JSON.stringify(row.new_values || {});
      expect(valuesStr).not.toContain(customerPassword);
      expect(valuesStr).not.toContain('password_hash');
    }
  });

  // 14. Transaction rollback on failure
  it('14. Transaction rollback on failure', async () => {
    const rollbackEmail = `rollback_${crypto.randomBytes(4).toString('hex')}@kannimar.test`;
    const rollbackMobile = `94${Math.floor(10000000 + Math.random() * 90000000)}`;

    let transactionFailed = false;
    try {
      await databaseService.transaction(async (client) => {
        // Step 1: Insert user
        await client.query(
          `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', true)`,
          [
            `CUST-ROLL-${crypto.randomBytes(3).toString('hex')}`,
            'Rollback User',
            rollbackMobile,
            rollbackEmail,
            'hash_dummy',
          ],
        );

        // Step 2: Deliberately throw an error mid-transaction to test rollback
        throw new Error('Simulated mid-transaction failure');
      });
    } catch {
      transactionFailed = true;
    }

    expect(transactionFailed).toBe(true);

    // Verify user was NOT inserted due to rollback
    const checkUser = await databaseService.query(
      `SELECT id FROM users WHERE email = $1`,
      [rollbackEmail],
    );
    expect(checkUser.rows.length).toBe(0);
  });
});
