import { toIsoUtc } from './airQuality.js';

export const DEFAULT_SYSTEM_SETTINGS = {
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
};

export async function getSystemSettings(db) {
  const [rows] = await db.execute(
    `SELECT id, refresh_interval_sec, default_chart_range, display_density,
            device_offline_seconds, pm25_index_cap, pm25_warn_threshold, pm25_crit_threshold,
            mq_warn_threshold, temp_high_threshold, temp_low_threshold,
            humidity_high_threshold, humidity_low_threshold, allow_unregistered_devices,
            mqtt_enabled, mqtt_broker_host, mqtt_esp_port, mqtt_websocket_port,
            mqtt_topic_publish, mqtt_topic_subscribe, mqtt_client_id, updated_at
     FROM system_settings WHERE id = 1 LIMIT 1`
  );
  if (rows.length > 0) {
    const r = rows[0];
    return {
      ...r,
      refresh_interval_sec: Number(r.refresh_interval_sec),
      device_offline_seconds: Number(r.device_offline_seconds),
      pm25_index_cap: Number(r.pm25_index_cap),
      pm25_warn_threshold: Number(r.pm25_warn_threshold),
      pm25_crit_threshold: Number(r.pm25_crit_threshold),
      mq_warn_threshold: Number(r.mq_warn_threshold),
      temp_high_threshold: Number(r.temp_high_threshold),
      temp_low_threshold: Number(r.temp_low_threshold),
      humidity_high_threshold: Number(r.humidity_high_threshold),
      humidity_low_threshold: Number(r.humidity_low_threshold),
      allow_unregistered_devices: Boolean(r.allow_unregistered_devices),
      mqtt_enabled: Boolean(r.mqtt_enabled),
      mqtt_esp_port: Number(r.mqtt_esp_port),
      mqtt_websocket_port: Number(r.mqtt_websocket_port),
      updated_at: toIsoUtc(r.updated_at),
    };
  }
  return { ...DEFAULT_SYSTEM_SETTINGS, allow_unregistered_devices: false, mqtt_enabled: true, updated_at: null };
}

export function serializeReading(row) {
  if (!row) return null;
  const measuredIso = toIsoUtc(row.measured_at || row.waktu);
  return {
    id: Number(row.id),
    device_id: row.device_id,
    pm25: row.pm25 !== null && row.pm25 !== undefined ? Number(row.pm25) : null,
    pm25_raw_voltage: row.pm25_raw_voltage !== null && row.pm25_raw_voltage !== undefined ? Number(row.pm25_raw_voltage) : null,
    gas_ppm: row.gas_ppm !== null && row.gas_ppm !== undefined ? Number(row.gas_ppm) : null,
    mq_indeks: row.mq_indeks !== null && row.mq_indeks !== undefined ? Number(row.mq_indeks) : null,
    mq_adc: row.mq_adc !== null && row.mq_adc !== undefined ? Number(row.mq_adc) : null,
    mq_warmup: Boolean(row.mq_warmup),
    suhu: row.suhu !== null && row.suhu !== undefined ? Number(row.suhu) : null,
    kelembapan: row.kelembapan !== null && row.kelembapan !== undefined ? Number(row.kelembapan) : null,
    skor_polusi: row.skor_polusi !== null && row.skor_polusi !== undefined ? Number(row.skor_polusi) : null,
    status_udara: row.status_udara || 'BELUM_TERKALIBRASI',
    data_quality: row.data_quality || 'uncalibrated_estimate',
    source_channel: row.source_channel || 'http',
    rssi: row.rssi !== null && row.rssi !== undefined ? Number(row.rssi) : null,
    measured_at: measuredIso,
    waktu: measuredIso,
  };
}

export function serializeDevice(row, latestReading = null, offlineThresholdSec = 60, statusEvalFn = null) {
  const lastSeenIso = toIsoUtc(row.last_seen_at);
  const statusObj = statusEvalFn
    ? statusEvalFn(row.last_seen_at, offlineThresholdSec)
    : { status: 'unknown', label: 'Belum Ada Data', online: false, ageSeconds: null };

  return {
    device_id: row.device_id,
    name: row.name,
    location_name: row.location_name || 'Belum Dikonfigurasi',
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    has_coordinates: row.latitude !== null && row.latitude !== undefined && row.longitude !== null && row.longitude !== undefined,
    is_allowed: Boolean(row.is_allowed),
    calibration_status: row.calibration_status || 'uncalibrated',
    pm25_calibration_note: row.pm25_calibration_note || null,
    mq135_calibration_note: row.mq135_calibration_note || null,
    firmware_version: row.firmware_version || null,
    last_seen_at: lastSeenIso,
    last_rssi: row.last_rssi !== null && row.last_rssi !== undefined ? Number(row.last_rssi) : null,
    status: statusObj.status,
    status_label: statusObj.label,
    online: statusObj.online,
    age_seconds: statusObj.ageSeconds,
    latest_reading: latestReading ? serializeReading(latestReading) : null,
  };
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Prevent CSV formula injection in Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
