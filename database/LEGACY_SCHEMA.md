# Audit Skema Database Lama (`db_smartair`) & Prosedur Migrasi ke TiDB Cloud

## 1. Struktur Database Lama (MySQL XAMPP)
Berdasarkan audit terhadap `database/setup.sql` dan `database/update.sql`:

| Tabel Lama | Kolom Utama | Indeks & Kunci | Catatan Migrasi |
|---|---|---|---|
| `tb_telemetry` | `id`, `device_id`, `pm25`, `gas_ppm`, `mq_indeks`, `mq_adc`, `suhu`, `kelembapan`, `skor_polusi`, `status_udara`, `rssi`, `waktu` | `PRIMARY KEY (id)`, `idx_telemetry_waktu (waktu)`, `idx_telemetry_device_waktu (device_id, waktu)` | Dipetakan ke `sensor_readings` (`waktu` → `measured_at`, `source_channel` = `'migrated'`). |
| `tb_mqtt_settings` | `id`, `broker_host`, `esp_port`, `websocket_port`, `topic_publish`, `topic_subscribe`, `client_id`, `username`, `password`, `pm25_index_cap`, `updated_at` | `PRIMARY KEY (id)` | Dipetakan ke `system_settings`. Kolom `username`/`password` **tidak** dipindahkan ke API publik maupun frontend demi keamanan; gunakan `MQTT_USERNAME`/`MQTT_PASSWORD` di `.env` worker. |
| `tb_telemetry_summary_hourly` | `id`, `device_id`, `tanggal`, `jam`, `pm25_avg`, `pm25_min`, `pm25_max`, `suhu_avg`, `kelembapan_avg`, `mq_indeks_avg`, `sample_count`, `created_at` | `PRIMARY KEY (id)`, `uq_device_jam (device_id, tanggal, jam)`, `idx_summary_tanggal (tanggal)` | Dipetakan ke `telemetry_summary_hourly`. |

## 2. Prosedur Migrasi Aman
1. **Backup MySQL Lama**:
   ```bash
   mysqldump -u root -p db_smartair > backup_db_smartair_$(date +%Y%m%d).sql
   ```
2. **Siapkan Cluster TiDB Cloud** dan salin kredensial ke `.env` (`DATABASE_URL` atau `DATABASE_HOST`, `DATABASE_PORT=4000`, `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_NAME`, `DATABASE_SSL=true`).
3. **Jalankan Migrasi Skema TiDB Cloud**:
   ```bash
   npm run db:migrate
   ```
   Skrip `database/migrate.js` membaca `database/tidb_schema.sql` dan mengeksekusi DDL secara idempotent serta mengisi seed konfigurasi awal (`system_settings`, `devices` tanpa koordinat palsu).
4. **Migrasi Data Historis Lama (Opsional jika database `db_smartair` lokal memiliki data)**:
   ```bash
   npm run db:migrate-legacy
   ```
   Skrip `database/migrate_legacy_data.js` akan:
   - Membuat backup JSON lokal di `database/backups/` sebelum transfer.
   - Mendaftarkan setiap `device_id` unik ke tabel `devices`.
   - Memindahkan baris `tb_telemetry` dalam batch ke `sensor_readings`.
   - Membandingkan jumlah record sumber dan target untuk memvalidasi kelengkapan migrasi.
5. **Verifikasi Koneksi & Query**:
   Jalankan `npm run db:check` dan `npm test`.
