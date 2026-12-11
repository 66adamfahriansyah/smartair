import React, { useMemo, useState } from 'react';
import {
  RefreshCw,
  Database,
  Wind,
  CloudFog,
  Thermometer,
  Droplets,
  CheckCircle2,
  WifiOff,
  Radio,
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
import { useValueChangePulse } from '../hooks/useMotion';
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

const CHART_TABS = [
  { id: 'all', label: 'Semua Parameter' },
  { id: 'pm25', label: 'PM2.5 (µg/m³)' },
  { id: 'thermal', label: 'Suhu & Kelembapan' },
  { id: 'gas', label: 'Gas MQ-135' },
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
  const [chartTab, setChartTab] = useState('all');

  const hasLatest = Boolean(latestData);
  const pm25Val =
    hasLatest && latestData.pm25 !== null && latestData.pm25 !== undefined
      ? Number(latestData.pm25)
      : null;
  const suhuVal =
    hasLatest && latestData.suhu !== null && latestData.suhu !== undefined
      ? Number(latestData.suhu)
      : null;
  const humVal =
    hasLatest && latestData.kelembapan !== null && latestData.kelembapan !== undefined
      ? Number(latestData.kelembapan)
      : null;

  const pm25Eval = getPm25Evaluation(pm25Val);
  const gasEval = getGasEvaluation(latestData);
  const tempEval = getTemperatureEvaluation(suhuVal);
  const humEval = getHumidityEvaluation(humVal);

  const indexPulse = useValueChangePulse(indexMeta?.value ?? pm25Val);
  const pm25Pulse = useValueChangePulse(pm25Val);
  const gasPulse = useValueChangePulse(gasEval.displayValue !== '--' ? gasEval.displayValue : null);
  const suhuPulse = useValueChangePulse(suhuVal);
  const humPulse = useValueChangePulse(humVal);

  const readingTimestamp = latestData?.measured_at || activeDevice?.last_seen_at || null;
  const isOnline = Boolean(deviceStatus?.online);
  const statusLabel = isOnline
    ? 'Online'
    : deviceStatus?.status === 'offline'
    ? 'Offline'
    : 'Menunggu Data';
  const statusChipClass = isOnline
    ? 'chip-good'
    : deviceStatus?.status === 'offline'
    ? 'chip-crit'
    : 'chip-neutral';
  const statusDotClass = isOnline
    ? 'dot-good'
    : deviceStatus?.status === 'offline'
    ? 'dot-crit'
    : 'dot-neutral';

  const chartData = useMemo(() => {
    const labels = historyPoints.map((p) => {
      const iso = p.measured_at || p.waktu;
      if (!iso) return '';
      if (selectedRange === '7d') {
        const dt = new Date(iso);
        return Number.isNaN(dt.getTime())
          ? ''
          : dt.toLocaleDateString('id-ID', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });
      }
      return formatTimeShort(iso);
    });

    const dense = historyPoints.length > 24;
    const basePointRadius = dense ? 0 : 2.5;
    const makeAreaFill = (rgb, alpha = 0.18) => (context) => {
      const { ctx: canvasCtx, chartArea } = context.chart;
      if (!chartArea) return `rgba(${rgb}, ${alpha * 0.5})`;
      const grad = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      return grad;
    };

    if (chartTab === 'all') {
      return {
        labels,
        datasets: [
          {
            label: 'PM2.5 (µg/m³)',
            data: historyPoints.map((p) => p.pm25),
            borderColor: '#15803D',
            backgroundColor: makeAreaFill('21, 128, 61', 0.16),
            borderWidth: 2.4,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
            fill: true,
          },
          {
            label: 'Suhu (°C)',
            data: historyPoints.map((p) => p.suhu),
            borderColor: '#D97706',
            backgroundColor: 'rgba(217, 119, 6, 0.08)',
            borderWidth: 2,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
          },
          {
            label: 'Kelembapan (%)',
            data: historyPoints.map((p) => p.kelembapan),
            borderColor: '#0284C7',
            backgroundColor: 'rgba(2, 132, 199, 0.08)',
            borderWidth: 2,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
          },
          {
            label: 'Gas MQ-135 (Indeks)',
            data: historyPoints.map((p) => p.mq_indeks),
            borderColor: '#0B6E4F',
            backgroundColor: 'rgba(11, 110, 79, 0.08)',
            borderWidth: 2,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
            spanGaps: true,
          },
        ],
      };
    }

    if (chartTab === 'pm25') {
      return {
        labels,
        datasets: [
          {
            label: 'PM2.5 (µg/m³)',
            data: historyPoints.map((p) => p.pm25),
            borderColor: '#15803D',
            backgroundColor: makeAreaFill('21, 128, 61', 0.2),
            borderWidth: 2.4,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
            fill: true,
          },
        ],
      };
    }

    if (chartTab === 'thermal') {
      return {
        labels,
        datasets: [
          {
            label: 'Suhu (°C)',
            data: historyPoints.map((p) => p.suhu),
            borderColor: '#D97706',
            backgroundColor: 'transparent',
            borderWidth: 2.2,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
            yAxisID: 'yTemp',
          },
          {
            label: 'Kelembapan (%RH)',
            data: historyPoints.map((p) => p.kelembapan),
            borderColor: '#0284C7',
            backgroundColor: 'transparent',
            borderWidth: 2.2,
            pointRadius: basePointRadius,
            pointHoverRadius: 5,
            pointHoverBackgroundColor: '#FFFFFF',
            pointHoverBorderWidth: 2.5,
            tension: 0.32,
            yAxisID: 'yHum',
          },
        ],
      };
    }

    return {
      labels,
      datasets: [
        {
          label: 'Gas MQ-135 (Indeks 0-100)',
          data: historyPoints.map((p) => p.mq_indeks),
          borderColor: '#0B6E4F',
          backgroundColor: makeAreaFill('11, 110, 79', 0.18),
          borderWidth: 2.2,
          pointRadius: basePointRadius,
          pointHoverRadius: 5,
          pointHoverBackgroundColor: '#FFFFFF',
          pointHoverBorderWidth: 2.5,
          tension: 0.32,
          fill: true,
        },
      ],
    };
  }, [historyPoints, selectedRange, chartTab]);

  const chartStats = useMemo(() => {
    const key = chartTab === 'gas' ? 'mq_indeks' : chartTab === 'thermal' ? 'suhu' : 'pm25';
    const vals = historyPoints
      .map((p) => Number(p[key]))
      .filter((v) => Number.isFinite(v));
    if (vals.length === 0) return null;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((sum, v) => sum + v, 0) / vals.length;
    const unit = chartTab === 'gas' ? 'Indeks' : chartTab === 'thermal' ? '°C' : 'µg/m³';
    const label = chartTab === 'gas' ? 'Gas MQ-135' : chartTab === 'thermal' ? 'Suhu' : 'PM2.5';
    return {
      label,
      unit,
      min: min.toFixed(1),
      avg: avg.toFixed(1),
      max: max.toFixed(1),
    };
  }, [historyPoints, chartTab]);

  const chartOptions = useMemo(() => {
    const tickColor = '#3D5347';
    const gridColor = 'rgba(221, 232, 226, 0.75)';

    const baseScales =
      chartTab === 'thermal'
        ? {
            x: {
              border: { display: false },
              grid: { display: false },
              ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor, maxTicksLimit: 8 },
            },
            yTemp: {
              type: 'linear',
              position: 'left',
              border: { display: false },
              title: { display: true, text: 'Suhu (°C)', color: tickColor, font: { size: 11, weight: '600' } },
              grid: { color: gridColor, tickLength: 0 },
              ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor },
            },
            yHum: {
              type: 'linear',
              position: 'right',
              min: 0,
              max: 100,
              border: { display: false },
              title: { display: true, text: 'Kelembapan (%RH)', color: tickColor, font: { size: 11, weight: '600' } },
              grid: { drawOnChartArea: false },
              ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor },
            },
          }
        : {
            x: {
              border: { display: false },
              grid: { display: false },
              ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor, maxTicksLimit: 8 },
            },
            y: {
              beginAtZero: true,
              border: { display: false },
              title: {
                display: chartTab !== 'all',
                text: chartTab === 'pm25' ? 'µg/m³' : 'Indeks (0-100)',
                color: tickColor,
                font: { size: 11, weight: '600' },
              },
              grid: { color: gridColor, tickLength: 0 },
              ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor },
            },
          };

    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400, easing: 'easeOutQuart' },
      interaction: { mode: 'index', intersect: false },
      scales: baseScales,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 8,
            boxHeight: 8,
            padding: 14,
            font: { size: 11, weight: '600' },
            color: '#14281D',
          },
        },
        tooltip: {
          backgroundColor: '#14281D',
          titleColor: '#FFFFFF',
          bodyColor: '#FFFFFF',
          cornerRadius: 10,
          padding: 12,
          boxPadding: 5,
          usePointStyle: true,
          titleFont: { size: 11, weight: '700' },
          bodyFont: { family: 'IBM Plex Mono', size: 11 },
        },
      },
    };
  }, [chartTab]);

  return (
    <div className="space-y-5">
      {/* Top Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#14281D] tracking-tight">
            Monitoring Kualitas Udara
          </h1>
          <p className="text-xs sm:text-sm text-[#3D5347] mt-0.5">
            Pembacaan langsung sensor SmartAir Node secara berkala
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold ${statusChipClass}`}
            title={
              activeDevice?.name
                ? `${activeDevice.name}: ${statusLabel}`
                : `Status perangkat: ${statusLabel}`
            }
            aria-label={`Status perangkat: ${statusLabel}`}
          >
            <span className={`status-dot ${statusDotClass}`} aria-hidden="true" />
            <span>{statusLabel === 'Menunggu Data' ? 'Menunggu Data' : `Perangkat ${statusLabel}`}</span>
          </div>

          {devices.length > 1 && (
            <div>
              <label htmlFor="monitor-device-select" className="sr-only">
                Pilih perangkat
              </label>
              <select
                id="monitor-device-select"
                value={selectedDeviceId}
                onChange={(e) => onChangeDeviceId(e.target.value)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#7E9A8B] text-xs font-semibold text-[#14281D]"
              >
                <option value="all">Semua Perangkat</option>
                {devices.map((d) => (
                  <option key={d.device_id} value={d.device_id}>
                    {d.name} ({d.device_id})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? 'Memuat...' : 'Segarkan'}</span>
          </button>
        </div>
      </header>

      {/* Error Banner */}
      {error &&
        (errorCode === 'DB_NOT_CONFIGURED' || healthStatus?.database?.configured === false ? (
          <div
            role="alert"
            className="bg-white rounded-2xl p-5 border border-[#F59E0B] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-[#14281D]">Database TiDB Cloud Belum Dikonfigurasi</h2>
                <p className="text-xs text-[#3D5347] mt-1 leading-relaxed">
                  {error} Lengkapi variabel koneksi pada file <code className="font-tabular font-semibold">.env</code>{' '}
                  lalu mulai ulang server backend.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-[#F2FAF5] text-[#14281D] border border-[#7E9A8B] hover:bg-[#E6F5EC] shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : (
          <ErrorState
            title="Koneksi ke backend mengalami kendala"
            message={error}
            onRetry={onRefresh}
          />
        ))}

      {/* Main Mockup Grid: Left 9 Cols (Gauge + 2x2 Sensors + Chart) | Right 3 Cols (Status & Koneksi) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-9 space-y-5">
          {/* Top Row: Ring Gauge + 2x2 Sensor Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5">
              <PollutionGauge
                indexMeta={indexMeta}
                pm25Val={pm25Val}
                pm25Eval={pm25Eval}
                updatedAt={readingTimestamp}
                pulse={indexPulse}
              />
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. PM2.5 */}
              <div
                className={`bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card flex flex-col justify-between transition-colors ${
                  pm25Pulse ? 'animate-live-pulse' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#3D5347]">PM2.5</span>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="font-tabular text-2xl sm:text-3xl font-extrabold text-[#14281D] leading-none">
                        {pm25Val !== null ? pm25Val.toFixed(1) : '--'}
                      </span>
                      <span className="font-tabular text-xs font-semibold text-[#3D5347]">µg/m³</span>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#E6F5EC] border border-[#DDE8E2] text-[#15803D] flex items-center justify-center shrink-0">
                    <Wind className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${pm25Eval.badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${pm25Eval.dotClass}`} aria-hidden="true" />
                    <span>{pm25Eval.label}</span>
                  </span>
                  <p className="text-[11px] text-[#3D5347] leading-snug">
                    {pm25Eval.ispu
                      ? `Rentang ISPU ${pm25Eval.ispu} (${pm25Eval.min}-${pm25Eval.max >= 9999 ? '250+' : pm25Eval.max} µg/m³)`
                      : 'Sensor optik Sharp GP2Y1010AU0F'}
                  </p>
                </div>
              </div>

              {/* 2. Gas MQ-135 */}
              <div
                className={`bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card flex flex-col justify-between transition-colors ${
                  gasPulse ? 'animate-live-pulse' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#3D5347]">Gas (MQ-135)</span>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="font-tabular text-2xl sm:text-3xl font-extrabold text-[#14281D] leading-none">
                        {gasEval.displayValue}
                      </span>
                      {gasEval.unit && (
                        <span className="font-tabular text-xs font-semibold text-[#3D5347]">
                          {gasEval.unit}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#E6F5EC] border border-[#DDE8E2] text-[#0B6E4F] flex items-center justify-center shrink-0">
                    <CloudFog className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${gasEval.badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${gasEval.dotClass}`} aria-hidden="true" />
                    <span>{gasEval.statusLabel}</span>
                  </span>
                  <p className="text-[11px] text-[#3D5347] leading-snug">
                    {gasEval.calibrationLabel} · Ambang normal &lt; 70 indeks
                  </p>
                </div>
              </div>

              {/* 3. Suhu */}
              <div
                className={`bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card flex flex-col justify-between transition-colors ${
                  suhuPulse ? 'animate-live-pulse' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#3D5347]">Suhu</span>
                    <div className="mt-1.5 flex items-baseline gap-1">
                      <span className="font-tabular text-2xl sm:text-3xl font-extrabold text-[#14281D] leading-none">
                        {suhuVal !== null ? suhuVal.toFixed(1) : '--'}
                      </span>
                      <span className="font-tabular text-xs font-semibold text-[#3D5347]">°C</span>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#E6F3FA] border border-[#AED3EB] text-[#0284C7] flex items-center justify-center shrink-0">
                    <Thermometer className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tempEval.badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${tempEval.dotClass}`} aria-hidden="true" />
                    <span>{tempEval.label}</span>
                  </span>
                  <p className="text-[11px] text-[#3D5347] leading-snug">
                    {tempEval.comfortNote}
                  </p>
                </div>
              </div>

              {/* 4. Kelembapan */}
              <div
                className={`bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card flex flex-col justify-between transition-colors ${
                  humPulse ? 'animate-live-pulse' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#3D5347]">Kelembapan</span>
                    <div className="mt-1.5 flex items-baseline gap-1">
                      <span className="font-tabular text-2xl sm:text-3xl font-extrabold text-[#14281D] leading-none">
                        {humVal !== null ? humVal.toFixed(0) : '--'}
                      </span>
                      <span className="font-tabular text-xs font-semibold text-[#3D5347]">%</span>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#E6F3FA] border border-[#AED3EB] text-[#0284C7] flex items-center justify-center shrink-0">
                    <Droplets className="w-5 h-5" aria-hidden="true" />
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${humEval.badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${humEval.dotClass}`} aria-hidden="true" />
                    <span>{humEval.label}</span>
                  </span>
                  <p className="text-[11px] text-[#3D5347] leading-snug">
                    {humEval.comfortNote}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Parameter Trend Chart */}
          <section className="bg-white rounded-2xl border border-[#DDE8E2] shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DDE8E2] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#14281D]">Grafik Parameter</h2>
                <p className="text-xs text-[#3D5347]">
                  Tren perubahan sensor selama rentang waktu terpilih
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label="Pilih parameter grafik"
                  className="inline-flex rounded-xl border border-[#DDE8E2] p-0.5 bg-[#F2FAF5]"
                >
                  {CHART_TABS.map((tab) => {
                    const selected = chartTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setChartTab(tab.id)}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-[#15803D] text-white shadow-sm'
                            : 'text-[#3D5347] hover:text-[#14281D]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label htmlFor="monitor-range-select" className="sr-only">
                    Rentang waktu grafik
                  </label>
                  <select
                    id="monitor-range-select"
                    value={selectedRange}
                    onChange={(e) => onChangeRange(e.target.value)}
                    className="min-h-[44px] px-3 rounded-xl bg-white border border-[#7E9A8B] text-xs font-semibold text-[#14281D]"
                  >
                    {RANGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="p-5">
              {chartStats && (
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-3 border-b border-[#DDE8E2] text-xs">
                  <span className="font-semibold text-[#3D5347]">
                    Ringkasan {chartStats.label}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 font-tabular">
                    <span className="px-2.5 py-1 rounded-lg bg-[#F2FAF5] border border-[#DDE8E2] text-[#3D5347] font-semibold">
                      Min: <strong className="text-[#14281D]">{chartStats.min}</strong> {chartStats.unit}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#E6F5EC] border border-[#DDE8E2] text-[#115E31] font-semibold">
                      Rata-rata: <strong>{chartStats.avg}</strong> {chartStats.unit}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F2FAF5] border border-[#DDE8E2] text-[#3D5347] font-semibold">
                      Maks: <strong className="text-[#14281D]">{chartStats.max}</strong> {chartStats.unit}
                    </span>
                  </div>
                </div>
              )}

              {historyPoints.length > 0 ? (
                <div className="h-64 sm:h-72 w-full">
                  <Line
                    key={`chart-${selectedRange}-${chartTab}`}
                    data={chartData}
                    options={chartOptions}
                  />
                </div>
              ) : (
                <div className="h-56 flex items-center justify-center">
                  <EmptyState
                    title="Belum ada data grafik pada rentang ini"
                    description="Grafik terisi otomatis saat perangkat ESP32 mengirimkan data pembacaan."
                  />
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right 3 Cols: Status Perangkat + Koneksi Sistem (Matching Mockup Right Column) */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card text-center space-y-3">
            <h2 className="text-sm font-bold text-[#14281D] text-left">Status Perangkat</h2>

            <div className="py-3 flex flex-col items-center">
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center mb-2.5 ${
                  isOnline
                    ? 'bg-[#E6F5EC] text-[#15803D]'
                    : 'bg-[#FCEAE8] text-[#DC2626]'
                }`}
              >
                {isOnline ? (
                  <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-7 h-7" aria-hidden="true" />
                )}
              </div>

              <p className="text-base font-extrabold text-[#14281D]">
                {isOnline ? 'ESP32 Terhubung' : 'ESP32 Offline'}
              </p>
              <p className="text-xs font-tabular text-[#3D5347] mt-0.5">
                {activeDevice?.device_id || 'Menunggu ID node'}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E6F5EC] text-xs space-y-1.5">
              <div className="text-[#3D5347]">Terakhir Update</div>
              <div className="font-tabular font-semibold text-[#14281D]">
                {formatDateTimeId(activeDevice?.last_seen_at || readingTimestamp)}
              </div>
              {activeDevice?.last_rssi !== null && activeDevice?.last_rssi !== undefined && (
                <div className="font-tabular text-[11px] text-[#3D5347]">
                  Sinyal Wi-Fi: {activeDevice.last_rssi} dBm
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#DDE8E2] shadow-card space-y-3">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#14281D]">Koneksi Sistem</h2>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3D5347]">Database TiDB</span>
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    healthStatus?.database?.connected ? 'text-[#15803D]' : 'text-[#D97706]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      healthStatus?.database?.connected ? 'bg-[#15803D]' : 'bg-[#D97706]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{healthStatus?.database?.connected ? 'Terhubung' : 'Memeriksa'}</span>
                </span>
              </div>

              {healthStatus?.database?.latency_ms !== undefined && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#3D5347]">Latensi Server</span>
                  <span className="font-tabular font-semibold text-[#14281D]">
                    {healthStatus.database.latency_ms} ms
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#3D5347]">Perangkat Aktif</span>
                <span className="font-tabular font-semibold text-[#14281D] truncate max-w-[140px]">
                  {activeDevice?.name || 'SmartAir Node'}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Full-Width Interactive Device Map */}
      <div>
        <DeviceMap
          devices={devices}
          selectedDeviceId={selectedDeviceId !== 'all' ? selectedDeviceId : activeDevice?.device_id}
          heightClass="h-64 sm:h-72"
        />
      </div>
    </div>
  );
}
