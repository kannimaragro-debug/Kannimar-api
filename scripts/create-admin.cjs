#!/usr/bin/env node
require('dotenv').config();
const { Pool } = require('pg');
const argon2 = require('argon2');
const crypto = require('crypto');
const readline = require('readline');

function parseArgs() {
  const args = process.argv.slice(2);
  const result = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].substring(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        result[key] = next;
        i++;
      } else {
        result[key] = true;
      }
    }
  }
  return result;
}

function ask(questionText) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(questionText, (ans) => {
      rl.close();
      resolve(ans.trim());
    });
  });
}

function readPassword(promptText) {
  return new Promise((resolve) => {
    process.stdout.write(promptText);
    let password = '';
    const stdin = process.stdin;

    if (stdin.isTTY && typeof stdin.setRawMode === 'function') {
      const oldRaw = stdin.isRaw;
      stdin.setRawMode(true);
      stdin.resume();
      stdin.setEncoding('utf8');

      const onData = (ch) => {
        if (ch === '\n' || ch === '\r' || ch === '\u0004') {
          stdin.setRawMode(oldRaw);
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          resolve(password.trim());
        } else if (ch === '\u0003') {
          stdin.setRawMode(oldRaw);
          process.exit(1);
        } else if (ch === '\b' || ch === '\x7f') {
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
        } else {
          password += ch;
          process.stdout.write('*');
        }
      };

      stdin.on('data', onData);
    } else {
      // Non-interactive fallback
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question('', (ans) => {
        rl.close();
        resolve(ans.trim());
      });
    }
  });
}

async function main() {
  const cliArgs = parseArgs();

  // 1. Verify bootstrap authorization condition
  const envBootstrapKey = process.env.ADMIN_BOOTSTRAP_KEY;
  if (envBootstrapKey) {
    const providedKey = cliArgs.key || process.env.BOOTSTRAP_KEY_OVERRIDE;
    if (providedKey && providedKey !== envBootstrapKey) {
      console.error('Error: Provided bootstrap key is invalid.');
      process.exit(1);
    }
  }

  // 2. Collect admin credentials safely
  const fullName =
    cliArgs.name ||
    process.env.ADMIN_NAME ||
    (await ask('Enter Admin Full Name: '));

  if (!fullName || fullName.length < 2) {
    console.error('Error: Admin name must be at least 2 characters.');
    process.exit(1);
  }

  const email = (
    cliArgs.email ||
    process.env.ADMIN_EMAIL ||
    (await ask('Enter Admin Email: '))
  ).toLowerCase();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    console.error('Error: Invalid email format.');
    process.exit(1);
  }

  const mobile =
    cliArgs.mobile ||
    process.env.ADMIN_MOBILE ||
    (await ask('Enter Admin Mobile Number: '));

  const mobileRegex = /^\+?[0-9]{10,15}$/;
  if (!mobileRegex.test(mobile)) {
    console.error('Error: Mobile number must be 10-15 digits.');
    process.exit(1);
  }

  let password = cliArgs.password || process.env.ADMIN_PASSWORD;
  if (!password) {
    password = await readPassword('Enter Admin Password (min 12 chars): ');
  }

  if (!password || password.length < 12) {
    console.error('Error: Password must be at least 12 characters long.');
    process.exit(1);
  }

  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL environment variable is missing.');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 10000,
  });

  const client = await pool.connect();
  try {
    // 3. Prevent duplicate admin creation
    const existingCheck = await client.query(
      `SELECT id, email, mobile, role FROM users WHERE lower(email) = lower($1) OR mobile = $2 LIMIT 1`,
      [email, mobile],
    );

    if (existingCheck.rows.length > 0) {
      const existing = existingCheck.rows[0];
      if (existing.email.toLowerCase() === email) {
        console.error(`Error: User with email '${email}' already exists.`);
      } else {
        console.error(`Error: User with mobile '${mobile}' already exists.`);
      }
      process.exit(1);
    }

    // 4. Hash password with Argon2id
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    const adminUserCode = `ADM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    // 5. Execute atomic transaction
    await client.query('BEGIN');

    const insertResult = await client.query(
      `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, 'ADMIN', true)
       RETURNING id, user_code, full_name, mobile, email, role, created_at`,
      [adminUserCode, fullName, mobile, email, passwordHash],
    );

    const createdAdmin = insertResult.rows[0];

    // Audit log
    await client.query(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values)
       VALUES ($1, 'ADMIN_BOOTSTRAP', 'USER', $2, $3)`,
      [
        createdAdmin.id,
        createdAdmin.id,
        JSON.stringify({
          userCode: createdAdmin.user_code,
          fullName: createdAdmin.full_name,
          email: createdAdmin.email,
          mobile: createdAdmin.mobile,
          role: createdAdmin.role,
        }),
      ],
    );

    await client.query('COMMIT');

    console.log('\n--- Admin Account Bootstrapped Successfully ---');
    console.log(`User ID   : ${createdAdmin.id}`);
    console.log(`User Code : ${createdAdmin.user_code}`);
    console.log(`Full Name : ${createdAdmin.full_name}`);
    console.log(`Email     : ${createdAdmin.email}`);
    console.log(`Mobile    : ${createdAdmin.mobile}`);
    console.log(`Role      : ${createdAdmin.role}`);
    console.log('------------------------------------------------\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Failed to bootstrap admin:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});

