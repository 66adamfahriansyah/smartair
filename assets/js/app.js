'use strict';

const page = document.body.dataset.page;
const DEFAULT_SETTINGS = {
    broker_host: 'broker.hivemq.com',
    esp_port: 1883,
    websocket_port: 8884,
    topic_publish: 'smartair/NAMAKAMU123/data',
    topic_subscribe: 'smartair/NAMAKAMU123/data',
    client_id: 'smartair_web',
    pm25_index_cap: 150
};

const navToggle = document.getElementById('nav-toggle');
if (navToggle) {
    navToggle.addEventListener('click', () => {
        const nav = document.getElementById('main-nav');
        const expanded = navToggle.getAttribute('aria-expanded') === 'true';
        navToggle.setAttribute('aria-expanded', String(!expanded));
        nav.classList.toggle('open', !expanded);
    });
}

function showNotice(element, message, kind) {
    if (!element) return;
    element.textContent = message;
    element.className = 'notice ' + (kind || 'notice-info');
    element.hidden = false;
}

function setPill(element, text, kind) {
    if (!element) return;
    element.textContent = text;
    element.className = 'condition-pill condition-' + kind;
}

function scoreFromPm25(value, cap) {
    if (value <= 15.5) return Math.round((value / 15.5) * 33);
    if (value <= 55.4) return Math.round(33 + ((value - 15.5) / (55.4 - 15.5)) * 33);
    return Math.min(100, Math.round(66 + ((value - 55.4) / (cap - 55.4)) * 34));
}

function formatNumber(value, digits) {
    return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '--';
}

function initMonitoring() {
    const notice = document.getElementById('monitor-notice');
    const statusText = document.getElementById('mqtt-status');
    const statusDot = document.getElementById('mqtt-dot');
    const lastUpdate = document.getElementById('device-last-seen');
    const liveHistory = [];
    let chart = null;
    let client = null;
    let settings = null;
    let pm25IndexCap = DEFAULT_SETTINGS.pm25_index_cap;
    let lastMessageAt = 0;
    const monitoringStartedAt = Date.now();
    const persistenceQueue = [];
    let dbWritePending = false;

    if (typeof Chart !== 'function') {
        showNotice(notice, 'Library grafik tidak termuat. Periksa koneksi internet atau CDN Chart.js.', 'notice-error');
        return;
    }

    chart = new Chart(document.getElementById('live-chart'), {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'PM2.5',
                data: [],
                borderColor: '#16845a',
                backgroundColor: 'rgba(22, 132, 90, 0.12)',
                borderWidth: 2,
                pointRadius: 2,
                tension: 0.28,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: 'index' },
            scales: { y: { beginAtZero: true } },
            plugins: { legend: { display: false } }
        }
    });

    function setConnection(text, connected) {
        statusText.textContent = text;
        statusDot.classList.toggle('offline', !connected);
    }

    function updateLiveChart() {
        const parameter = document.getElementById('live-parameter').value;
        const meta = {
            pm25: { label: 'PM2.5 (µg/m³)', color: '#16845a' },
            mq_indeks: { label: 'Respons MQ-135 (/100)', color: '#3877bd' },
            suhu: { label: 'Suhu (°C)', color: '#e58937' },
            kelembapan: { label: 'Kelembapan (%RH)', color: '#548bd3' }
        }[parameter];
        chart.data.datasets[0].label = meta.label;
        chart.data.datasets[0].borderColor = meta.color;
        chart.data.datasets[0].backgroundColor = meta.color + '1f';
        chart.data.datasets[0].data = liveHistory.map(item => item[parameter]);
        chart.update();
    }

    function updateAirCondition(pm25) {
        const score = scoreFromPm25(pm25, pm25IndexCap);
        document.getElementById('score-value').textContent = score + '%';
        document.getElementById('score-gauge').style.setProperty('--score', score);

        let label, description, kind;
        if (pm25 <= 15.5) {
            label = 'Baik';
            description = 'Estimasi PM2.5 berada pada rentang terendah dalam skala internal.';
            kind = 'good';
        } else if (pm25 <= 55.4) {
            label = 'Waspada';
            description = 'Estimasi PM2.5 meningkat dibandingkan rentang terendah.';
            kind = 'warning';
        } else {
            label = 'Tinggi';
            description = 'Estimasi PM2.5 berada pada rentang tinggi dalam skala internal.';
            kind = 'danger';
        }

        const condition = document.getElementById('air-condition');
        condition.textContent = label;
        condition.className = 'condition-pill condition-' + kind;
        document.getElementById('air-description').textContent = description;
        setPill(document.getElementById('tag-pm25'), label, kind);
    }

    async function drainPersistenceQueue() {
        if (dbWritePending) return;
        dbWritePending = true;
        while (persistenceQueue.length) {
            const data = persistenceQueue.shift();
            try {
                const controller = new AbortController();
                const timeout = window.setTimeout(() => controller.abort(), 8000);
                const response = await fetch('api/post_data.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data),
                    signal: controller.signal
                });
                window.clearTimeout(timeout);
                const result = await response.json();
                if (!response.ok || result.status !== 'success') {
                    throw new Error(result.message || 'API menolak data sensor');
                }
                document.getElementById('storage-status').textContent = 'Tersimpan di MySQL';
                document.getElementById('storage-detail').textContent =
                    'Data sensor terakhir berhasil dicatat pada ' + new Date().toLocaleTimeString('id-ID') + '.';
                document.getElementById('storage-icon').classList.add('is-ok');
            } catch (error) {
                document.getElementById('storage-status').textContent = 'Gagal menyimpan';
                document.getElementById('storage-detail').textContent = error.message;
                document.getElementById('storage-icon').classList.remove('is-ok');
                showNotice(notice, 'Data live diterima, tetapi gagal disimpan ke MySQL: ' + error.message, 'notice-error');
                console.error('Gagal menyimpan telemetry:', error);
            }
        }
        dbWritePending = false;
    }

    function saveTelemetry(data) {
        persistenceQueue.push(data);
        drainPersistenceQueue();
    }

    function renderTelemetry(data) {
        if (!data || Array.isArray(data) || typeof data !== 'object' ||
            typeof data.pm25 !== 'number' || !Number.isFinite(data.pm25) || data.pm25 < 0 ||
            !['suhu', 'kelembapan', 'mq_adc', 'mq_indeks'].every(key => Object.prototype.hasOwnProperty.call(data, key)) ||
            typeof data.mq_adc !== 'number' || !Number.isInteger(data.mq_adc) || data.mq_adc < 0 || data.mq_adc > 4095 ||
            (data.mq_indeks !== null &&
                (typeof data.mq_indeks !== 'number' || !Number.isInteger(data.mq_indeks) || data.mq_indeks < 0 || data.mq_indeks > 100)) ||
            (data.suhu !== null &&
                (typeof data.suhu !== 'number' || !Number.isFinite(data.suhu) || data.suhu < -50 || data.suhu > 100)) ||
            (data.kelembapan !== null &&
                (typeof data.kelembapan !== 'number' || !Number.isFinite(data.kelembapan) || data.kelembapan < 0 || data.kelembapan > 100))) {
            throw new Error('Payload tidak sesuai format sketch ESP32 (pm25, suhu, kelembapan, mq_adc, mq_indeks)');
        }

        const receivedAt = new Date();
        const timeLabel = receivedAt.toLocaleTimeString('id-ID');
        lastMessageAt = Date.now();
        document.getElementById('device-status').textContent = 'Terhubung';
        document.getElementById('device-icon').classList.add('is-ok');
        lastUpdate.textContent = 'Data diterima ' + timeLabel;

        document.getElementById('val-pm25').textContent = formatNumber(data.pm25, 1);
        updateAirCondition(data.pm25);

        const gasValid = typeof data.mq_indeks === 'number' && Number.isFinite(data.mq_indeks);
        document.getElementById('val-gas').textContent = gasValid ? String(data.mq_indeks) : 'Pemanasan';
        document.getElementById('val-mq-adc').textContent =
            typeof data.mq_adc === 'number' && Number.isFinite(data.mq_adc) ? String(data.mq_adc) : '--';
        setPill(document.getElementById('tag-gas'), gasValid ? 'Relatif' : 'Pemanasan', gasValid ? 'neutral' : 'warning');

        document.getElementById('val-suhu').textContent = formatNumber(data.suhu, 1);
        document.getElementById('val-hum').textContent = formatNumber(data.kelembapan, 1);
        setPill(document.getElementById('tag-suhu'),
            typeof data.suhu === 'number' ? (data.suhu <= 30 ? 'Ideal' : 'Panas') : 'Tidak tersedia',
            typeof data.suhu === 'number' ? (data.suhu <= 30 ? 'good' : 'warning') : 'neutral');
        setPill(document.getElementById('tag-hum'),
            typeof data.kelembapan === 'number' ? (data.kelembapan >= 40 && data.kelembapan <= 60 ? 'Ideal' : 'Di luar rentang') : 'Tidak tersedia',
            typeof data.kelembapan === 'number' ? (data.kelembapan >= 40 && data.kelembapan <= 60 ? 'good' : 'warning') : 'neutral');

        liveHistory.push({
            jam: timeLabel,
            pm25: data.pm25,
            mq_indeks: gasValid ? data.mq_indeks : null,
            suhu: typeof data.suhu === 'number' ? data.suhu : null,
            kelembapan: typeof data.kelembapan === 'number' ? data.kelembapan : null
        });
        if (liveHistory.length > 60) liveHistory.shift();
        chart.data.labels = liveHistory.map(item => item.jam);
        updateLiveChart();
        showNotice(notice, 'Data diterima melalui MQTT. Sistem sedang menyimpan pembacaan ke MySQL.', 'notice-success');
        saveTelemetry(data);
    }

    document.getElementById('live-parameter').addEventListener('change', updateLiveChart);
    window.setInterval(() => {
        if (Date.now() - (lastMessageAt || monitoringStartedAt) <= 15000) return;
        document.getElementById('device-status').textContent = 'Tidak ada data terbaru';
        document.getElementById('device-icon').classList.remove('is-ok');
        lastUpdate.textContent = lastMessageAt ? 'Pesan terakhir lebih dari 15 detik lalu' : 'Belum menerima pesan selama 15 detik';
    }, 3000);

    fetch('api/settings.php')
        .then(async response => {
            const result = await response.json();
            if (!response.ok || !result.settings) throw new Error(result.message || 'Konfigurasi MQTT tidak tersedia');
            settings = result.settings;
            pm25IndexCap = Number(settings.pm25_index_cap);
            if (!Number.isFinite(pm25IndexCap) || pm25IndexCap <= 55.4) {
                throw new Error('Batas indeks PM2.5 pada konfigurasi tidak valid');
            }
            document.getElementById('pm25-score-cap').textContent = pm25IndexCap;
            const host = settings.broker_host;
            const port = Number(settings.websocket_port);
            if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
                throw new Error('Host atau port WebSocket MQTT tidak valid');
            }
            if (typeof mqtt === 'undefined' || typeof mqtt.connect !== 'function') {
                throw new Error('Library MQTT.js tidak termuat dari CDN');
            }

            setConnection('Menghubungkan ke ' + host + '...', false);
            const clientId = settings.client_id + '-' + Math.random().toString(16).slice(2, 8);
            client = mqtt.connect('wss://' + host + ':' + port + '/mqtt', {
                clientId,
                reconnectPeriod: 4000,
                connectTimeout: 10000
            });

            client.on('connect', () => {
                client.subscribe(settings.topic_subscribe, error => {
                    if (error) {
                        setConnection('Gagal subscribe ke topic', false);
                        showNotice(notice, 'Broker tersambung, tetapi subscribe topic gagal: ' + error.message, 'notice-error');
                        return;
                    }
                    setConnection('Terhubung ke broker', true);
                    showNotice(notice, 'Terhubung. Menunggu pesan dari ESP32 pada topic ' + settings.topic_subscribe, 'notice-info');
                });
            });
            client.on('reconnect', () => setConnection('Menyambung ulang...', false));
            client.on('close', () => setConnection('Koneksi broker terputus', false));
            client.on('error', error => {
                setConnection('Gagal terhubung ke broker', false);
                showNotice(notice, 'Koneksi MQTT gagal: ' + error.message, 'notice-error');
                console.error('Koneksi MQTT gagal:', error);
            });
            client.on('message', (topic, payload) => {
                if (topic !== settings.topic_subscribe) return;
                try {
                    renderTelemetry(JSON.parse(payload.toString()));
                } catch (error) {
                    showNotice(notice, 'Payload MQTT tidak valid: ' + error.message, 'notice-error');
                    console.error('Payload MQTT tidak valid:', error);
                }
            });
        })
        .catch(error => {
            setConnection('Konfigurasi MQTT gagal dimuat', false);
            showNotice(notice, error.message, 'notice-error');
            console.error('Gagal menyiapkan MQTT:', error);
        });

    window.addEventListener('beforeunload', () => {
        if (client) client.end(true);
    });
}

function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
}

function initHistory() {
    const form = document.getElementById('history-filter');
    const startInput = document.getElementById('date-start');
    const endInput = document.getElementById('date-end');
    const notice = document.getElementById('history-notice');
    const rowsBody = document.getElementById('history-rows');
    let chart = null;
    let currentPage = 1;
    let totalPages = 1;

    if (typeof Chart !== 'function') {
        showNotice(notice, 'Library grafik tidak termuat. Periksa koneksi internet atau CDN Chart.js.', 'notice-error');
        return;
    }
    chart = new Chart(document.getElementById('history-chart'), {
        type: 'line',
        data: { labels: [], datasets: [] },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { intersect: false, mode: 'index' },
            scales: { y: { beginAtZero: true } },
            plugins: { legend: { display: true, position: 'bottom' } }
        }
    });

    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 6);
    startInput.value = localDateString(weekAgo);
    endInput.value = localDateString(today);

    function addCell(row, value) {
        const cell = document.createElement('td');
        cell.textContent = value === null || value === undefined ? '—' : String(value);
        row.appendChild(cell);
    }

    async function loadHistory(pageNumber) {
        currentPage = pageNumber;
        const parameter = document.getElementById('history-parameter').value;
        const params = new URLSearchParams({
            start: startInput.value,
            end: endInput.value,
            parameter,
            page: String(currentPage)
        });
        showNotice(notice, 'Memuat data dari MySQL...', 'notice-info');
        try {
            const response = await fetch('api/get_history.php?' + params.toString());
            const result = await response.json();
            if (!response.ok || result.status === 'error') throw new Error(result.message || 'Gagal mengambil riwayat');

            const chartRows = result.rows.slice().reverse();
            const labels = chartRows.map(row => row.waktu);
            const labelMap = {
                pm25: 'PM2.5 (µg/m³)',
                mq_indeks: 'Respons MQ-135 (/100)',
                suhu: 'Suhu (°C)',
                kelembapan: 'Kelembapan (%RH)'
            };
            const colorMap = { pm25: '#16845a', mq_indeks: '#3877bd', suhu: '#e58937', kelembapan: '#548bd3' };
            chart.data.labels = labels;
            chart.data.datasets = [{
                label: labelMap[parameter],
                data: chartRows.map(row => row[parameter] === null ? null : Number(row[parameter])),
                borderColor: colorMap[parameter],
                backgroundColor: colorMap[parameter] + '1f',
                borderWidth: 2,
                pointRadius: 2,
                tension: 0.25,
                spanGaps: false
            }];
            chart.update();

            rowsBody.replaceChildren();
            if (!result.rows.length) {
                const row = document.createElement('tr');
                const cell = document.createElement('td');
                cell.colSpan = 7;
                cell.className = 'empty-cell';
                cell.textContent = 'Tidak ada data tersimpan pada rentang ini.';
                row.appendChild(cell);
                rowsBody.appendChild(row);
            } else {
                result.rows.forEach(item => {
                    const row = document.createElement('tr');
                    addCell(row, item.waktu);
                    addCell(row, item.pm25 === null ? null : Number(item.pm25).toFixed(1));
                    addCell(row, item.mq_indeks);
                    addCell(row, item.suhu === null ? null : Number(item.suhu).toFixed(1));
                    addCell(row, item.kelembapan === null ? null : Number(item.kelembapan).toFixed(1));
                    addCell(row, item.skor_polusi === null ? null : item.skor_polusi + '%');
                    addCell(row, item.status_udara);
                    rowsBody.appendChild(row);
                });
            }

            totalPages = Math.max(1, Math.ceil(result.total / result.per_page));
            document.getElementById('history-total').textContent = result.total + ' data';
            document.getElementById('table-count').textContent =
                result.total ? 'Menampilkan ' + ((currentPage - 1) * result.per_page + 1) + '–' +
                Math.min(currentPage * result.per_page, result.total) + ' dari ' + result.total : '';
            document.getElementById('history-page').textContent = 'Halaman ' + currentPage + ' dari ' + totalPages;
            document.getElementById('history-prev').disabled = currentPage <= 1;
            document.getElementById('history-next').disabled = currentPage >= totalPages;
            document.getElementById('history-updated').textContent = 'Diambil ' + new Date().toLocaleTimeString('id-ID');
            showNotice(notice, result.total ? 'Riwayat berhasil dimuat dari database.' : 'Tidak ada data untuk filter tersebut.', result.total ? 'notice-success' : 'notice-info');
        } catch (error) {
            showNotice(notice, error.message, 'notice-error');
            console.error('Gagal memuat riwayat:', error);
        }
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        if (startInput.value > endInput.value) {
            showNotice(notice, 'Tanggal awal tidak boleh setelah tanggal akhir.', 'notice-error');
            return;
        }
        loadHistory(1);
    });
    document.getElementById('history-parameter').addEventListener('change', () => loadHistory(1));
    document.getElementById('history-prev').addEventListener('click', () => {
        if (currentPage > 1) loadHistory(currentPage - 1);
    });
    document.getElementById('history-next').addEventListener('click', () => {
        if (currentPage < totalPages) loadHistory(currentPage + 1);
    });
    loadHistory(1);
}

function initSettings() {
    const form = document.getElementById('mqtt-settings-form');
    const notice = document.getElementById('settings-notice');
    let csrfToken = '';
    let currentSettings = null;

    function fillSettings(settings) {
        currentSettings = settings;
        document.getElementById('broker-host').value = settings.broker_host;
        document.getElementById('esp-port').value = settings.esp_port;
        document.getElementById('websocket-port').value = settings.websocket_port;
        document.getElementById('topic-publish').value = settings.topic_publish;
        document.getElementById('topic-subscribe').value = settings.topic_subscribe;
        document.getElementById('client-id').value = settings.client_id;
        document.getElementById('pm25-index-cap').value = settings.pm25_index_cap;
        document.getElementById('settings-broker-summary').textContent =
            settings.broker_host + ' (ESP32: ' + settings.esp_port + ', WebSocket: ' + settings.websocket_port + ')';
        document.getElementById('settings-topic-summary').textContent = settings.topic_subscribe;
        document.getElementById('settings-updated').textContent =
            settings.updated_at ? new Date(settings.updated_at.replace(' ', 'T')).toLocaleString('id-ID') : 'Default';
        document.getElementById('settings-connection-title').textContent = 'Konfigurasi tersimpan';
        document.getElementById('settings-connection-detail').textContent =
            'Koneksi MQTT browser aktif saat halaman Monitoring dibuka.';
    }

    async function loadSettings() {
        const response = await fetch('api/settings.php');
        const result = await response.json();
        if (!response.ok || !result.settings) throw new Error(result.message || 'Gagal memuat pengaturan');
        csrfToken = result.csrf_token;
        fillSettings(result.settings);
    }

    async function saveSettings(settings) {
        const response = await fetch('api/settings.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
            body: JSON.stringify(settings)
        });
        const result = await response.json();
        if (!response.ok || result.status !== 'success') throw new Error(result.message || 'Gagal menyimpan pengaturan');
        await loadSettings();
        showNotice(notice, result.message, 'notice-success');
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const settings = Object.fromEntries(new FormData(form).entries());
        settings.esp_port = Number(settings.esp_port);
        settings.websocket_port = Number(settings.websocket_port);
        settings.pm25_index_cap = Number(settings.pm25_index_cap);
        try {
            await saveSettings(settings);
        } catch (error) {
            showNotice(notice, error.message, 'notice-error');
        }
    });

    document.getElementById('reset-settings').addEventListener('click', async () => {
        try {
            await saveSettings(DEFAULT_SETTINGS);
        } catch (error) {
            showNotice(notice, error.message, 'notice-error');
        }
    });

    loadSettings().catch(error => {
        showNotice(notice, error.message, 'notice-error');
        document.getElementById('settings-connection-title').textContent = 'Konfigurasi belum tersedia';
        console.error('Gagal memuat pengaturan MQTT:', error);
    });
}

if (page === 'monitoring') initMonitoring();
if (page === 'riwayat') initHistory();
if (page === 'pengaturan') initSettings();
