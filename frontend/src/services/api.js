/**
 * SmartAir Node REST API Client (Node.js + Express + TiDB Cloud Backend)
 * Tidak menggunakan generator data fallback palsu — seluruh state berasal dari respons server aktual.
 */

function getApiBaseUrl() {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '');
  }
  return '/api';
}

const API_BASE = getApiBaseUrl();

async function requestJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const message = data?.message || `Permintaan API gagal (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.code = data?.code || 'API_ERROR';
    error.payload = data;
    throw error;
  }

  if (!data) {
    throw new Error('Respons server bukan JSON yang valid.');
  }

  return data;
}

export async function fetchHealthStatus() {
  const res = await fetch(`${API_BASE}/health`, {
    headers: { 'Content-Type': 'application/json' },
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;
  if (!data) {
    throw new Error(`Pemeriksaan kesehatan API gagal (${res.status})`);
  }
  return data;
}

export function fetchLatestTelemetry({ deviceId = 'all', range = '24h' } = {}) {
  const params = new URLSearchParams();
  if (deviceId && deviceId !== 'all') params.set('device_id', deviceId);
  if (range) params.set('range', range);
  const qs = params.toString();
  return requestJson(`/readings/latest${qs ? `?${qs}` : ''}`);
}

export function fetchHistoryData({
  start = '',
  end = '',
  range = '',
  parameter = 'all',
  deviceId = 'all',
  sort = 'desc',
  search = '',
  page = 1,
  perPage = 15,
} = {}) {
  const params = new URLSearchParams({
    parameter,
    device_id: deviceId,
    sort,
    page: String(page),
    per_page: String(perPage),
  });
  if (range) {
    params.set('range', range);
  } else {
    if (start) params.set('start', start);
    if (end) params.set('end', end);
  }
  if (search) params.set('search', search);
  return requestJson(`/readings/history?${params.toString()}`);
}

export function buildHistoryExportUrl({
  start = '',
  end = '',
  range = '',
  deviceId = 'all',
  sort = 'desc',
  search = '',
} = {}) {
  const params = new URLSearchParams({
    device_id: deviceId,
    sort,
  });
  if (range) {
    params.set('range', range);
  } else {
    if (start) params.set('start', start);
    if (end) params.set('end', end);
  }
  if (search) params.set('search', search);
  return `${API_BASE}/readings/export?${params.toString()}`;
}

export function fetchDevices() {
  return requestJson('/devices');
}

export function registerDevice(payload) {
  return requestJson('/devices', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchDeviceDetail(deviceId) {
  return requestJson(`/devices/${encodeURIComponent(deviceId)}`);
}

export function updateDevice(deviceId, payload) {
  return requestJson(`/devices/${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function fetchNotifications({ type = 'all', isRead = 'all', deviceId = 'all', page = 1, perPage = 20 } = {}) {
  const params = new URLSearchParams({
    type,
    is_read: isRead,
    device_id: deviceId,
    page: String(page),
    per_page: String(perPage),
  });
  return requestJson(`/notifications?${params.toString()}`);
}

export function markNotificationRead(id) {
  return requestJson(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export function markAllNotificationsRead(deviceId = 'all') {
  return requestJson('/notifications/read-all', {
    method: 'POST',
    body: JSON.stringify({ device_id: deviceId }),
  });
}

export function fetchSystemSettings() {
  return requestJson('/settings');
}

export function saveSystemSettings(payload) {
  return requestJson('/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
