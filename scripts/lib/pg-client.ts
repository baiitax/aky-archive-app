import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { Client } from 'pg';

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(LIB_DIR, '..', '..');

for (const f of ['.env.local', '.env']) {
  const p = path.join(PROJECT_ROOT, f);
  if (fs.existsSync(p)) loadDotenv({ path: p, override: false, quiet: true });
}

/**
 * Discrete `pg` connection parameters ONLY (never raw URI interpolation — password may contain `@`).
 * SSL with `rejectUnauthorized: false` per Pooler setup. Never logs password.
 */
export function createPgClient(): Client {
  const host = process.env.PGHOST;
  const user = process.env.PGUSER;
  const password = process.env.PGPASSWORD;
  if (!host || !user || !password) {
    throw new Error('Missing PGHOST, PGUSER, or PGPASSWORD in environment / gitignored .env.local.');
  }
  return new Client({
    host,
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'postgres',
    user,
    password,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
    statement_timeout: 180000,
  });
}
