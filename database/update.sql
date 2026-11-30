-- ============================================================
-- PEMBARUAN SKEMA DATABASE SMARTAIR NODE
-- File: database/update.sql
-- Keterangan: Skrip migrasi tambahan untuk db_smartair.
-- Dijalankan pada database yang sudah berjalan tanpa menghapus data lama.
-- ============================================================

USE db_smartair;

-- 1. Penambahan identitas perangkat pada tabel telemetry
SET @has_device_id = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_telemetry'
    AND column_name = 'device_id'
);
SET @ddl_device_id = IF(@has_device_id = 0,
  'ALTER TABLE tb_telemetry ADD COLUMN device_id VARCHAR(32) NOT NULL DEFAULT \'node001\' AFTER id',
  'SELECT 1');
PREPARE stmt_dev FROM @ddl_device_id;
EXECUTE stmt_dev;
DEALLOCATE PREPARE stmt_dev;

-- 2. Penambahan indeks komposit untuk optimasi pencarian waktu dan perangkat
SET @has_idx_dev_waktu = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_telemetry'
    AND index_name = 'idx_telemetry_device_waktu'
);
SET @ddl_idx = IF(@has_idx_dev_waktu = 0,
  'ALTER TABLE tb_telemetry ADD INDEX idx_telemetry_device_waktu (device_id, waktu)',
  'SELECT 1');
PREPARE stmt_idx FROM @ddl_idx;
EXECUTE stmt_idx;
DEALLOCATE PREPARE stmt_idx;

-- 3. Penambahan kolom username dan password pada pengaturan MQTT
SET @has_username = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_mqtt_settings'
    AND column_name = 'username'
);
SET @ddl_user = IF(@has_username = 0,
  'ALTER TABLE tb_mqtt_settings ADD COLUMN username VARCHAR(64) NULL AFTER client_id',
  'SELECT 1');
PREPARE stmt_user FROM @ddl_user;
EXECUTE stmt_user;
DEALLOCATE PREPARE stmt_user;

SET @has_password = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_mqtt_settings'
    AND column_name = 'password'
);
SET @ddl_pass = IF(@has_password = 0,
  'ALTER TABLE tb_mqtt_settings ADD COLUMN password VARCHAR(128) NULL AFTER username',
  'SELECT 1');
PREPARE stmt_pass FROM @ddl_pass;
EXECUTE stmt_pass;
DEALLOCATE PREPARE stmt_pass;

-- 4. Tabel pemisahan ringkasan historis (agregasi per jam)
-- Digunakan untuk efisiensi penyimpanan dan rendering grafik jangka panjang
CREATE TABLE IF NOT EXISTS tb_telemetry_summary_hourly (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id VARCHAR(32) NOT NULL DEFAULT 'node001',
  tanggal DATE NOT NULL,
  jam TINYINT UNSIGNED NOT NULL,
  pm25_avg DOUBLE NOT NULL,
  pm25_min DOUBLE NOT NULL,
  pm25_max DOUBLE NOT NULL,
  suhu_avg DOUBLE NULL,
  kelembapan_avg DOUBLE NULL,
  mq_indeks_avg DOUBLE NULL,
  sample_count INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_device_jam (device_id, tanggal, jam),
  KEY idx_summary_tanggal (tanggal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
