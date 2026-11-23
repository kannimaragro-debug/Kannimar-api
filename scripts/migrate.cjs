require('dotenv').config();
const { Pool } = require('pg');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL missing');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try {
    const client = await pool.connect();
    try {
      // Ensure schema_migrations table exists
      await client.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version text PRIMARY KEY,
          applied_at timestamptz NOT NULL DEFAULT now()
        );
      `);

      const appliedRes = await client.query('SELECT version FROM schema_migrations');
      const applied = new Set(appliedRes.rows.map((r) => r.version));

      const migrationsDir = path.join(__dirname, '..', 'migrations');
      const files = fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith('.sql'))
        .sort();

      for (const file of files) {
        const version = path.basename(file, '.sql');
        if (!applied.has(version)) {
          const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
          console.log(`Applying migration ${version}...`);
          await client.query(sql);
          await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING',
            [version],
          );
          console.log(`Applied migration ${version}`);
        } else {
          console.log(`Migration ${version} already applied`);
        }
      }
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
