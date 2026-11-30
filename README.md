# SmartAir Node — IoT Air Quality Monitoring System

SmartAir Node adalah sistem pemantauan kualitas udara lingkungan sekolah dan kampus berbasis IoT secara real-time. Sistem ini mengintegrasikan mikrokontroler ESP32 dengan sensor Sharp GP2Y1010AU0F, MQ-135, dan DHT22, dikomunikasikan melalui protokol MQTT, dicatat di database MySQL, serta divisualisasikan dengan antarmuka web modern berbasis React.js dan Tailwind CSS.

## 🌟 Fitur Utama

1. **Halaman Beranda (Landing Page)**: Pengenalan SmartAir Node, masalah polusi udara, manfaat sistem, dan ilustrasi node pemantauan.
2. **Monitoring Real-time**: Indikator indeks polusi (circular gauge), kartu nilai sensor real-time (PM2.5, Gas MQ-135, Suhu, Kelembapan), grafik multi-parameter langsung, serta **Peta Lokasi Pengunjung (Leaflet & OpenStreetMap)** menggunakan Geolocation API browser.
3. **Riwayat Data**: Filter rentang kalender, grafik historis multi-garis, ringkasan statistik (rata-rata, min, max), serta tabel data terbaru dengan paginasi.
4. **Pengaturan MQTT**: Konfigurasi alamat broker, port, topic publish/subscribe, client ID, serta username/password aman.
5. **Tentang & Dasar Ilmiah**: Profil proyek, alur kerja sistem, tim pengembang (Kelompok 5 - 2 TRI C), dan tabel parameter sensor ilmiah berbasis standar Permen LHK No. 14 Tahun 2020, SNI 03-6572-2001, serta literatur jurnal terkait.

---

## 🛠️ Arsitektur Teknologi

- **Frontend**: React.js, Vite, Tailwind CSS, Lucide Icons, Chart.js, Leaflet, MQTT.js
- **Backend**: PHP REST API (`api/`)
- **Database**: MySQL (`db_smartair`)
- **IoT Hardware**: ESP32, Sharp GP2Y1010AU0F, MQ-135, DHT22 (AM2302)
- **Komunikasi Data**: MQTT Broker (`broker.hivemq.com`), port 1883 & WebSocket TLS 8884

---

## 🚀 Panduan Menjalankan

### 1. Menjalankan secara Lokal dengan XAMPP (Apache & MySQL)
1. Letakkan folder ini di `htdocs` XAMPP (misal: `c:\xamppnew\htdocs\smartair_node`).
2. Buat database `db_smartair` di phpMyAdmin, lalu impor `database/setup.sql`.
3. Buka browser:
   ```
   http://localhost/smartair_node/
   ```

### 2. Menjalankan Frontend dalam Mode Pengembangan (Vite)
1. Install dependensi dan jalankan server dev:
   ```bash
   npm run dev
   ```
2. Buka `http://localhost:5173/` di browser Anda.

### 3. Kompilasi Produksi (Build)
```bash
npm run build
```
Hasil build akan tersimpan di folder `dist/` dan otomatis dapat diakses oleh server Apache XAMPP.

---

## ☁️ Panduan Deploy ke Vercel

Sistem telah dilengkapi file `vercel.json` dan skrip build root untuk kemudahan deploy ke Vercel:

1. Import repositori ini di dashboard [Vercel](https://vercel.com).
2. Konfigurasi Vercel:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. *(Opsional)* Jika backend PHP dihosting terpisah (misal di VPS/cPanel publik), tambahkan Environment Variable di Vercel:
   - `VITE_API_BASE_URL` = `https://your-domain.com/api`

---

## 👥 Tim Pengembang
**Kelompok 5 — 2 TRI C**
- 2425600066 — Adam Firmansyah
- 2425600071 — Pandhora Salwaa
- 2425600076 — Anan Andika
- 2425600081 — Ilham Rizqy
- 2425600086 — Winindra Eka

**Politeknik Elektronika Negeri Surabaya (PENS)**
