import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { getEnvConfig } from './env.js';

const GLOBAL_POOL_KEY = '__smartairTidbPool';
let testDbOverride = null;

export function setDbForTesting(customDb) {
  testDbOverride = customDb;
}

export function clearDbForTesting() {
  testDbOverride = null;
}

export function buildDatabaseOptions(env = getEnvConfig()) {
  let sslConfig;
  if (env.databaseSsl) {
    sslConfig = {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    };
    if (env.databaseCaPath && fs.existsSync(env.databaseCaPath)) {
      sslConfig.ca = fs.readFileSync(env.databaseCaPath, 'utf8');
    }
  }

  if (env.databaseUrl) {
    const parsed = new URL(env.databaseUrl);
    const dbName = parsed.pathname.replace(/^\//, '') || env.databaseName;
    const sslParam = parsed.searchParams.get('ssl');
    if (sslParam) {
      try {
        const parsedSsl = JSON.parse(sslParam);
        sslConfig = { minVersion: 'TLSv1.2', rejectUnauthorized: true, ...parsedSsl };
      } catch {
        // Fallback ke sslConfig default
      }
    }

    return {
      host: parsed.hostname,
      port: parsed.port ? Number.parseInt(parsed.port, 10) : 4000,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: dbName,
      ssl: sslConfig,
      waitForConnections: true,
      connectionLimit: env.databasePoolLimit,
      queueLimit: 20,
      connectTimeout: 10000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      timezone: 'Z',
      dateStrings: false,
    };
  }

  if (!env.databaseHost || !env.databaseUser) {
    return null;
  }

  return {
    host: env.databaseHost,
    port: env.databasePort,
    user: env.databaseUser,
    password: env.databasePassword,
    database: env.databaseName,
    ssl: sslConfig,
    waitForConnections: true,
    connectionLimit: env.databasePoolLimit,
    queueLimit: 20,
    connectTimeout: 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    timezone: 'Z',
    dateStrings: false,
  };
}

export function isDatabaseConfigured(env = getEnvConfig()) {
  if (testDbOverride) return true;
  return Boolean(buildDatabaseOptions(env));
}

export function getDbPool() {
  if (testDbOverride) return testDbOverride;

  if (!globalThis[GLOBAL_POOL_KEY]) {
    const options = buildDatabaseOptions();
    if (!options) {
      const err = new Error('Konfigurasi database TiDB Cloud belum diatur pada environment variables.');
      err.code = 'DB_NOT_CONFIGURED';
      err.statusCode = 503;
      throw err;
    }
    globalThis[GLOBAL_POOL_KEY] = mysql.createPool(options);
  }

  return globalThis[GLOBAL_POOL_KEY];
}

export async function query(sql, params = []) {
  const pool = getDbPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      message: 'Variabel koneksi database TiDB Cloud belum dikonfigurasi.',
    };
  }

  try {
    const start = Date.now();
    const rows = await query('SELECT 1 AS ok, VERSION() AS version');
    const latencyMs = Date.now() - start;
    return {
      configured: true,
      connected: true,
      latencyMs,
      serverVersion: rows?.[0]?.version || null,
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      message: 'Koneksi database gagal.',
      errorCode: error.code || 'DB_ERROR',
    };
  }
}

export async function closeDbPool() {
  if (globalThis[GLOBAL_POOL_KEY]) {
    await globalThis[GLOBAL_POOL_KEY].end();
    globalThis[GLOBAL_POOL_KEY] = null;
  }
}
