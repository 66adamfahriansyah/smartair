<?php
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/koneksi.php";

try {
    $stmt = $conn->prepare(
        "SELECT id, pm25, gas_ppm, mq_indeks, mq_adc, suhu, kelembapan,
                skor_polusi, status_udara, rssi, waktu
         FROM tb_telemetry
         ORDER BY id DESC
         LIMIT 60"
    );
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $row["jam"] = date("H:i:s", strtotime($row["waktu"]));
        $rows[] = $row;
    }
    $latest = count($rows) ? $rows[0] : null;
    $history = array_reverse($rows);
    $lastSeen = $latest ? strtotime($latest["waktu"]) : null;

    echo json_encode([
        "latest" => $latest,
        "history" => $history,
        "device_online" => $lastSeen !== null && (time() - $lastSeen) <= 15
    ]);
} catch (mysqli_sql_exception $error) {
    error_log("SmartAir latest query failed: " . $error->getMessage());
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Gagal mengambil data sensor. Periksa skema database."]);
}
