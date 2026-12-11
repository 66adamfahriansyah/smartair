/**
 * SmartAir Node: Konstanta Sistem & Standar Referensi Ilmiah Terverifikasi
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
  { min: 0, max: 15.5, ispu: '1-50', label: 'Baik', badgeClass: 'chip-good', dotClass: 'dot-good' },
  { min: 15.6, max: 55.4, ispu: '51-100', label: 'Sedang', badgeClass: 'chip-mod', dotClass: 'dot-mod' },
  { min: 55.5, max: 150.4, ispu: '101-200', label: 'Tidak Sehat', badgeClass: 'chip-warn', dotClass: 'dot-warn' },
  { min: 150.5, max: 250.4, ispu: '201-300', label: 'Sangat Tidak Sehat', badgeClass: 'chip-crit', dotClass: 'dot-crit' },
  { min: 250.5, max: 99999, ispu: '>= 301', label: 'Berbahaya', badgeClass: 'chip-crit', dotClass: 'dot-crit' },
];

export function getPm25Evaluation(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      label: 'Belum Ada Data',
      badgeClass: 'chip-neutral',
      dotClass: 'dot-neutral',
      code: 'BELUM_ADA_DATA',
    };
  }
  const v = Number(value);
  if (v <= 15.5) return { ...ISPU_PM25_BREAKPOINTS[0], code: 'BAIK' };
  if (v <= 55.4) return { ...ISPU_PM25_BREAKPOINTS[1], code: 'SEDANG' };
  if (v <= 150.4) return { ...ISPU_PM25_BREAKPOINTS[2], code: 'TIDAK_SEHAT' };
  if (v <= 250.4) return { ...ISPU_PM25_BREAKPOINTS[3], code: 'SANGAT_TIDAK_SEHAT' };
  return { ...ISPU_PM25_BREAKPOINTS[4], code: 'BERBAHAYA' };
}

export function getGasEvaluation(reading) {
  if (!reading) {
    return {
      displayValue: '--',
      unit: '',
      statusLabel: 'Belum Ada Data',
      badgeClass: 'chip-neutral',
      dotClass: 'dot-neutral',
      calibrationLabel: 'Menunggu pembacaan',
    };
  }

  const { gas_ppm: gasPpm, mq_indeks: mqIndeks, mq_adc: mqAdc, mq_warmup: mqWarmup } = reading;

  if (mqWarmup) {
    return {
      displayValue: mqAdc !== null && mqAdc !== undefined ? String(mqAdc) : '--',
      unit: mqAdc !== null && mqAdc !== undefined ? 'ADC' : '',
      statusLabel: 'Pemanasan',
      badgeClass: 'chip-warn',
      dotClass: 'dot-warn',
      calibrationLabel: 'Heater sensor aktif',
    };
  }

  if (gasPpm !== null && gasPpm !== undefined && !Number.isNaN(Number(gasPpm))) {
    const val = Number(gasPpm);
    const high = val > 400;
    return {
      displayValue: val.toFixed(0),
      unit: 'ppm',
      statusLabel: high ? 'Waspada' : 'Normal',
      badgeClass: high ? 'chip-warn' : 'chip-good',
      dotClass: high ? 'dot-warn' : 'dot-good',
      calibrationLabel: 'Pembacaan aktif',
    };
  }

  if (mqIndeks !== null && mqIndeks !== undefined && !Number.isNaN(Number(mqIndeks))) {
    const val = Number(mqIndeks);
    const high = val >= 70;
    return {
      displayValue: String(mqIndeks),
      unit: 'indeks',
      statusLabel: high ? 'Waspada' : 'Normal',
      badgeClass: high ? 'chip-warn' : 'chip-good',
      dotClass: high ? 'dot-warn' : 'dot-good',
      calibrationLabel: 'Skala 0-100',
    };
  }

  if (mqAdc !== null && mqAdc !== undefined && !Number.isNaN(Number(mqAdc))) {
    return {
      displayValue: String(mqAdc),
      unit: 'ADC',
      statusLabel: 'Normal',
      badgeClass: 'chip-mod',
      dotClass: 'dot-mod',
      calibrationLabel: 'Sinyal 12-bit',
    };
  }

  return {
    displayValue: '--',
    unit: '',
    statusLabel: 'Tidak Tersedia',
    badgeClass: 'chip-neutral',
    dotClass: 'dot-neutral',
    calibrationLabel: 'Data MQ-135 kosong',
  };
}

export function getTemperatureEvaluation(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return {
      available: false,
      label: 'Tidak Tersedia',
      comfortNote: 'Data suhu belum diterima',
      badgeClass: 'chip-neutral',
      dotClass: 'dot-neutral',
    };
  }
  const t = Number(val);
  if (t >= 20.0 && t <= 27.1) {
    return {
      available: true,
      label: 'Nyaman (SNI)',
      comfortNote: 'Dalam rentang suhu nyaman SNI 03-6572-2001 (<= 27,1 °C)',
      badgeClass: 'chip-good',
      dotClass: 'dot-good',
    };
  }
  if (t > 27.1 && t <= 35.0) {
    return {
      available: true,
      label: 'Hangat',
      comfortNote: 'Di atas batas suhu nyaman dalam ruang SNI 03-6572-2001 (27,1 °C)',
      badgeClass: 'chip-mod',
      dotClass: 'dot-mod',
    };
  }
  return {
    available: true,
    label: 'Di Luar Nyaman',
    comfortNote: 'Di luar rentang kenyamanan termal ruangan standar',
    badgeClass: 'chip-warn',
    dotClass: 'dot-warn',
  };
}

export function getHumidityEvaluation(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return {
      available: false,
      label: 'Tidak Tersedia',
      comfortNote: 'Data kelembapan belum diterima',
      badgeClass: 'chip-neutral',
      dotClass: 'dot-neutral',
    };
  }
  const h = Number(val);
  if (h >= 40 && h <= 60) {
    return {
      available: true,
      label: 'Ideal (SNI)',
      comfortNote: 'Sesuai rentang RH ruangan SNI 03-6572-2001 (40-60 %RH)',
      badgeClass: 'chip-good',
      dotClass: 'dot-good',
    };
  }
  if (h < 40) {
    return {
      available: true,
      label: 'Kering (<40%)',
      comfortNote: 'Di bawah rentang kelembapan ruangan anjuran (bukan kategori polusi)',
      badgeClass: 'chip-warn',
      dotClass: 'dot-warn',
    };
  }
  return {
    available: true,
    label: 'Lembap (>60%)',
    comfortNote: 'Di atas rentang ruangan anjuran SNI (bukan kategori polusi)',
    badgeClass: 'chip-mod',
    dotClass: 'dot-mod',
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
