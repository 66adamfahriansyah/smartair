<?php
require_once __DIR__ . '/../config/koneksi.php';

echo "Running Database Schema Updates...\n";

// 1. Add device_id column to tb_telemetry if not exists
$checkDeviceId = $conn->query("
    SELECT COUNT(*) AS cnt FROM information_schema.columns 
    WHERE table_schema = DATABASE() AND table_name = 'tb_telemetry' AND column_name = 'device_id'
")->fetch_assoc()['cnt'];

if ($checkDeviceId == 0) {
    $conn->query("ALTER TABLE tb_telemetry ADD COLUMN device_id VARCHAR(32) NOT NULL DEFAULT 'node001' AFTER id");
    echo "[OK] Column 'device_id' added to tb_telemetry.\n";
} else {
    echo "[SKIP] Column 'device_id' already exists.\n";
}

// 2. Add composite index on (device_id, waktu)
$checkIdx = $conn->query("
    SELECT COUNT(*) AS cnt FROM information_schema.statistics 
    WHERE table_schema = DATABASE() AND table_name = 'tb_telemetry' AND index_name = 'idx_telemetry_device_waktu'
")->fetch_assoc()['cnt'];

if ($checkIdx == 0) {
    $conn->query("ALTER TABLE tb_telemetry ADD INDEX idx_telemetry_device_waktu (device_id, waktu)");
    echo "[OK] Index 'idx_telemetry_device_waktu' created.\n";
} else {
    echo "[SKIP] Index 'idx_telemetry_device_waktu' already exists.\n";
}

// 3. Add username and password to tb_mqtt_settings if not exists
$checkUser = $conn->query("
    SELECT COUNT(*) AS cnt FROM information_schema.columns 
    WHERE table_schema = DATABASE() AND table_name = 'tb_mqtt_settings' AND column_name = 'username'
")->fetch_assoc()['cnt'];

if ($checkUser == 0) {
    $conn->query("ALTER TABLE tb_mqtt_settings ADD COLUMN username VARCHAR(64) NULL AFTER client_id");
    echo "[OK] Column 'username' added to tb_mqtt_settings.\n";
} else {
    echo "[SKIP] Column 'username' already exists in tb_mqtt_settings.\n";
}

$checkPass = $conn->query("
    SELECT COUNT(*) AS cnt FROM information_schema.columns 
    WHERE table_schema = DATABASE() AND table_name = 'tb_mqtt_settings' AND column_name = 'password'
")->fetch_assoc()['cnt'];

if ($checkPass == 0) {
    $conn->query("ALTER TABLE tb_mqtt_settings ADD COLUMN password VARCHAR(128) NULL AFTER username");
    echo "[OK] Column 'password' added to tb_mqtt_settings.\n";
} else {
    echo "[SKIP] Column 'password' already exists in tb_mqtt_settings.\n";
}

// 4. Create summary table tb_telemetry_summary_hourly if not exists
$createSummary = "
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
";

$conn->query($createSummary);
echo "[OK] Table 'tb_telemetry_summary_hourly' checked/created.\n";

echo "All Database Schema Updates Complete!\n";
