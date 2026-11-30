<?php
$host = getenv("SMARTAIR_DB_HOST") ?: "localhost";
$user = getenv("SMARTAIR_DB_USER") ?: "root";
$pass = getenv("SMARTAIR_DB_PASSWORD") ?: "";
$db   = getenv("SMARTAIR_DB_NAME") ?: "db_smartair";

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $conn = new mysqli($host, $user, $pass, $db);
    $conn->set_charset("utf8mb4");
} catch (mysqli_sql_exception $error) {
    error_log("SmartAir database connection failed: " . $error->getMessage());
    http_response_code(500);
    header("Content-Type: application/json; charset=utf-8");
    die(json_encode(["status" => "error", "message" => "Koneksi database gagal. Periksa konfigurasi MySQL XAMPP."]));
}
?>