-- ============================================================================
-- SmartAir Node — Skema Database TiDB Cloud (Kompatibel MySQL 8 / TiDB)
-- ============================================================================

CREATE TABLE IF NOT EXISTS devices (
  device_id VARCHAR(32) NOT NULL,
  name VARCHAR(100) NOT NULL,
  location_name VARCHAR(150) NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  is_allowed TINYINT(1) NOT NULL DEFAULT 1,
  calibration_status ENUM('uncalibrated', 'field_adjusted', 'lab_calibrated') NOT NULL DEFAULT 'uncalibrated',
  pm25_calibration_note VARCHAR(255) NULL,
  mq135_calibration_note VARCHAR(255) NULL,
  firmware_version VARCHAR(32) NULL,
  last_seen_at DATETIME NULL,
  last_rssi SMALLINT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (device_id),
  KEY idx_devices_allowed (is_allowed),
  KEY idx_devices_last_seen (last_seen_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sensor_readings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id VARCHAR(32) NOT NULL,
  client_msg_id VARCHAR(64) NULL,
  pm25 DECIMAL(8, 2) NOT NULL,
  pm25_raw_voltage DECIMAL(6, 4) NULL,
  gas_ppm DECIMAL(10, 2) NULL,
  mq_indeks SMALLINT UNSIGNED NULL,
  mq_adc SMALLINT UNSIGNED NULL,
  mq_warmup TINYINT(1) NOT NULL DEFAULT 0,
  suhu DECIMAL(6, 2) NULL,
  kelembapan DECIMAL(6, 2) NULL,
  skor_polusi TINYINT UNSIGNED NULL,
  status_udara VARCHAR(32) NOT NULL DEFAULT 'PERLU_KALIBRASI',
  data_quality ENUM('valid', 'suspect', 'uncalibrated_estimate') NOT NULL DEFAULT 'uncalibrated_estimate',
  source_channel ENUM('http', 'mqtt_bridge', 'migrated') NOT NULL DEFAULT 'http',
  rssi SMALLINT NULL,
  measured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_device_msg (device_id, client_msg_id),
  KEY idx_readings_measured_at (measured_at),
  KEY idx_readings_device_time (device_id, measured_at),
  CONSTRAINT fk_readings_device FOREIGN KEY (device_id)
    REFERENCES devices (device_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id VARCHAR(32) NOT NULL,
  reading_id BIGINT UNSIGNED NULL,
  parameter VARCHAR(32) NOT NULL,
  alert_type ENUM('warning', 'critical', 'device_offline', 'device_online', 'recovery') NOT NULL,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  reading_value DECIMAL(10, 2) NULL,
  unit VARCHAR(24) NULL,
  threshold_value DECIMAL(10, 2) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_notif_created (created_at),
  KEY idx_notif_unread (is_read, created_at),
  KEY idx_notif_device (device_id, created_at),
  CONSTRAINT fk_notif_device FOREIGN KEY (device_id)
    REFERENCES devices (device_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_settings (
  id TINYINT UNSIGNED NOT NULL,
  refresh_interval_sec INT UNSIGNED NOT NULL DEFAULT 10,
  default_chart_range VARCHAR(16) NOT NULL DEFAULT '24h',
  display_density ENUM('comfortable', 'compact') NOT NULL DEFAULT 'comfortable',
  device_offline_seconds INT UNSIGNED NOT NULL DEFAULT 60,
  pm25_index_cap DECIMAL(8, 2) NOT NULL DEFAULT 150.00,
  pm25_warn_threshold DECIMAL(8, 2) NOT NULL DEFAULT 35.00,
  pm25_crit_threshold DECIMAL(8, 2) NOT NULL DEFAULT 55.40,
  mq_warn_threshold DECIMAL(8, 2) NOT NULL DEFAULT 70.00,
  temp_high_threshold DECIMAL(6, 2) NOT NULL DEFAULT 35.00,
  temp_low_threshold DECIMAL(6, 2) NOT NULL DEFAULT 18.00,
  humidity_high_threshold DECIMAL(6, 2) NOT NULL DEFAULT 80.00,
  humidity_low_threshold DECIMAL(6, 2) NOT NULL DEFAULT 30.00,
  allow_unregistered_devices TINYINT(1) NOT NULL DEFAULT 0,
  mqtt_enabled TINYINT(1) NOT NULL DEFAULT 1,
  mqtt_broker_host VARCHAR(253) NOT NULL DEFAULT 'broker.hivemq.com',
  mqtt_esp_port SMALLINT UNSIGNED NOT NULL DEFAULT 1883,
  mqtt_websocket_port SMALLINT UNSIGNED NOT NULL DEFAULT 8884,
  mqtt_topic_publish VARCHAR(200) NOT NULL DEFAULT 'smartair/node001/data',
  mqtt_topic_subscribe VARCHAR(200) NOT NULL DEFAULT 'smartair/node001/data',
  mqtt_client_id VARCHAR(64) NOT NULL DEFAULT 'smartair_web',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sensor_calibration_metadata (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id VARCHAR(32) NOT NULL,
  sensor_type ENUM('gp2y1010au0f', 'mq135', 'dht22') NOT NULL,
  calibration_status ENUM('uncalibrated', 'field_adjusted', 'lab_calibrated') NOT NULL DEFAULT 'uncalibrated',
  slope DECIMAL(12, 6) NULL,
  intercept DECIMAL(12, 6) NULL,
  reference_method VARCHAR(150) NULL,
  calibrated_at DATE NULL,
  notes TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_device_sensor (device_id, sensor_type),
  CONSTRAINT fk_cal_device FOREIGN KEY (device_id)
    REFERENCES devices (device_id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS telemetry_summary_hourly (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id VARCHAR(32) NOT NULL,
  tanggal DATE NOT NULL,
  jam TINYINT UNSIGNED NOT NULL,
  pm25_avg DECIMAL(8, 2) NOT NULL,
  pm25_min DECIMAL(8, 2) NOT NULL,
  pm25_max DECIMAL(8, 2) NOT NULL,
  suhu_avg DECIMAL(6, 2) NULL,
  kelembapan_avg DECIMAL(6, 2) NULL,
  mq_indeks_avg DECIMAL(6, 2) NULL,
  sample_count INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_device_jam (device_id, tanggal, jam),
  KEY idx_summary_tanggal (tanggal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed awal konfigurasi sistem (id=1) tanpa kredensial rahasia
INSERT IGNORE INTO system_settings (
  id, refresh_interval_sec, default_chart_range, display_density,
  device_offline_seconds, pm25_index_cap, pm25_warn_threshold, pm25_crit_threshold,
  mq_warn_threshold, temp_high_threshold, temp_low_threshold,
  humidity_high_threshold, humidity_low_threshold, allow_unregistered_devices,
  mqtt_enabled, mqtt_broker_host, mqtt_esp_port, mqtt_websocket_port,
  mqtt_topic_publish, mqtt_topic_subscribe, mqtt_client_id
) VALUES (
  1, 10, '24h', 'comfortable',
  60, 150.00, 35.00, 55.40,
  70.00, 35.00, 18.00,
  80.00, 30.00, 0,
  1, 'broker.hivemq.com', 1883, 8884,
  'smartair/node001/data', 'smartair/node001/data', 'smartair_web'
);

-- Seed metadata perangkat default node001 (koordinat sengaja NULL hingga dikonfigurasi)
INSERT IGNORE INTO devices (
  device_id, name, location_name, latitude, longitude,
  is_allowed, calibration_status, pm25_calibration_note, mq135_calibration_note
) VALUES (
  'node001',
  'SmartAir Node #001',
  'Belum Dikonfigurasi',
  NULL,
  NULL,
  1,
  'uncalibrated',
  'Sharp GP2Y1010AU0F estimasi optik; belum dikalibrasi terhadap alat referensi BAM/TEOM.',
  'MQ-135 indikator respons relatif SnO2; belum dikalibrasi ppm gas chamber.'
);

INSERT IGNORE INTO sensor_calibration_metadata (device_id, sensor_type, calibration_status, reference_method, notes) VALUES
  ('node001', 'gp2y1010au0f', 'uncalibrated', 'Estimasi linear datasheet (0.5V / 0.1 mg/m3)', 'Memerlukan kolokasi lapangan/BAM untuk validasi PM2.5'),
  ('node001', 'mq135', 'uncalibrated', 'Respons relatif SnO2 (ADC 12-bit / indeks 0-100)', 'Tidak diklaim sebagai ppm gas spesifik sebelum kalibrasi gas chamber'),
  ('node001', 'dht22', 'field_adjusted', 'Kalibrasi pabrik Aosong (±0.5°C, ±2%RH)', 'Sesuai datasheet pabrikan; bukan parameter pencemaran kimia');
