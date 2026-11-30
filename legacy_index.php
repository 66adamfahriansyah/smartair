<?php
$pages = [
    "beranda" => "Beranda",
    "monitoring" => "Monitoring",
    "riwayat" => "Riwayat Data",
    "pengaturan" => "Pengaturan",
    "tentang" => "Tentang"
];
$page = isset($_GET["halaman"]) ? $_GET["halaman"] : "beranda";
if (!isset($pages[$page])) {
    http_response_code(404);
    $page = "beranda";
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#f4fbf7">
    <title><?= htmlspecialchars($pages[$page], ENT_QUOTES, "UTF-8") ?> — SmartAir Node</title>
    <link rel="stylesheet" href="assets/css/style.css?v=<?= filemtime(__DIR__ . "/assets/css/style.css") ?>">
    <?php if ($page === "monitoring" || $page === "riwayat"): ?>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <?php endif; ?>
    <?php if ($page === "monitoring"): ?>
        <script src="https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js"></script>
    <?php endif; ?>
</head>
<body data-page="<?= htmlspecialchars($page, ENT_QUOTES, "UTF-8") ?>">
    <header class="site-header">
        <a class="brand" href="?halaman=beranda" aria-label="SmartAir Node, Beranda">
            <span class="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                    <path d="M7 29c7-8 13 8 20 0s13 8 20 0M7 37c7-8 13 8 20 0s13 8 20 0" />
                    <path d="M23 20c0-7 5-12 13-13 0 8-4 13-12 14M22 22l10-10" />
                </svg>
            </span>
            <span class="brand-name">SmartAir <b>Node</b></span>
        </a>
        <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav">
            <span></span><span></span><span></span><span class="sr-only">Buka navigasi</span>
        </button>
        <nav class="main-nav" id="main-nav" aria-label="Navigasi utama">
            <?php foreach ($pages as $key => $label): ?>
                <a href="?halaman=<?= urlencode($key) ?>"
                   class="<?= $page === $key ? "active" : "" ?>"
                   <?= $page === $key ? 'aria-current="page"' : "" ?>>
                    <?= htmlspecialchars($label, ENT_QUOTES, "UTF-8") ?>
                </a>
            <?php endforeach; ?>
        </nav>
    </header>

    <main>
        <?php if ($page === "beranda"): ?>
            <section class="landing-hero">
                <div class="landing-copy">
                    <p class="eyebrow"><span class="eyebrow-dot"></span> Pemantauan udara berbasis IoT</p>
                    <h1>Kenali Kualitas Udara <span>di Sekitarmu</span></h1>
                    <p class="lead">SmartAir Node membantu memantau perubahan PM2.5 secara berkala di lingkungan sekolah dan kampus.</p>
                    <div class="hero-actions">
                        <a class="button button-primary" href="?halaman=monitoring">Mulai Monitoring <span aria-hidden="true">→</span></a>
                        <a class="button button-secondary" href="?halaman=tentang">Pelajari Sistem</a>
                    </div>
                    <p class="disclaimer">Pembacaan Sharp merupakan estimasi prototipe dan belum tervalidasi terhadap alat ukur referensi.</p>
                </div>
                <div class="node-illustration" aria-label="Ilustrasi alur sensor SmartAir Node">
                    <div class="illustration-sun"></div>
                    <div class="illustration-hill hill-back"></div>
                    <div class="illustration-hill hill-front"></div>
                    <div class="sensor-device">
                        <div class="device-cap"></div>
                        <div class="device-screen"><span>SMARTAIR</span><b>PM2.5&nbsp; --</b><small>Sensor node</small></div>
                        <div class="device-wave">〰</div>
                        <div class="device-leg"></div>
                    </div>
                    <div class="floating-chip chip-one"><span class="chip-dot"></span> ESP32</div>
                    <div class="floating-chip chip-two"><span class="chip-dot"></span> MQTT</div>
                    <div class="illustration-ground"></div>
                    <span class="illustration-leaf leaf-one"></span>
                    <span class="illustration-leaf leaf-two"></span>
                </div>
            </section>

            <section class="feature-strip" aria-label="Fitur utama">
                <div><span class="feature-icon">◉</span><span><b>Pemantauan berkala</b><small>Data sensor melalui MQTT</small></span></div>
                <div><span class="feature-icon">▤</span><span><b>Riwayat tersimpan</b><small>Data masuk ke MySQL</small></span></div>
                <div><span class="feature-icon">⌁</span><span><b>Informasi perangkat</b><small>Status berdasarkan data terbaru</small></span></div>
            </section>

            <section class="section-block">
                <div class="section-heading">
                    <p class="eyebrow">Mengenal SmartAir Node</p>
                    <h2>Data lingkungan yang lebih mudah dipahami</h2>
                    <p>Node membaca beberapa sensor, mengirimkan payload melalui broker MQTT, lalu halaman Monitoring meneruskan data yang diterima ke API PHP untuk disimpan.</p>
                </div>
                <div class="process-grid">
                    <article class="process-card"><span class="process-number">01</span><div class="process-symbol">⌁</div><h3>Sensor membaca</h3><p>Sharp mengestimasi debu, MQ-135 memberi respons relatif, dan DHT22 membaca suhu serta kelembapan.</p></article>
                    <article class="process-card"><span class="process-number">02</span><div class="process-symbol">▦</div><h3>ESP32 mengirim</h3><p>ESP32 mengirim payload JSON ke topic MQTT setiap beberapa detik melalui Wi-Fi.</p></article>
                    <article class="process-card"><span class="process-number">03</span><div class="process-symbol">▤</div><h3>Dashboard menyimpan</h3><p>Saat Monitoring terbuka dan menerima pesan, data diteruskan ke PHP lalu disimpan di MySQL.</p></article>
                </div>
            </section>

            <section class="benefit-banner">
                <div><p class="eyebrow">Untuk sekolah dan kampus</p><h2>Amati perubahan kualitas udara dari waktu ke waktu.</h2><p>Gunakan data prototipe sebagai sarana belajar dan pemantauan awal, bukan sebagai alat ukur resmi atau sistem keselamatan.</p></div>
                <a class="button button-light" href="?halaman=riwayat">Lihat Riwayat Data <span aria-hidden="true">→</span></a>
            </section>

        <?php elseif ($page === "monitoring"): ?>
            <section class="page-heading">
                <div><p class="eyebrow">Pemantauan langsung</p><h1>Monitoring Kualitas Udara</h1><p>Data aktual diterima melalui MQTT saat halaman ini terbuka.</p></div>
                <span class="live-badge"><span class="status-dot offline" id="mqtt-dot"></span><span id="mqtt-status">Menghubungkan ke broker...</span></span>
            </section>
            <div class="notice notice-info" id="monitor-notice">Menyiapkan koneksi MQTT dan database...</div>
            <section class="monitor-layout">
                <article class="monitor-gauge-card">
                    <div class="card-title-row"><div><p class="eyebrow">Indeks internal</p><h2>Indeks Polusi</h2></div><span class="info-mark" title="Skor internal berdasarkan estimasi PM2.5">i</span></div>
                    <div class="gauge-wrap">
                        <div class="gauge-ring" id="score-gauge" style="--score:0">
                            <div class="gauge-center"><strong id="score-value">--%</strong><span>Indeks Polusi</span></div>
                        </div>
                    </div>
                    <span class="condition-pill condition-neutral" id="air-condition">Menunggu data</span>
                    <p class="gauge-description" id="air-description">Indeks akan dihitung setelah data sensor diterima.</p>
                    <details class="formula-details">
                        <summary>Metode perhitungan indeks</summary>
                        <p>Skor internal memakai PM2.5 saja: 0–15,5 µg/m³ dipetakan ke 0–33; 15,5–55,4 ke 33–66; dan 55,4–<span id="pm25-score-cap">150</span> ke 66–100. Batas atas dapat diubah pada Pengaturan; nilai di atasnya dibatasi 100. MQ-135 tidak dimasukkan karena belum dikalibrasi dalam ppm.</p>
                    </details>
                </article>
                <section class="sensor-panel" aria-label="Parameter sensor">
                    <article class="sensor-card"><div class="sensor-card-top"><span class="sensor-icon icon-pm">PM</span><span class="condition-pill condition-neutral" id="tag-pm25">Menunggu</span></div><p class="sensor-label">PM2.5</p><div class="sensor-reading"><span id="val-pm25">--</span><small>µg/m³</small></div><p class="sensor-foot">Estimasi Sharp GP2Y1010AU0F; belum tervalidasi.</p></article>
                    <article class="sensor-card"><div class="sensor-card-top"><span class="sensor-icon icon-gas">MQ</span><span class="condition-pill condition-neutral" id="tag-gas">Menunggu</span></div><p class="sensor-label">Respons MQ-135</p><div class="sensor-reading"><span id="val-gas">--</span><small>/100</small></div><p class="sensor-foot">Indeks relatif, bukan ppm. ADC: <b id="val-mq-adc">--</b></p></article>
                    <article class="sensor-card"><div class="sensor-card-top"><span class="sensor-icon icon-temp">°</span><span class="condition-pill condition-neutral" id="tag-suhu">Menunggu</span></div><p class="sensor-label">Suhu ruangan</p><div class="sensor-reading"><span id="val-suhu">--</span><small>°C</small></div><p class="sensor-foot">Pembacaan dari sensor DHT22.</p></article>
                    <article class="sensor-card"><div class="sensor-card-top"><span class="sensor-icon icon-hum">%</span><span class="condition-pill condition-neutral" id="tag-hum">Menunggu</span></div><p class="sensor-label">Kelembapan</p><div class="sensor-reading"><span id="val-hum">--</span><small>%RH</small></div><p class="sensor-foot">Pembacaan dari sensor DHT22.</p></article>
                </section>
            </section>
            <section class="panel chart-panel">
                <div class="panel-heading"><div><p class="eyebrow">Data langsung</p><h2>Grafik Parameter</h2></div><label class="select-label" for="live-parameter">Tampilkan
                    <select id="live-parameter"><option value="pm25">PM2.5</option><option value="mq_indeks">Respons MQ-135</option><option value="suhu">Suhu</option><option value="kelembapan">Kelembapan</option></select>
                </label></div>
                <div class="chart-wrapper"><canvas id="live-chart" aria-label="Grafik parameter sensor langsung"></canvas></div>
                <p class="panel-foot">Maksimal 60 pesan terakhir pada sesi halaman ini. Riwayat permanen tersedia di menu Riwayat Data.</p>
            </section>
            <section class="device-grid">
                <article class="device-status-card"><span class="device-status-icon" id="device-icon">?</span><div><p class="eyebrow">Status ESP32</p><h3 id="device-status">Menunggu data</h3><p id="device-last-seen">Belum menerima payload dari perangkat.</p></div></article>
                <article class="device-status-card"><span class="device-status-icon" id="storage-icon">▤</span><div><p class="eyebrow">Penyimpanan MySQL</p><h3 id="storage-status">Menunggu data</h3><p id="storage-detail">Data akan disimpan selama halaman Monitoring aktif.</p></div></article>
            </section>

        <?php elseif ($page === "riwayat"): ?>
            <section class="page-heading">
                <div><p class="eyebrow">Data tersimpan</p><h1>Riwayat Data Sensor</h1><p>Filter dan grafik memakai data yang benar-benar tersimpan di MySQL.</p></div>
                <span class="subtle-badge">Database: db_smartair</span>
            </section>
            <section class="panel history-panel">
                <form id="history-filter" class="filter-form">
                    <label>Dari tanggal<input id="date-start" name="start" type="date" required></label>
                    <label>Sampai tanggal<input id="date-end" name="end" type="date" required></label>
                    <label>Parameter<select id="history-parameter" name="parameter"><option value="pm25">PM2.5 (µg/m³)</option><option value="mq_indeks">Respons MQ-135 (/100)</option><option value="suhu">Suhu (°C)</option><option value="kelembapan">Kelembapan (%RH)</option></select></label>
                    <button class="button button-primary" type="submit">Terapkan Filter</button>
                </form>
                <div class="notice notice-info" id="history-notice">Pilih rentang tanggal untuk memuat data.</div>
                <div class="history-chart-heading"><h2>Grafik Historis</h2><span id="history-total">0 data</span></div>
                <div class="chart-wrapper history-chart"><canvas id="history-chart" aria-label="Grafik historis data sensor"></canvas></div>
                <div class="table-heading"><div><h2>Data Pengukuran</h2><p id="history-updated">Belum dimuat</p></div><span class="table-count" id="table-count"></span></div>
                <div class="table-wrap"><table><thead><tr><th>Waktu</th><th>PM2.5</th><th>MQ-135</th><th>Suhu</th><th>Kelembapan</th><th>Indeks</th><th>Status</th></tr></thead><tbody id="history-rows"><tr><td class="empty-cell" colspan="7">Belum ada data tersimpan.</td></tr></tbody></table></div>
                <div class="pagination"><button class="button button-secondary button-small" id="history-prev" type="button" disabled>Sebelumnya</button><span id="history-page">Halaman 1</span><button class="button button-secondary button-small" id="history-next" type="button" disabled>Berikutnya</button></div>
            </section>

        <?php elseif ($page === "pengaturan"): ?>
            <section class="page-heading">
                <div><p class="eyebrow">Konfigurasi koneksi</p><h1>Pengaturan MQTT</h1><p>Simpan konfigurasi broker dan topic yang dipakai halaman Monitoring.</p></div>
            </section>
            <div class="settings-layout">
                <section class="panel settings-panel">
                    <form id="mqtt-settings-form">
                        <div class="form-grid">
                            <label>Broker MQTT<input name="broker_host" id="broker-host" type="text" maxlength="253" required placeholder="broker.hivemq.com"></label>
                            <label>Port MQTT ESP32<input name="esp_port" id="esp-port" type="number" min="1" max="65535" required></label>
                            <label>Port WebSocket browser<input name="websocket_port" id="websocket-port" type="number" min="1" max="65535" required></label>
                            <label>Topic Publish ESP32<input name="topic_publish" id="topic-publish" type="text" maxlength="200" required></label>
                            <label>Topic Subscribe dashboard<input name="topic_subscribe" id="topic-subscribe" type="text" maxlength="200" required></label>
                            <label>Client ID dashboard<input name="client_id" id="client-id" type="text" maxlength="64" required></label>
                            <label>Batas atas indeks PM2.5 (µg/m³)<input name="pm25_index_cap" id="pm25-index-cap" type="number" min="55.5" max="1000" step="0.1" required></label>
                        </div>
                        <p class="form-help">Broker yang digunakan saat ini tidak memerlukan username/password. Jika menggunakan broker privat, diperlukan MQTT bridge di backend agar kredensial tidak dikirim ke browser.</p>
                        <div class="form-actions"><button class="button button-secondary" id="reset-settings" type="button">Reset Default</button><button class="button button-primary" type="submit">Simpan Perubahan</button></div>
                        <div class="notice" id="settings-notice" hidden></div>
                    </form>
                </section>
                <aside class="panel connection-panel">
                    <p class="eyebrow">Status konfigurasi</p><div class="connection-mark">⌁</div>
                    <h2 id="settings-connection-title">Memuat konfigurasi</h2>
                    <p id="settings-connection-detail">Status koneksi aktif hanya dapat dipastikan dari halaman Monitoring.</p>
                    <dl><div><dt>Broker</dt><dd id="settings-broker-summary">—</dd></div><div><dt>Topic aktif web</dt><dd id="settings-topic-summary">—</dd></div><div><dt>Terakhir disimpan</dt><dd id="settings-updated">—</dd></div></dl>
                </aside>
            </div>
            <section class="notice notice-warning settings-warning"><b>ESP32 tidak berubah otomatis.</b> Topic Publish dan port MQTT harus disamakan secara manual pada sketch ESP32, lalu upload ulang. Halaman Monitoring memakai Broker, Port WebSocket, Client ID, dan Topic Subscribe yang tersimpan di sini.</section>

        <?php else: ?>
            <section class="about-intro">
                <p class="eyebrow">Tentang proyek</p><h1>Mengenal SmartAir Node</h1>
                <p>SmartAir Node adalah proyek IoT untuk mempelajari pemantauan perubahan kualitas udara, khususnya estimasi PM2.5, di lingkungan sekolah dan kampus.</p>
            </section>
            <section class="about-grid">
                <article class="panel about-story"><p class="eyebrow">Latar belakang</p><h2>Memahami kondisi udara melalui data</h2><p>Perubahan kualitas udara di ruang belajar tidak selalu mudah terlihat. Proyek ini menggabungkan sensor, mikrokontroler, MQTT, dan dashboard agar pembacaan dapat diamati dan dicatat.</p><p>Nilai sensor pada prototipe merupakan bahan pembelajaran. Sensor Sharp belum tervalidasi terhadap alat referensi dan respons MQ-135 bukan konsentrasi gas tertentu.</p></article>
                <article class="panel about-goals"><p class="eyebrow">Tujuan kami</p><ul><li>Mempelajari alur akuisisi data sensor secara real-time.</li><li>Mengamati tren estimasi PM2.5, suhu, dan kelembapan.</li><li>Mengenalkan komunikasi IoT menggunakan ESP32 dan MQTT.</li><li>Menyimpan data yang diterima untuk ditinjau kembali.</li></ul></article>
            </section>
            <section class="panel about-tech"><div><p class="eyebrow">Teknologi yang digunakan</p><h2>Komponen sistem</h2></div><div class="tech-tags"><span>ESP32</span><span>Sharp GP2Y1010AU0F</span><span>MQ-135</span><span>DHT22</span><span>MQTT</span><span>PHP</span><span>MySQL</span><span>Chart.js</span></div></section>
            <section class="panel flow-panel"><p class="eyebrow">Cara kerja sistem</p><h2>Dari sensor ke dashboard</h2><div class="flow-steps"><div><span>01</span><b>Sensor</b><small>Mengukur respons lingkungan</small></div><i aria-hidden="true">→</i><div><span>02</span><b>ESP32</b><small>Membaca dan membentuk JSON</small></div><i aria-hidden="true">→</i><div><span>03</span><b>Broker MQTT</b><small>Meneruskan pesan sensor</small></div><i aria-hidden="true">→</i><div><span>04</span><b>Dashboard + PHP</b><small>Menampilkan dan menyimpan</small></div></div></section>
            <section class="panel team-panel"><div><p class="eyebrow">Tim pengembang</p><h2>Kelompok 5 — 2 TRIC</h2></div><div class="team-grid"><span>2425600066 <b>Adam Firmansyah</b></span><span>2425600071 <b>Pandhora Salwaa</b></span><span>2425600076 <b>Anan Andika</b></span><span>2425600081 <b>Ilham Rizqy</b></span><span>2425600086 <b>Winindra Eka</b></span></div></section>
        <?php endif; ?>
    </main>

    <footer class="site-footer"><a class="brand footer-brand" href="?halaman=beranda"><span class="brand-mark" aria-hidden="true">S</span><span class="brand-name">SmartAir <b>Node</b></span></a><p>Prototipe pemantauan udara untuk pembelajaran IoT. Hasil pembacaan bukan alat ukur resmi.</p><span>© <?= date("Y") ?> SmartAir Node</span></footer>
    <script src="assets/js/app.js?v=<?= filemtime(__DIR__ . "/assets/js/app.js") ?>"></script>
</body>
</html>
