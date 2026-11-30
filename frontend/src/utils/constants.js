/**
 * SmartAir Node Constants & Scientific Standards
 * Mengacu pada:
 * 1. Permen LHK No. 14 Tahun 2020 (ISPU)
 * 2. Bučar et al. (2020) & JOP (2021) untuk Sharp GP2Y1010AU0F
 * 3. Techno (2024) untuk MQ-135
 * 4. Satya & Puspasari (2019) & SNI 03-6572-2001 untuk DHT22
 */

export const DEFAULT_SETTINGS = {
  broker_host: 'broker.hivemq.com',
  esp_port: 1883,
  websocket_port: 8884,
  topic_publish: 'smartair/node001/data',
  topic_subscribe: 'smartair/node001/data',
  client_id: 'smartair_node',
  username: '',
  password: '',
  pm25_index_cap: 150
};

// Kategori ISPU PM2.5 (24 Jam) berdasarkan Permen LHK No. 14 Tahun 2020
export const ISPU_CATEGORIES = [
  { min: 0, max: 15.5, label: 'Baik', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
  { min: 15.6, max: 55.4, label: 'Sedang', color: 'text-sky-700 bg-sky-50 border-sky-200', dot: 'bg-sky-500' },
  { min: 55.5, max: 150.4, label: 'Tidak Sehat', color: 'text-amber-700 bg-amber-50 border-amber-200', dot: 'bg-amber-500' },
  { min: 150.5, max: 250.4, label: 'Sangat Tidak Sehat', color: 'text-rose-700 bg-rose-50 border-rose-200', dot: 'bg-rose-500' },
  { min: 250.5, max: 9999, label: 'Berbahaya', color: 'text-purple-700 bg-purple-50 border-purple-200', dot: 'bg-purple-500' },
];

export function getPm25Status(value) {
  if (value === null || value === undefined || isNaN(value)) {
    return { label: 'Menunggu', color: 'text-slate-600 bg-slate-100 border-slate-200', dot: 'bg-slate-400' };
  }
  const val = Number(value);
  if (val <= 15.5) return { label: 'Baik', color: 'text-emerald-700 bg-emerald-100/70 border-emerald-300', dot: 'bg-emerald-500' };
  if (val <= 55.4) return { label: 'Sedang', color: 'text-amber-700 bg-amber-100/70 border-amber-300', dot: 'bg-amber-500' };
  return { label: 'Tinggi', color: 'text-rose-700 bg-rose-100/70 border-rose-300', dot: 'bg-rose-500' };
}

export function getTemperatureStatus(val) {
  if (val === null || val === undefined || isNaN(val)) {
    return { label: 'Menunggu', color: 'text-slate-600 bg-slate-100 border-slate-200', dot: 'bg-slate-400' };
  }
  const t = Number(val);
  // SNI 03-6572-2001: Kenyamanan termal tropis 24°C - 30°C
  if (t >= 20.5 && t <= 30.0) return { label: 'Normal', color: 'text-sky-700 bg-sky-100/70 border-sky-300', dot: 'bg-sky-500' };
  if (t > 30.0 && t <= 35.0) return { label: 'Hangat', color: 'text-amber-700 bg-amber-100/70 border-amber-300', dot: 'bg-amber-500' };
  return { label: 'Ekstrem', color: 'text-rose-700 bg-rose-100/70 border-rose-300', dot: 'bg-rose-500' };
}

export function getHumidityStatus(val) {
  if (val === null || val === undefined || isNaN(val)) {
    return { label: 'Menunggu', color: 'text-slate-600 bg-slate-100 border-slate-200', dot: 'bg-slate-400' };
  }
  const h = Number(val);
  // Rentang kenyamanan kelembapan ruangan tropis: 40% - 70% RH
  if (h >= 40 && h <= 75) return { label: 'Normal', color: 'text-sky-700 bg-sky-100/70 border-sky-300', dot: 'bg-sky-500' };
  if (h < 40) return { label: 'Kering', color: 'text-amber-700 bg-amber-100/70 border-amber-300', dot: 'bg-amber-500' };
  return { label: 'Lembap', color: 'text-indigo-700 bg-indigo-100/70 border-indigo-300', dot: 'bg-indigo-500' };
}

export function getGasStatus(mqIndeks, mqAdc, gasPpm) {
  if (gasPpm !== null && gasPpm !== undefined && !isNaN(gasPpm)) {
    return { label: 'Terkalibrasi', text: `${Number(gasPpm).toFixed(0)} ppm`, color: 'text-emerald-700 bg-emerald-100/70 border-emerald-300', dot: 'bg-emerald-500' };
  }
  if (mqIndeks !== null && mqIndeks !== undefined && !isNaN(mqIndeks)) {
    return { label: 'Normal', text: `${mqIndeks} index`, color: 'text-emerald-700 bg-emerald-100/70 border-emerald-300', dot: 'bg-emerald-500' };
  }
  if (mqAdc !== null && mqAdc !== undefined && !isNaN(mqAdc)) {
    return { label: 'ADC Relatif', text: `ADC ${mqAdc}`, color: 'text-slate-700 bg-slate-100 border-slate-300', dot: 'bg-slate-400' };
  }
  return { label: 'Pemanasan', text: 'Pemanasan', color: 'text-amber-700 bg-amber-100 border-amber-300', dot: 'bg-amber-400' };
}
