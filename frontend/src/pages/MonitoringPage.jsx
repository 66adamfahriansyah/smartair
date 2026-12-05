import React, { useMemo, useState } from 'react';
import {
  BarChart2,
  Wind,
  CloudFog,
  Thermometer,
  Droplets,
  RefreshCw,
  Cpu,
  Clock,
  Database,
  ShieldCheck,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import PollutionGauge from '../components/PollutionGauge';
import DeviceMap from '../components/DeviceMap';
import { EmptyState, ErrorState } from '../components/StatusStates';
import { useInViewOnce, useValueChangePulse } from '../hooks/useMotion';
import {
  formatDateTimeId,
  formatTimeShort,
  getGasEvaluation,
  getHumidityEvaluation,
  getPm25Evaluation,
  getTemperatureEvaluation,
} from '../utils/constants';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const RANGE_OPTIONS = [
  { value: '1h', label: '1 Jam' },
  { value: '6h', label: '6 Jam' },
  { value: '24h', label: '24 Jam' },
  { value: '7d', label: '7 Hari' },
];

export default function MonitoringPage({
  latestData,
  indexMeta,
  historyPoints = [],
  devices = [],
  activeDevice,
  selectedDeviceId,
  onChangeDeviceId,
  selectedRange,
  onChangeRange,
  deviceStatus,
  healthStatus,
  loading,
  error,
  errorCode = '',
  onRefresh,
}) {
  const [showMqSeries, setShowMqSeries] = useState(false);
  const [chartContainerRef, chartEntered] = useInViewOnce({ threshold: 0.1 });

  const hasLatest = Boolean(latestData);
  const pm25Val = hasLatest && latestData.pm25 !== null && latestData.pm25 !== undefined ? Number(latestData.pm25) : null;
  const suhuVal = hasLatest && latestData.suhu !== null && latestData.suhu !== undefined ? Number(latestData.suhu) : null;
  const humVal = hasLatest && latestData.kelembapan !== null && latestData.kelembapan !== undefined ? Number(latestData.kelembapan) : null;

  const pm25Eval = getPm25Evaluation(pm25Val, activeDevice?.calibration_status || 'uncalibrated');
  const gasEval = getGasEvaluation(latestData);
  const tempEval = getTemperatureEvaluation(suhuVal);
  const humEval = getHumidityEvaluation(humVal);

  const indexPulse = useValueChangePulse(indexMeta?.value);
  const pm25Pulse = useValueChangePulse(pm25Val);
  const gasPulse = useValueChangePulse(gasEval.displayValue !== '--' ? gasEval.displayValue : null);
  const suhuPulse = useValueChangePulse(suhuVal);
  const humPulse = useValueChangePulse(humVal);

  const readingTimestamp = latestData?.measured_at || activeDevice?.last_seen_at || null;

  const chartData = useMemo(() => {
    const labels = historyPoints.map((p) => {
      const iso = p.measured_at || p.waktu;
      if (!iso) return '';
      if (selectedRange === '7d') {
        const dt = new Date(iso);
        return Number.isNaN(dt.getTime())
          ? ''
          : dt.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      }
      return formatTimeShort(iso);
    });

    const datasets = [
      {
        label: 'Estimasi PM2.5 (µg/m³)',
        data: historyPoints.map((p) => p.pm25),
        borderColor: '#059669',
        backgroundColor: 'rgba(5, 150, 105, 0.08)',
        borderWidth: 2.5,
        pointRadius: 2.5,
        tension: 0.3,
      },
      {
        label: 'Suhu (°C)',
        data: historyPoints.map((p) => p.suhu),
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.3,
      },
      {
        label: 'Kelembapan (%)',
        data: historyPoints.map((p) => p.kelembapan),
        borderColor: '#0284C7',
        backgroundColor: 'rgba(2, 132, 199, 0.08)',
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.3,
      },
    ];

    if (showMqSeries) {
      datasets.push({
        label: 'MQ-135 (Indeks)',
        data: historyPoints.map((p) => p.mq_indeks),
        borderColor: '#374151',
        backgroundColor: 'rgba(55, 65, 81, 0.08)',
        borderWidth: 2,
        borderDash: [4, 4],
        pointRadius: 2,
        tension: 0.3,
      });
    }

    return { labels, datasets };
  }, [historyPoints, selectedRange, showMqSeries]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 600,
        easing: 'easeOutQuart',
      },
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 11 }, color: '#6B7280', maxTicksLimit: 8 },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(229, 231, 235, 0.85)' },
          ticks: { font: { size: 11 }, color: '#6B7280' },
        },
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            font: { size: 11, weight: '600' },
            color: '#1F2937',
          },
        },
        tooltip: {
          backgroundColor: '#1F2937',
          padding: 10,
        },
      },
    }),
    []
  );

  // Ringkasan kondisi udara aktual (tanpa mengarang kategori bila belum valid)
  const summaryCard = useMemo(() => {
    if (!hasLatest) {
      return {
        tone: 'bg-white border-[#E5E7EB] text-[#1F2937]',
        badge: 'Belum Ada Data',
        title: 'Menunggu Pembacaan Sensor',
        description:
          'Belum ada data pengukuran terbaru yang diterima backend. Pastikan ESP32 atau bridge pengiriman data aktif.',
      };
    }

    if (!indexMeta?.calibrated) {
      return {
        tone: 'bg-amber-50/75 border-amber-200 text-[#1F2937]',
        badge: 'Estimasi Prototipe',
        title: 'Pembacaan Aktif (Memerlukan Kalibrasi Referensi)',
        description: `Estimasi partikulat Sharp GP2Y1010AU0F tercatat ${pm25Val?.toFixed(1) ?? '--'} µg/m³. Kategori mutu udara resmi menunggu kalibrasi terhadap instrumen referensi.`,
      };
    }

    if (indexMeta.status === 'BAIK') {
      return {
        tone: 'bg-[#EAF8F1] border-[#D1FAE5] text-[#065F46]',
        badge: 'Baik',
        title: 'Kualitas Udara Dalam Kategori Baik',
        description: 'Estimasi partikulat terkalibrasi berada pada rentang rendah sesuai acuan breakpoint PM2.5.',
      };
    }
    if (indexMeta.status === 'SEDANG') {
      return {
        tone: 'bg-sky-50/80 border-sky-200 text-[#1F2937]',
        badge: 'Sedang',
        title: 'Kualitas Udara Dalam Kategori Sedang',
        description: 'Terjadi peningkatan moderat partikulat; lanjutkan pemantauan berkala.',
      };
    }
    return {
      tone: 'bg-rose-50/85 border-rose-200 text-rose-950',
      badge: indexMeta.label,
      title: `Perhatian: Kualitas Udara ${indexMeta.label}`,
      description: 'Konsentrasi partikulat meningkat di atas batas sedang. Periksa ventilasi dan sumber polutan sekitar.',
    };
  }, [hasLatest, indexMeta, pm25Val]);

  return (
    <div className="space-y-6 pb-16 lg:pb-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
            <BarChart2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] tracking-tight">
              Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              Pantauan kualitas udara secara real-time
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {devices.length > 1 && (
            <select
              value={selectedDeviceId}
              onChange={(e) => onChangeDeviceId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
              aria-label="Pilih perangkat"
            >
              <option value="all">Semua Perangkat</option>
              {devices.map((d) => (
                <option key={d.device_id} value={d.device_id}>
                  {d.name} ({d.device_id})
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs text-[#6B7280]">
            <span
              className={`w-2 h-2 rounded-full ${deviceStatus?.online
                ? 'bg-[#059669]'
                : deviceStatus?.status === 'offline'
                  ? 'bg-[#EF4444]'
                  : 'bg-slate-400'
                }`}
            />
            <span>Data Terakhir: {formatDateTimeId(readingTimestamp)}</span>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#EAF8F1] border border-[#D1FAE5] text-xs font-bold text-[#047857] transition-all duration-200 active:scale-[0.98] disabled:opacity-60"
            title="Muat ulang data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
        </div>
      </div>

      {error && (
        errorCode === 'DB_NOT_CONFIGURED' || healthStatus?.database?.configured === false ? (
          <div className="bg-amber-50/90 rounded-2xl p-5 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-[#1F2937]">Database TiDB Cloud Belum Dikonfigurasi</h3>
                <p className="text-xs text-[#4B5563] mt-0.5">
                  {error} Lengkapi variabel koneksi database pada file <code className="font-mono font-semibold">.env</code> (lihat <code className="font-mono font-semibold">.env.example</code>) lalu mulai ulang server backend.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-amber-100/60 text-[#1F2937] border border-amber-200 shrink-0 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Coba Lagi
            </button>
          </div>
        ) : (
          <ErrorState
            title="Koneksi ke backend mengalami kendala"
            message={error}
            onRetry={onRefresh}
          />
        )
      )}

      {/* 5 Main Indicators Grid (Green Mockup Composition: Featured Gauge Left + 2x2 Cards Right) */}
      <section aria-label="Lima Indikator Utama" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 1. Indeks Polusi */}
        <div className="lg:col-span-4">
          <PollutionGauge indexMeta={indexMeta} updatedAt={readingTimestamp} pulse={indexPulse} />
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* 2. Estimasi Partikulat / PM2.5 (Sharp GP2Y1010AU0F) */}
          <div
            className={`bg-white rounded-2xl p-5 border shadow-card flex flex-col justify-between h-full transition-colors duration-300 hover:border-[#D1FAE5] ${pm25Pulse ? 'animate-live-pulse border-[#059669]/45' : 'border-[#E5E7EB]'
              }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#1F2937]">Estimasi PM2.5</span>
                <p className="text-[11px] text-[#6B7280]">Sharp GP2Y1010AU0F</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
                <Wind className="w-5 h-5" />
              </div>
            </div>

            <div className="my-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] font-mono transition-opacity duration-200">
                  {pm25Val !== null ? pm25Val.toFixed(1) : '--'}
                </span>
                <span className="text-xs font-semibold text-[#6B7280]">µg/m³</span>
              </div>
              <div className="mt-2.5">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors duration-200 ${pm25Eval.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${pm25Eval.dotClass}`} />
                  {pm25Eval.label}
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between text-[11px] text-[#6B7280]">
              <span>{pm25Eval.calibrated ? 'Terkalibrasi' : 'Estimasi optik debu'}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatTimeShort(readingTimestamp)}
              </span>
            </div>
          </div>

          {/* 3. Gas MQ-135 */}
          <div
            className={`bg-white rounded-2xl p-5 border shadow-card flex flex-col justify-between h-full transition-colors duration-300 hover:border-[#D1FAE5] ${gasPulse ? 'animate-live-pulse border-[#059669]/45' : 'border-[#E5E7EB]'
              }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#1F2937]">Gas (MQ-135)</span>
                <p className="text-[11px] text-[#6B7280]">Sensor SnO2</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-[#047857] flex items-center justify-center shrink-0">
                <CloudFog className="w-5 h-5" />
              </div>
            </div>

            <div className="my-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] font-mono transition-opacity duration-200">
                  {gasEval.displayValue}
                </span>
                {gasEval.unit && (
                  <span className="text-xs font-semibold text-[#6B7280]">{gasEval.unit}</span>
                )}
              </div>
              <div className="mt-2.5">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors duration-200 ${gasEval.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${gasEval.dotClass}`} />
                  {gasEval.statusLabel}
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between text-[11px] text-[#6B7280]">
              <span className="truncate">{gasEval.calibrationLabel}</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <Clock className="w-3 h-3" />
                {formatTimeShort(readingTimestamp)}
              </span>
            </div>
          </div>

          {/* 4. Suhu (DHT22) */}
          <div
            className={`bg-white rounded-2xl p-5 border shadow-card flex flex-col justify-between h-full transition-colors duration-300 hover:border-[#D1FAE5] ${suhuPulse ? 'animate-live-pulse border-[#059669]/45' : 'border-[#E5E7EB]'
              }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#1F2937]">Suhu</span>
                <p className="text-[11px] text-[#6B7280]">DHT22</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                <Thermometer className="w-5 h-5" />
              </div>
            </div>

            <div className="my-3">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] font-mono transition-opacity duration-200">
                  {suhuVal !== null ? suhuVal.toFixed(1) : '--'}
                </span>
                <span className="text-xs font-semibold text-[#6B7280]">°C</span>
              </div>
              <div className="mt-2.5">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors duration-200 ${tempEval.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${tempEval.dotClass}`} />
                  {tempEval.label}
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between text-[11px] text-[#6B7280]">
              <span className="truncate" title={tempEval.comfortNote}>Termal ruang (SNI)</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <Clock className="w-3 h-3" />
                {formatTimeShort(readingTimestamp)}
              </span>
            </div>
          </div>

          {/* 5. Kelembapan (DHT22) */}
          <div
            className={`bg-white rounded-2xl p-5 border shadow-card flex flex-col justify-between h-full transition-colors duration-300 hover:border-[#D1FAE5] ${humPulse ? 'animate-live-pulse border-[#059669]/45' : 'border-[#E5E7EB]'
              }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#1F2937]">Kelembapan</span>
                <p className="text-[11px] text-[#6B7280]">DHT22</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200/80 text-sky-600 flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5" />
              </div>
            </div>

            <div className="my-3">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] font-mono transition-opacity duration-200">
                  {humVal !== null ? humVal.toFixed(1) : '--'}
                </span>
                <span className="text-xs font-semibold text-[#6B7280]">%</span>
              </div>
              <div className="mt-2.5">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors duration-200 ${humEval.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${humEval.dotClass}`} />
                  {humEval.label}
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-[#E5E7EB]/80 flex items-center justify-between text-[11px] text-[#6B7280]">
              <span className="truncate">Kelembapan relatif</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <Clock className="w-3 h-3" />
                {formatTimeShort(readingTimestamp)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Grafik Kualitas Udara + Peta Lokasi Perangkat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          ref={chartContainerRef}
          className="lg:col-span-7 bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card flex flex-col justify-between h-full"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-bold text-[#1F2937] text-base">Grafik Kualitas Udara</h2>
              <p className="text-xs text-[#6B7280]">
                Riwayat pembacaan sensor dari database untuk rentang terpilih
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4B5563] cursor-pointer mr-1">
                <input
                  type="checkbox"
                  checked={showMqSeries}
                  onChange={(e) => setShowMqSeries(e.target.checked)}
                  className="rounded border-[#D1FAE5] text-[#059669] accent-[#059669]"
                />
                <span>MQ-135</span>
              </label>

              <select
                value={selectedRange}
                onChange={(e) => onChangeRange(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-bold text-[#1F2937] focus:outline-none focus:border-[#059669]"
                aria-label="Rentang waktu grafik"
              >
                {RANGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {historyPoints.length > 0 ? (
            <div className="h-64 sm:h-72 w-full">
              {chartEntered && (
                <Line key={`chart-${selectedRange}`} data={chartData} options={chartOptions} />
              )}
            </div>
          ) : (
            <div className="h-64 sm:h-72 flex items-center justify-center">
              <EmptyState
                title="Belum ada data grafik pada rentang ini"
                description="Grafik akan otomatis terisi setelah perangkat mengirimkan data ke endpoint /api/readings."
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <DeviceMap
            devices={devices}
            selectedDeviceId={selectedDeviceId !== 'all' ? selectedDeviceId : activeDevice?.device_id}
          />
        </div>
      </div>

      {/* Row 3: Informasi Pendukung — Status Perangkat & Koneksi + Ringkasan Kondisi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card flex flex-col justify-between h-full">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-[#1F2937] text-sm sm:text-base flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#059669]" />
              Status Perangkat &amp; Koneksi
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${deviceStatus?.online
                ? 'bg-[#EAF8F1] text-[#047857] border-[#D1FAE5]'
                : deviceStatus?.status === 'offline'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-slate-100 text-[#6B7280] border-[#E5E7EB]'
                }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${deviceStatus?.online
                  ? 'bg-[#059669]'
                  : deviceStatus?.status === 'offline'
                    ? 'bg-[#EF4444]'
                    : 'bg-slate-400'
                  }`}
              />
              {deviceStatus?.label || 'Belum Ada Data'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5]/80">
              <p className="text-[11px] text-[#6B7280] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#059669]" />
                Data Terakhir Diterima
              </p>
              <p className="font-bold text-[#1F2937] mt-1">
                {formatDateTimeId(activeDevice?.last_seen_at || readingTimestamp)}
              </p>
              {deviceStatus?.status === 'offline' && (
                <p className="text-[10px] font-semibold text-amber-700 mt-0.5">
                  Data tidak terkini (melewati batas waktu perangkat)
                </p>
              )}
              {activeDevice?.last_rssi !== null && activeDevice?.last_rssi !== undefined && (
                <p className="text-[10px] text-[#6B7280] mt-0.5 font-mono">
                  Wi-Fi RSSI: {activeDevice.last_rssi} dBm
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5]/80 sm:col-span-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-[#059669] shrink-0" />
                <div>
                  <p className="font-bold text-[#1F2937]">Penyimpanan TiDB Cloud</p>
                  <p className="text-[11px] text-[#6B7280]">
                    {healthStatus?.database?.connected
                      ? `Terhubung (${healthStatus.database.latency_ms ?? '-'} ms)`
                      : healthStatus?.database?.message || 'Memeriksa status database...'}
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${healthStatus?.database?.connected
                  ? 'bg-[#EAF8F1] text-[#047857] border-[#D1FAE5]'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
              >
                {healthStatus?.database?.connected ? 'Aktif' : 'Belum Terhubung'}
              </span>
            </div>
          </div>
        </div>

        <div className={`lg:col-span-6 rounded-2xl p-5 border shadow-card flex flex-col justify-between h-full ${summaryCard.tone}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/95 border border-[#E5E7EB] text-[#1F2937]">
                {indexMeta?.calibrated ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" />
                )}
                {summaryCard.badge}
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1F2937]">
                {summaryCard.title}
              </h3>
              <p className="text-xs text-[#4B5563] leading-relaxed">{summaryCard.description}</p>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E5E7EB]/80 flex items-center gap-2 text-[11px] text-[#6B7280]">
            <Info className="w-4 h-4 text-[#059669] shrink-0" />
            <span>
              Kenyamanan suhu &amp; kelembapan (DHT22) dievaluasi terpisah berdasarkan SNI 03-6572-2001 dan tidak dicampur ke kategori polusi.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
