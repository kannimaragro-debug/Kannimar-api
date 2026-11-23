/**
 * KANNIMAR E-Commerce V2 - Idempotent Admin Bootstrap & Repair Utility
 * 
 * Safely provisions or repairs the primary local administrator account in Neon PostgreSQL.
 * Uses argon2id hashing matching NestJS backend password.util.ts.
 * Never logs or prints plaintext credentials or database hashes.
 */

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const require = createRequire(import.meta.url);
const { Pool } = require('pg');
const argon2 = require('argon2');
const dotenv = require('dotenv');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');

dotenv.config({ path: envPath });

if (!process.env.DATABASE_URL) {
  console.error('Error: DATABASE_URL is not set in environment or .env file');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const ARGON2_CONFIG = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
};

async function hashPassword(plainText) {
  return argon2.hash(plainText, ARGON2_CONFIG);
}

async function verifyPassword(hash, plainText) {
  try {
    return await argon2.verify(hash, plainText);
  } catch {
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const forceReset =
    args.includes('--reset') ||
    args.includes('--force') ||
    process.env.ADMIN_FORCE_REPAIR === 'true';

  // Read admin email from env or default
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@kannimar.local').trim().toLowerCase();
  
  // Read target password from env or arg or fallback to documented default
  let customPassword = process.env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_PASSWORD;
  for (const arg of args) {
    if (arg.startsWith('--password=')) {
      customPassword = arg.split('=')[1];
    }
  }

  const targetPassword = customPassword || 'AdminPassword@1234';

  const client = await pool.connect();
  try {
    console.log(`[Admin Seed] Checking administrator account: ${adminEmail}...`);

    const userRes = await client.query(
      `SELECT id, user_code, full_name, email, role, is_active, password_hash 
       FROM users 
       WHERE lower(email) = lower($1) 
       LIMIT 1`,
      [adminEmail],
    );

    if (userRes.rows.length === 0) {
      console.log(`[Admin Seed] Account does not exist. Creating new ADMIN user...`);
      const passwordHash = await hashPassword(targetPassword);

      const insertRes = await client.query(
        `INSERT INTO users (
          user_code, full_name, email, mobile, password_hash, role, is_active
        ) VALUES (
          'ADM-LOCAL1', 'KANNIMAR Super Admin', $1, '9998887770', $2, 'ADMIN', true
        ) RETURNING id, user_code, full_name, email, role, is_active`,
        [adminEmail, passwordHash],
      );

      console.log(`[Admin Seed] Successfully created admin user: ${insertRes.rows[0].email} (Role: ${insertRes.rows[0].role})`);
    } else {
      const existing = userRes.rows[0];
      console.log(`[Admin Seed] Found existing account (Role: ${existing.role}, Active: ${existing.is_active}).`);

      const isValid = await verifyPassword(existing.password_hash, targetPassword);

      if (isValid && existing.is_active && existing.role === 'ADMIN') {
        console.log(`[Admin Seed] Credentials verified. Password hash is intact and active.`);
      } else {
        console.log(`[Admin Seed] Password hash or role needs synchronization.`);

        if (forceReset || !isValid) {
          const newHash = await hashPassword(targetPassword);
          await client.query(
            `UPDATE users 
             SET password_hash = $1, role = 'ADMIN', is_active = true, updated_at = NOW() 
             WHERE id = $2`,
            [newHash, existing.id],
          );
          console.log(`[Admin Seed] Successfully repaired and synchronized admin credentials for: ${existing.email}`);
        } else {
          console.log(`[Admin Seed] Existing password differs. Pass --reset or set ADMIN_FORCE_REPAIR=true to synchronize.`);
        }
      }
    }
  } catch (err) {
    console.error(`[Admin Seed] Failed to provision/repair admin user:`, err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();

