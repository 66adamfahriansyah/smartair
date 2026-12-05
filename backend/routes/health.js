import { Router } from 'express';
import { checkDatabaseHealth } from '../config/db.js';
import { getEnvConfig } from '../config/env.js';

export function createHealthRouter({ checkDb = checkDatabaseHealth } = {}) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const env = getEnvConfig();
      const db = await checkDb();
      const statusCode = db.connected ? 200 : 503;

      return res.status(statusCode).json({
        status: db.connected ? 'ok' : 'degraded',
        service: 'smartair-node-api',
        version: env.appVersion,
        environment: env.nodeEnv === 'production' ? 'production' : 'development',
        timestamp: new Date().toISOString(),
        database: {
          configured: db.configured,
          connected: db.connected,
          latency_ms: db.latencyMs ?? null,
          message: db.connected ? 'Terhubung ke TiDB Cloud' : (db.message || 'Database tidak terhubung'),
        },
        auth: {
          device_api_key_configured: Boolean(env.deviceApiKey),
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
