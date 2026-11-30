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

function historyError($status, $message) {
    http_response_code($status);
    echo json_encode(["status" => "error", "message" => $message]);
    exit;
}

$start = isset($_GET["start"]) && is_string($_GET["start"]) ? trim($_GET["start"]) : "";
$end = isset($_GET["end"]) && is_string($_GET["end"]) ? trim($_GET["end"]) : "";
$parameter = isset($_GET["parameter"]) && is_string($_GET["parameter"]) ? trim($_GET["parameter"]) : "all";
$page = isset($_GET["page"]) && is_scalar($_GET["page"])
    ? filter_var($_GET["page"], FILTER_VALIDATE_INT)
    : (isset($_GET["page"]) ? false : 1);
$perPage = isset($_GET["per_page"]) && is_scalar($_GET["per_page"])
    ? min(100, max(5, (int)$_GET["per_page"]))
    : 10;

$allowedParameters = ["all", "pm25", "mq_indeks", "suhu", "kelembapan"];

function validDateString($value) {
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) return false;
    $date = DateTime::createFromFormat("!Y-m-d", $value);
    return $date && $date->format("Y-m-d") === $value;
}

// Default to past 30 days if not set
if (empty($start) && empty($end)) {
    $end = date("Y-m-d");
    $start = date("Y-m-d", strtotime("-29 days"));
}

if (!validDateString($start) ||
    !validDateString($end) ||
    $start > $end ||
    !in_array($parameter, $allowedParameters, true) ||
    $page === false || $page < 1) {
    historyError(400, "Rentang tanggal, parameter, atau halaman tidak valid");
}

$offset = ($page - 1) * $perPage;
if ($offset > 1000000) {
    historyError(400, "Nomor halaman terlalu besar");
}

try {
    // 1. Total row count
    $countStmt = $conn->prepare(
        "SELECT COUNT(*) AS total FROM tb_telemetry
         WHERE waktu >= ? AND waktu < DATE_ADD(?, INTERVAL 1 DAY)"
    );
    $countStmt->bind_param("ss", $start, $end);
    $countStmt->execute();
    $total = (int)$countStmt->get_result()->fetch_assoc()["total"];

    // 2. Summary stats for the date range
    $statsStmt = $conn->prepare(
        "SELECT 
            AVG(pm25) AS avg_pm25, MIN(pm25) AS min_pm25, MAX(pm25) AS max_pm25,
            AVG(suhu) AS avg_suhu, MIN(suhu) AS min_suhu, MAX(suhu) AS max_suhu,
            AVG(kelembapan) AS avg_kelembapan, MIN(kelembapan) AS min_kelembapan, MAX(kelembapan) AS max_kelembapan,
            AVG(mq_indeks) AS avg_mq_indeks, MIN(mq_indeks) AS min_mq_indeks, MAX(mq_indeks) AS max_mq_indeks
         FROM tb_telemetry
         WHERE waktu >= ? AND waktu < DATE_ADD(?, INTERVAL 1 DAY)"
    );
    $statsStmt->bind_param("ss", $start, $end);
    $statsStmt->execute();
    $stats = $statsStmt->get_result()->fetch_assoc();

    // 3. Paginated table rows (newest first)
    $sql = "SELECT id, pm25, gas_ppm, mq_indeks, mq_adc, suhu, kelembapan,
                   skor_polusi, status_udara, rssi, waktu
            FROM tb_telemetry
            WHERE waktu >= ? AND waktu < DATE_ADD(?, INTERVAL 1 DAY)
            ORDER BY waktu DESC, id DESC
            LIMIT ? OFFSET ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("ssii", $start, $end, $perPage, $offset);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $row["jam"] = date("H:i", strtotime($row["waktu"]));
        $row["tanggal_jam"] = date("d/m/Y H:i", strtotime($row["waktu"]));
        $rows[] = $row;
    }

    // 4. Sampled data for history chart (up to 40 evenly spaced points across range)
    $chartPoints = [];
    if ($total > 0) {
        $sampleLimit = 40;
        if ($total <= $sampleLimit) {
            // Take all rows chronologically
            $chartStmt = $conn->prepare(
                "SELECT id, pm25, suhu, kelembapan, mq_indeks, waktu
                 FROM tb_telemetry
                 WHERE waktu >= ? AND waktu < DATE_ADD(?, INTERVAL 1 DAY)
                 ORDER BY waktu ASC, id ASC"
            );
            $chartStmt->bind_param("ss", $start, $end);
            $chartStmt->execute();
            $cRes = $chartStmt->get_result();
            while ($cRow = $cRes->fetch_assoc()) {
                $cRow["label"] = date("d/m H:i", strtotime($cRow["waktu"]));
                $chartPoints[] = $cRow;
            }
        } else {
            // Aggregate or sample chronologically across intervals
            $step = max(1, (int)floor($total / $sampleLimit));
            $chartStmt = $conn->prepare(
                "SELECT id, pm25, suhu, kelembapan, mq_indeks, waktu
                 FROM (
                     SELECT id, pm25, suhu, kelembapan, mq_indeks, waktu,
                            ROW_NUMBER() OVER (ORDER BY waktu ASC, id ASC) AS rn
                     FROM tb_telemetry
                     WHERE waktu >= ? AND waktu < DATE_ADD(?, INTERVAL 1 DAY)
                 ) sub
                 WHERE (rn - 1) % ? = 0
                 LIMIT 50"
            );
            $chartStmt->bind_param("ssi", $start, $end, $step);
            $chartStmt->execute();
            $cRes = $chartStmt->get_result();
            while ($cRow = $cRes->fetch_assoc()) {
                $cRow["label"] = date("d/m", strtotime($cRow["waktu"]));
                $chartPoints[] = $cRow;
            }
        }
    }

    echo json_encode([
        "rows" => $rows,
        "total" => $total,
        "page" => $page,
        "per_page" => $perPage,
        "parameter" => $parameter,
        "stats" => [
            "pm25" => [
                "avg" => $stats["avg_pm25"] !== null ? round((float)$stats["avg_pm25"], 1) : null,
                "min" => $stats["min_pm25"] !== null ? round((float)$stats["min_pm25"], 1) : null,
                "max" => $stats["max_pm25"] !== null ? round((float)$stats["max_pm25"], 1) : null,
            ],
            "suhu" => [
                "avg" => $stats["avg_suhu"] !== null ? round((float)$stats["avg_suhu"], 1) : null,
                "min" => $stats["min_suhu"] !== null ? round((float)$stats["min_suhu"], 1) : null,
                "max" => $stats["max_suhu"] !== null ? round((float)$stats["max_suhu"], 1) : null,
            ],
            "kelembapan" => [
                "avg" => $stats["avg_kelembapan"] !== null ? round((float)$stats["avg_kelembapan"], 1) : null,
                "min" => $stats["min_kelembapan"] !== null ? round((float)$stats["min_kelembapan"], 1) : null,
                "max" => $stats["max_kelembapan"] !== null ? round((float)$stats["max_kelembapan"], 1) : null,
            ],
            "mq_indeks" => [
                "avg" => $stats["avg_mq_indeks"] !== null ? round((float)$stats["avg_mq_indeks"], 1) : null,
                "min" => $stats["min_mq_indeks"] !== null ? round((float)$stats["min_mq_indeks"], 1) : null,
                "max" => $stats["max_mq_indeks"] !== null ? round((float)$stats["max_mq_indeks"], 1) : null,
            ]
        ],
        "chart_data" => $chartPoints
    ]);
} catch (mysqli_sql_exception $error) {
    error_log("SmartAir history query failed: " . $error->getMessage());
    historyError(500, "Gagal mengambil riwayat. Periksa skema database: " . $error->getMessage());
}
