import { Router } from 'express';
import { getDbPool } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { createDeviceAuthMiddleware } from '../middleware/deviceAuth.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import {
  isPlainObject,
  isValidDateYmd,
  parseNumericField,
  validateDeviceId,
} from '../middleware/validate.js';
import {
  assessDataQuality,
  buildIndexMetadata,
  classifyPm25Breakpoint,
  computeInternalPm25Score,
  evaluateDeviceOnlineStatus,
  toIsoUtc,
} from '../services/airQuality.js';
import {
  evaluateReadingNotifications,
  syncOfflineDeviceNotifications,
} from '../services/notificationRules.js';
import {
  escapeCsvCell,
  getSystemSettings,
  serializeDevice,
  serializeReading,
} from '../services/telemetryService.js';

const RANGE_TO_HOURS = {
  '1h': 1,
  '6h': 6,
  '24h': 24,
  '7d': 24 * 7,
  '30d': 24 * 30,
};

function buildHistoryWhereClause({ start, end, range, deviceId, search }) {
  const conditions = [];
  const params = [];

  if (range && RANGE_TO_HOURS[range]) {
    conditions.push('sr.measured_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? HOUR)');
    params.push(RANGE_TO_HOURS[range]);
  } else if (start && end) {
    conditions.push('sr.measured_at >= ? AND sr.measured_at < DATE_ADD(?, INTERVAL 1 DAY)');
    params.push(`${start} 00:00:00`, `${end} 00:00:00`);
  }

  if (deviceId && deviceId !== 'all') {
    conditions.push('sr.device_id = ?');
    params.push(deviceId);
  }

  if (search) {
    conditions.push('(sr.device_id LIKE ? OR sr.status_udara LIKE ? OR sr.data_quality LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, params };
}

export function createReadingsRouter({ getDb = getDbPool, deviceApiKey = null } = {}) {
  const router = Router();
  const deviceAuth = createDeviceAuthMiddleware(deviceApiKey);
  const ingestLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 120, keyPrefix: 'ingest' });
  const exportLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 20, keyPrefix: 'export' });

  // POST /api/readings — Menerima data sensor ESP32 / MQTT Bridge Worker
  router.post('/', ingestLimiter, deviceAuth, async (req, res, next) => {
    try {
      const body = req.body;
      if (!isPlainObject(body)) {
        throw new AppError(400, 'INVALID_PAYLOAD', 'Payload harus berupa objek JSON.');
      }

      const rawDeviceId = body.device_id === undefined || body.device_id === null || body.device_id === ''
        ? 'node001'
        : body.device_id;
      const deviceId = validateDeviceId(rawDeviceId);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Format device_id tidak valid (gunakan 1-32 karakter alfanumerik, - atau _).');
      }

      const pm25Res = parseNumericField(body, 'pm25', 0, 10000, { nullable: false });
      const suhuRes = parseNumericField(body, 'suhu', -50, 100, { nullable: true });
      const humRes = parseNumericField(body, 'kelembapan', 0, 100, { nullable: true });
      const mqIdxRes = parseNumericField(body, 'mq_indeks', 0, 100, { nullable: true, integer: true });
      const mqAdcRes = parseNumericField(body, 'mq_adc', 0, 4095, { nullable: true, integer: true });
      const gasPpmRes = parseNumericField(body, 'gas_ppm', 0, 100000, { nullable: true });
      const rawVoltRes = parseNumericField(body, 'pm25_raw_voltage', 0, 6, { nullable: true });
      const rssiRes = parseNumericField(body, 'rssi', -127, 0, { nullable: true, integer: true });

      if (
        !pm25Res.valid || !suhuRes.valid || !humRes.valid ||
        !mqIdxRes.valid || !mqAdcRes.valid || !gasPpmRes.valid ||
        !rawVoltRes.valid || !rssiRes.valid
      ) {
        throw new AppError(400, 'OUT_OF_RANGE', 'Nilai pembacaan sensor tidak valid atau berada di luar rentang.');
      }

      let clientMsgId = null;
      if (body.client_msg_id !== undefined && body.client_msg_id !== null && body.client_msg_id !== '') {
        if (typeof body.client_msg_id !== 'string' || !/^[A-Za-z0-9_.:-]{1,64}$/.test(body.client_msg_id.trim())) {
          throw new AppError(400, 'INVALID_MSG_ID', 'Format client_msg_id tidak valid.');
        }
        clientMsgId = body.client_msg_id.trim();
      }

      const sourceChannel = body.source_channel === 'mqtt_bridge' ? 'mqtt_bridge' : 'http';
      const firmwareVersion = typeof body.firmware_version === 'string' && body.firmware_version.trim().length <= 32
        ? body.firmware_version.trim()
        : null;

      let measuredAtSqlValue = null;
      if (body.measured_at) {
        const dt = new Date(body.measured_at);
        if (Number.isNaN(dt.getTime())) {
          throw new AppError(400, 'INVALID_TIMESTAMP', 'Format measured_at tidak valid.');
        }
        if (dt.getTime() > Date.now() + 5 * 60 * 1000) {
          throw new AppError(400, 'FUTURE_TIMESTAMP', 'Timestamp pengukuran tidak boleh jauh di masa depan.');
        }
        measuredAtSqlValue = dt.toISOString().slice(0, 19).replace('T', ' ');
      }

      const db = getDb();
      const settings = await getSystemSettings(db);

      // Cek status perangkat
      const [devRows] = await db.execute(
        'SELECT device_id, name, is_allowed, calibration_status, last_seen_at FROM devices WHERE device_id = ? LIMIT 1',
        [deviceId]
      );
      let device = devRows[0] || null;

      if (!device) {
        if (!settings.allow_unregistered_devices) {
          throw new AppError(403, 'DEVICE_NOT_REGISTERED', `Perangkat "${deviceId}" belum terdaftar di daftar perangkat yang diizinkan.`);
        }
        await db.execute(
          `INSERT INTO devices (device_id, name, location_name, is_allowed, calibration_status)
           VALUES (?, ?, 'Belum Dikonfigurasi', 1, 'uncalibrated')`,
          [deviceId, `SmartAir ${deviceId}`]
        );
        device = {
          device_id: deviceId,
          name: `SmartAir ${deviceId}`,
          is_allowed: 1,
          calibration_status: 'uncalibrated',
          last_seen_at: null,
        };
      } else if (!device.is_allowed) {
        throw new AppError(403, 'DEVICE_DISABLED', `Perangkat "${deviceId}" sedang dinonaktifkan pada pengaturan sistem.`);
      }

      // Deduplikasi request berdasarkan client_msg_id
      if (clientMsgId) {
        const [dupRows] = await db.execute(
          'SELECT id FROM sensor_readings WHERE device_id = ? AND client_msg_id = ? LIMIT 1',
          [deviceId, clientMsgId]
        );
        if (dupRows.length > 0) {
          return res.status(200).json({
            status: 'duplicate_ignored',
            reading_id: Number(dupRows[0].id),
            message: 'Data dengan client_msg_id ini sudah tercatat sebelumnya.',
          });
        }
      }

      const mqWarmup = typeof body.mq_warmup === 'boolean'
        ? body.mq_warmup
        : (mqAdcRes.value !== null && mqIdxRes.value === null && gasPpmRes.value === null);

      const score = computeInternalPm25Score(pm25Res.value, settings.pm25_index_cap);
      const isCalibrated = device.calibration_status === 'lab_calibrated' || device.calibration_status === 'field_adjusted';
      const bp = classifyPm25Breakpoint(pm25Res.value);
      const statusUdara = isCalibrated ? bp.code : 'PERLU_KALIBRASI';
      const dataQuality = assessDataQuality({
        pm25: pm25Res.value,
        suhu: suhuRes.value,
        kelembapan: humRes.value,
        mqAdc: mqAdcRes.value,
        calibrationStatus: device.calibration_status,
      });

      const wasOffline = device.last_seen_at
        ? evaluateDeviceOnlineStatus(device.last_seen_at, settings.device_offline_seconds).status === 'offline'
        : false;

      const insertSql = measuredAtSqlValue
        ? `INSERT INTO sensor_readings
           (device_id, client_msg_id, pm25, pm25_raw_voltage, gas_ppm, mq_indeks, mq_adc, mq_warmup,
            suhu, kelembapan, skor_polusi, status_udara, data_quality, source_channel, rssi, measured_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        : `INSERT INTO sensor_readings
           (device_id, client_msg_id, pm25, pm25_raw_voltage, gas_ppm, mq_indeks, mq_adc, mq_warmup,
            suhu, kelembapan, skor_polusi, status_udara, data_quality, source_channel, rssi, measured_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`;

      const insertParams = [
        deviceId,
        clientMsgId,
        pm25Res.value,
        rawVoltRes.value,
        gasPpmRes.value,
        mqIdxRes.value,
        mqAdcRes.value,
        mqWarmup ? 1 : 0,
        suhuRes.value,
        humRes.value,
        score,
        statusUdara,
        dataQuality,
        sourceChannel,
        rssiRes.value,
      ];
      if (measuredAtSqlValue) insertParams.push(measuredAtSqlValue);

      const [insertResult] = await db.execute(insertSql, insertParams);
      const readingId = Number(insertResult.insertId);

      // Update heartbeat perangkat
      if (measuredAtSqlValue) {
        await db.execute(
          `UPDATE devices
           SET last_seen_at = ?, last_rssi = COALESCE(?, last_rssi), firmware_version = COALESCE(?, firmware_version)
           WHERE device_id = ?`,
          [measuredAtSqlValue, rssiRes.value, firmwareVersion, deviceId]
        );
      } else {
        await db.execute(
          `UPDATE devices
           SET last_seen_at = UTC_TIMESTAMP(), last_rssi = COALESCE(?, last_rssi), firmware_version = COALESCE(?, firmware_version)
           WHERE device_id = ?`,
          [rssiRes.value, firmwareVersion, deviceId]
        );
      }

      // Evaluasi aturan notifikasi berbasis konfigurasi database
      const notificationsCreated = await evaluateReadingNotifications(
        db,
        {
          deviceId,
          readingId,
          pm25: pm25Res.value,
          mqIndeks: mqIdxRes.value,
          mqWarmup,
          suhu: suhuRes.value,
          kelembapan: humRes.value,
          wasOffline,
        },
        settings
      );

      const indexMeta = buildIndexMetadata(
        { pm25: pm25Res.value, skor_polusi: score },
        device,
        settings
      );

      return res.status(201).json({
        status: 'success',
        reading_id: readingId,
        device_id: deviceId,
        data_quality: dataQuality,
        index_meta: indexMeta,
        notifications_triggered: notificationsCreated.length,
      });
    } catch (error) {
      return next(error);
    }
  });

  // GET /api/readings/latest — Data terbaru + seri grafik untuk dashboard
  router.get('/latest', async (req, res, next) => {
    try {
      const db = getDb();
      const settings = await getSystemSettings(db);

      // Sinkronkan status offline perangkat bila melewati batas waktu
      await syncOfflineDeviceNotifications(db, settings).catch(() => {});

      const requestedDevice = typeof req.query.device_id === 'string' && req.query.device_id !== 'all'
        ? validateDeviceId(req.query.device_id)
        : null;
      if (req.query.device_id && req.query.device_id !== 'all' && !requestedDevice) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Format device_id tidak valid.');
      }

      const rangeParam = typeof req.query.range === 'string' ? req.query.range : settings.default_chart_range;
      const hours = RANGE_TO_HOURS[rangeParam] || 24;

      // Daftar perangkat aktif
      const [devicesRows] = await db.execute(
        `SELECT device_id, name, location_name, latitude, longitude, is_allowed,
                calibration_status, pm25_calibration_note, mq135_calibration_note,
                firmware_version, last_seen_at, last_rssi
         FROM devices
         ORDER BY device_id ASC`
      );

      const activeDeviceRow = requestedDevice
        ? devicesRows.find((d) => d.device_id === requestedDevice) || null
        : devicesRows[0] || null;

      // Pembacaan terakhir
      const latestSql = requestedDevice
        ? `SELECT id, device_id, pm25, pm25_raw_voltage, gas_ppm, mq_indeks, mq_adc, mq_warmup,
                  suhu, kelembapan, skor_polusi, status_udara, data_quality, source_channel, rssi, measured_at
           FROM sensor_readings WHERE device_id = ? ORDER BY measured_at DESC, id DESC LIMIT 1`
        : `SELECT id, device_id, pm25, pm25_raw_voltage, gas_ppm, mq_indeks, mq_adc, mq_warmup,
                  suhu, kelembapan, skor_polusi, status_udara, data_quality, source_channel, rssi, measured_at
           FROM sensor_readings ORDER BY measured_at DESC, id DESC LIMIT 1`;
      const [latestRows] = await db.execute(latestSql, requestedDevice ? [requestedDevice] : []);
      const latestRaw = latestRows[0] || null;
      const latest = serializeReading(latestRaw);

      const targetDeviceForLatest = latest
        ? (devicesRows.find((d) => d.device_id === latest.device_id) || activeDeviceRow)
        : activeDeviceRow;

      // Seri grafik berdasarkan rentang waktu
      const chartSql = requestedDevice
        ? `SELECT id, device_id, pm25, mq_indeks, mq_adc, mq_warmup, suhu, kelembapan, skor_polusi, measured_at
           FROM sensor_readings
           WHERE device_id = ? AND measured_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? HOUR)
           ORDER BY measured_at ASC, id ASC
           LIMIT 240`
        : `SELECT id, device_id, pm25, mq_indeks, mq_adc, mq_warmup, suhu, kelembapan, skor_polusi, measured_at
           FROM sensor_readings
           WHERE measured_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? HOUR)
           ORDER BY measured_at ASC, id ASC
           LIMIT 240`;
      const [chartRows] = await db.execute(
        chartSql,
        requestedDevice ? [requestedDevice, hours] : [hours]
      );

      // Downsample evenly to <= 80 points for clean rendering
      let sampledRows = chartRows;
      if (chartRows.length > 80) {
        const step = Math.ceil(chartRows.length / 80);
        sampledRows = chartRows.filter((_, idx) => idx % step === 0 || idx === chartRows.length - 1);
      }

      const history = sampledRows.map((row) => ({
        ...serializeReading(row),
      }));

      const lastSeenSource = targetDeviceForLatest?.last_seen_at || latestRaw?.measured_at || null;
      const deviceStatus = evaluateDeviceOnlineStatus(lastSeenSource, settings.device_offline_seconds);
      const indexMeta = buildIndexMetadata(latest, targetDeviceForLatest, settings);

      const [unreadRows] = await db.execute(
        'SELECT COUNT(*) AS unread_count FROM notifications WHERE is_read = 0'
      );

      return res.json({
        status: 'success',
        latest,
        index_meta: indexMeta,
        device_online: deviceStatus.online,
        device_status: deviceStatus,
        device: targetDeviceForLatest
          ? serializeDevice(targetDeviceForLatest, latestRaw, settings.device_offline_seconds, evaluateDeviceOnlineStatus)
          : null,
        devices: devicesRows.map((d) => serializeDevice(d, null, settings.device_offline_seconds, evaluateDeviceOnlineStatus)),
        history,
        range: rangeParam,
        unread_notifications: Number(unreadRows[0]?.unread_count || 0),
        settings_summary: {
          refresh_interval_sec: settings.refresh_interval_sec,
          default_chart_range: settings.default_chart_range,
          display_density: settings.display_density,
          device_offline_seconds: settings.device_offline_seconds,
          pm25_index_cap: settings.pm25_index_cap,
          pm25_warn_threshold: settings.pm25_warn_threshold,
          pm25_crit_threshold: settings.pm25_crit_threshold,
          mqtt_enabled: settings.mqtt_enabled,
          mqtt_broker_host: settings.mqtt_broker_host,
          mqtt_websocket_port: settings.mqtt_websocket_port,
          mqtt_topic_subscribe: settings.mqtt_topic_subscribe,
          mqtt_client_id: settings.mqtt_client_id,
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  // GET /api/readings/history — Data historis berpaginasi, filter, dan statistik
  router.get('/history', async (req, res, next) => {
    try {
      const range = typeof req.query.range === 'string' ? req.query.range.trim() : '';
      let start = typeof req.query.start === 'string' ? req.query.start.trim() : '';
      let end = typeof req.query.end === 'string' ? req.query.end.trim() : '';
      const parameter = typeof req.query.parameter === 'string' ? req.query.parameter.trim() : 'all';
      const deviceIdRaw = typeof req.query.device_id === 'string' ? req.query.device_id.trim() : 'all';
      const sort = req.query.sort === 'asc' ? 'ASC' : 'DESC';
      const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 64) : '';
      const page = req.query.page !== undefined ? Number.parseInt(req.query.page, 10) : 1;
      const perPageRaw = req.query.per_page !== undefined ? Number.parseInt(req.query.per_page, 10) : 15;
      const perPage = Number.isFinite(perPageRaw) ? Math.min(100, Math.max(5, perPageRaw)) : 15;

      const allowedParams = ['all', 'pm25', 'mq_indeks', 'suhu', 'kelembapan'];
      if (!allowedParams.includes(parameter)) {
        throw new AppError(400, 'INVALID_PARAMETER', 'Parameter filter tidak valid.');
      }
      if (!Number.isFinite(page) || page < 1 || page > 100000) {
        throw new AppError(400, 'INVALID_PAGE', 'Nomor halaman tidak valid.');
      }

      const deviceId = deviceIdRaw === 'all' ? 'all' : validateDeviceId(deviceIdRaw);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Filter device_id tidak valid.');
      }

      if (!range || !RANGE_TO_HOURS[range]) {
        if (!start && !end) {
          const today = new Date();
          const weekAgo = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);
          end = today.toISOString().slice(0, 10);
          start = weekAgo.toISOString().slice(0, 10);
        }
        if (!isValidDateYmd(start) || !isValidDateYmd(end) || start > end) {
          throw new AppError(400, 'INVALID_DATE_RANGE', 'Rentang tanggal tidak valid.');
        }
      }

      const { whereSql, params } = buildHistoryWhereClause({ start, end, range, deviceId, search });
      const offset = (page - 1) * perPage;

      const db = getDb();

      const [countRows] = await db.execute(
        `SELECT COUNT(*) AS total FROM sensor_readings sr ${whereSql}`,
        params
      );
      const total = Number(countRows[0]?.total || 0);

      const [statsRows] = await db.execute(
        `SELECT
           AVG(sr.pm25) AS avg_pm25, MIN(sr.pm25) AS min_pm25, MAX(sr.pm25) AS max_pm25,
           AVG(sr.suhu) AS avg_suhu, MIN(sr.suhu) AS min_suhu, MAX(sr.suhu) AS max_suhu,
           AVG(sr.kelembapan) AS avg_kelembapan, MIN(sr.kelembapan) AS min_kelembapan, MAX(sr.kelembapan) AS max_kelembapan,
           AVG(sr.mq_indeks) AS avg_mq_indeks, MIN(sr.mq_indeks) AS min_mq_indeks, MAX(sr.mq_indeks) AS max_mq_indeks
         FROM sensor_readings sr ${whereSql}`,
        params
      );
      const statsRow = statsRows[0] || {};

      const [rows] = await db.execute(
        `SELECT sr.id, sr.device_id, sr.pm25, sr.gas_ppm, sr.mq_indeks, sr.mq_adc, sr.mq_warmup,
                sr.suhu, sr.kelembapan, sr.skor_polusi, sr.status_udara, sr.data_quality,
                sr.source_channel, sr.rssi, sr.measured_at
         FROM sensor_readings sr
         ${whereSql}
         ORDER BY sr.measured_at ${sort}, sr.id ${sort}
         LIMIT ${perPage} OFFSET ${offset}`,
        params
      );

      // Data grafik historis kronologis (ambil maksimal 300 lalu downsample ke <= 60 titik)
      let chartPoints = [];
      if (total > 0) {
        const [rawChartRows] = await db.execute(
          `SELECT sr.id, sr.device_id, sr.pm25, sr.suhu, sr.kelembapan, sr.mq_indeks, sr.measured_at
           FROM sensor_readings sr
           ${whereSql}
           ORDER BY sr.measured_at ASC, sr.id ASC
           LIMIT 300`,
          params
        );
        const step = rawChartRows.length > 60 ? Math.ceil(rawChartRows.length / 60) : 1;
        chartPoints = rawChartRows
          .filter((_, idx) => idx % step === 0 || idx === rawChartRows.length - 1)
          .map((c) => ({
            id: Number(c.id),
            device_id: c.device_id,
            pm25: c.pm25 !== null ? Number(c.pm25) : null,
            suhu: c.suhu !== null ? Number(c.suhu) : null,
            kelembapan: c.kelembapan !== null ? Number(c.kelembapan) : null,
            mq_indeks: c.mq_indeks !== null ? Number(c.mq_indeks) : null,
            measured_at: toIsoUtc(c.measured_at),
          }));
      }

      const [devicesList] = await db.execute('SELECT device_id, name FROM devices ORDER BY device_id ASC');

      const fmtStat = (avg, min, max) => ({
        avg: avg !== null && avg !== undefined ? Number(Number(avg).toFixed(1)) : null,
        min: min !== null && min !== undefined ? Number(Number(min).toFixed(1)) : null,
        max: max !== null && max !== undefined ? Number(Number(max).toFixed(1)) : null,
      });

      return res.json({
        status: 'success',
        rows: rows.map(serializeReading),
        total,
        page,
        per_page: perPage,
        parameter,
        device_id: deviceId,
        sort: sort.toLowerCase(),
        stats: {
          pm25: fmtStat(statsRow.avg_pm25, statsRow.min_pm25, statsRow.max_pm25),
          suhu: fmtStat(statsRow.avg_suhu, statsRow.min_suhu, statsRow.max_suhu),
          kelembapan: fmtStat(statsRow.avg_kelembapan, statsRow.min_kelembapan, statsRow.max_kelembapan),
          mq_indeks: fmtStat(statsRow.avg_mq_indeks, statsRow.min_mq_indeks, statsRow.max_mq_indeks),
        },
        chart_data: chartPoints,
        devices: devicesList,
      });
    } catch (error) {
      return next(error);
    }
  });

  // GET /api/readings/export — Ekspor CSV asli dari database sesuai filter aktif
  router.get('/export', exportLimiter, async (req, res, next) => {
    try {
      const range = typeof req.query.range === 'string' ? req.query.range.trim() : '';
      let start = typeof req.query.start === 'string' ? req.query.start.trim() : '';
      let end = typeof req.query.end === 'string' ? req.query.end.trim() : '';
      const deviceIdRaw = typeof req.query.device_id === 'string' ? req.query.device_id.trim() : 'all';
      const sort = req.query.sort === 'asc' ? 'ASC' : 'DESC';
      const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 64) : '';

      const deviceId = deviceIdRaw === 'all' ? 'all' : validateDeviceId(deviceIdRaw);
      if (!deviceId) {
        throw new AppError(400, 'INVALID_DEVICE_ID', 'Filter device_id tidak valid.');
      }

      if (!range || !RANGE_TO_HOURS[range]) {
        if (!start && !end) {
          const today = new Date();
          const weekAgo = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);
          end = today.toISOString().slice(0, 10);
          start = weekAgo.toISOString().slice(0, 10);
        }
        if (!isValidDateYmd(start) || !isValidDateYmd(end) || start > end) {
          throw new AppError(400, 'INVALID_DATE_RANGE', 'Rentang tanggal ekspor tidak valid.');
        }
      }

      const { whereSql, params } = buildHistoryWhereClause({ start, end, range, deviceId, search });
      const db = getDb();

      const [rows] = await db.execute(
        `SELECT sr.id, sr.device_id, sr.measured_at, sr.pm25, sr.mq_indeks, sr.mq_adc,
                sr.gas_ppm, sr.suhu, sr.kelembapan, sr.skor_polusi, sr.status_udara,
                sr.data_quality, sr.source_channel, sr.rssi
         FROM sensor_readings sr
         ${whereSql}
         ORDER BY sr.measured_at ${sort}, sr.id ${sort}
         LIMIT 10000`,
        params
      );

      const header = [
        'id',
        'device_id',
        'measured_at_utc',
        'pm25_est_ugm3',
        'mq135_index',
        'mq135_adc',
        'gas_ppm_calibrated',
        'suhu_c',
        'kelembapan_rh',
        'skor_internal',
        'status_udara',
        'kualitas_data',
        'sumber',
        'rssi_dbm',
      ].join(',');

      const lines = [header];
      for (const row of rows) {
        lines.push([
          escapeCsvCell(row.id),
          escapeCsvCell(row.device_id),
          escapeCsvCell(toIsoUtc(row.measured_at)),
          escapeCsvCell(row.pm25),
          escapeCsvCell(row.mq_indeks),
          escapeCsvCell(row.mq_adc),
          escapeCsvCell(row.gas_ppm),
          escapeCsvCell(row.suhu),
          escapeCsvCell(row.kelembapan),
          escapeCsvCell(row.skor_polusi),
          escapeCsvCell(row.status_udara),
          escapeCsvCell(row.data_quality),
          escapeCsvCell(row.source_channel),
          escapeCsvCell(row.rssi),
        ].join(','));
      }

      const filenameStamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="smartair-readings-${filenameStamp}.csv"`);
      return res.send(`\uFEFF${lines.join('\r\n')}`);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
