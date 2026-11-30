/**
 * API Service for SmartAir Node PHP Backend
 */

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL)
  ? import.meta.env.VITE_API_BASE_URL
  : './api';

export async function fetchLatestTelemetry() {
  const res = await fetch(`${API_BASE}/get_latest.php`);
  if (!res.ok) {
    throw new Error(`Gagal mengambil data terbaru (${res.status})`);
  }
  return await res.json();
}

export async function fetchHistoryData({ start, end, parameter = 'all', page = 1, perPage = 10 }) {
  const params = new URLSearchParams({
    start,
    end,
    parameter,
    page: String(page),
    per_page: String(perPage)
  });
  const res = await fetch(`${API_BASE}/get_history.php?${params.toString()}`);
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Gagal mengambil riwayat (${res.status})`);
  }
  return await res.json();
}

export async function fetchMqttSettings() {
  const res = await fetch(`${API_BASE}/settings.php`);
  if (!res.ok) {
    throw new Error(`Gagal memuat pengaturan MQTT (${res.status})`);
  }
  return await res.json();
}

export async function saveMqttSettings(settings, csrfToken) {
  const res = await fetch(`${API_BASE}/settings.php`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify(settings)
  });
  const result = await res.json();
  if (!res.ok || result.status !== 'success') {
    throw new Error(result.message || 'Gagal menyimpan pengaturan');
  }
  return result;
}

export async function postTelemetryData(payload) {
  const res = await fetch(`${API_BASE}/post_data.php`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const result = await res.json();
  if (!res.ok || result.status !== 'success') {
    throw new Error(result.message || 'Gagal menyimpan telemetry');
  }
  return result;
}
