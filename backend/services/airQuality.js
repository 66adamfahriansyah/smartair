export function computeInternalPm25Score(pm25, pm25Cap = 150) {
  if (pm25 === null || pm25 === undefined || !Number.isFinite(Number(pm25))) {
    return null;
  }
  const value = Math.max(0, Number(pm25));
  const cap = Number(pm25Cap) > 55.4 ? Number(pm25Cap) : 150;

  if (value <= 15.5) {
    return Math.round((value / 15.5) * 33);
  }
  if (value <= 55.4) {
    return Math.round(33 + ((value - 15.5) / (55.4 - 15.5)) * 33);
  }
  return Math.min(100, Math.round(66 + ((value - 55.4) / (cap - 55.4)) * 34));
}

export function classifyPm25Breakpoint(pm25) {
  if (pm25 === null || pm25 === undefined || !Number.isFinite(Number(pm25))) {
    return { code: 'BELUM_ADA_DATA', label: 'Belum Ada Data' };
  }
  const v = Number(pm25);
  if (v <= 15.5) return { code: 'BAIK', label: 'Baik' };
  if (v <= 55.4) return { code: 'SEDANG', label: 'Sedang' };
  if (v <= 150.4) return { code: 'TIDAK_SEHAT', label: 'Tidak Sehat' };
  if (v <= 250.4) return { code: 'SANGAT_TIDAK_SEHAT', label: 'Sangat Tidak Sehat' };
  return { code: 'BERBAHAYA', label: 'Berbahaya' };
}

export function buildIndexMetadata(reading, device = null, settings = null) {
  if (!reading || reading.pm25 === null || reading.pm25 === undefined) {
    return {
      value: null,
      internal_estimate_score: null,
      calibrated: false,
      status: 'BELUM_ADA_DATA',
      label: 'Belum Ada Data',
      method: 'Adaptasi Breakpoint PM2.5 Permen LHK No. 14/2020 (estimasi sesaat)',
      parameters_used: [],
      note: 'Menunggu data sensor diterima dari perangkat ESP32.',
    };
  }

  const pm25 = Number(reading.pm25);
  const cap = settings?.pm25_index_cap ? Number(settings.pm25_index_cap) : 150;
  const internalScore = reading.skor_polusi !== null && reading.skor_polusi !== undefined
    ? Number(reading.skor_polusi)
    : computeInternalPm25Score(pm25, cap);

  const calStatus = device?.calibration_status || 'uncalibrated';
  const isCalibrated = calStatus === 'lab_calibrated' || calStatus === 'field_adjusted';
  const bp = classifyPm25Breakpoint(pm25);

  return {
    value: isCalibrated ? internalScore : null,
    internal_estimate_score: internalScore,
    calibrated: isCalibrated,
    calibration_status: calStatus,
    status: isCalibrated ? bp.code : 'PERLU_KALIBRASI',
    label: isCalibrated ? bp.label : 'Perlu Kalibrasi',
    method: 'Adaptasi Breakpoint PM2.5 Permen LHK No. 14/2020 (skala internal 0-100)',
    parameters_used: ['Sharp GP2Y1010AU0F (estimasi partikulat)'],
    note: isCalibrated
      ? `Dihitung dari pembacaan estimasi partikulat (${calStatus}) pada rentang Permen LHK No. 14/2020. MQ-135 dan DHT22 tidak dicampurkan tanpa kurva kalibrasi gas.`
      : 'Sensor Sharp GP2Y1010AU0F berstatus belum terkalibrasi terhadap instrumen referensi (BAM/TEOM), sehingga indeks kualitas udara resmi belum ditetapkan.',
  };
}

export function evaluateDeviceOnlineStatus(lastSeenAt, offlineThresholdSec = 60, nowMs = Date.now()) {
  if (!lastSeenAt) {
    return { status: 'unknown', label: 'Belum Ada Data', online: false, ageSeconds: null };
  }
  const seenMs = lastSeenAt instanceof Date ? lastSeenAt.getTime() : new Date(lastSeenAt).getTime();
  if (!Number.isFinite(seenMs)) {
    return { status: 'unknown', label: 'Tidak Diketahui', online: false, ageSeconds: null };
  }
  const ageSeconds = Math.max(0, Math.round((nowMs - seenMs) / 1000));
  const threshold = Math.max(10, Number(offlineThresholdSec) || 60);
  if (ageSeconds <= threshold) {
    return { status: 'online', label: 'Online', online: true, ageSeconds };
  }
  return { status: 'offline', label: 'Offline', online: false, ageSeconds };
}

export function assessDataQuality({ pm25, suhu, kelembapan, mqAdc, calibrationStatus = 'uncalibrated' }) {
  const outOfPhysicalSpec =
    pm25 > 1000 ||
    (suhu !== null && (suhu < -40 || suhu > 80)) ||
    (kelembapan !== null && (kelembapan < 0 || kelembapan > 100)) ||
    (mqAdc !== null && (mqAdc < 0 || mqAdc > 4095));

  if (outOfPhysicalSpec) return 'suspect';
  if (calibrationStatus === 'lab_calibrated' || calibrationStatus === 'field_adjusted') return 'valid';
  return 'uncalibrated_estimate';
}

export function toIsoUtc(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const str = String(value).trim();
  if (!str) return null;
  if (str.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(str)) {
    const dt = new Date(str);
    return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
  }
  const dt = new Date(str.replace(' ', 'T') + 'Z');
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}
