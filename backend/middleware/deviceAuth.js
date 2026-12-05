import crypto from 'node:crypto';
import { getEnvConfig } from '../config/env.js';

export function createDeviceAuthMiddleware(customApiKey = null) {
  return function deviceAuth(req, res, next) {
    const expectedKey = customApiKey !== null ? customApiKey : getEnvConfig().deviceApiKey;

    if (!expectedKey) {
      return res.status(503).json({
        status: 'error',
        code: 'DEVICE_AUTH_NOT_CONFIGURED',
        message: 'Kunci autentikasi perangkat (DEVICE_API_KEY) belum dikonfigurasi di server.',
      });
    }

    const headerKey = req.get('x-device-key') || '';
    const authHeader = req.get('authorization') || '';
    const bearerKey = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const providedKey = (headerKey || bearerKey).trim();

    if (!providedKey) {
      return res.status(401).json({
        status: 'error',
        code: 'UNAUTHORIZED_DEVICE',
        message: 'Autentikasi perangkat diperlukan (sertakan header X-Device-Key).',
      });
    }

    const expectedBuf = Buffer.from(expectedKey, 'utf8');
    const providedBuf = Buffer.from(providedKey, 'utf8');

    if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      return res.status(403).json({
        status: 'error',
        code: 'INVALID_DEVICE_KEY',
        message: 'Kunci perangkat tidak valid.',
      });
    }

    return next();
  };
}
