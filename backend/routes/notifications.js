import { Router } from 'express';
import { getDbPool } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { validateDeviceId } from '../middleware/validate.js';
import { toIsoUtc } from '../services/airQuality.js';
import { syncOfflineDeviceNotifications } from '../services/notificationRules.js';
import { getSystemSettings } from '../services/telemetryService.js';

const ALLOWED_ALERT_TYPES = ['warning', 'critical', 'device_offline', 'device_online', 'recovery'];

export function createNotificationsRouter({ getDb = getDbPool } = {}) {
  const router = Router();
  const writeLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 60, keyPrefix: 'notif_write' });

  // GET /api/notifications
  router.get('/', async (req, res, next) => {
    try {
      const db = getDb();
      const settings = await getSystemSettings(db);
      await syncOfflineDeviceNotifications(db, settings).catch(() => {});

      const type = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';
      const readFilter = typeof req.query.is_read === 'string' ? req.query.is_read.trim() : 'all';
      const deviceIdRaw = typeof req.query.device_id === 'string' ? req.query.device_id.trim() : 'all';
      const page = req.query.page !== undefined ? Number.parseInt(req.query.page, 10) : 1;
      const perPageRaw = req.query.per_page !== undefined ? Number.parseInt(req.query.per_page, 10) : 20;
      const perPage = Number.isFinite(perPageRaw) ? Math.min(100, Math.max(5, perPageRaw)) : 20;

      if (type !== 'all' && !ALLOWED_ALERT_TYPES.includes(type)) {
        throw new AppError(400, 'INVALID_TYPE', 'Filter jenis notifikasi tidak valid.');
      }
      if (!Number.isFinite(page) || page < 1) {
        throw new AppError(400, 'INVALID_PAGE', 'Nomor halaman tidak valid.');
      }

      const deviceId = deviceIdRaw === 'all' ? 'all' : validateDeviceId(deviceIdRaw);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Filter device_id tidak valid.');
      }

      const conditions = [];
      const params = [];

      if (type !== 'all') {
        conditions.push('n.alert_type = ?');
        params.push(type);
      }
      if (readFilter === '0' || readFilter === 'false' || readFilter === 'unread') {
        conditions.push('n.is_read = 0');
      } else if (readFilter === '1' || readFilter === 'true' || readFilter === 'read') {
        conditions.push('n.is_read = 1');
      }
      if (deviceId !== 'all') {
        conditions.push('n.device_id = ?');
        params.push(deviceId);
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const offset = (page - 1) * perPage;

      const [countRows] = await db.execute(`SELECT COUNT(*) AS total FROM notifications n ${whereSql}`, params);
      const total = Number(countRows[0]?.total || 0);

      const [unreadRows] = await db.execute('SELECT COUNT(*) AS unread_count FROM notifications WHERE is_read = 0');
      const unreadCount = Number(unreadRows[0]?.unread_count || 0);

      const [rows] = await db.execute(
        `SELECT n.id, n.device_id, n.reading_id, n.parameter, n.alert_type,
                n.title, n.message, n.reading_value, n.unit, n.threshold_value,
                n.is_read, n.created_at, n.read_at
         FROM notifications n
         ${whereSql}
         ORDER BY n.created_at DESC, n.id DESC
         LIMIT ${perPage} OFFSET ${offset}`,
        params
      );

      return res.json({
        status: 'success',
        rows: rows.map((r) => ({
          id: Number(r.id),
          device_id: r.device_id,
          reading_id: r.reading_id !== null ? Number(r.reading_id) : null,
          parameter: r.parameter,
          alert_type: r.alert_type,
          title: r.title,
          message: r.message,
          reading_value: r.reading_value !== null ? Number(r.reading_value) : null,
          unit: r.unit,
          threshold_value: r.threshold_value !== null ? Number(r.threshold_value) : null,
          is_read: Boolean(r.is_read),
          created_at: toIsoUtc(r.created_at),
          read_at: toIsoUtc(r.read_at),
        })),
        total,
        unread_count: unreadCount,
        page,
        per_page: perPage,
      });
    } catch (error) {
      return next(error);
    }
  });

  // PATCH /api/notifications/:id/read
  router.patch('/:id/read', writeLimiter, async (req, res, next) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      if (!Number.isFinite(id) || id < 1) {
        throw new AppError(400, 'INVALID_ID', 'ID notifikasi tidak valid.');
      }

      const db = getDb();
      const [result] = await db.execute(
        'UPDATE notifications SET is_read = 1, read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE id = ?',
        [id]
      );
      if (result.affectedRows === 0) {
        throw new AppError(404, 'NOT_FOUND', 'Notifikasi tidak ditemukan.');
      }

      return res.json({ status: 'success', message: 'Notifikasi ditandai sudah dibaca.' });
    } catch (error) {
      return next(error);
    }
  });

  // POST /api/notifications/read-all
  router.post('/read-all', writeLimiter, async (req, res, next) => {
    try {
      const deviceIdRaw = req.body?.device_id;
      const db = getDb();
      if (deviceIdRaw && deviceIdRaw !== 'all') {
        const deviceId = validateDeviceId(deviceIdRaw);
        if (!deviceId) {
          throw new AppError(400, 'INVALID_DEVICE_ID', 'Format device_id tidak valid.');
        }
        await db.execute(
          'UPDATE notifications SET is_read = 1, read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE is_read = 0 AND device_id = ?',
          [deviceId]
        );
      } else {
        await db.execute(
          'UPDATE notifications SET is_read = 1, read_at = COALESCE(read_at, UTC_TIMESTAMP()) WHERE is_read = 0'
        );
      }

      return res.json({ status: 'success', message: 'Seluruh notifikasi ditandai sudah dibaca.' });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
