/**
 * SmartAir Node — Konstanta Sistem & Standar Referensi Ilmiah Terverifikasi
 * Referensi:
 * 1. Permen LHK No. P.14/MENLHK/SETJEN/KUM.1/7/2020 tentang Indeks Standar Pencemar Udara (ISPU)
 * 2. WHO Global Air Quality Guidelines (2021), ISBN 978-92-4-003422-8
 * 3. Sharp GP2Y1010AU0F Datasheet & Bučar et al. (2020), Wang et al. (2015), Thompson (2021)
 * 4. Winsen MQ-135 Datasheet & Taufiq (2024)
 * 5. Aosong DHT22 (AM2302) Datasheet, Satya & Puspasari (2019), SNI 03-6572-2001
 */

export const DEFAULT_SYSTEM_SETTINGS = {
  refresh_interval_sec: 10,
  default_chart_range: '24h',
  display_density: 'comfortable',
  device_offline_seconds: 60,
  pm25_index_cap: 150,
  pm25_warn_threshold: 35,
  pm25_crit_threshold: 55.4,
  mq_warn_threshold: 70,
  temp_high_threshold: 35,
  temp_low_threshold: 18,
  humidity_high_threshold: 80,
  humidity_low_threshold: 30,
  allow_unregistered_devices: false,
  mqtt_enabled: true,
  mqtt_broker_host: 'broker.hivemq.com',
  mqtt_esp_port: 1883,
  mqtt_websocket_port: 8884,
  mqtt_topic_publish: 'smartair/node001/data',
  mqtt_topic_subscribe: 'smartair/node001/data',
  mqtt_client_id: 'smartair_web',
};

export const ISPU_PM25_BREAKPOINTS = [
  { min: 0, max: 15.5, ispu: '1 – 50', label: 'Baik', badgeClass: 'bg-[#EAF8F1] text-[#047857] border-[#D1FAE5]', dotClass: 'bg-[#059669]' },
  { min: 15.6, max: 55.4, ispu: '51 – 100', label: 'Sedang', badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200', dotClass: 'bg-[#0284C7]' },
  { min: 55.5, max: 150.4, ispu: '101 – 200', label: 'Tidak Sehat', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200', dotClass: 'bg-[#F59E0B]' },
  { min: 150.5, max: 250.4, ispu: '201 – 300', label: 'Sangat Tidak Sehat', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200', dotClass: 'bg-[#EF4444]' },
  { min: 250.5, max: 99999, ispu: '≥ 301', label: 'Berbahaya', badgeClass: 'bg-red-100 text-red-900 border-red-300', dotClass: 'bg-red-700' },
];

export function getPm25Evaluation(value, calibrationStatus = 'uncalibrated') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      label: 'Belum Ada Data',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      dotClass: 'bg-slate-400',
      calibrated: false,
    };
  }
  const v = Number(value);
  const calibrated = calibrationStatus === 'lab_calibrated' || calibrationStatus === 'field_adjusted';

  if (!calibrated) {
    return {
      label: 'Estimasi (Belum Kalibrasi)',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      dotClass: 'bg-[#F59E0B]',
      calibrated: false,
    };
  }

  if (v <= 15.5) return { ...ISPU_PM25_BREAKPOINTS[0], calibrated: true };
  if (v <= 55.4) return { ...ISPU_PM25_BREAKPOINTS[1], calibrated: true };
  if (v <= 150.4) return { ...ISPU_PM25_BREAKPOINTS[2], calibrated: true };
  if (v <= 250.4) return { ...ISPU_PM25_BREAKPOINTS[3], calibrated: true };
  return { ...ISPU_PM25_BREAKPOINTS[4], calibrated: true };
}

export function getGasEvaluation(reading) {
  if (!reading) {
    return {
      displayValue: '--',
      unit: '',
      statusLabel: 'Belum Ada Data',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      dotClass: 'bg-slate-400',
      calibrationLabel: 'Belum Terkalibrasi ppm',
    };
  }

  const { gas_ppm: gasPpm, mq_indeks: mqIndeks, mq_adc: mqAdc, mq_warmup: mqWarmup } = reading;

  if (mqWarmup) {
    return {
      displayValue: mqAdc !== null && mqAdc !== undefined ? String(mqAdc) : '--',
      unit: mqAdc !== null && mqAdc !== undefined ? 'ADC' : '',
      statusLabel: 'Pemanasan Sensor',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      dotClass: 'bg-[#F59E0B]',
      calibrationLabel: 'Sensor heater aktif',
    };
  }

  if (gasPpm !== null && gasPpm !== undefined && !Number.isNaN(Number(gasPpm))) {
    return {
      displayValue: Number(gasPpm).toFixed(0),
      unit: 'ppm',
      statusLabel: 'Terkalibrasi',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-[#20B981]',
      calibrationLabel: 'Kurva kalibrasi aktif',
    };
  }

  if (mqIndeks !== null && mqIndeks !== undefined && !Number.isNaN(Number(mqIndeks))) {
    return {
      displayValue: String(mqIndeks),
      unit: 'indeks (0–100)',
      statusLabel: 'Respons Relatif',
      badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
      dotClass: 'bg-[#0284C7]',
      calibrationLabel: 'Belum kalibrasi ppm spesifik',
    };
  }

  if (mqAdc !== null && mqAdc !== undefined && !Number.isNaN(Number(mqAdc))) {
    return {
      displayValue: String(mqAdc),
      unit: 'ADC (0–4095)',
      statusLabel: 'Sinyal Mentah ADC',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      dotClass: 'bg-slate-500',
      calibrationLabel: 'Belum kalibrasi ppm spesifik',
    };
  }

  return {
    displayValue: '--',
    unit: '',
    statusLabel: 'Tidak Tersedia',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
    calibrationLabel: 'Data MQ-135 kosong',
  };
}

export function getTemperatureEvaluation(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return {
      available: false,
      label: 'Tidak Tersedia',
      comfortNote: 'Data suhu belum diterima',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      dotClass: 'bg-slate-400',
    };
  }
  const t = Number(val);
  if (t >= 20.0 && t <= 27.1) {
    return {
      available: true,
      label: 'Tersedia • Nyaman (SNI)',
      comfortNote: 'Dalam rentang suhu nyaman SNI 03-6572-2001 (≤ 27,1 °C)',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-[#20B981]',
    };
  }
  if (t > 27.1 && t <= 35.0) {
    return {
      available: true,
      label: 'Tersedia • Hangat',
      comfortNote: 'Di atas batas suhu nyaman dalam ruang SNI 03-6572-2001 (27,1 °C)',
      badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
      dotClass: 'bg-[#0284C7]',
    };
  }
  return {
    available: true,
    label: 'Tersedia • Di Luar Nyaman',
    comfortNote: 'Di luar rentang kenyamanan termal ruangan standar',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-[#F59E0B]',
  };
}

export function getHumidityEvaluation(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return {
      available: false,
      label: 'Tidak Tersedia',
      comfortNote: 'Data kelembapan belum diterima',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      dotClass: 'bg-slate-400',
    };
  }
  const h = Number(val);
  if (h >= 40 && h <= 60) {
    return {
      available: true,
      label: 'Tersedia • Ideal (SNI)',
      comfortNote: 'Sesuai rentang RH ruangan SNI 03-6572-2001 (40–60 %RH)',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-[#20B981]',
    };
  }
  if (h < 40) {
    return {
      available: true,
      label: 'Tersedia • Kering (<40%)',
      comfortNote: 'Di bawah rentang kelembapan ruangan anjuran (bukan kategori polusi)',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
      dotClass: 'bg-[#F59E0B]',
    };
  }
  return {
    available: true,
    label: 'Tersedia • Lembap (>60%)',
    comfortNote: 'Di atas rentang ruangan anjuran SNI (bukan kategori polusi)',
    badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
    dotClass: 'bg-[#0284C7]',
  };
}

export function formatDateTimeId(isoString) {
  if (!isoString) return 'Belum ada data';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return 'Belum ada data';
  return dt.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatTimeShort(isoString) {
  if (!isoString) return '--:--';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '--:--';
  return dt.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SCIENTIFIC_PARAMETER_TABLE = [
  {
    parameter: 'Estimasi Partikulat / PM2.5',
    sensor: 'Sharp GP2Y1010AU0F',
    unit: 'µg/m³ (estimasi sesaat)',
    range: '0 – 15,5 µg/m³\n15,6 – 55,4 µg/m³\n55,5 – 150,4 µg/m³\n150,5 – 250,4 µg/m³\n≥ 250,5 µg/m³',
    interpretation: 'ISPU 24-jam:\nBaik (1–50)\nSedang (51–100)\nTidak Sehat (101–200)\nSangat Tidak Sehat (201–300)\nBerbahaya (≥301)\n*WHO AQG 2021: 15 µg/m³ (24j), 5 µg/m³ (tahunan)',
    basis: 'Hamburan optik LED inframerah (sensitivitas tipikal datasheet 0,5 V per 0,1 mg/m³). Pembacaan mentah adalah estimasi total debu sesaat dan BUKAN alat referensi resmi PM2.5 sebelum dikalibrasi kolokasi BAM/TEOM.',
    reference: 'Permen LHK No. 14/2020; WHO AQG (2021); Bučar et al. (2020) Sensors 20(23):6707; Wang et al. (2015); Thompson (2021)',
    links: [
      { label: 'Sharp GP2Y Datasheet (PDF)', url: 'https://www.sparkfun.com/datasheets/Sensors/gp2y1010au_e.pdf' },
      { label: 'Bučar et al. (2020)', url: 'https://doi.org/10.3390/s20236707' },
      { label: 'Wang et al. (2015)', url: 'https://doi.org/10.1080/02786826.2015.1100710' },
      { label: 'WHO AQG 2021 (PDF)', url: 'https://apps.who.int/iris/bitstream/handle/10665/345329/9789240034228-eng.pdf' },
    ],
  },
  {
    parameter: 'Respons Gas Reduksi / Oksidasi',
    sensor: 'MQ-135 (SnO2)',
    unit: 'Indeks relatif (0–100) / ADC (0–4095)',
    range: 'ADC 12-bit: 0 – 4095\nIndeks internal: 0 – 100\n(Deteksi spesifikasi datasheet: 10–300 ppm NH3/alkohol, 10–1000 ppm benzena)',
    interpretation: 'Indikator perubahan relatif kualitas gas campuran (NH3, NOx, alkohol, benzena, asap, CO2). Nilai ADC/indeks TIDAK diklaim sebagai konsentrasi ppm gas tunggal tanpa kalibrasi gas chamber & nilai baseline R0.',
    basis: 'Sensor semikonduktor SnO2 memiliki sensitivitas silang (cross-sensitivity) dan dipengaruhi suhu, kelembapan, serta fase pemanasan heater (preheat).',
    reference: 'Winsen MQ-135 Product Manual (Ver 1.4); Taufiq (2024), Techno 25(2)',
    links: [
      { label: 'Winsen MQ-135 Datasheet', url: 'https://www.alldatasheet.com/datasheet-pdf/pdf/1307647/WINSEN/MQ135.html' },
      { label: 'Taufiq (2024), Techno', url: 'https://doi.org/10.30595/techno.v25i2.24100' },
    ],
  },
  {
    parameter: 'Suhu Udara',
    sensor: 'DHT22 (AM2302)',
    unit: '°C',
    range: 'Rentang operasi sensor: -40 – +80 °C (akurasi ±0,5 °C)\nSNI 03-6572-2001:\n• Sejuk Nyaman: 20,0 – 22,8 °C (Tef)\n• Nyaman Optimal: 22,8 – 25,8 °C (Tef)\n• Hangat Nyaman: 25,8 – 27,1 °C (Tef)',
    interpretation: 'Parameter kondisi termal lingkungan (bukan indikator pencemaran kimia udara).',
    basis: 'Thermistor NTC digital terintegrasi pada DHT22; evaluasi ketidakpastian laboratorium ~±0,46 °C (U95).',
    reference: 'Aosong DHT22 Datasheet; Satya & Puspasari (2019) JIF 11(2):102–110; SNI 03-6572-2001',
    links: [
      { label: 'Aosong DHT22 Datasheet (PDF)', url: 'https://cdn.sparkfun.com/assets/f/7/d/9/c/DHT22.pdf' },
      { label: 'Satya & Puspasari (2019)', url: 'https://doi.org/10.25077/jif.11.2.102-110.2019' },
    ],
  },
  {
    parameter: 'Kelembapan Relatif',
    sensor: 'DHT22 (AM2302)',
    unit: '%RH',
    range: 'Rentang operasi sensor: 0 – 100 %RH (akurasi ±2 %RH tipikal, maks ±5 %RH)\nSNI 03-6572-2001:\n• Ruangan umum: 40 – 50 %RH\n• Ruangan padat: 55 – 60 %RH',
    interpretation: 'Parameter kenyamanan higrometrik dan kondisi lingkungan (TIDAK dicampurkan sebagai kategori tingkat polusi udara).',
    basis: 'Sensor kapasitif polimer DHT22; ketidakpastian pengukuran diperluas U95 = ±2,3 %RH pada uji kalibrasi.',
    reference: 'Aosong DHT22 Datasheet; Satya & Puspasari (2019) JIF 11(2):102–110; SNI 03-6572-2001',
    links: [
      { label: 'Aosong DHT22 Datasheet (PDF)', url: 'https://cdn.sparkfun.com/assets/f/7/d/9/c/DHT22.pdf' },
      { label: 'Satya & Puspasari (2019)', url: 'https://doi.org/10.25077/jif.11.2.102-110.2019' },
    ],
  },
];
