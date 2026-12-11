import React, { useState } from 'react';
import { HelpCircle, Leaf } from 'lucide-react';
import { formatTimeShort } from '../utils/constants';

const RING_THEME = {
  BAIK: {
    stroke: '#15803D',
    chip: 'chip-good',
    label: 'Baik',
    reason: 'Indeks 0-33 (PM2.5 0-15,5 µg/m³): kualitas udara bersih dan aman untuk aktivitas normal.',
  },
  SEDANG: {
    stroke: '#0284C7',
    chip: 'chip-mod',
    label: 'Sedang',
    reason: 'Indeks 34-66 (PM2.5 15,6-55,4 µg/m³): kualitas udara cukup baik untuk aktivitas sehari-hari.',
  },
  TIDAK_SEHAT: {
    stroke: '#D97706',
    chip: 'chip-warn',
    label: 'Tidak Sehat',
    reason: 'Indeks 67-100 (PM2.5 >= 55,5 µg/m³): kelompok sensitif disarankan mengurangi aktivitas luar.',
  },
  SANGAT_TIDAK_SEHAT: {
    stroke: '#DC2626',
    chip: 'chip-crit',
    label: 'Sangat Tidak Sehat',
    reason: 'Indeks 67-100 (PM2.5 >= 150,5 µg/m³): tingkat partikulat tinggi, periksa ventilasi dan sumber asap.',
  },
  BERBAHAYA: {
    stroke: '#991B1B',
    chip: 'chip-crit',
    label: 'Berbahaya',
    reason: 'Indeks 100 (PM2.5 >= 250,5 µg/m³): konsentrasi partikulat sangat tinggi, hindari paparan langsung.',
  },
  BELUM_ADA_DATA: {
    stroke: '#DDE8E2',
    chip: 'chip-neutral',
    label: 'Belum Ada Data',
    reason: 'Menunggu pembacaan PM2.5 dari perangkat ESP32.',
  },
};

const INDEX_SEGMENTS = [
  { key: 'BAIK', label: 'Baik', range: '0 - 33', color: '#15803D' },
  { key: 'SEDANG', label: 'Sedang', range: '34 - 66', color: '#0284C7' },
  { key: 'TIDAK_SEHAT', label: 'Tidak Sehat', range: '67 - 100', color: '#D97706' },
];

function computeScoreFromPm25(pm25Val) {
  if (pm25Val === null || pm25Val === undefined || Number.isNaN(Number(pm25Val))) return null;
  const v = Math.max(0, Number(pm25Val));
  if (v <= 15.5) return Math.round((v / 15.5) * 33);
  if (v <= 55.4) return Math.round(33 + ((v - 15.5) / (55.4 - 15.5)) * 33);
  return Math.min(100, Math.round(66 + ((v - 55.4) / (150 - 55.4)) * 34));
}

export default function PollutionGauge({
  indexMeta,
  pm25Val = null,
  pm25Eval = null,
  mqIndeks = null,
  mqWarmup = false,
  updatedAt,
  pulse = false,
}) {
  const [showMethod, setShowMethod] = useState(false);

  const pm25Score = computeScoreFromPm25(pm25Val);
  const gasScore =
    !mqWarmup && mqIndeks !== null && mqIndeks !== undefined && !Number.isNaN(Number(mqIndeks))
      ? Math.max(0, Math.min(100, Math.round(Number(mqIndeks))))
      : null;

  const dominantIsGas = gasScore !== null && gasScore > (pm25Score ?? -1);
  const dominantSource = indexMeta?.dominant_parameter || (dominantIsGas ? 'Gas MQ-135' : 'PM2.5');

  const computedDominantScore =
    pm25Score !== null || gasScore !== null
      ? Math.max(pm25Score ?? 0, gasScore ?? 0)
      : null;

  const rawScore =
    indexMeta?.value !== null && indexMeta?.value !== undefined
      ? Math.max(Number(indexMeta.value), computedDominantScore ?? 0)
      : indexMeta?.internal_estimate_score !== null && indexMeta?.internal_estimate_score !== undefined
      ? Math.max(Number(indexMeta.internal_estimate_score), computedDominantScore ?? 0)
      : computedDominantScore;

  const hasScore = rawScore !== null && !Number.isNaN(rawScore);
  const pm25Code = pm25Eval?.code;
  const statusCode = !hasScore
    ? 'BELUM_ADA_DATA'
    : pm25Code === 'BERBAHAYA' || pm25Code === 'SANGAT_TIDAK_SEHAT'
    ? pm25Code
    : rawScore >= 67
    ? 'TIDAK_SEHAT'
    : rawScore >= 34
    ? 'SEDANG'
    : 'BAIK';
  const style = RING_THEME[statusCode] || RING_THEME.BELUM_ADA_DATA;

  const ringRatio = hasScore ? Math.min(100, Math.max(6, rawScore)) : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringRatio / 100);
  const markerPercent = hasScore ? Math.min(98, Math.max(2, rawScore)) : null;

  return (
    <div
      className={`bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card flex flex-col justify-between h-full transition-colors ${
        pulse ? 'animate-live-pulse' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#14281D]">Indeks Kualitas Udara</h2>
          <p className="text-xs text-[#3D5347]">Skala Indeks 0 - 100</p>
        </div>

        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          aria-expanded={showMethod}
          aria-label="Lihat keterangan rentang indeks 0 sampai 100"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-[#7E9A8B] bg-white hover:bg-[#F2FAF5] text-[#15803D] transition-colors"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Ring Gauge */}
      <div className="my-3 flex flex-col items-center justify-center text-center gap-2.5">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#E6F5EC"
              strokeWidth="9"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke={style.stroke}
              strokeWidth="9"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-tabular text-3xl font-extrabold text-[#14281D] leading-none">
              {hasScore ? rawScore : '--'}
            </span>
            <span className="text-[11px] font-tabular font-semibold text-[#3D5347] mt-1">
              / 100
            </span>
            <Leaf className="w-3.5 h-3.5 text-[#15803D] mt-1" aria-hidden="true" />
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold !border-0 ${style.chip}`}
        >
          <span>{style.label}</span>
        </span>
      </div>

      {/* 3-Segment 0-100 Index Scale Bar */}
      <div className="space-y-1.5 pt-2">
        <div className="relative pt-1.5 pb-0.5">
          <div className="grid grid-cols-3 gap-1 h-2">
            {INDEX_SEGMENTS.map((seg) => (
              <div
                key={seg.key}
                className="rounded-sm"
                style={{ backgroundColor: seg.color }}
                title={`${seg.label}: Indeks ${seg.range}`}
              />
            ))}
          </div>

          {markerPercent !== null && (
            <div
              className="absolute top-0 bottom-0 w-[3px] bg-[#14281D] rounded-sm transition-[left] duration-300"
              style={{ left: `calc(${markerPercent}% - 1.5px)` }}
              aria-hidden="true"
            />
          )}
        </div>

        <div className="grid grid-cols-3 gap-1 text-[10px] font-tabular text-[#3D5347] text-center">
          {INDEX_SEGMENTS.map((seg) => (
            <div key={seg.key} className="truncate">
              <span className="block font-bold text-[#14281D] truncate">{seg.label}</span>
              <span className="block truncate">{seg.range}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Reason / Interpretation Summary */}
      <div className="mt-3 pt-2.5 border-t border-[#DDE8E2] space-y-1.5">
        <p className="text-[11px] text-[#3D5347] leading-relaxed">{style.reason}</p>
        <div className="flex items-center justify-between text-[11px] text-[#3D5347]">
          <span>
            Dominan:{' '}
            <strong className="text-[#14281D]">{hasScore ? dominantSource : '--'}</strong>
          </span>
          <span className="font-tabular font-semibold text-[#14281D]">
            {updatedAt ? `${formatTimeShort(updatedAt)} WIB` : '--:--'}
          </span>
        </div>
      </div>

      {showMethod && (
        <div className="mt-2.5 p-3 rounded-xl bg-[#F2FAF5] border border-[#DDE8E2] text-[11px] text-[#3D5347] leading-relaxed">
          <strong className="text-[#14281D] block mb-0.5">Metode Polutan Dominan (0-100):</strong>
          Mengambil sub-indeks tertinggi antara PM2.5 dan Gas MQ-135 (0-33 Baik, 34-66 Sedang,
          67-100 Tidak Sehat). Suhu &amp; kelembapan tidak dicampurkan ke indeks polusi.
        </div>
      )}
    </div>
  );
}
