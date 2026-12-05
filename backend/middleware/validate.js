export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validateDeviceId(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(trimmed)) return null;
  return trimmed;
}

export function parseNumericField(obj, key, min, max, { nullable = false, integer = false } = {}) {
  if (!Object.prototype.hasOwnProperty.call(obj, key) || obj[key] === null || obj[key] === '') {
    return { valid: nullable, value: null };
  }
  if (typeof obj[key] === 'boolean') {
    return { valid: false, value: null };
  }
  const num = Number(obj[key]);
  if (!Number.isFinite(num) || num < min || num > max) {
    return { valid: false, value: null };
  }
  if (integer && !Number.isInteger(num)) {
    return { valid: false, value: null };
  }
  return { valid: true, value: num };
}

export function isValidDateYmd(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function validateMqttHost(host) {
  if (typeof host !== 'string') return false;
  const trimmed = host.trim();
  return trimmed.length >= 1 && trimmed.length <= 253 && /^[A-Za-z0-9.-]+$/.test(trimmed);
}

export function validateMqttTopic(topic, allowWildcards = false) {
  if (typeof topic !== 'string') return false;
  const trimmed = topic.trim();
  if (!trimmed || trimmed.length > 200 || /[\x00-\x20]/.test(trimmed)) return false;
  if (trimmed.includes('//') || trimmed.startsWith('/') || trimmed.endsWith('/')) return false;
  if (!allowWildcards) {
    return !trimmed.includes('+') && !trimmed.includes('#');
  }
  const parts = trimmed.split('/');
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (part.includes('+') && part !== '+') return false;
    if (part.includes('#') && (part !== '#' || i !== parts.length - 1)) return false;
  }
  return true;
}

export function validateCoordinates(lat, lng) {
  if ((lat === null || lat === undefined || lat === '') && (lng === null || lng === undefined || lng === '')) {
    return { valid: true, latitude: null, longitude: null };
  }
  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  if (
    lat === null || lat === undefined || lat === '' ||
    lng === null || lng === undefined || lng === '' ||
    !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng) ||
    parsedLat < -90 || parsedLat > 90 ||
    parsedLng < -180 || parsedLng > 180
  ) {
    return { valid: false, latitude: null, longitude: null };
  }
  return {
    valid: true,
    latitude: Number(parsedLat.toFixed(7)),
    longitude: Number(parsedLng.toFixed(7)),
  };
}
