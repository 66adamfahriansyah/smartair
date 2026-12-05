import React, { useState } from 'react';
import { HelpCircle, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import { formatTimeShort } from '../utils/constants';

const STATUS_STYLE = {
  BAIK: { stroke: '#059669', pill: 'bg-[#EAF8F1] text-[#047857] border-[#D1FAE5]' },
  SEDANG: { stroke: '#0284C7', pill: 'bg-sky-50 text-[#0369A1] border-sky-200' },
  TIDAK_SEHAT: { stroke: '#F59E0B', pill: 'bg-amber-50 text-amber-800 border-amber-200' },
  SANGAT_TIDAK_SEHAT: { stroke: '#EF4444', pill: 'bg-rose-50 text-rose-700 border-rose-200' },
  BERBAHAYA: { stroke: '#991B1B', pill: 'bg-red-100 text-red-900 border-red-300' },
  PERLU_KALIBRASI: { stroke: '#F59E0B', pill: 'bg-amber-50 text-amber-800 border-amber-200' },
  BELUM_ADA_DATA: { stroke: '#CBD5E1', pill: 'bg-slate-100 text-[#6B7280] border-[#E5E7EB]' },
};

export default function PollutionGauge({ indexMeta, updatedAt, pulse = false }) {
  const [showMethod, setShowMethod] = useState(false);

  const statusKey = indexMeta?.status || 'BELUM_ADA_DATA';
  const style = STATUS_STYLE[statusKey] || STATUS_STYLE.BELUM_ADA_DATA;

  const isCalibrated = Boolean(indexMeta?.calibrated && indexMeta?.value !== null);
  const displayScore = isCalibrated ? Number(indexMeta.value) : null;
  const ringRatio = isCalibrated ? Math.min(100, Math.max(0, displayScore)) : 0;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringRatio / 100);

  return (
    <div
      className={`bg-white rounded-2xl p-5 border shadow-card flex flex-col justify-between h-full relative transition-colors duration-300 hover:border-[#D1FAE5] ${
        pulse ? 'animate-live-pulse border-[#059669]/45' : 'border-[#E5E7EB]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-sm font-bold text-[#1F2937]">Indeks Polusi</span>
          <p className="text-xs text-[#6B7280]">Ringkasan Terkalibrasi</p>
        </div>
        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#059669] hover:bg-[#EAF8F1] transition-colors"
          title="Lihat metode perhitungan indeks"
          aria-label="Lihat metode perhitungan indeks"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>

      <div className="my-4 flex flex-col items-center text-center gap-3">
        {/* Ring Gauge */}
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="#EAF8F1"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke={style.stroke}
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {displayScore !== null ? (
              <>
                <span className="text-3xl font-extrabold text-[#1F2937] leading-none font-mono">
                  {displayScore}
                </span>
                <span className="text-[11px] font-semibold text-[#6B7280] mt-1">/ 100</span>
              </>
            ) : (
              <span className="text-2xl font-extrabold text-slate-400 font-mono">--</span>
            )}
          </div>
        </div>

        <div className="space-y-1.5 max-w-[240px]">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${style.pill}`}
          >
            {isCalibrated ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{indexMeta?.label || 'Belum Ada Data'}</span>
          </span>

          <p className="text-xs text-[#6B7280] leading-snug">
            {statusKey === 'PERLU_KALIBRASI'
              ? 'Menunggu kalibrasi sensor terhadap alat referensi.'
              : statusKey === 'BELUM_ADA_DATA'
                ? 'Belum ada data pembacaan sensor.'
                : 'Dihitung dari estimasi PM2.5 terkalibrasi.'}
          </p>
        </div>
      </div>

      <div className="pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between text-[11px] text-[#6B7280]">
        <span className="truncate">
          {indexMeta?.parameters_used?.length
            ? 'Param: GP2Y1010AU0F'
            : 'Param: Belum tersedia'}
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <Clock className="w-3 h-3" />
          {updatedAt ? formatTimeShort(updatedAt) : '--:--'}
        </span>
      </div>

      {showMethod && (
        <div className="mt-3 p-3 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-[11px] text-[#1F2937] space-y-1.5">
          <p className="font-bold text-[#065F46]">Metode &amp; Interpretasi:</p>
          <p className="text-[#6B7280] leading-relaxed">
            {indexMeta?.note || 'Indeks dihitung dari parameter partikulat terkalibrasi memakai adaptasi breakpoint Permen LHK No. 14/2020.'}
          </p>
          {indexMeta?.internal_estimate_score !== null && indexMeta?.internal_estimate_score !== undefined && !isCalibrated && (
            <p className="text-[10px] font-mono text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200">
              Skor estimasi internal (belum valid): {indexMeta.internal_estimate_score} / 100
            </p>
          )}
        </div>
      )}
    </div>
  );
}
