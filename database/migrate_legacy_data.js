import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import { buildDatabaseOptions } from '../backend/config/db.js';
import { getEnvConfig } from '../backend/config/env.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrateLegacyData() {
  const targetOptions = buildDatabaseOptions(getEnvConfig());
  if (!targetOptions) {
    console.error('[ERROR] Target TiDB Cloud belum dikonfigurasi di .env.');
    process.exit(1);
  }

  const legacyOptions = {
    host: process.env.LEGACY_DATABASE_HOST || 'localhost',
    port: Number.parseInt(process.env.LEGACY_DATABASE_PORT || '3306', 10),
    user: process.env.LEGACY_DATABASE_USER || 'root',
    password: process.env.LEGACY_DATABASE_PASSWORD || '',
    database: process.env.LEGACY_DATABASE_NAME || 'db_smartair',
    connectTimeout: 8000,
    timezone: 'Z',
  };

  console.log(`Membuka koneksi MySQL lama (${legacyOptions.host}:${legacyOptions.port}/${legacyOptions.database})...`);
  const legacyConn = await mysql.createConnection(legacyOptions);
  const targetConn = await mysql.createConnection({
    host: targetOptions.host,
    port: targetOptions.port,
    user: targetOptions.user,
    password: targetOptions.password,
    database: targetOptions.database,
    ssl: targetOptions.ssl,
    timezone: 'Z',
  });

  try {
    // 1. Backup data lama ke JSON sebelum migrasi
    const [legacyRows] = await legacyConn.query(
      'SELECT id, device_id, pm25, gas_ppm, mq_indeks, mq_adc, suhu, kelembapan, skor_polusi, status_udara, rssi, waktu FROM tb_telemetry ORDER BY id ASC'
    );
    const [legacySettings] = await legacyConn.query(
      'SELECT broker_host, esp_port, websocket_port, topic_publish, topic_subscribe, client_id, pm25_index_cap FROM tb_mqtt_settings WHERE id = 1'
    );

    const backupDir = path.join(__dirname, 'backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(backupDir, `legacy_backup_${stamp}.json`);
    fs.writeFileSync(
      backupFile,
      JSON.stringify({ exportedAt: new Date().toISOString(), telemetryCount: legacyRows.length, telemetry: legacyRows, settings: legacySettings }, null, 2)
    );
    console.log(`[BACKUP] Tersimpan ${legacyRows.length} baris ke ${backupFile}`);

    // 2. Pastikan seluruh device_id terdaftar pada tabel devices TiDB Cloud
    const uniqueDevices = [...new Set(legacyRows.map((r) => r.device_id || 'node001'))];
    for (const devId of uniqueDevices) {
      await targetConn.execute(
        `INSERT IGNORE INTO devices (device_id, name, location_name, is_allowed, calibration_status)
         VALUES (?, ?, 'Dimigrasi dari DB Lama', 1, 'uncalibrated')`,
        [devId, `SmartAir ${devId}`]
      );
    }

    // 3. Sinkronkan pengaturan non-rahasia bila tersedia
    if (legacySettings.length > 0) {
      const s = legacySettings[0];
      await targetConn.execute(
        `UPDATE system_settings
         SET mqtt_broker_host = ?, mqtt_esp_port = ?, mqtt_websocket_port = ?,
             mqtt_topic_publish = ?, mqtt_topic_subscribe = ?, mqtt_client_id = ?,
             pm25_index_cap = ?
         WHERE id = 1`,
        [
          s.broker_host,
          s.esp_port,
          s.websocket_port,
          s.topic_publish,
          s.topic_subscribe,
          s.client_id,
          s.pm25_index_cap || 150,
        ]
      );
      console.log('[OK] Pengaturan MQTT non-rahasia disinkronkan ke system_settings.');
    }

    // 4. Migrasi data sensor_readings secara idempotent memakai client_msg_id = 'legacy-<id>'
    const batchSize = 200;
    let migrated = 0;
    for (let i = 0; i < legacyRows.length; i += batchSize) {
      const batch = legacyRows.slice(i, i + batchSize);
      for (const row of batch) {
        const deviceId = row.device_id || 'node001';
        const clientMsgId = `legacy-${row.id}`;
        await targetConn.execute(
          `INSERT IGNORE INTO sensor_readings
           (device_id, client_msg_id, pm25, gas_ppm, mq_indeks, mq_adc, mq_warmup, suhu, kelembapan,
            skor_polusi, status_udara, data_quality, source_channel, rssi, measured_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'uncalibrated_estimate', 'migrated', ?, ?)`,
          [
            deviceId,
            clientMsgId,
            row.pm25,
            row.gas_ppm,
            row.mq_indeks,
            row.mq_adc,
            row.suhu,
            row.kelembapan,
            row.skor_polusi,
            row.status_udara || 'MIGRATED',
            row.rssi,
            row.waktu,
          ]
        );
        migrated += 1;
      }
      console.log(`[PROGRESS] Memproses ${Math.min(i + batchSize, legacyRows.length)}/${legacyRows.length} baris...`);
    }

    // 5. Perbarui last_seen_at di tabel devices
    await targetConn.execute(`
      UPDATE devices d
      SET last_seen_at = (
        SELECT MAX(sr.measured_at) FROM sensor_readings sr WHERE sr.device_id = d.device_id
      )
    `);

    // 6. Validasi jumlah record migrasi
    const [targetCountRows] = await targetConn.query(
      "SELECT COUNT(*) AS cnt FROM sensor_readings WHERE source_channel = 'migrated'"
    );
    const targetCount = targetCountRows[0]?.cnt || 0;
    console.log(`\n[VERIFIKASI] Sumber: ${legacyRows.length} baris | Target (migrated): ${targetCount} baris.`);
    if (targetCount >= legacyRows.length) {
      console.log('[SUCCESS] Migrasi data historis tervalidasi lengkap.');
    } else {
      console.warn('[WARN] Jumlah baris target lebih kecil dari sumber; periksa duplikat atau log error.');
    }
  } finally {
    await legacyConn.end();
    await targetConn.end();
  }
}

migrateLegacyData().catch((err) => {
  console.error('[FAILED] Migrasi data lama gagal:', err.message);
  process.exit(1);
});
