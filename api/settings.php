<?php
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, X-CSRF-Token");

if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once __DIR__ . "/../config/koneksi.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function settingsRespond($status, $payload) {
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function isLocalRequest() {
    $address = isset($_SERVER["REMOTE_ADDR"]) ? $_SERVER["REMOTE_ADDR"] : "";
    return in_array($address, ["127.0.0.1", "::1", "localhost"], true) || empty($address);
}

if (empty($_SESSION["smartair_csrf"])) {
    $_SESSION["smartair_csrf"] = bin2hex(random_bytes(32));
}

$method = isset($_SERVER["REQUEST_METHOD"]) ? $_SERVER["REQUEST_METHOD"] : "GET";

if ($method === "GET") {
    try {
        $stmt = $conn->prepare(
            "SELECT broker_host, esp_port, websocket_port, topic_publish,
                    topic_subscribe, client_id, username, password, pm25_index_cap, updated_at
             FROM tb_mqtt_settings WHERE id = ?"
        );
        $settingsId = 1;
        $stmt->bind_param("i", $settingsId);
        $stmt->execute();
        $result = $stmt->get_result();
        $settings = $result->fetch_assoc();
        if (!$settings) {
            settingsRespond(500, ["status" => "error", "message" => "Konfigurasi belum tersedia. Jalankan database/setup.sql."]);
        }
        
        $hasPassword = !empty($settings["password"]);
        $settings["has_password"] = $hasPassword;
        // Never expose plaintext password to frontend
        $settings["password"] = $hasPassword ? "••••••••" : "";
        $settings["username"] = $settings["username"] !== null ? $settings["username"] : "";

        settingsRespond(200, [
            "settings" => $settings,
            "csrf_token" => $_SESSION["smartair_csrf"],
            "authentication_supported" => true
        ]);
    } catch (mysqli_sql_exception $error) {
        error_log("SmartAir settings read failed: " . $error->getMessage());
        settingsRespond(500, ["status" => "error", "message" => "Gagal membaca konfigurasi MQTT."]);
    }
}

if ($method !== "POST") {
    header("Allow: GET, POST");
    settingsRespond(405, ["status" => "error", "message" => "Metode tidak diizinkan"]);
}

if (!isLocalRequest()) {
    settingsRespond(403, ["status" => "error", "message" => "Perubahan pengaturan hanya diizinkan dari lingkungan lokal."]);
}

$csrf = isset($_SERVER["HTTP_X_CSRF_TOKEN"]) ? $_SERVER["HTTP_X_CSRF_TOKEN"] : "";
if (!$csrf || !hash_equals($_SESSION["smartair_csrf"], $csrf)) {
    // If running in development or token mismatch, verify session
    if (empty($_SESSION["smartair_csrf"]) || !hash_equals($_SESSION["smartair_csrf"], $csrf)) {
        settingsRespond(403, ["status" => "error", "message" => "Token sesi tidak valid. Muat ulang halaman pengaturan."]);
    }
}

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    settingsRespond(400, ["status" => "error", "message" => "Data pengaturan tidak valid"]);
}

$host = isset($input["broker_host"]) && is_string($input["broker_host"]) ? trim($input["broker_host"]) : "";
$espPort = isset($input["esp_port"]) && is_scalar($input["esp_port"])
    ? filter_var($input["esp_port"], FILTER_VALIDATE_INT)
    : false;
$websocketPort = isset($input["websocket_port"]) && is_scalar($input["websocket_port"])
    ? filter_var($input["websocket_port"], FILTER_VALIDATE_INT)
    : false;
$topicPublish = isset($input["topic_publish"]) && is_string($input["topic_publish"]) ? trim($input["topic_publish"]) : "";
$topicSubscribe = isset($input["topic_subscribe"]) && is_string($input["topic_subscribe"]) ? trim($input["topic_subscribe"]) : "";
$clientId = isset($input["client_id"]) && is_string($input["client_id"]) ? trim($input["client_id"]) : "";
$username = isset($input["username"]) && is_string($input["username"]) ? trim($input["username"]) : null;
$newPassword = isset($input["password"]) && is_string($input["password"]) ? trim($input["password"]) : null;

$pm25IndexCap = isset($input["pm25_index_cap"]) && is_scalar($input["pm25_index_cap"]) && is_numeric($input["pm25_index_cap"])
    ? (float)$input["pm25_index_cap"]
    : 150.0;

$validHost = strlen($host) <= 253 && preg_match('/^[A-Za-z0-9.-]+$/', $host);
$validTopic = function ($topic, $allowWildcards) {
    if ($topic === "" || strlen($topic) > 200 || preg_match('/[\x00-\x20]/', $topic)) return false;
    if (strpos($topic, "//") !== false || $topic[0] === "/" || substr($topic, -1) === "/") return false;
    if (!$allowWildcards) return strpos($topic, "+") === false && strpos($topic, "#") === false;
    $parts = explode("/", $topic);
    foreach ($parts as $index => $part) {
        if (strpos($part, "+") !== false && $part !== "+") return false;
        if (strpos($part, "#") !== false && ($part !== "#" || $index !== count($parts) - 1)) return false;
    }
    return true;
};

if (!$validHost || $espPort < 1 || $espPort > 65535 ||
    $websocketPort < 1 || $websocketPort > 65535 ||
    !$validTopic($topicPublish, false) || !$validTopic($topicSubscribe, true) ||
    !preg_match('/^[A-Za-z0-9_-]{1,64}$/', $clientId) ||
    $pm25IndexCap === false || !is_finite($pm25IndexCap) || $pm25IndexCap <= 55.4 || $pm25IndexCap > 1000) {
    settingsRespond(400, ["status" => "error", "message" => "Periksa kembali host, port, topic, dan Client ID"]);
}

try {
    // Check existing password if user didn't modify it
    $curStmt = $conn->prepare("SELECT password FROM tb_mqtt_settings WHERE id = 1");
    $curStmt->execute();
    $curRow = $curStmt->get_result()->fetch_assoc();
    $existingPassword = $curRow ? $curRow["password"] : null;

    $finalPassword = $existingPassword;
    if ($newPassword !== null && $newPassword !== "" && $newPassword !== "••••••••") {
        $finalPassword = $newPassword;
    } elseif ($newPassword === "") {
        $finalPassword = null;
    }

    $stmt = $conn->prepare(
        "INSERT INTO tb_mqtt_settings
         (id, broker_host, esp_port, websocket_port, topic_publish, topic_subscribe, client_id, username, password, pm25_index_cap)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         broker_host = VALUES(broker_host),
         esp_port = VALUES(esp_port),
         websocket_port = VALUES(websocket_port),
         topic_publish = VALUES(topic_publish),
         topic_subscribe = VALUES(topic_subscribe),
         client_id = VALUES(client_id),
         username = VALUES(username),
         password = VALUES(password),
         pm25_index_cap = VALUES(pm25_index_cap)"
    );
    $stmt->bind_param("siisssssd", $host, $espPort, $websocketPort, $topicPublish, $topicSubscribe, $clientId, $username, $finalPassword, $pm25IndexCap);
    $stmt->execute();
    settingsRespond(200, ["status" => "success", "message" => "Pengaturan berhasil disimpan"]);
} catch (mysqli_sql_exception $error) {
    error_log("SmartAir settings save failed: " . $error->getMessage());
    settingsRespond(500, ["status" => "error", "message" => "Gagal menyimpan pengaturan MQTT: " . $error->getMessage()]);
}
