import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { createApp } from '../app.js';
import {
  assessDataQuality,
  buildIndexMetadata,
  computeInternalPm25Score,
  evaluateDeviceOnlineStatus,
} from '../services/airQuality.js';
import { escapeCsvCell } from '../services/telemetryService.js';

function createInMemoryMockDb() {
  const state = {
    settings: {
      id: 1,
      refresh_interval_sec: 10,
      default_chart_range: '24h',
      display_density: 'comfortable',
      device_offline_seconds: 60,
      pm25_index_cap: 150,
      pm25_warn_threshold: 35,
      pm25_crit_threshold: 55.4,
      mq_warn_threshold: 70,
      temp_high_threshold: 35,
      temp_low_threshold: 18,
      humidity_high_threshold: 80,
      humidity_low_threshold: 30,
      allow_unregistered_devices: 0,
      mqtt_enabled: 1,
      mqtt_broker_host: 'broker.hivemq.com',
      mqtt_esp_port: 1883,
      mqtt_websocket_port: 8884,
      mqtt_topic_publish: 'smartair/node001/data',
      mqtt_topic_subscribe: 'smartair/node001/data',
      mqtt_client_id: 'smartair_web',
      updated_at: new Date('2026-12-01T10:00:00Z'),
    },
    devices: [
      {
        device_id: 'node001',
        name: 'SmartAir Node #001',
        location_name: 'Gedung D4 PENS',
        latitude: -7.27685,
        longitude: 112.79375,
        is_allowed: 1,
        calibration_status: 'uncalibrated',
        pm25_calibration_note: 'Belum dikalibrasi BAM',
        mq135_calibration_note: 'Relatif',
        firmware_version: '1.0.0',
        last_seen_at: null,
        last_rssi: null,
      },
    ],
    readings: [],
    notifications: [],
    nextReadingId: 1,
    nextNotifId: 1,
  };

  return {
    state,
    async execute(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();

      if (normalized.startsWith('SELECT id, refresh_interval_sec')) {
        return [[{ ...state.settings }], []];
      }

      if (normalized.startsWith('INSERT INTO system_settings')) {
        const [
          refresh_interval_sec,
          default_chart_range,
          display_density,
          device_offline_seconds,
          pm25_index_cap,
          pm25_warn_threshold,
          pm25_crit_threshold,
          mq_warn_threshold,
          temp_high_threshold,
          temp_low_threshold,
          humidity_high_threshold,
          humidity_low_threshold,
          allow_unregistered_devices,
          mqtt_enabled,
          mqtt_broker_host,
          mqtt_esp_port,
          mqtt_websocket_port,
          mqtt_topic_publish,
          mqtt_topic_subscribe,
          mqtt_client_id,
        ] = params;
        Object.assign(state.settings, {
          refresh_interval_sec,
          default_chart_range,
          display_density,
          device_offline_seconds,
          pm25_index_cap,
          pm25_warn_threshold,
          pm25_crit_threshold,
          mq_warn_threshold,
          temp_high_threshold,
          temp_low_threshold,
          humidity_high_threshold,
          humidity_low_threshold,
          allow_unregistered_devices,
          mqtt_enabled,
          mqtt_broker_host,
          mqtt_esp_port,
          mqtt_websocket_port,
          mqtt_topic_publish,
          mqtt_topic_subscribe,
          mqtt_client_id,
          updated_at: new Date(),
        });
        return [{ affectedRows: 1 }, []];
      }

      if (normalized.startsWith('SELECT device_id, name, is_allowed, calibration_status, last_seen_at FROM devices WHERE device_id = ?')) {
        const dev = state.devices.find((d) => d.device_id === params[0]);
        return [dev ? [{ ...dev }] : [], []];
      }

      if (normalized.startsWith('SELECT device_id, name, last_seen_at FROM devices WHERE is_allowed = 1')) {
        return [state.devices.filter((d) => d.is_allowed && d.last_seen_at), []];
      }

      if (normalized.startsWith('SELECT device_id, name, location_name, latitude, longitude, is_allowed')) {
        if (normalized.includes('WHERE device_id = ?')) {
          const dev = state.devices.find((d) => d.device_id === params[0]);
          return [dev ? [{ ...dev }] : [], []];
        }
        return [state.devices.map((d) => ({ ...d })), []];
      }

      if (normalized.startsWith('SELECT * FROM devices WHERE device_id = ?')) {
        const dev = state.devices.find((d) => d.device_id === params[0]);
        return [dev ? [{ ...dev }] : [], []];
      }

      if (normalized.startsWith('SELECT device_id FROM devices WHERE device_id = ?')) {
        const dev = state.devices.find((d) => d.device_id === params[0]);
        return [dev ? [{ device_id: dev.device_id }] : [], []];
      }

      if (normalized.startsWith('SELECT device_id, name FROM devices')) {
        return [state.devices.map((d) => ({ device_id: d.device_id, name: d.name })), []];
      }

      if (normalized.startsWith('INSERT INTO devices')) {
        const [device_id, name, location_name, latitude = null, longitude = null, cal = 'uncalibrated'] = params;
        state.devices.push({
          device_id,
          name,
          location_name,
          latitude,
          longitude,
          is_allowed: 1,
          calibration_status: cal,
          pm25_calibration_note: null,
          mq135_calibration_note: null,
          firmware_version: null,
          last_seen_at: null,
          last_rssi: null,
        });
        return [{ affectedRows: 1 }, []];
      }

      if (normalized.startsWith('UPDATE devices SET name = ?')) {
        const [name, location_name, latitude, longitude, is_allowed, calibration_status, pm25_note, mq_note, deviceId] = params;
        const dev = state.devices.find((d) => d.device_id === deviceId);
        if (dev) {
          Object.assign(dev, {
            name,
            location_name,
            latitude,
            longitude,
            is_allowed,
            calibration_status,
            pm25_calibration_note: pm25_note,
            mq135_calibration_note: mq_note,
          });
        }
        return [{ affectedRows: dev ? 1 : 0 }, []];
      }

      if (normalized.startsWith('UPDATE devices SET last_seen_at =')) {
        const devId = params[params.length - 1];
        const dev = state.devices.find((d) => d.device_id === devId);
        if (dev) {
          dev.last_seen_at = new Date();
          if (params[0] !== null && typeof params[0] === 'number') {
            dev.last_rssi = params[0];
          }
        }
        return [{ affectedRows: dev ? 1 : 0 }, []];
      }

      if (normalized.startsWith('SELECT id FROM sensor_readings WHERE device_id = ? AND client_msg_id = ?')) {
        const found = state.readings.find((r) => r.device_id === params[0] && r.client_msg_id === params[1]);
        return [found ? [{ id: found.id }] : [], []];
      }

      if (normalized.startsWith('INSERT INTO sensor_readings')) {
        const [
          device_id,
          client_msg_id,
          pm25,
          pm25_raw_voltage,
          gas_ppm,
          mq_indeks,
          mq_adc,
          mq_warmup,
          suhu,
          kelembapan,
          skor_polusi,
          status_udara,
          data_quality,
          source_channel,
          rssi,
          customMeasuredAt,
        ] = params;
        const id = state.nextReadingId++;
        const row = {
          id,
          device_id,
          client_msg_id,
          pm25,
          pm25_raw_voltage,
          gas_ppm,
          mq_indeks,
          mq_adc,
          mq_warmup,
          suhu,
          kelembapan,
          skor_polusi,
          status_udara,
          data_quality,
          source_channel,
          rssi,
          measured_at: customMeasuredAt ? new Date(customMeasuredAt.replace(' ', 'T') + 'Z') : new Date(),
        };
        state.readings.push(row);
        return [{ insertId: id, affectedRows: 1 }, []];
      }

      if (normalized.startsWith('SELECT id, device_id, pm25, pm25_raw_voltage')) {
        const sorted = [...state.readings].sort((a, b) => b.id - a.id);
        return [sorted.slice(0, 1), []];
      }

      if (normalized.startsWith('SELECT id, device_id, pm25, mq_indeks')) {
        return [[...state.readings], []];
      }

      if (normalized.startsWith('SELECT sr.* FROM sensor_readings sr INNER JOIN')) {
        const latestByDev = new Map();
        for (const r of state.readings) {
          const prev = latestByDev.get(r.device_id);
          if (!prev || r.id > prev.id) latestByDev.set(r.device_id, r);
        }
        return [[...latestByDev.values()], []];
      }

      if (normalized.startsWith('SELECT COUNT(*) AS total FROM sensor_readings')) {
        return [[{ total: state.readings.length }], []];
      }

      if (normalized.startsWith('SELECT AVG(sr.pm25) AS avg_pm25')) {
        if (state.readings.length === 0) {
          return [[{ avg_pm25: null, min_pm25: null, max_pm25: null }], []];
        }
        const pms = state.readings.map((r) => r.pm25);
        const avg = pms.reduce((a, b) => a + b, 0) / pms.length;
        return [[{
          avg_pm25: avg,
          min_pm25: Math.min(...pms),
          max_pm25: Math.max(...pms),
          avg_suhu: 29.0,
          min_suhu: 29.0,
          max_suhu: 29.0,
          avg_kelembapan: 65.0,
          min_kelembapan: 65.0,
          max_kelembapan: 65.0,
          avg_mq_indeks: 30,
          min_mq_indeks: 30,
          max_mq_indeks: 30,
        }], []];
      }

      if (normalized.startsWith('SELECT sr.id, sr.device_id, sr.pm25, sr.gas_ppm') ||
          normalized.startsWith('SELECT sr.id, sr.device_id, sr.measured_at, sr.pm25')) {
        const desc = !normalized.includes('measured_at ASC');
        const sorted = [...state.readings].sort((a, b) => (desc ? b.id - a.id : a.id - b.id));
        return [sorted, []];
      }

      if (normalized.startsWith('SELECT sr.id, sr.device_id, sr.pm25, sr.suhu')) {
        return [[...state.readings], []];
      }

      if (normalized.startsWith('SELECT id FROM notifications WHERE device_id = ? AND parameter = ?')) {
        const [devId, param, alertType] = params;
        const found = state.notifications.find(
          (n) => n.device_id === devId && n.parameter === param && n.alert_type === alertType
        );
        return [found ? [{ id: found.id }] : [], []];
      }

      if (normalized.startsWith('INSERT INTO notifications')) {
        const [device_id, reading_id, parameter, alert_type, title, message, reading_value, unit, threshold_value] = params;
        const id = state.nextNotifId++;
        state.notifications.push({
          id,
          device_id,
          reading_id,
          parameter,
          alert_type,
          title,
          message,
          reading_value,
          unit,
          threshold_value,
          is_read: 0,
          created_at: new Date(),
          read_at: null,
        });
        return [{ insertId: id, affectedRows: 1 }, []];
      }

      if (normalized.startsWith('SELECT COUNT(*) AS unread_count FROM notifications')) {
        const count = state.notifications.filter((n) => !n.is_read).length;
        return [[{ unread_count: count }], []];
      }

      if (normalized.startsWith('SELECT COUNT(*) AS total FROM notifications')) {
        return [[{ total: state.notifications.length }], []];
      }

      if (normalized.startsWith('SELECT n.id, n.device_id')) {
        return [[...state.notifications].sort((a, b) => b.id - a.id), []];
      }

      if (normalized.startsWith('UPDATE notifications SET is_read = 1')) {
        const id = params[0];
        const target = state.notifications.find((n) => n.id === id);
        if (target) {
          target.is_read = 1;
          target.read_at = new Date();
          return [{ affectedRows: 1 }, []];
        }
        return [{ affectedRows: 0 }, []];
      }

      if (normalized.startsWith('SELECT sensor_type')) {
        return [[], []];
      }

      return [[], []];
    },
  };
}

function requestApp(app, method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const rawBody = body ? JSON.stringify(body) : null;
    const socket = Object.assign(new PassThrough(), { remoteAddress: '127.0.0.1' });
    const req = new http.IncomingMessage(socket);
    req.url = path;
    req.originalUrl = path;
    req.method = method;

    for (const [k, v] of Object.entries(headers)) {
      req.headers[k.toLowerCase()] = String(v);
    }
    if (rawBody) {
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(Buffer.byteLength(rawBody));
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8'));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8'));
      }
      origEnd(chunk, encoding, cb);
      const text = Buffer.concat(chunks).toString('utf8');
      const ct = String(res.getHeader('content-type') || '');
      const data = ct.includes('application/json') && text ? JSON.parse(text) : text;
      resolve({
        status: res.statusCode,
        headers: { get: (k) => res.getHeader(k) ? String(res.getHeader(k)) : null },
        data,
      });
    };

    res.assignSocket(socket);
    if (rawBody) {
      req.push(rawBody);
    }
    req.push(null);

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}

test('Air quality scoring, online status, and CSV injection escaping', () => {
  assert.equal(computeInternalPm25Score(15.5, 150), 33);
  assert.equal(computeInternalPm25Score(55.4, 150), 66);
  assert.equal(computeInternalPm25Score(200, 150), 100);

  const uncal = buildIndexMetadata({ pm25: 20, skor_polusi: 38 }, { calibration_status: 'uncalibrated' });
  assert.equal(uncal.value, null);
  assert.equal(uncal.status, 'PERLU_KALIBRASI');

  const cal = buildIndexMetadata({ pm25: 12, skor_polusi: 26 }, { calibration_status: 'lab_calibrated' });
  assert.equal(cal.value, 26);
  assert.equal(cal.status, 'BAIK');

  assert.equal(evaluateDeviceOnlineStatus(null, 60).status, 'unknown');
  assert.equal(evaluateDeviceOnlineStatus(new Date(Date.now() - 10_000), 60).status, 'online');
  assert.equal(evaluateDeviceOnlineStatus(new Date(Date.now() - 120_000), 60).status, 'offline');

  assert.equal(assessDataQuality({ pm25: 25, suhu: 29, kelembapan: 65, mqAdc: 500, calibrationStatus: 'uncalibrated' }), 'uncalibrated_estimate');
  assert.equal(assessDataQuality({ pm25: 1500, suhu: 29, kelembapan: 65, mqAdc: 500, calibrationStatus: 'lab_calibrated' }), 'suspect');

  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('normal,value'), '"normal,value"');
});

test('API end-to-end: health, auth, ingestion, deduplication, notifications, history, CSV export, and settings', async () => {
  const mockDb = createInMemoryMockDb();
  const app = createApp({
    getDb: () => mockDb,
    checkDb: async () => ({ configured: true, connected: true, latencyMs: 3 }),
    deviceApiKey: 'test-secret-key-123',
  });

  // 1. Health check
  const health = await requestApp(app, 'GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');
  assert.equal(health.data.database.connected, true);

  // 2. Reject unauthenticated device ingestion
  const unauth = await requestApp(app, 'POST', '/api/readings', {
    body: { device_id: 'node001', pm25: 22.5 },
  });
  assert.equal(unauth.status, 401);

  // 3. Reject invalid payload range
  const badPayload = await requestApp(app, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'test-secret-key-123' },
    body: { device_id: 'node001', pm25: -5 },
  });
  assert.equal(badPayload.status, 400);

  // 4. Valid ingestion exceeding warning threshold triggers notification
  const created = await requestApp(app, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'test-secret-key-123' },
    body: {
      device_id: 'node001',
      client_msg_id: 'msg-001',
      pm25: 42.5,
      mq_adc: 1850,
      mq_indeks: 45,
      suhu: 30.2,
      kelembapan: 68.0,
      rssi: -62,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.reading_id, 1);
  assert.equal(created.data.notifications_triggered, 1);

  // 5. Duplicate client_msg_id is safely ignored
  const dup = await requestApp(app, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'test-secret-key-123' },
    body: {
      device_id: 'node001',
      client_msg_id: 'msg-001',
      pm25: 42.5,
    },
  });
  assert.equal(dup.status, 200);
  assert.equal(dup.data.status, 'duplicate_ignored');

  // 6. Latest reading endpoint returns consistent reading & uncalibrated index_meta
  const latest = await requestApp(app, 'GET', '/api/readings/latest');
  assert.equal(latest.status, 200);
  assert.equal(latest.data.latest.pm25, 42.5);
  assert.equal(latest.data.device_online, true);
  assert.equal(latest.data.index_meta.value, null);
  assert.equal(latest.data.index_meta.status, 'PERLU_KALIBRASI');

  // 7. Notifications endpoint shows generated alert & marks read
  const notifs = await requestApp(app, 'GET', '/api/notifications');
  assert.equal(notifs.status, 200);
  assert.equal(notifs.data.total, 1);
  assert.equal(notifs.data.unread_count, 1);
  const markRead = await requestApp(app, 'PATCH', `/api/notifications/${notifs.data.rows[0].id}/read`);
  assert.equal(markRead.status, 200);

  // 8. History & CSV Export endpoints
  const history = await requestApp(app, 'GET', '/api/readings/history?range=24h');
  assert.equal(history.status, 200);
  assert.equal(history.data.total, 1);
  assert.equal(history.data.rows[0].pm25, 42.5);

  const csv = await requestApp(app, 'GET', '/api/readings/export?range=24h');
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-type'), /text\/csv/);
  assert.match(csv.data, /device_id,measured_at_utc,pm25_est_ugm3/);
  assert.match(csv.data, /node001,.*,42\.5/);

  // 9. Settings GET & PUT validation and persistence
  const settingsPut = await requestApp(app, 'PUT', '/api/settings', {
    body: {
      refresh_interval_sec: 15,
      pm25_warn_threshold: 25,
      pm25_crit_threshold: 55.4,
    },
  });
  assert.equal(settingsPut.status, 200);
  assert.equal(settingsPut.data.settings.refresh_interval_sec, 15);
  assert.equal(settingsPut.data.settings.pm25_warn_threshold, 25);

  // 10. Devices GET & PUT
  const devicesGet = await requestApp(app, 'GET', '/api/devices');
  assert.equal(devicesGet.status, 200);
  assert.equal(devicesGet.data.devices[0].device_id, 'node001');
  assert.equal(devicesGet.data.devices[0].online, true);
});

test('Security, validation, MQ-135 warmup, calibration toggle, and secret non-exposure', async () => {
  const mockDb = createInMemoryMockDb();

  // A. Server without DEVICE_API_KEY fails closed with 503
  const appNoKey = createApp({
    getDb: () => mockDb,
    checkDb: async () => ({ configured: true, connected: true, latencyMs: 1 }),
    deviceApiKey: '',
  });
  const failClosed = await requestApp(appNoKey, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'any' },
    body: { device_id: 'node001', pm25: 10 },
  });
  assert.equal(failClosed.status, 503);

  const app = createApp({
    getDb: () => mockDb,
    checkDb: async () => ({ configured: true, connected: true, latencyMs: 2 }),
    deviceApiKey: 'super-secret-device-key',
  });

  // B. Wrong X-Device-Key returns 403
  const wrongKey = await requestApp(app, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'wrong-key-same-or-diff-len' },
    body: { device_id: 'node001', pm25: 12 },
  });
  assert.equal(wrongKey.status, 403);

  // C. Unregistered device blocked when allow_unregistered_devices = 0
  const unregBlocked = await requestApp(app, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'super-secret-device-key' },
    body: { device_id: 'node999', pm25: 12 },
  });
  assert.equal(unregBlocked.status, 403);

  // D. MQ-135 warmup inference (mq_adc provided, mq_indeks & gas_ppm null) skips MQ threshold alert
  const warmupIngest = await requestApp(app, 'POST', '/api/readings', {
    headers: { 'X-Device-Key': 'super-secret-device-key' },
    body: {
      device_id: 'node001',
      pm25: 12.0,
      mq_adc: 2900,
      mq_indeks: null,
      gas_ppm: null,
      suhu: 26.5,
      kelembapan: 55.0,
    },
  });
  assert.equal(warmupIngest.status, 201);
  assert.equal(warmupIngest.data.notifications_triggered, 0);

  const latestWarmup = await requestApp(app, 'GET', '/api/readings/latest');
  assert.equal(latestWarmup.data.latest.mq_warmup, true);

  // E. Invalid coordinates & invalid settings order rejected cleanly
  const badCoord = await requestApp(app, 'PUT', '/api/devices/node001', {
    body: { latitude: 120.5, longitude: 112.7 },
  });
  assert.equal(badCoord.status, 400);

  const badThreshold = await requestApp(app, 'PUT', '/api/settings', {
    body: { pm25_warn_threshold: 80, pm25_crit_threshold: 40 },
  });
  assert.equal(badThreshold.status, 400);

  const badMqttTopic = await requestApp(app, 'PUT', '/api/settings', {
    body: { mqtt_topic_publish: 'smartair/+/data' },
  });
  assert.equal(badMqttTopic.status, 400);

  // F. Calibrating device activates validated index_meta.value on subsequent queries
  const calUpdate = await requestApp(app, 'PUT', '/api/devices/node001', {
    body: { calibration_status: 'lab_calibrated', latitude: -7.2768, longitude: 112.7937 },
  });
  assert.equal(calUpdate.status, 200);

  const latestCalibrated = await requestApp(app, 'GET', '/api/readings/latest');
  assert.equal(latestCalibrated.data.index_meta.calibrated, true);
  assert.equal(latestCalibrated.data.index_meta.status, 'BAIK');
  assert.equal(typeof latestCalibrated.data.index_meta.value, 'number');

  // G. Settings endpoint never exposes sensitive secrets
  const settingsGet = await requestApp(app, 'GET', '/api/settings');
  assert.equal(settingsGet.status, 200);
  const serializedSettings = JSON.stringify(settingsGet.data);
  assert.equal(serializedSettings.includes('super-secret-device-key'), false);

  // H. Unknown API route returns structured 404 JSON
  const notFound = await requestApp(app, 'GET', '/api/does-not-exist');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.data.code, 'NOT_FOUND');
});
