import { Router } from 'express';
import { getDbPool } from '../config/db.js';
import { getEnvConfig } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import {
  isPlainObject,
  parseNumericField,
  validateMqttHost,
  validateMqttTopic,
} from '../middleware/validate.js';
import { evaluateDeviceOnlineStatus } from '../services/airQuality.js';
import { getSystemSettings, serializeDevice } from '../services/telemetryService.js';

const ALLOWED_RANGES = ['1h', '6h', '24h', '7d'];
const ALLOWED_DENSITIES = ['comfortable', 'compact'];

export function createSettingsRouter({ getDb = getDbPool } = {}) {
  const router = Router();
  const writeLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30, keyPrefix: 'settings_write' });

  // GET /api/settings — Hanya mengembalikan konfigurasi publik non-rahasia
  router.get('/', async (_req, res, next) => {
    try {
      const db = getDb();
      const env = getEnvConfig();
      const settings = await getSystemSettings(db);

      const [deviceRows] = await db.execute(
        `SELECT device_id, name, location_name, latitude, longitude, is_allowed,
                calibration_status, pm25_calibration_note, mq135_calibration_note,
                firmware_version, last_seen_at, last_rssi
         FROM devices ORDER BY device_id ASC`
      );

      return res.json({
        status: 'success',
        settings,
        devices: deviceRows.map((d) =>
          serializeDevice(d, null, settings.device_offline_seconds, evaluateDeviceOnlineStatus)
        ),
        system_info: {
          app_version: env.appVersion,
          backend_runtime: 'Node.js + Express',
          database_target: 'TiDB Cloud (MySQL-compatible)',
          device_auth_enabled: Boolean(env.deviceApiKey),
          mqtt_bridge_note: 'Vercel Serverless tidak menjalankan subscriber MQTT 24/7; gunakan HTTP POST /api/readings atau worker mqttBridge.js.',
        },
      });
    } catch (error) {
      return next(error);
    }
  });

  // PUT /api/settings — Simpan konfigurasi sistem & ambang peringatan
  router.put('/', writeLimiter, async (req, res, next) => {
    try {
      const body = req.body;
      if (!isPlainObject(body)) {
        throw new AppError(400, 'INVALID_PAYLOAD', 'Body harus berupa objek JSON.');
      }

      const db = getDb();
      const cur = await getSystemSettings(db);

      const refreshIntervalRes = body.refresh_interval_sec !== undefined
        ? parseNumericField(body, 'refresh_interval_sec', 5, 3600, { integer: true })
        : { valid: true, value: cur.refresh_interval_sec };

      const offlineSecRes = body.device_offline_seconds !== undefined
        ? parseNumericField(body, 'device_offline_seconds', 15, 86400, { integer: true })
        : { valid: true, value: cur.device_offline_seconds };

      const pm25CapRes = body.pm25_index_cap !== undefined
        ? parseNumericField(body, 'pm25_index_cap', 55.5, 1000)
        : { valid: true, value: cur.pm25_index_cap };

      const pm25WarnRes = body.pm25_warn_threshold !== undefined
        ? parseNumericField(body, 'pm25_warn_threshold', 1, 500)
        : { valid: true, value: cur.pm25_warn_threshold };

      const pm25CritRes = body.pm25_crit_threshold !== undefined
        ? parseNumericField(body, 'pm25_crit_threshold', 1, 1000)
        : { valid: true, value: cur.pm25_crit_threshold };

      const mqWarnRes = body.mq_warn_threshold !== undefined
        ? parseNumericField(body, 'mq_warn_threshold', 1, 100)
        : { valid: true, value: cur.mq_warn_threshold };

      const tempHighRes = body.temp_high_threshold !== undefined
        ? parseNumericField(body, 'temp_high_threshold', 0, 80)
        : { valid: true, value: cur.temp_high_threshold };

      const tempLowRes = body.temp_low_threshold !== undefined
        ? parseNumericField(body, 'temp_low_threshold', -40, 50)
        : { valid: true, value: cur.temp_low_threshold };

      const humHighRes = body.humidity_high_threshold !== undefined
        ? parseNumericField(body, 'humidity_high_threshold', 10, 100)
        : { valid: true, value: cur.humidity_high_threshold };

      const humLowRes = body.humidity_low_threshold !== undefined
        ? parseNumericField(body, 'humidity_low_threshold', 0, 90)
        : { valid: true, value: cur.humidity_low_threshold };

      const mqttEspPortRes = body.mqtt_esp_port !== undefined
        ? parseNumericField(body, 'mqtt_esp_port', 1, 65535, { integer: true })
        : { valid: true, value: cur.mqtt_esp_port };

      const mqttWsPortRes = body.mqtt_websocket_port !== undefined
        ? parseNumericField(body, 'mqtt_websocket_port', 1, 65535, { integer: true })
        : { valid: true, value: cur.mqtt_websocket_port };

      if (
        !refreshIntervalRes.valid || !offlineSecRes.valid || !pm25CapRes.valid ||
        !pm25WarnRes.valid || !pm25CritRes.valid || !mqWarnRes.valid ||
        !tempHighRes.valid || !tempLowRes.valid || !humHighRes.valid ||
        !humLowRes.valid || !mqttEspPortRes.valid || !mqttWsPortRes.valid
      ) {
        throw new AppError(400, 'INVALID_THRESHOLD_OR_INTERVAL', 'Nilai numerik pengaturan berada di luar rentang yang diizinkan.');
      }

      if (pm25CritRes.value < pm25WarnRes.value) {
        throw new AppError(400, 'INVALID_THRESHOLD_ORDER', 'Ambang kritis partikulat tidak boleh lebih kecil dari ambang peringatan.');
      }
      if (tempLowRes.value >= tempHighRes.value) {
        throw new AppError(400, 'INVALID_TEMP_ORDER', 'Batas suhu rendah harus lebih kecil dari batas suhu tinggi.');
      }
      if (humLowRes.value >= humHighRes.value) {
        throw new AppError(400, 'INVALID_HUMIDITY_ORDER', 'Batas kelembapan rendah harus lebih kecil dari batas kelembapan tinggi.');
      }

      const defaultChartRange = body.default_chart_range !== undefined
        ? body.default_chart_range
        : cur.default_chart_range;
      if (!ALLOWED_RANGES.includes(defaultChartRange)) {
        throw new AppError(400, 'INVALID_CHART_RANGE', 'Rentang grafik default tidak valid.');
      }

      const displayDensity = body.display_density !== undefined
        ? body.display_density
        : cur.display_density;
      if (!ALLOWED_DENSITIES.includes(displayDensity)) {
        throw new AppError(400, 'INVALID_DISPLAY_DENSITY', 'Preferensi tampilan tidak valid.');
      }

      const brokerHost = body.mqtt_broker_host !== undefined ? String(body.mqtt_broker_host).trim() : cur.mqtt_broker_host;
      const topicPub = body.mqtt_topic_publish !== undefined ? String(body.mqtt_topic_publish).trim() : cur.mqtt_topic_publish;
      const topicSub = body.mqtt_topic_subscribe !== undefined ? String(body.mqtt_topic_subscribe).trim() : cur.mqtt_topic_subscribe;
      const clientId = body.mqtt_client_id !== undefined ? String(body.mqtt_client_id).trim() : cur.mqtt_client_id;

      if (
        !validateMqttHost(brokerHost) ||
        !validateMqttTopic(topicPub, false) ||
        !validateMqttTopic(topicSub, true) ||
        !/^[A-Za-z0-9_-]{1,64}$/.test(clientId)
      ) {
        throw new AppError(400, 'INVALID_MQTT_CONFIG', 'Periksa kembali format host broker, topic MQTT, atau Client ID.');
      }

      const allowUnregistered = body.allow_unregistered_devices !== undefined
        ? (body.allow_unregistered_devices ? 1 : 0)
        : (cur.allow_unregistered_devices ? 1 : 0);
      const mqttEnabled = body.mqtt_enabled !== undefined
        ? (body.mqtt_enabled ? 1 : 0)
        : (cur.mqtt_enabled ? 1 : 0);

      await db.execute(
        `INSERT INTO system_settings (
           id, refresh_interval_sec, default_chart_range, display_density,
           device_offline_seconds, pm25_index_cap, pm25_warn_threshold, pm25_crit_threshold,
           mq_warn_threshold, temp_high_threshold, temp_low_threshold,
           humidity_high_threshold, humidity_low_threshold, allow_unregistered_devices,
           mqtt_enabled, mqtt_broker_host, mqtt_esp_port, mqtt_websocket_port,
           mqtt_topic_publish, mqtt_topic_subscribe, mqtt_client_id
         ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           refresh_interval_sec = VALUES(refresh_interval_sec),
           default_chart_range = VALUES(default_chart_range),
           display_density = VALUES(display_density),
           device_offline_seconds = VALUES(device_offline_seconds),
           pm25_index_cap = VALUES(pm25_index_cap),
           pm25_warn_threshold = VALUES(pm25_warn_threshold),
           pm25_crit_threshold = VALUES(pm25_crit_threshold),
           mq_warn_threshold = VALUES(mq_warn_threshold),
           temp_high_threshold = VALUES(temp_high_threshold),
           temp_low_threshold = VALUES(temp_low_threshold),
           humidity_high_threshold = VALUES(humidity_high_threshold),
           humidity_low_threshold = VALUES(humidity_low_threshold),
           allow_unregistered_devices = VALUES(allow_unregistered_devices),
           mqtt_enabled = VALUES(mqtt_enabled),
           mqtt_broker_host = VALUES(mqtt_broker_host),
           mqtt_esp_port = VALUES(mqtt_esp_port),
           mqtt_websocket_port = VALUES(mqtt_websocket_port),
           mqtt_topic_publish = VALUES(mqtt_topic_publish),
           mqtt_topic_subscribe = VALUES(mqtt_topic_subscribe),
           mqtt_client_id = VALUES(mqtt_client_id)`,
        [
          refreshIntervalRes.value,
          defaultChartRange,
          displayDensity,
          offlineSecRes.value,
          pm25CapRes.value,
          pm25WarnRes.value,
          pm25CritRes.value,
          mqWarnRes.value,
          tempHighRes.value,
          tempLowRes.value,
          humHighRes.value,
          humLowRes.value,
          allowUnregistered,
          mqttEnabled,
          brokerHost,
          mqttEspPortRes.value,
          mqttWsPortRes.value,
          topicPub,
          topicSub,
          clientId,
        ]
      );

      const updated = await getSystemSettings(db);
      return res.json({
        status: 'success',
        message: 'Pengaturan sistem berhasil disimpan ke database.',
        settings: updated,
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
