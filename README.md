# SmartAir Node — Sistem Monitoring Kualitas Udara IoT

SmartAir Node adalah aplikasi monitoring kualitas udara berbasis IoT yang mengintegrasikan mikrokontroler **ESP32** (sensor **Sharp GP2Y1010AU0F**, **MQ-135**, dan **DHT22**), backend **Node.js + Express** (siap untuk **Vercel Serverless Functions**), database **TiDB Cloud** (kompatibel MySQL), serta antarmuka web **React + Vite + Tailwind CSS + Three.js + Leaflet**.

---

## 1. Struktur Project

```text
smartair_node/
├── api/
│   └── index.js                 # Entrypoint Vercel Serverless Function (Express app)
├── backend/
│   ├── app.js                   # Konfigurasi Express, Helmet, CORS, dan routing API
│   ├── server.js                # Server HTTP Node.js untuk pengembangan lokal
│   ├── config/
│   │   ├── db.js                # Connection pool TiDB Cloud (TLS) + singleton serverless
│   │   └── env.js               # Pembacaan dan normalisasi environment variables
│   ├── middleware/
│   │   ├── deviceAuth.js        # Autentikasi perangkat ESP32 (X-Device-Key / Bearer)
│   │   ├── errorHandler.js      # Penanganan error JSON terstruktur
│   │   ├── rateLimiter.js       # Pembatasan request per IP
│   │   └── validate.js          # Validasi input sensor, tanggal, topic MQTT, koordinat
│   ├── routes/
│   │   ├── health.js            # GET /api/health
│   │   ├── readings.js          # POST/GET /api/readings, /latest, /history, /export
│   │   ├── devices.js           # GET/POST /api/devices, GET/PUT /api/devices/:id
│   │   ├── notifications.js     # GET/PATCH/POST /api/notifications
│   │   └── settings.js          # GET/PUT /api/settings
│   ├── services/
│   │   ├── airQuality.js        # Perhitungan indeks internal, evaluasi status, kualitas data
│   │   ├── notificationRules.js # Mesin aturan peringatan berbasis ambang sistem
│   │   └── telemetryService.js  # Serialisasi data & proteksi CSV injection
│   ├── workers/
│   │   └── mqttBridge.js        # Worker opsional MQTT -> HTTPS POST /api/readings
│   └── tests/
│       └── api.test.js          # Pengujian otomatis backend (`node --test`)
├── database/
│   ├── tidb_schema.sql          # Skema tabel TiDB Cloud
│   ├── migrate.js               # Skrip migrasi skema idempotent ke TiDB Cloud
│   ├── migrate_legacy_data.js   # Skrip migrasi data MySQL lama -> TiDB Cloud
│   ├── check_connection.js      # Uji koneksi database TiDB Cloud
│   └── LEGACY_SCHEMA.md         # Dokumentasi audit skema database lama
├── frontend/
│   ├── src/
│   │   ├── components/          # SmartAirNode3D, Header, Sidebar, DeviceMap, PollutionGauge
│   │   ├── pages/               # Landing, Monitoring, History, Map, Notifications, About, Settings
│   │   ├── services/api.js      # Klien REST API
│   │   └── utils/constants.js   # Standar ilmiah terverifikasi & fungsi evaluasi
│   └── vite.config.js
├── .env.example                 # Template environment variables (tanpa kredensial asli)
├── package.json
└── vercel.json
```

---

## 2. Prasyarat Instalasi

- **Node.js** >= 20.x dan **npm** >= 10.x
- Akun dan klaster **TiDB Cloud** (Serverless atau Dedicated)
- *(Opsional)* Perangkat **ESP32** + sensor Sharp GP2Y1010AU0F, MQ-135, DHT22

Instalasi dependensi root dan frontend:
```bash
npm install
```
*(Skrip `postinstall` otomatis menjalankan `npm --prefix frontend install`.)*

---

## 3. Konfigurasi Environment Variables

Salin `.env.example` menjadi `.env` pada folder root (jangan pernah commit `.env` ke Git):

```bash
cp .env.example .env
```

Variabel penting pada `.env`:

| Variabel | Keterangan | Wajib |
|---|---|---|
| `DATABASE_URL` | Connection string TiDB Cloud (`mysql://user:pass@host:4000/db?...`) | Ya (atau isi variabel terpisah di bawah) |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME` | Dipakai apabila `DATABASE_URL` kosong (`DATABASE_PORT=4000`) | Opsional jika `DATABASE_URL` diisi |
| `DATABASE_SSL` | `true` (wajib TLS untuk TiDB Cloud) | Ya |
| `DEVICE_API_KEY` | Kunci rahasia untuk autentikasi `POST /api/readings` oleh ESP32/worker | Ya |
| `CORS_ALLOWED_ORIGINS` | Daftar origin frontend yang diizinkan (dipisahkan koma) | Direkomendasikan |
| `PORT` | Port server lokal Express (bawaan `3001`) | Lokal |
| `MQTT_BROKER_URL` | URL broker untuk `backend/workers/mqttBridge.js` (mis. `mqtts://broker.hivemq.com:8883`) | Jika pakai worker MQTT |
| `VITE_API_BASE_URL` | Prefix API publik untuk browser (bawaan `/api`) — **jangan isi secret berawalan `VITE_`** | Frontend |

---

## 4. Pengaturan & Migrasi Database TiDB Cloud

1. Buat cluster dan database (mis. `smartair_node`) di **TiDB Cloud**, aktifkan koneksi TLS, dan isi kredensial di `.env`.
2. Jalankan migrasi skema tabel (`devices`, `sensor_readings`, `notifications`, `system_settings`, `sensor_calibration_metadata`, `telemetry_summary_hourly`):
   ```bash
   npm run db:migrate
   ```
3. *(Opsional)* Jika Anda memiliki data lama pada MySQL lokal (`db_smartair` / `tb_telemetry`), lakukan backup `mysqldump` lalu jalankan migrasi data:
   ```bash
   npm run db:migrate-legacy
   ```
4. Uji koneksi ke TiDB Cloud:
   ```bash
   npm run db:check
   ```

---

## 5. Menjalankan Aplikasi Secara Lokal

Jalankan backend API dan frontend Vite di dua terminal terpisah:

- **Backend Node.js + Express** (port `3001`):
  ```bash
  npm run dev:api
  ```
- **Frontend React + Vite** (port `5173`, mem-proxy `/api` ke `http://localhost:3001`):
  ```bash
  npm run dev
  ```
  Jika `MQTT_BROKER_URL` dan `DEVICE_API_KEY` sudah diatur di `.env`, perintah ini juga menjalankan MQTT Bridge. Bridge membaca topic dari Pengaturan MQTT yang tersimpan di TiDB.
- **Build Produksi Frontend** (output ke `dist/`):
  ```bash
  npm run build
  ```

---

## 6. Pengujian Otomatis

Jalankan unit test & integrasi API backend:
```bash
npm test
```

---

## 7. Integrasi ESP32 & MQTT

### A. Format Payload Sensor ESP32 (`POST /api/readings`)
Sertakan header `Content-Type: application/json` dan `X-Device-Key: <DEVICE_API_KEY>` (jangan menyimpan kredensial TiDB Cloud di firmware ESP32).

```json
{
  "device_id": "node001",
  "client_msg_id": "node001-1733100120",
  "pm25": 24.6,
  "mq_adc": 1620,
  "mq_indeks": 38,
  "mq_warmup": false,
  "suhu": 29.4,
  "kelembapan": 66.5,
  "rssi": -64
}
```
*Catatan ilmiah:* `pm25` merupakan estimasi partikulat optik Sharp GP2Y1010AU0F; `mq_indeks` & `mq_adc` adalah respons relatif MQ-135 (bukan ppm gas tunggal tanpa kalibrasi gas chamber). Apabila `mq_indeks` bernilai `null` dan `mq_adc` dikirim, backend otomatis menandai fase pemanasan (`mq_warmup = true`).

### B. Penggunaan MQTT & Vercel Serverless
Vercel Serverless Functions **bukan broker MQTT** dan tidak dapat mempertahankan koneksi subscriber MQTT yang berjalan terus-menerus. Sistem menyediakan dua jalur:
1. **Direct HTTPS Ingestion (Direkomendasikan untuk Vercel):** ESP32 mengirim payload JSON langsung ke `https://<domain-vercel>/api/readings` dengan header `X-Device-Key`.
2. **MQTT Live Stream + Bridge Worker:**
   - Dashboard hanya menampilkan telemetri yang telah diterima backend dan tersimpan di TiDB; tidak ada pratinjau sensor langsung dari browser.
   - Untuk menyimpan pesan MQTT ke TiDB Cloud, jalankan worker bridge pada host *always-on* (VPS/Railway/PC lokal):
     ```bash
     npm run worker:mqtt
     ```
     Worker menggunakan host, topic, dan client ID dari Pengaturan MQTT di TiDB; `MQTT_BROKER_URL` menentukan protokol/port worker. Data diteruskan ke endpoint backend dengan `DEVICE_API_KEY`. Pada Vercel, worker harus berjalan di host terpisah.

---

## 8. Daftar Endpoint REST API

| Method & Endpoint | Autentikasi | Fungsi |
|---|---|---|
| `GET /api/health` | Publik | Status server, versi aplikasi, dan status koneksi TiDB Cloud |
| `POST /api/readings` | `X-Device-Key` | Menerima data sensor ESP32, validasi, deduplikasi, simpan TiDB, dan evaluasi notifikasi |
| `GET /api/readings/latest` | Publik | Pembacaan terakhir, metadata indeks polusi, status online perangkat, seri grafik |
| `GET /api/readings/history` | Publik | Data historis berpaginasi dengan filter tanggal, rentang, parameter, perangkat, sort, pencarian |
| `GET /api/readings/export` | Publik | Mengunduh data historis asli dalam format CSV sesuai filter aktif |
| `GET /api/devices` | Publik | Daftar perangkat beserta koordinat, status kalibrasi, dan pembacaan terbaru |
| `POST /api/devices` | Publik | Mendaftarkan perangkat baru pada sistem |
| `GET /api/devices/:id` | Publik | Detail perangkat, metadata kalibrasi, dan 20 pembacaan terakhir |
| `PUT /api/devices/:id` | Publik | Memperbarui nama, lokasi, koordinat GPS, izin, dan status kalibrasi perangkat |
| `GET /api/notifications` | Publik | Riwayat notifikasi berbasis aturan ambang batas & status online/offline |
| `PATCH /api/notifications/:id/read` | Publik | Menandai satu notifikasi sudah dibaca |
| `POST /api/notifications/read-all` | Publik | Menandai seluruh notifikasi sudah dibaca |
| `GET /api/settings` | Publik | Mengambil konfigurasi sistem non-rahasia |
| `PUT /api/settings` | Publik | Memperbarui interval refresh, rentang default, ambang peringatan, dan konfigurasi MQTT |

---

## 9. Deployment ke Vercel

1. Hubungkan repository ini ke project **Vercel**.
2. File `vercel.json` sudah mengatur `buildCommand` (`npm run build`), `outputDirectory` (`dist`), rewrite `/api/(.*)` ke `api/index.js`, serta SPA fallback ke `/index.html`.
3. Tambahkan seluruh Environment Variables pada **Vercel Project Settings -> Environment Variables**:
   - `DATABASE_URL` (atau `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `DATABASE_SSL=true`)
   - `DEVICE_API_KEY`
   - `CORS_ALLOWED_ORIGINS` (isi dengan domain produksi Vercel Anda)
   - `NODE_ENV=production`
4. **Langkah Manual Setelah Deploy:**
   - Pastikan `npm run db:migrate` sudah dijalankan ke cluster TiDB Cloud produksi.
   - Buka halaman **Pengaturan** atau **Peta Lokasi** di website untuk mengisi koordinat GPS perangkat (`latitude`, `longitude`) dan status kalibrasi jika sudah diuji.
   - Perbarui firmware ESP32 (atau jalankan `npm run worker:mqtt`) dengan endpoint `POST /api/readings` dan header `X-Device-Key`.
