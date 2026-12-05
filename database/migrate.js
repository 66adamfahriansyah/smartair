import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { buildDatabaseOptions } from '../backend/config/db.js';
import { getEnvConfig } from '../backend/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_FILE = path.join(__dirname, 'tidb_schema.sql');

async function runMigration() {
  const env = getEnvConfig();
  const options = buildDatabaseOptions(env);

  if (!options) {
    console.error('[ERROR] Variabel lingkungan TiDB Cloud belum dikonfigurasi (.env).');
    console.error('Isi DATABASE_URL atau DATABASE_HOST, DATABASE_USER, DATABASE_PASSWORD, DATABASE_NAME terlebih dahulu.');
    process.exit(1);
  }

  const targetDb = options.database;
  const sqlContent = fs.readFileSync(SCHEMA_FILE, 'utf8');

  // Split statements safely ignoring SQL comments
  const cleanedLines = sqlContent
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  const statements = cleanedLines
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

  console.log(`Menghubungkan ke TiDB Cloud (${options.host}:${options.port})...`);

  // Connect without selecting database first in case database needs to be created
  const bootstrapOptions = { ...options };
  delete bootstrapOptions.database;
  delete bootstrapOptions.waitForConnections;
  delete bootstrapOptions.connectionLimit;
  delete bootstrapOptions.queueLimit;

  const conn = await mysql.createConnection(bootstrapOptions);
  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${targetDb.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${targetDb.replace(/`/g, '')}\``);

    for (let i = 0; i < statements.length; i += 1) {
      const stmt = statements[i];
      await conn.query(stmt);
      const head = stmt.split(/\s+/).slice(0, 4).join(' ');
      console.log(`[OK ${i + 1}/${statements.length}] ${head}...`);
    }

    const [tables] = await conn.query('SHOW TABLES');
    console.log('\nTabel aktif di TiDB Cloud:');
    for (const row of tables) {
      console.log(` - ${Object.values(row)[0]}`);
    }
    console.log('\nMigrasi skema TiDB Cloud selesai.');
  } finally {
    await conn.end();
  }
}

runMigration().catch((err) => {
  console.error('[FAILED] Migrasi skema gagal:', err.message);
  process.exit(1);
});
