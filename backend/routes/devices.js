import { Router } from 'express';
import { getDbPool } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { isPlainObject, validateCoordinates, validateDeviceId } from '../middleware/validate.js';
import { evaluateDeviceOnlineStatus, toIsoUtc } from '../services/airQuality.js';
import { syncOfflineDeviceNotifications } from '../services/notificationRules.js';
import { getSystemSettings, serializeDevice, serializeReading } from '../services/telemetryService.js';

const ALLOWED_CALIBRATION_STATUS = ['uncalibrated', 'field_adjusted', 'lab_calibrated'];

export function createDevicesRouter({ getDb = getDbPool } = {}) {
  const router = Router();
  const writeLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30, keyPrefix: 'devices_write' });

  // GET /api/devices
  router.get('/', async (_req, res, next) => {
    try {
      const db = getDb();
      const settings = await getSystemSettings(db);
      await syncOfflineDeviceNotifications(db, settings).catch(() => {});

      const [deviceRows] = await db.execute(
        `SELECT device_id, name, location_name, latitude, longitude, is_allowed,
                calibration_status, pm25_calibration_note, mq135_calibration_note,
                firmware_version, last_seen_at, last_rssi
         FROM devices
         ORDER BY device_id ASC`
      );

      // Ambil reading terbaru untuk setiap device
      const [latestRows] = await db.execute(
        `SELECT sr.*
         FROM sensor_readings sr
         INNER JOIN (
           SELECT device_id, MAX(id) AS max_id
           FROM sensor_readings
           GROUP BY device_id
         ) latest ON sr.id = latest.max_id`
      );
      const latestMap = new Map(latestRows.map((r) => [r.device_id, r]));

      const devices = deviceRows.map((d) =>
        serializeDevice(d, latestMap.get(d.device_id) || null, settings.device_offline_seconds, evaluateDeviceOnlineStatus)
      );

      return res.json({
        status: 'success',
        devices,
        offline_threshold_seconds: settings.device_offline_seconds,
      });
    } catch (error) {
      return next(error);
    }
  });

  // POST /api/devices — Daftarkan perangkat baru pada daftar perangkat diizinkan
  router.post('/', writeLimiter, async (req, res, next) => {
    try {
      const body = req.body;
      if (!isPlainObject(body)) {
        throw new AppError(400, 'INVALID_PAYLOAD', 'Body harus berupa objek JSON.');
      }

      const deviceId = validateDeviceId(body.device_id);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'ID perangkat harus 1-32 karakter (huruf, angka, -, _).');
      }

      const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 100) : `SmartAir ${deviceId}`;
      const locationName = typeof body.location_name === 'string' && body.location_name.trim()
        ? body.location_name.trim().slice(0, 150)
        : 'Belum Dikonfigurasi';
      const coords = validateCoordinates(body.latitude, body.longitude);
      if (!coords.valid) {
        throw new AppError(400, 'INVALID_COORDINATES', 'Koordinat lintang (-90..90) atau bujur (-180..180) tidak valid.');
      }

      const calStatus = ALLOWED_CALIBRATION_STATUS.includes(body.calibration_status)
        ? body.calibration_status
        : 'uncalibrated';

      const db = getDb();
      const [existing] = await db.execute('SELECT device_id FROM devices WHERE device_id = ? LIMIT 1', [deviceId]);
      if (existing.length > 0) {
        throw new AppError(409, 'DEVICE_EXISTS', `Perangkat "${deviceId}" sudah terdaftar.`);
      }

      await db.execute(
        `INSERT INTO devices (device_id, name, location_name, latitude, longitude, is_allowed, calibration_status)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [deviceId, name, locationName, coords.latitude, coords.longitude, calStatus]
      );

      return res.status(201).json({
        status: 'success',
        message: `Perangkat ${deviceId} berhasil didaftarkan.`,
        device_id: deviceId,
      });
    } catch (error) {
      return next(error);
    }
  });

  // GET /api/devices/:id
  router.get('/:id', async (req, res, next) => {
    try {
      const deviceId = validateDeviceId(req.params.id);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Format device_id tidak valid.');
      }

      const db = getDb();
      const settings = await getSystemSettings(db);

      const [deviceRows] = await db.execute(
        `SELECT device_id, name, location_name, latitude, longitude, is_allowed,
                calibration_status, pm25_calibration_note, mq135_calibration_note,
                firmware_version, last_seen_at, last_rssi
         FROM devices WHERE device_id = ? LIMIT 1`,
        [deviceId]
      );

      if (deviceRows.length === 0) {
        throw new AppError(404, 'DEVICE_NOT_FOUND', `Perangkat "${deviceId}" tidak ditemukan.`);
      }

      const [recentRows] = await db.execute(
        `SELECT id, device_id, pm25, gas_ppm, mq_indeks, mq_adc, mq_warmup,
                suhu, kelembapan, skor_polusi, status_udara, data_quality, source_channel, rssi, measured_at
         FROM sensor_readings WHERE device_id = ? ORDER BY measured_at DESC, id DESC LIMIT 20`,
        [deviceId]
      );

      const [calibrationRows] = await db.execute(
        `SELECT sensor_type, calibration_status, slope, intercept, reference_method, calibrated_at, notes, updated_at
         FROM sensor_calibration_metadata WHERE device_id = ? ORDER BY sensor_type ASC`,
        [deviceId]
      );

      const latestRaw = recentRows[0] || null;
      return res.json({
        status: 'success',
        device: serializeDevice(deviceRows[0], latestRaw, settings.device_offline_seconds, evaluateDeviceOnlineStatus),
        recent_readings: recentRows.map(serializeReading),
        calibration_metadata: calibrationRows.map((c) => ({
          ...c,
          slope: c.slope !== null ? Number(c.slope) : null,
          intercept: c.intercept !== null ? Number(c.intercept) : null,
          calibrated_at: c.calibrated_at ? String(c.calibrated_at).slice(0, 10) : null,
          updated_at: toIsoUtc(c.updated_at),
        })),
      });
    } catch (error) {
      return next(error);
    }
  });

  // PUT /api/devices/:id — Perbarui metadata, koordinat, izin perangkat, atau status kalibrasi
  router.put('/:id', writeLimiter, async (req, res, next) => {
    try {
      const deviceId = validateDeviceId(req.params.id);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Format device_id tidak valid.');
      }

      const body = req.body;
      if (!isPlainObject(body)) {
        throw new AppError(400, 'INVALID_PAYLOAD', 'Body harus berupa objek JSON.');
      }

      const db = getDb();
      const [existingRows] = await db.execute('SELECT * FROM devices WHERE device_id = ? LIMIT 1', [deviceId]);
      if (existingRows.length === 0) {
        throw new AppError(404, 'DEVICE_NOT_FOUND', `Perangkat "${deviceId}" tidak ditemukan.`);
      }
      const cur = existingRows[0];

      const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 100) : cur.name;
      const locationName = typeof body.location_name === 'string'
        ? (body.location_name.trim().slice(0, 150) || 'Belum Dikonfigurasi')
        : cur.location_name;

      let latitude = cur.latitude;
      let longitude = cur.longitude;
      if (Object.prototype.hasOwnProperty.call(body, 'latitude') || Object.prototype.hasOwnProperty.call(body, 'longitude')) {
        const coords = validateCoordinates(body.latitude, body.longitude);
        if (!coords.valid) {
          throw new AppError(400, 'INVALID_COORDINATES', 'Koordinat lintang (-90..90) atau bujur (-180..180) tidak valid.');
        }
        latitude = coords.latitude;
        longitude = coords.longitude;
      }

      const isAllowed = typeof body.is_allowed === 'boolean' ? (body.is_allowed ? 1 : 0) : cur.is_allowed;
      const calStatus = body.calibration_status !== undefined
        ? (ALLOWED_CALIBRATION_STATUS.includes(body.calibration_status) ? body.calibration_status : null)
        : cur.calibration_status;
      if (!calStatus) {
        throw new AppError(400, 'INVALID_CALIBRATION_STATUS', 'Status kalibrasi tidak valid.');
      }

      const pm25Note = typeof body.pm25_calibration_note === 'string'
        ? body.pm25_calibration_note.trim().slice(0, 255)
        : cur.pm25_calibration_note;
      const mqNote = typeof body.mq135_calibration_note === 'string'
        ? body.mq135_calibration_note.trim().slice(0, 255)
        : cur.mq135_calibration_note;

      await db.execute(
        `UPDATE devices
         SET name = ?, location_name = ?, latitude = ?, longitude = ?,
             is_allowed = ?, calibration_status = ?,
             pm25_calibration_note = ?, mq135_calibration_note = ?
         WHERE device_id = ?`,
        [name, locationName, latitude, longitude, isAllowed, calStatus, pm25Note, mqNote, deviceId]
      );

      return res.json({
        status: 'success',
        message: `Konfigurasi perangkat ${deviceId} berhasil diperbarui.`,
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
