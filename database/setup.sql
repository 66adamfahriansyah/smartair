CREATE DATABASE IF NOT EXISTS db_smartair
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE db_smartair;

CREATE TABLE IF NOT EXISTS tb_telemetry (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  device_id VARCHAR(32) NOT NULL DEFAULT 'node001',
  pm25 DOUBLE NOT NULL,
  gas_ppm DOUBLE NULL,
  mq_indeks SMALLINT UNSIGNED NULL,
  mq_adc SMALLINT UNSIGNED NULL,
  suhu DOUBLE NULL,
  kelembapan DOUBLE NULL,
  skor_polusi TINYINT UNSIGNED NOT NULL,
  status_udara VARCHAR(16) NOT NULL,
  rssi SMALLINT NULL,
  waktu TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_telemetry_waktu (waktu),
  KEY idx_telemetry_device_waktu (device_id, waktu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE tb_telemetry
  MODIFY COLUMN gas_ppm DOUBLE NULL,
  MODIFY COLUMN suhu DOUBLE NULL,
  MODIFY COLUMN kelembapan DOUBLE NULL,
  MODIFY COLUMN rssi SMALLINT NULL;

SET @has_device_id = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_telemetry'
    AND column_name = 'device_id'
);
SET @ddl_device_id = IF(@has_device_id = 0,
  'ALTER TABLE tb_telemetry ADD COLUMN device_id VARCHAR(32) NOT NULL DEFAULT \'node001\' AFTER id',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl_device_id;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

SET @has_idx_dev_waktu = (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_telemetry'
    AND index_name = 'idx_telemetry_device_waktu'
);
SET @ddl_idx = IF(@has_idx_dev_waktu = 0,
  'ALTER TABLE tb_telemetry ADD INDEX idx_telemetry_device_waktu (device_id, waktu)',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl_idx;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

SET @has_mq_indeks = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_telemetry'
    AND column_name = 'mq_indeks'
);
SET @ddl = IF(@has_mq_indeks = 0,
  'ALTER TABLE tb_telemetry ADD COLUMN mq_indeks SMALLINT UNSIGNED NULL AFTER gas_ppm',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

SET @has_mq_adc = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_telemetry'
    AND column_name = 'mq_adc'
);
SET @ddl = IF(@has_mq_adc = 0,
  'ALTER TABLE tb_telemetry ADD COLUMN mq_adc SMALLINT UNSIGNED NULL AFTER mq_indeks',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

CREATE TABLE IF NOT EXISTS tb_mqtt_settings (
  id TINYINT UNSIGNED NOT NULL,
  broker_host VARCHAR(253) NOT NULL,
  esp_port SMALLINT UNSIGNED NOT NULL,
  websocket_port SMALLINT UNSIGNED NOT NULL,
  topic_publish VARCHAR(200) NOT NULL,
  topic_subscribe VARCHAR(200) NOT NULL,
  client_id VARCHAR(64) NOT NULL,
  username VARCHAR(64) NULL,
  password VARCHAR(128) NULL,
  pm25_index_cap DOUBLE NOT NULL DEFAULT 150,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @has_username = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_mqtt_settings'
    AND column_name = 'username'
);
SET @ddl = IF(@has_username = 0,
  'ALTER TABLE tb_mqtt_settings ADD COLUMN username VARCHAR(64) NULL AFTER client_id',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

SET @has_password = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_mqtt_settings'
    AND column_name = 'password'
);
SET @ddl = IF(@has_password = 0,
  'ALTER TABLE tb_mqtt_settings ADD COLUMN password VARCHAR(128) NULL AFTER username',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

SET @has_pm25_index_cap = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'tb_mqtt_settings'
    AND column_name = 'pm25_index_cap'
);
SET @ddl = IF(@has_pm25_index_cap = 0,
  'ALTER TABLE tb_mqtt_settings ADD COLUMN pm25_index_cap DOUBLE NOT NULL DEFAULT 150 AFTER client_id',
  'SELECT 1');
PREPARE smartair_stmt FROM @ddl;
EXECUTE smartair_stmt;
DEALLOCATE PREPARE smartair_stmt;

INSERT IGNORE INTO tb_mqtt_settings
  (id, broker_host, esp_port, websocket_port, topic_publish, topic_subscribe, client_id, pm25_index_cap)
VALUES
  (1, 'broker.hivemq.com', 1883, 8884,
   'smartair/NAMAKAMU123/data', 'smartair/NAMAKAMU123/data', 'smartair_web', 150);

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
