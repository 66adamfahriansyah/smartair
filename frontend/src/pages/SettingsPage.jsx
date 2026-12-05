import React, { useEffect, useState } from 'react';
import {
  Settings,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Bell,
  Cpu,
  Wifi,
  Plus,
  MapPin,
} from 'lucide-react';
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

  // Form tambah perangkat baru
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
      text: 'Nilai formulir dikembalikan ke bawaan. Klik "Simpan Pengaturan" untuk menerapkan ke database.',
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
    return <LoadingState message="Memuat konfigurasi sistem..." />;
  }

  return (
    <div className="space-y-6 pb-16 lg:pb-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] tracking-tight">
            Pengaturan
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280]">
            Konfigurasi tampilan dashboard, ambang batas notifikasi, perangkat IoT, dan parameter komunikasi
          </p>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadSettings} />}

      {feedback.text && (
        <div
          role="status"
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center gap-2.5 border transition-all duration-200 ${
            feedback.type === 'success'
              ? 'bg-[#EAF8F1] text-[#065F46] border-[#D1FAE5]'
              : feedback.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-[#F5FBF7] text-[#1F2937] border-[#D1FAE5]'
            }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main System Settings Form */}
      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Tampilan + Ambang Peringatan */}
        <div className="lg:col-span-7 space-y-5">
          {/* Pengaturan Tampilan */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] shadow-card space-y-4">
            <h2 className="font-bold text-[#1F2937] text-base flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#059669]" />
              Pengaturan Tampilan &amp; Pembaruan
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Interval Pembaruan Dashboard
                </label>
                <select
                  name="refresh_interval_sec"
                  value={form.refresh_interval_sec}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
                >
                  <option value={5}>5 Detik</option>
                  <option value={10}>10 Detik</option>
                  <option value={30}>30 Detik</option>
                  <option value={60}>1 Menit</option>
                  <option value={300}>5 Menit</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Rentang Waktu Grafik Default
                </label>
                <select
                  name="default_chart_range"
                  value={form.default_chart_range}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
                >
                  <option value="1h">1 Jam</option>
                  <option value="6h">6 Jam</option>
                  <option value="24h">24 Jam</option>
                  <option value="7d">7 Hari</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Preferensi Tampilan
                </label>
                <select
                  name="display_density"
                  value={form.display_density}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
                >
                  <option value="comfortable">Lega (Nyaman)</option>
                  <option value="compact">Ringkas</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Batas Offline Perangkat (detik)
                </label>
                <input
                  type="number"
                  name="device_offline_seconds"
                  min={15}
                  max={86400}
                  value={form.device_offline_seconds}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>
            </div>
          </div>

          {/* Pengaturan Ambang Peringatan */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] shadow-card space-y-4">
            <div>
              <h2 className="font-bold text-[#1F2937] text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#059669]" />
                Pengaturan Ambang Peringatan
              </h2>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                Perubahan nilai di bawah langsung memengaruhi aturan pembuatan notifikasi pada backend saat pembacaan masuk.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Peringatan Partikulat GP2Y (µg/m³)
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="pm25_warn_threshold"
                  min={1}
                  max={500}
                  value={form.pm25_warn_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Kritis Partikulat GP2Y (µg/m³)
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="pm25_crit_threshold"
                  min={1}
                  max={1000}
                  value={form.pm25_crit_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Batas Atas Indeks Internal PM2.5 (µg/m³)
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="pm25_index_cap"
                  min={55.5}
                  max={1000}
                  value={form.pm25_index_cap}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Peringatan MQ-135 (Indeks 0–100)
                </label>
                <input
                  type="number"
                  step="1"
                  name="mq_warn_threshold"
                  min={1}
                  max={100}
                  value={form.mq_warn_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Batas Suhu Tinggi (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  name="temp_high_threshold"
                  min={0}
                  max={80}
                  value={form.temp_high_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Batas Suhu Rendah (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  name="temp_low_threshold"
                  min={-40}
                  max={50}
                  value={form.temp_low_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Batas Kelembapan Tinggi (%RH)
                </label>
                <input
                  type="number"
                  step="1"
                  name="humidity_high_threshold"
                  min={10}
                  max={100}
                  value={form.humidity_high_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1.5">
                  Batas Kelembapan Rendah (%RH)
                </label>
                <input
                  type="number"
                  step="1"
                  name="humidity_low_threshold"
                  min={0}
                  max={90}
                  value={form.humidity_low_threshold}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: MQTT Integration & System Info */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#1F2937] text-base flex items-center gap-2">
                <Wifi className="w-4 h-4 text-[#059669]" />
                Konfigurasi MQTT Bridge
              </h2>
              <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#1F2937] cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="mqtt_enabled"
                  checked={Boolean(form.mqtt_enabled)}
                  onChange={handleFieldChange}
                  className="sr-only peer"
                />
                <span
                  aria-hidden="true"
                  className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-slate-200 border border-slate-300/80 transition-colors duration-200 peer-checked:bg-[#059669] peer-checked:border-[#059669] peer-focus-visible:ring-2 peer-focus-visible:ring-[#059669]/40"
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${form.mqtt_enabled ? 'translate-x-[18px]' : 'translate-x-0.5'
                      }`}
                  />
                </span>
                <span>Aktif</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1F2937] mb-1">Host Broker MQTT</label>
                <input
                  type="text"
                  name="mqtt_broker_host"
                  value={form.mqtt_broker_host}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1">Port ESP32</label>
                <input
                  type="number"
                  name="mqtt_esp_port"
                  min={1}
                  max={65535}
                  value={form.mqtt_esp_port}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#1F2937] mb-1">Port WebSocket TLS</label>
                <input
                  type="number"
                  name="mqtt_websocket_port"
                  min={1}
                  max={65535}
                  value={form.mqtt_websocket_port}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1F2937] mb-1">Topic Subscribe</label>
                <input
                  type="text"
                  name="mqtt_topic_subscribe"
                  value={form.mqtt_topic_subscribe}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1F2937] mb-1">Topic Publish</label>
                <input
                  type="text"
                  name="mqtt_topic_publish"
                  value={form.mqtt_topic_publish}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-[#1F2937] mb-1">Client ID Bridge</label>
                <input
                  type="text"
                  name="mqtt_client_id"
                  value={form.mqtt_client_id}
                  onChange={handleFieldChange}
                  className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                  required
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5E7EB]/80 text-xs">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="allow_unregistered_devices"
                  checked={Boolean(form.allow_unregistered_devices)}
                  onChange={handleFieldChange}
                  className="sr-only peer"
                />
                <span
                  aria-hidden="true"
                  className="relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-slate-200 border border-slate-300/80 transition-colors duration-200 peer-checked:bg-[#059669] peer-checked:border-[#059669] peer-focus-visible:ring-2 peer-focus-visible:ring-[#059669]/40"
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-200 ${form.allow_unregistered_devices ? 'translate-x-[18px]' : 'translate-x-0.5'
                      }`}
                  />
                </span>
                <span className="text-[#4B5563] leading-relaxed">
                  <b className="text-[#1F2937]">Izinkan registrasi perangkat otomatis:</b> Jika aktif,
                  ESP32 dengan ID baru yang memiliki <code className="text-[#047857] font-semibold">X-Device-Key</code> valid
                  otomatis ditambahkan ke daftar perangkat.
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E5E7EB]/80">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#EAF8F1] border border-[#E5E7EB] text-xs font-bold text-[#1F2937] transition-all duration-200 active:scale-[0.98]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Bawaan</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-55 disabled:active:scale-100"
              >
                <Save className={`w-4 h-4 ${saving ? 'animate-pulse' : ''}`} />
                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </div>
          </div>

          {/* Connection & App Version Panel */}
          <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-2.5 text-xs">
            <h3 className="font-bold text-[#1F2937] text-sm flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#059669]" />
              Informasi Sistem &amp; Koneksi
            </h3>
            <div className="space-y-1.5 text-[#4B5563]">
              <div className="flex justify-between">
                <span>Versi Aplikasi</span>
                <span className="font-mono font-bold text-[#1F2937]">{systemInfo?.app_version || '2.0.0'}</span>
              </div>
              <div className="flex justify-between">
                <span>Backend API</span>
                <span className="font-semibold text-[#1F2937]">{systemInfo?.backend_runtime || 'Node.js + Express'}</span>
              </div>
              <div className="flex justify-between">
                <span>Database Target</span>
                <span className="font-semibold text-[#1F2937]">
                  {healthStatus?.database?.connected
                    ? `TiDB Cloud (${healthStatus.database.latency_ms ?? '-'} ms)`
                    : 'TiDB Cloud (Belum terhubung)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Autentikasi Perangkat</span>
                <span className="font-semibold text-[#1F2937]">
                  {systemInfo?.device_auth_enabled ? 'Aktif (DEVICE_API_KEY)' : 'Belum Dikonfigurasi'}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#6B7280] pt-2 border-t border-[#E5E7EB]/80 leading-relaxed">
              Kredensial database dan kunci perangkat disimpan secara aman pada Environment Variables
              backend / Vercel dan tidak pernah dikirim ke browser.
            </p>
          </div>
        </div>
      </form>

      {/* Device Registry & Coordinate Management */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] shadow-card space-y-5">
        <div>
          <h2 className="font-bold text-[#1F2937] text-base flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#059669]" />
            Konfigurasi Perangkat IoT, Koordinat Peta &amp; Status Kalibrasi
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Kelola daftar perangkat yang diizinkan mengirim data, koordinat GPS aktual untuk Peta Lokasi, serta status kalibrasi sensor.
          </p>
        </div>

        {/* Registered Devices List */}
        <div className="space-y-3">
          {devices.map((dev) => (
            <div
              key={dev.device_id}
              className="p-4 rounded-2xl bg-[#F5FBF7] border border-[#D1FAE5] grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
            >
              <div className="md:col-span-2">
                <span className="block text-[10px] font-bold text-[#6B7280]">ID Perangkat</span>
                <span className="font-mono font-extrabold text-sm text-[#1F2937]">{dev.device_id}</span>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-[#6B7280] mb-1">Nama</label>
                <input
                  type="text"
                  value={dev.name || ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'name', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#1F2937] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-[#6B7280] mb-1">Lokasi</label>
                <input
                  type="text"
                  value={dev.location_name || ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'location_name', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#1F2937] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-[10px] font-bold text-[#6B7280] mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  placeholder="-7.27..."
                  value={dev.latitude ?? ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'latitude', e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#E5E7EB] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-[10px] font-bold text-[#6B7280] mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  placeholder="112.79..."
                  value={dev.longitude ?? ''}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'longitude', e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#E5E7EB] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-[#6B7280] mb-1">Status Kalibrasi</label>
                <select
                  value={dev.calibration_status || 'uncalibrated'}
                  onChange={(e) => handleDeviceFieldChange(dev.device_id, 'calibration_status', e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#E5E7EB] font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
                >
                  <option value="uncalibrated">Belum Kalibrasi</option>
                  <option value="field_adjusted">Penyesuaian Lapangan</option>
                  <option value="lab_calibrated">Terkalibrasi Lab</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 font-semibold text-[#1F2937] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(dev.is_allowed)}
                    onChange={(e) => handleDeviceFieldChange(dev.device_id, 'is_allowed', e.target.checked)}
                    className="rounded border-[#D1FAE5] text-[#059669] accent-[#059669]"
                  />
                  <span>Izinkan</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleSaveDevice(dev)}
                  disabled={savingDeviceId === dev.device_id}
                  className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-bold transition-all duration-200 active:scale-[0.98]"
                >
                  {savingDeviceId === dev.device_id ? '...' : 'Simpan'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Register New Device Form */}
        <form
          onSubmit={handleRegisterDevice}
          className="pt-4 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-xs"
        >
          <div>
            <label className="block text-[11px] font-bold text-[#1F2937] mb-1">ID Baru</label>
            <input
              type="text"
              placeholder="mis. node002"
              value={newDevice.device_id}
              onChange={(e) => setNewDevice((p) => ({ ...p, device_id: e.target.value }))}
              required
              pattern="[A-Za-z0-9_-]{1,32}"
              className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#1F2937] mb-1">Nama Perangkat</label>
            <input
              type="text"
              placeholder="SmartAir Node #002"
              value={newDevice.name}
              onChange={(e) => setNewDevice((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-[#1F2937] focus:outline-none focus:border-[#059669]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#1F2937] mb-1">Nama Lokasi</label>
            <input
              type="text"
              placeholder="Gedung Lab..."
              value={newDevice.location_name}
              onChange={(e) => setNewDevice((p) => ({ ...p, location_name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-[#1F2937] focus:outline-none focus:border-[#059669]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#1F2937] mb-1">Latitude (opsional)</label>
            <input
              type="number"
              step="any"
              placeholder="-7.27..."
              value={newDevice.latitude}
              onChange={(e) => setNewDevice((p) => ({ ...p, latitude: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#1F2937] mb-1">Longitude (opsional)</label>
            <input
              type="number"
              step="any"
              placeholder="112.79..."
              value={newDevice.longitude}
              onChange={(e) => setNewDevice((p) => ({ ...p, longitude: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] font-mono text-[#1F2937] focus:outline-none focus:border-[#059669]"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={addingDevice}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#065F46] hover:bg-[#059669] text-white font-bold transition-all duration-200 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>{addingDevice ? 'Menambah...' : 'Tambah Perangkat'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
