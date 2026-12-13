import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import {
  fetchSystemSettings,
  registerDevice,
  saveSystemSettings,
  updateDevice,
} from '../services/api';
import { DEFAULT_SYSTEM_SETTINGS } from '../utils/constants';
import { ErrorState, LoadingState } from '../components/StatusStates';

export default function SettingsPage({ healthStatus, onSettingsSaved }) {
  const [form, setForm] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [devices, setDevices] = useState([]);
  const [systemInfo, setSystemInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [newDevice, setNewDevice] = useState({
    device_id: '',
    name: '',
    location_name: '',
    latitude: '',
    longitude: '',
  });
  const [addingDevice, setAddingDevice] = useState(false);
  const [savingDeviceId, setSavingDeviceId] = useState('');

  const loadSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchSystemSettings();
      if (res.settings) setForm({ ...DEFAULT_SYSTEM_SETTINGS, ...res.settings });
      setDevices(res.devices || []);
      setSystemInfo(res.system_info || null);
    } catch (err) {
      setError(err.message || 'Gagal memuat konfigurasi sistem dari server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
    }));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await saveSystemSettings(form);
      if (res.settings) {
        setForm({ ...DEFAULT_SYSTEM_SETTINGS, ...res.settings });
        if (onSettingsSaved) onSettingsSaved(res.settings);
      }
      setFeedback({ type: 'success', text: res.message || 'Pengaturan sistem berhasil disimpan.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal menyimpan pengaturan.' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setForm(DEFAULT_SYSTEM_SETTINGS);
    setFeedback({
      type: 'info',
      text: 'Nilai formulir dikembalikan ke bawaan. Klik "Simpan Konfigurasi" untuk menerapkan ke database.',
    });
  };

  const handleDeviceFieldChange = (deviceId, field, value) => {
    setDevices((prev) =>
      prev.map((d) => (d.device_id === deviceId ? { ...d, [field]: value } : d))
    );
  };

  const handleSaveDevice = async (dev) => {
    setSavingDeviceId(dev.device_id);
    setFeedback({ type: '', text: '' });
    try {
      await updateDevice(dev.device_id, {
        name: dev.name,
        location_name: dev.location_name,
        latitude: dev.latitude === '' ? null : dev.latitude,
        longitude: dev.longitude === '' ? null : dev.longitude,
        is_allowed: Boolean(dev.is_allowed),
        calibration_status: dev.calibration_status,
      });
      setFeedback({ type: 'success', text: `Konfigurasi perangkat ${dev.device_id} disimpan.` });
      await loadSettings();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || `Gagal memperbarui ${dev.device_id}.` });
    } finally {
      setSavingDeviceId('');
    }
  };

  const handleRegisterDevice = async (e) => {
    e.preventDefault();
    setAddingDevice(true);
    setFeedback({ type: '', text: '' });
    try {
      await registerDevice({
        device_id: newDevice.device_id.trim(),
        name: newDevice.name.trim(),
        location_name: newDevice.location_name.trim(),
        latitude: newDevice.latitude === '' ? null : Number(newDevice.latitude),
        longitude: newDevice.longitude === '' ? null : Number(newDevice.longitude),
      });
      setNewDevice({ device_id: '', name: '', location_name: '', latitude: '', longitude: '' });
      setFeedback({ type: 'success', text: 'Perangkat baru berhasil didaftarkan.' });
      await loadSettings();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Gagal mendaftarkan perangkat baru.' });
    } finally {
      setAddingDevice(false);
    }
  };

  if (loading && !systemInfo) {
    return <LoadingState message="Memuat konfigurasi sistem dari TiDB Cloud..." />;
  }

  const inputClass =
    'w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs text-ink placeholder:text-ink-muted';

  return (
    <div className="space-y-6">
      <header className="border-b border-[#DDE8E2] pb-4">
        <p className="font-tabular text-xs font-medium text-ink-muted">
          PARAMETER SISTEM &amp; REGISTRASI PERANGKAT
        </p>
        <h1 className="text-[clamp(1.375rem,1.2rem+0.75vw,1.875rem)] font-bold text-ink tracking-tight mt-0.5">
          Konfigurasi &amp; Node
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted mt-1">
          Atur interval pembaruan konsol, ambang peringatan sensor, ingest API HTTPS, serta koordinat
          dan status kalibrasi perangkat ESP32.
        </p>
      </header>

      {error && <ErrorState message={error} onRetry={loadSettings} />}

      {feedback.text && (
        <div
          role="status"
          aria-live="polite"
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2.5 border ${
            feedback.type === 'success'
              ? 'chip-good'
              : feedback.type === 'error'
              ? 'chip-crit'
              : 'chip-neutral'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main System Settings Form */}
      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* 01 Interval & Display */}
          <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex items-baseline gap-2.5">
              <span className="font-tabular text-xs font-semibold text-brand">01</span>
              <h2 className="font-bold text-ink text-sm">Interval &amp; Tampilan Konsol</h2>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label htmlFor="cfg-refresh" className="block font-semibold text-ink mb-1.5">
                  Interval Pembaruan Konsol
                </label>
                <select
                  id="cfg-refresh"
                  name="refresh_interval_sec"
                  value={form.refresh_interval_sec}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-semibold`}
                >
                  <option value={1}>1 Detik</option>
                  <option value={3}>3 Detik</option>
                  <option value={5}>5 Detik</option>
                  <option value={10}>10 Detik</option>
                  <option value={30}>30 Detik</option>
                  <option value={60}>1 Menit</option>
                  <option value={300}>5 Menit</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-range" className="block font-semibold text-ink mb-1.5">
                  Rentang Grafik Bawaan
                </label>
                <select
                  id="cfg-range"
                  name="default_chart_range"
                  value={form.default_chart_range}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-semibold`}
                >
                  <option value="1h">1 Jam</option>
                  <option value="6h">6 Jam</option>
                  <option value="24h">24 Jam</option>
                  <option value="7d">7 Hari</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-density" className="block font-semibold text-ink mb-1.5">
                  Kepadatan Tampilan
                </label>
                <select
                  id="cfg-density"
                  name="display_density"
                  value={form.display_density}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-semibold`}
                >
                  <option value="comfortable">Lega (Nyaman)</option>
                  <option value="compact">Ringkas</option>
                </select>
              </div>

              <div>
                <label htmlFor="cfg-offline" className="block font-semibold text-ink mb-1.5">
                  Batas Offline Perangkat (detik)
                </label>
                <input
                  id="cfg-offline"
                  type="number"
                  name="device_offline_seconds"
                  min={15}
                  max={86400}
                  value={form.device_offline_seconds}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>
            </div>
          </section>

          {/* 02 Sensor Alert Thresholds */}
          <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DDE8E2]">
              <div className="flex items-baseline gap-2.5">
                <span className="font-tabular text-xs font-semibold text-brand">02</span>
                <h2 className="font-bold text-ink text-sm">Ambang Peringatan Sensor</h2>
              </div>
              <p className="text-xs text-ink-muted mt-1">
                Nilai ini langsung dipakai mesin evaluasi backend saat pembacaan masuk.
              </p>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label htmlFor="cfg-pm-warn" className="block font-semibold text-ink mb-1.5">
                  Peringatan Partikulat GP2Y (µg/m³)
                </label>
                <input
                  id="cfg-pm-warn"
                  type="number"
                  step="0.1"
                  name="pm25_warn_threshold"
                  min={1}
                  max={500}
                  value={form.pm25_warn_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-pm-crit" className="block font-semibold text-ink mb-1.5">
                  Kritis Partikulat GP2Y (µg/m³)
                </label>
                <input
                  id="cfg-pm-crit"
                  type="number"
                  step="0.1"
                  name="pm25_crit_threshold"
                  min={1}
                  max={1000}
                  value={form.pm25_crit_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-pm-cap" className="block font-semibold text-ink mb-1.5">
                  Batas Atas Indeks Internal PM2.5 (µg/m³)
                </label>
                <input
                  id="cfg-pm-cap"
                  type="number"
                  step="0.1"
                  name="pm25_index_cap"
                  min={55.5}
                  max={1000}
                  value={form.pm25_index_cap}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-mq-warn" className="block font-semibold text-ink mb-1.5">
                  Peringatan MQ-135 (Indeks 0-100)
                </label>
                <input
                  id="cfg-mq-warn"
                  type="number"
                  step="1"
                  name="mq_warn_threshold"
                  min={1}
                  max={100}
                  value={form.mq_warn_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-temp-hi" className="block font-semibold text-ink mb-1.5">
                  Batas Suhu Tinggi (°C)
                </label>
                <input
                  id="cfg-temp-hi"
                  type="number"
                  step="0.5"
                  name="temp_high_threshold"
                  min={0}
                  max={80}
                  value={form.temp_high_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-temp-lo" className="block font-semibold text-ink mb-1.5">
                  Batas Suhu Rendah (°C)
                </label>
                <input
                  id="cfg-temp-lo"
                  type="number"
                  step="0.5"
                  name="temp_low_threshold"
                  min={-40}
                  max={50}
                  value={form.temp_low_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-rh-hi" className="block font-semibold text-ink mb-1.5">
                  Batas Kelembapan Tinggi (%RH)
                </label>
                <input
                  id="cfg-rh-hi"
                  type="number"
                  step="1"
                  name="humidity_high_threshold"
                  min={10}
                  max={100}
                  value={form.humidity_high_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>

              <div>
                <label htmlFor="cfg-rh-lo" className="block font-semibold text-ink mb-1.5">
                  Batas Kelembapan Rendah (%RH)
                </label>
                <input
                  id="cfg-rh-lo"
                  type="number"
                  step="1"
                  name="humidity_low_threshold"
                  min={0}
                  max={90}
                  value={form.humidity_low_threshold}
                  onChange={handleFieldChange}
                  className={`${inputClass} font-tabular`}
                  required
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: 03 HTTPS API Ingest & System Info */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <span className="font-tabular text-xs font-semibold text-brand">03</span>
                <h2 className="font-bold text-ink text-sm">Konfigurasi Ingest API HTTPS</h2>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E6F5EC] text-[#15803D] border border-[#DDE8E2]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" aria-hidden="true" />
                HTTPS Aktif
              </span>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-3">
                <div>
                  <span className="block font-semibold text-ink mb-1">Endpoint Pengiriman ESP32</span>
                  <div className="px-3 py-2.5 rounded-xl bg-[#F2FAF5] border border-[#DDE8E2] font-tabular text-[#14281D] break-all">
                    POST /api/readings
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block font-semibold text-ink mb-1">Header Autentikasi</span>
                    <div className="px-3 py-2 rounded-xl bg-[#F2FAF5] border border-[#DDE8E2] font-tabular text-[#14281D]">
                      X-Device-Key
                    </div>
                  </div>
                  <div>
                    <span className="block font-semibold text-ink mb-1">Format Payload</span>
                    <div className="px-3 py-2 rounded-xl bg-[#F2FAF5] border border-[#DDE8E2] font-tabular text-[#14281D]">
                      application/json
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-ink-muted leading-relaxed">
                  ESP32 mengirim pembacaan sensor langsung ke endpoint HTTPS di atas menggunakan
                  kunci <code className="font-tabular text-brand">DEVICE_API_KEY</code> lalu
                  disimpan ke TiDB Cloud.
                </p>
              </div>

              <div className="pt-3 border-t border-[#DDE8E2]">
                <label className="flex items-start gap-2.5 select-none">
                  <input
                    type="checkbox"
                    name="allow_unregistered_devices"
                    checked={Boolean(form.allow_unregistered_devices)}
                    onChange={handleFieldChange}
                    className="w-4 h-4 mt-0.5 rounded accent-[var(--brand-primary)] shrink-0"
                  />
                  <span className="text-ink-muted leading-relaxed">
                    <strong className="text-ink">Izinkan registrasi otomatis:</strong> ESP32 dengan
                    ID baru yang membawa <code className="font-tabular text-brand">X-Device-Key</code>{' '}
                    valid otomatis ditambahkan ke daftar perangkat.
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#DDE8E2]">
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-surface hover:bg-subtle border border-[#7E9A8B] text-xs font-semibold text-ink"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Bawaan</span>
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg text-xs font-semibold disabled:opacity-55"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* System Information Sheet */}
          <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden text-xs">
            <div className="px-5 py-3.5 border-b border-[#DDE8E2]">
              <h3 className="font-bold text-ink text-sm">Informasi Runtime &amp; Database</h3>
            </div>
            <dl className="divide-y divide-[#DDE8E2]">
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-ink-muted">Versi Aplikasi</dt>
                <dd className="font-tabular font-semibold text-ink">
                  {systemInfo?.app_version || '2.0.0'}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-ink-muted">Backend API</dt>
                <dd className="font-semibold text-ink">
                  {systemInfo?.backend_runtime || 'Node.js + Express'}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-ink-muted">Database Target</dt>
                <dd className="font-tabular font-semibold text-ink">
                  {healthStatus?.database?.connected
                    ? `TiDB Cloud (${healthStatus.database.latency_ms ?? '-'} ms)`
                    : 'TiDB Cloud (Belum terhubung)'}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-ink-muted">Autentikasi Perangkat</dt>
                <dd className="font-semibold text-ink">
                  {systemInfo?.device_auth_enabled ? 'Aktif (DEVICE_API_KEY)' : 'Belum Dikonfigurasi'}
                </dd>
              </div>
            </dl>
            <p className="px-5 py-3 border-t border-[#DDE8E2] bg-subtle/50 text-[11px] text-ink-muted leading-relaxed">
              Kredensial database dan kunci perangkat disimpan pada Environment Variables backend
              dan tidak pernah dikirim ke browser.
            </p>
          </section>
        </div>
      </form>

      {/* 04 Device Registry & Coordinate Management */}
      <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DDE8E2]">
          <div className="flex items-baseline gap-2.5">
            <span className="font-tabular text-xs font-semibold text-brand">04</span>
            <h2 className="font-bold text-ink text-sm">
              Registrasi Perangkat IoT, Koordinat Peta &amp; Status Kalibrasi
            </h2>
          </div>
          <p className="text-xs text-ink-muted mt-1">
            Kelola izin perangkat, koordinat GPS untuk Peta Titik Node, serta status kalibrasi
            sensor tiap unit ESP32.
          </p>
        </div>

        <div className="divide-y divide-[#DDE8E2]">
          {devices.map((dev) => (
            <div
              key={dev.device_id}
              className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end text-xs"
            >
              <div className="lg:col-span-2">
                <span className="block text-[11px] text-ink-muted">ID Perangkat</span>
                <span className="font-tabular font-bold text-sm text-ink">{dev.device_id}</span>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor={`dev-name-${dev.device_id}`} className="block text-[11px] font-semibold text-ink mb-1">
                  Nama
                </label>
                <input
                  id={`dev-name-${dev.device_id}`}
                  type="text"
                  value={dev.name || ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'name', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="lg:col-span-2">
                <label htmlFor={`dev-loc-${dev.device_id}`} className="block text-[11px] font-semibold text-ink mb-1">
                  Lokasi
                </label>
                <input
                  id={`dev-loc-${dev.device_id}`}
                  type="text"
                  value={dev.location_name || ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'location_name', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="lg:col-span-1">
                <label htmlFor={`dev-lat-${dev.device_id}`} className="block text-[11px] font-semibold text-ink mb-1">
                  Latitude
                </label>
                <input
                  id={`dev-lat-${dev.device_id}`}
                  type="number"
                  step="any"
                  placeholder="-7.27..."
                  value={dev.latitude ?? ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'latitude', e.target.value)}
                  className={`${inputClass} font-tabular px-2`}
                />
              </div>

              <div className="lg:col-span-1">
                <label htmlFor={`dev-lng-${dev.device_id}`} className="block text-[11px] font-semibold text-ink mb-1">
                  Longitude
                </label>
                <input
                  id={`dev-lng-${dev.device_id}`}
                  type="number"
                  step="any"
                  placeholder="112.79..."
                  value={dev.longitude ?? ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'longitude', e.target.value)}
                  className={`${inputClass} font-tabular px-2`}
                />
              </div>

              <div className="lg:col-span-2">
                <label htmlFor={`dev-cal-${dev.device_id}`} className="block text-[11px] font-semibold text-ink mb-1">
                  Kalibrasi
                </label>
                <select
                  id={`dev-cal-${dev.device_id}`}
                  value={dev.calibration_status || 'uncalibrated'}
                  onChange={(e) =>
                    handleDeviceFieldChange(dev.device_id, 'calibration_status', e.target.value)
                  }
                  className={`${inputClass} font-semibold`}
                >
                  <option value="uncalibrated">Belum Kalibrasi</option>
                  <option value="field_adjusted">Penyesuaian Lapangan</option>
                  <option value="lab_calibrated">Terkalibrasi Lab</option>
                </select>
              </div>

              <div className="lg:col-span-2 flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 font-semibold text-ink min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={Boolean(dev.is_allowed)}
                    onChange={(e) => handleDeviceFieldChange(dev.device_id, 'is_allowed', e.target.checked)}
                    className="w-4 h-4 rounded accent-[var(--brand-primary)]"
                  />
                  <span>Izinkan</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleSaveDevice(dev)}
                  disabled={savingDeviceId === dev.device_id}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg font-semibold"
                >
                  {savingDeviceId === dev.device_id ? '...' : 'Simpan'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add New Device Form */}
        <form
          onSubmit={handleRegisterDevice}
          className="p-4 sm:p-5 border-t border-[#DDE8E2] bg-subtle/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-xs"
        >
          <div>
            <label htmlFor="new-dev-id" className="block font-semibold text-ink mb-1">
              ID Baru
            </label>
            <input
              id="new-dev-id"
              type="text"
              placeholder="mis. node002"
              value={newDevice.device_id}
              onChange={(e) => setNewDevice((p) => ({ ...p, device_id: e.target.value }))}
              required
              pattern="[A-Za-z0-9_-]{1,32}"
              className={`${inputClass} font-tabular`}
            />
          </div>
          <div>
            <label htmlFor="new-dev-name" className="block font-semibold text-ink mb-1">
              Nama Perangkat
            </label>
            <input
              id="new-dev-name"
              type="text"
              placeholder="SmartAir Node #002"
              value={newDevice.name}
              onChange={(e) => setNewDevice((p) => ({ ...p, name: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="new-dev-loc" className="block font-semibold text-ink mb-1">
              Nama Lokasi
            </label>
            <input
              id="new-dev-loc"
              type="text"
              placeholder="Gedung Lab..."
              value={newDevice.location_name}
              onChange={(e) => setNewDevice((p) => ({ ...p, location_name: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="new-dev-lat" className="block font-semibold text-ink mb-1">
              Latitude (opsional)
            </label>
            <input
              id="new-dev-lat"
              type="number"
              step="any"
              placeholder="-7.27..."
              value={newDevice.latitude}
              onChange={(e) => setNewDevice((p) => ({ ...p, latitude: e.target.value }))}
              className={`${inputClass} font-tabular`}
            />
          </div>
          <div>
            <label htmlFor="new-dev-lng" className="block font-semibold text-ink mb-1">
              Longitude (opsional)
            </label>
            <input
              id="new-dev-lng"
              type="number"
              step="any"
              placeholder="112.79..."
              value={newDevice.longitude}
              onChange={(e) => setNewDevice((p) => ({ ...p, longitude: e.target.value }))}
              className={`${inputClass} font-tabular`}
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={addingDevice}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-accent-fg font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{addingDevice ? 'Menambah...' : 'Daftarkan Perangkat'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
