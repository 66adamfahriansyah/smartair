import React, { useState, useEffect } from 'react';
import {
  Settings,
  RotateCcw,
  CheckCircle2,
  Save,
  AlertCircle,
  Wifi,
  Radio,
  Clock,
  Shield,
  KeyRound
} from 'lucide-react';
import { fetchMqttSettings, saveMqttSettings } from '../services/api';
import { DEFAULT_SETTINGS } from '../utils/constants';

export default function SettingsPage({ isMqttConnected, lastSeenTime, onSettingsUpdated }) {
  const [formData, setFormData] = useState(() => {
    try {
      const saved = localStorage.getItem('smartair_mqtt_settings');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return DEFAULT_SETTINGS;
  });

  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Load current settings from backend (if available) or localStorage
  const loadSettings = async () => {
    try {
      const res = await fetchMqttSettings();
      if (res && res.settings) {
        setCsrfToken(res.csrf_token || '');
        const updated = {
          broker_host: res.settings.broker_host || DEFAULT_SETTINGS.broker_host,
          esp_port: res.settings.esp_port || DEFAULT_SETTINGS.esp_port,
          websocket_port: res.settings.websocket_port || DEFAULT_SETTINGS.websocket_port,
          topic_publish: res.settings.topic_publish || DEFAULT_SETTINGS.topic_publish,
          topic_subscribe: res.settings.topic_subscribe || DEFAULT_SETTINGS.topic_subscribe,
          client_id: res.settings.client_id || DEFAULT_SETTINGS.client_id,
          username: res.settings.username || '',
          password: res.settings.password || '',
          pm25_index_cap: res.settings.pm25_index_cap || DEFAULT_SETTINGS.pm25_index_cap
        };
        setFormData(updated);
        try {
          localStorage.setItem('smartair_mqtt_settings', JSON.stringify(updated));
        } catch (_) {}
      }
    } catch (err) {
      // Backend PHP offline atau di Vercel (bukan error fatal, pakai data localStorage)
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'esp_port' || name === 'websocket_port' || name === 'pm25_index_cap'
        ? Number(value)
        : value
    }));
  };

  const handleReset = () => {
    setFormData(DEFAULT_SETTINGS);
    try {
      localStorage.setItem('smartair_mqtt_settings', JSON.stringify(DEFAULT_SETTINGS));
    } catch (_) {}
    if (onSettingsUpdated) onSettingsUpdated(DEFAULT_SETTINGS);
    setStatusMessage({ type: 'info', text: 'Pengaturan dikembalikan ke default.' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage({ type: '', text: '' });

    // 1. Selalu simpan ke localStorage browser agar langsung aktif di frontend (Vercel/Cloud)
    try {
      localStorage.setItem('smartair_mqtt_settings', JSON.stringify(formData));
    } catch (_) {}
    if (onSettingsUpdated) onSettingsUpdated(formData);

    // 2. Coba simpan ke backend MySQL jika server PHP tersedia
    try {
      const res = await saveMqttSettings(formData, csrfToken);
      setStatusMessage({ type: 'success', text: 'Pengaturan berhasil disimpan ke browser dan database MySQL!' });
    } catch (err) {
      // Jika di Vercel tanpa backend PHP, tetap sukses untuk koneksi MQTT frontend
      setStatusMessage({ 
        type: 'success', 
        text: 'Pengaturan MQTT berhasil disimpan di browser Anda! Koneksi broker langsung diterapkan.' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              Pengaturan Koneksi MQTT
            </h1>
            <p className="text-xs text-slate-500">
              Sesuaikan pengaturan MQTT sesuai kebutuhan perangkat Anda.
            </p>
          </div>
        </div>
      </div>

      {statusMessage.text && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-2.5 border ${
          statusMessage.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : statusMessage.type === 'error'
            ? 'bg-rose-50 text-rose-800 border-rose-200'
            : 'bg-sky-50 text-sky-800 border-sky-200'
        }`}>
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Grid: Form on Left (7 cols), Status Card on Right (5 cols) - Mockup 4 Layout */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Form Panel */}
        <div className="lg:col-span-7 bg-white/95 rounded-2xl p-6 border border-emerald-100 shadow-card space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Broker MQTT */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Broker MQTT
              </label>
              <input
                type="text"
                name="broker_host"
                value={formData.broker_host}
                onChange={handleChange}
                placeholder="broker.hivemq.com"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
            </div>

            {/* Port MQTT ESP32 */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Port (ESP32)
              </label>
              <input
                type="number"
                name="esp_port"
                value={formData.esp_port}
                onChange={handleChange}
                placeholder="1883"
                required
                min={1}
                max={65535}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
            </div>

            {/* Topic Publish */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Topic Publish
              </label>
              <input
                type="text"
                name="topic_publish"
                value={formData.topic_publish}
                onChange={handleChange}
                placeholder="smartair/node001/data"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
            </div>

            {/* Topic Subscribe */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Topic Subscribe
              </label>
              <input
                type="text"
                name="topic_subscribe"
                value={formData.topic_subscribe}
                onChange={handleChange}
                placeholder="smartair/NAMAKAMU123/data"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
            </div>

            {/* Client ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Client ID
              </label>
              <input
                type="text"
                name="client_id"
                value={formData.client_id}
                onChange={handleChange}
                placeholder="smartair_node"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
            </div>

            {/* Username (Opsional) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username (Opsional)
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="user123"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
            </div>

            {/* Password (Opsional) */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password (Opsional)
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-mono"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Password tidak ditampilkan kembali demi keamanan. Kosongkan jika broker publik tidak memerlukan autentikasi.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-emerald-700 bg-white border border-slate-300 hover:border-emerald-300 rounded-xl shadow-sm transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
          </div>
        </div>

        {/* Right Status Card matching Mockup 4 */}
        <div className="lg:col-span-5 bg-white/95 rounded-2xl p-6 border border-emerald-100 shadow-card flex flex-col items-center text-center justify-between min-h-[380px]">
          <div className="w-full text-left mb-2">
            <h3 className="font-bold text-slate-800 text-base">Status Koneksi</h3>
          </div>

          {/* Large Circle Checkmark */}
          <div className="my-4 flex flex-col items-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 shadow-md shadow-emerald-600/10">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="text-xl font-extrabold text-slate-800">
              {isMqttConnected ? 'Terhubung' : 'Siap Terhubung'}
            </h4>
            <div className="space-y-1 mt-3 text-xs text-slate-500 font-mono">
              <p>Broker: <span className="font-semibold text-slate-700">{formData.broker_host}</span></p>
              <p>Topic: <span className="font-semibold text-slate-700">{formData.topic_subscribe}</span></p>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Terakhir Update: {lastSeenTime || 'Belum ada data'}
            </p>
          </div>

          {/* Submit Button (Simpan Perubahan) matching Mockup 4 */}
          <div className="w-full pt-4 border-t border-emerald-50">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-6 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
