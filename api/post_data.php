<?php
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/koneksi.php";

function respond($status, $payload) {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    header("Allow: POST");
    respond(405, ["status" => "error", "message" => "Gunakan metode POST"]);
}

$raw = file_get_contents("php://input");
$input = json_decode($raw, true);
if (!is_array($input)) {
    $input = $_POST;
}

function numericValue($input, $key, $minimum, $maximum, $nullable = false) {
    if (!array_key_exists($key, $input) || $input[$key] === null || $input[$key] === "") {
        return $nullable ? null : false;
    }
    if (!is_numeric($input[$key])) {
        return false;
    }
    $value = (float)$input[$key];
    if (!is_finite($value) || $value < $minimum || $value > $maximum) {
        return false;
    }
    return $value;
}

$pm25 = numericValue($input, "pm25", 0, 10000);
$suhu = numericValue($input, "suhu", -50, 100, true);
$kelembapan = numericValue($input, "kelembapan", 0, 100, true);
$mqIndeks = numericValue($input, "mq_indeks", 0, 100, true);
$mqAdc = numericValue($input, "mq_adc", 0, 4095, true);
$gasPpm = numericValue($input, "gas_ppm", 0, 100000, true);
$rssi = numericValue($input, "rssi", -127, 0, true);
$deviceId = isset($input["device_id"]) && is_string($input["device_id"]) && preg_match('/^[A-Za-z0-9_-]{1,32}$/', trim($input["device_id"]))
    ? trim($input["device_id"])
    : "node001";

if ($pm25 === false || $suhu === false || $kelembapan === false ||
    $mqIndeks === false || $mqAdc === false || $gasPpm === false || $rssi === false) {
    respond(400, ["status" => "error", "message" => "Payload sensor tidak valid atau di luar rentang"]);
}

if ($gasPpm === null &&
    (!array_key_exists("suhu", $input) || !array_key_exists("kelembapan", $input) ||
     !array_key_exists("mq_adc", $input) || !array_key_exists("mq_indeks", $input) || $mqAdc === null)) {
    respond(400, ["status" => "error", "message" => "Payload MQTT tidak sesuai format sketch ESP32"]);
}

if ($gasPpm !== null && ($suhu === null || $kelembapan === null)) {
    respond(400, ["status" => "error", "message" => "Payload gas_ppm lama juga memerlukan suhu dan kelembapan"]);
}

function hitungSkorPm25($value, $cap) {
    if ($value <= 15.5) return ($value / 15.5) * 33;
    if ($value <= 55.4) return 33 + (($value - 15.5) / (55.4 - 15.5)) * 33;
    return min(100, 66 + (($value - 55.4) / ($cap - 55.4)) * 34);
}

function hitungSkorGasPpm($value) {
    if ($value <= 100) return ($value / 100) * 33;
    if ($value <= 300) return 33 + (($value - 100) / 200) * 33;
    return min(100, 66 + (($value - 300) / 300) * 34);
}

function hitungSkorSuhu($value) {
    if ($value <= 30) return 20;
    if ($value <= 35) return 50;
    return 100;
}

function hitungSkorKelembapan($value) {
    if ($value >= 40 && $value <= 60) return 20;
    if ($value > 60 && $value <= 80) return 50;
    return 85;
}

try {
    $settingsStmt = $conn->prepare("SELECT pm25_index_cap FROM tb_mqtt_settings WHERE id = ?");
    $settingsId = 1;
    $settingsStmt->bind_param("i", $settingsId);
    $settingsStmt->execute();
    $settingsResult = $settingsStmt->get_result();
    $settingsRow = $settingsResult->fetch_assoc();
    if (!$settingsRow) {
        respond(500, ["status" => "error", "message" => "Konfigurasi indeks belum tersedia. Jalankan database/setup.sql."]);
    }
    $pm25Cap = (float)$settingsRow["pm25_index_cap"];
    if ($pm25Cap <= 55.4) {
        respond(500, ["status" => "error", "message" => "Batas indeks PM2.5 pada konfigurasi tidak valid."]);
    }

    if ($gasPpm !== null) {
        $score = round(
            0.50 * hitungSkorPm25($pm25, $pm25Cap) +
            0.30 * hitungSkorGasPpm($gasPpm) +
            0.10 * hitungSkorSuhu($suhu) +
            0.10 * hitungSkorKelembapan($kelembapan)
        );
        if (($pm25 > 55.4 || $gasPpm > 300) && $score < 67) {
            $score = 67;
        }
    } else {
        $score = round(hitungSkorPm25($pm25, $pm25Cap));
    }

    $airStatus = $score <= 33 ? "AMAN" : ($score <= 66 ? "WASPADA" : "BAHAYA");
    $rssi = $rssi === null ? null : (int)$rssi;
    $mqIndeks = $mqIndeks === null ? null : (int)$mqIndeks;
    $mqAdc = $mqAdc === null ? null : (int)$mqAdc;

    $stmt = $conn->prepare(
        "INSERT INTO tb_telemetry
        (device_id, pm25, gas_ppm, mq_indeks, mq_adc, suhu, kelembapan, skor_polusi, status_udara, rssi)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmt->bind_param(
        "sddiiddisi",
        $deviceId,
        $pm25,
        $gasPpm,
        $mqIndeks,
        $mqAdc,
        $suhu,
        $kelembapan,
        $score,
        $airStatus,
        $rssi
    );
    $stmt->execute();
    respond(201, [
        "status" => "success",
        "skor_polusi" => $score,
        "status_udara" => $airStatus
    ]);
} catch (mysqli_sql_exception $error) {
    error_log("SmartAir telemetry insert failed: " . $error->getMessage());
    respond(500, ["status" => "error", "message" => "Gagal menyimpan data sensor. Periksa skema database."]);
}
