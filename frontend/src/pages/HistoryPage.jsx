import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Filter,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  ArrowUpDown,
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
import { buildHistoryExportUrl, fetchHistoryData } from '../services/api';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates';
import { formatDateTimeId } from '../utils/constants';

function getHistoryStatusMeta(row) {
  if (row.data_quality === 'suspect') {
    return { label: 'Perlu Cek Sensor', chipClass: 'chip-crit' };
  }
  const normalized = String(row.status_udara || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (
    normalized === 'BERBAHAYA' ||
    normalized === 'SANGAT_TIDAK_SEHAT' ||
    normalized === 'TIDAK_SEHAT' ||
    normalized === 'BURUK'
  ) {
    const labelMap = {
      BERBAHAYA: 'Berbahaya',
      SANGAT_TIDAK_SEHAT: 'Sangat Tidak Sehat',
      TIDAK_SEHAT: 'Tidak Sehat',
      BURUK: 'Buruk',
    };
    return { label: labelMap[normalized] || row.status_udara, chipClass: 'chip-crit' };
  }

  if (normalized === 'SEDANG' || normalized === 'WASPADA') {
    return { label: normalized === 'WASPADA' ? 'Waspada' : 'Sedang', chipClass: 'chip-warn' };
  }

  if (normalized === 'PERLU_KALIBRASI') {
    return { label: 'Tercatat', chipClass: 'chip-neutral' };
  }

  if (normalized === 'BAIK' || normalized === 'NORMAL' || normalized === 'AMAN' || !normalized) {
    return { label: normalized === 'BAIK' ? 'Baik' : 'Normal', chipClass: 'chip-good' };
  }

  return { label: row.status_udara, chipClass: 'chip-neutral' };
}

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

const QUICK_RANGES = [
  { value: 'custom', label: 'Tanggal Kustom' },
  { value: '1h', label: '1 Jam Terakhir' },
  { value: '6h', label: '6 Jam Terakhir' },
  { value: '24h', label: '24 Jam Terakhir' },
  { value: '7d', label: '7 Hari Terakhir' },
  { value: '30d', label: '30 Hari Terakhir' },
];

export default function HistoryPage({ theme = 'light', refreshIntervalSec = 10 }) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekAgoStr = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [rangeMode, setRangeMode] = useState('30d');
  const [startDate, setStartDate] = useState(weekAgoStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [parameter, setParameter] = useState('all');
  const [deviceId, setDeviceId] = useState('all');
  const [sortOrder, setSortOrder] = useState('desc');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyResult, setHistoryResult] = useState({
    rows: [],
    total: 0,
    page: 1,
    per_page: 15,
    stats: null,
    chart_data: [],
    devices: [],
  });

  const loadData = async (page = 1, overrides = {}, { silent = false } = {}) => {
    const activeRange = overrides.rangeMode ?? rangeMode;
    const activeStart = overrides.startDate ?? startDate;
    const activeEnd = overrides.endDate ?? endDate;
    const activeParam = overrides.parameter ?? parameter;
    const activeDevice = overrides.deviceId ?? deviceId;
    const activeSort = overrides.sortOrder ?? sortOrder;
    const activeSearch = overrides.searchQuery ?? searchQuery;

    if (activeRange === 'custom' && activeStart > activeEnd) {
      setError('Tanggal mulai tidak boleh melebihi tanggal akhir.');
      return;
    }

    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const data = await fetchHistoryData({
        start: activeRange === 'custom' ? activeStart : '',
        end: activeRange === 'custom' ? activeEnd : '',
        range: activeRange !== 'custom' ? activeRange : '',
        parameter: activeParam,
        deviceId: activeDevice,
        sort: activeSort,
        search: activeSearch,
        page,
        perPage: 15,
      });
      setHistoryResult(data);
      setCurrentPage(data.page || page);
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Gagal memuat riwayat data dari database.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const loadDataRef = useRef(loadData);
  loadDataRef.current = loadData;

  useEffect(() => {
    loadData(1);
  }, []);

  useEffect(() => {
    if (currentPage !== 1 || sortOrder !== 'desc') return undefined;
    const intervalMs = Math.max(1000, (Number(refreshIntervalSec) || 10) * 1000);
    const timer = setInterval(() => {
      loadDataRef.current(1, {}, { silent: true });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [refreshIntervalSec, currentPage, sortOrder]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    loadData(1);
  };

  const handleExportCsv = async () => {
    setError('');
    try {
      const url = buildHistoryExportUrl({
        start: rangeMode === 'custom' ? startDate : '',
        end: rangeMode === 'custom' ? endDate : '',
        range: rangeMode !== 'custom' ? rangeMode : '',
        deviceId,
        sort: sortOrder,
        search: searchQuery,
      });
      const res = await fetch(url);
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.message || `Gagal mengekspor CSV (${res.status})`);
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `smartair-readings-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(err.message || 'Gagal mengekspor data CSV.');
    }
  };

  const totalPages = Math.max(1, Math.ceil((historyResult.total || 0) / (historyResult.per_page || 15)));

  const chartData = useMemo(() => {
    const pts = historyResult.chart_data || [];
    const labels = pts.map((p) => {
      if (!p.measured_at) return '';
      const dt = new Date(p.measured_at);
      return Number.isNaN(dt.getTime())
        ? ''
        : dt.toLocaleString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });
    });

    const dense = pts.length > 24;
    const basePointRadius = dense ? 0 : 2.5;
    const makeAreaFill = (rgb, alpha = 0.18) => (context) => {
      const { ctx: canvasCtx, chartArea } = context.chart;
      if (!chartArea) return `rgba(${rgb}, ${alpha * 0.5})`;
      const grad = canvasCtx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      return grad;
    };

    const allSeries = [
      {
        key: 'pm25',
        label: 'PM2.5 (µg/m³)',
        data: pts.map((p) => p.pm25),
        borderColor: '#15803D',
        backgroundColor: makeAreaFill('21, 128, 61', 0.18),
      },
      {
        key: 'suhu',
        label: 'Suhu (°C)',
        data: pts.map((p) => p.suhu),
        borderColor: '#D97706',
        backgroundColor: makeAreaFill('217, 119, 6', 0.14),
      },
      {
        key: 'kelembapan',
        label: 'Kelembapan (%RH)',
        data: pts.map((p) => p.kelembapan),
        borderColor: '#0284C7',
        backgroundColor: makeAreaFill('2, 132, 199', 0.14),
      },
      {
        key: 'mq_indeks',
        label: 'Gas MQ-135 (Indeks 0-100)',
        data: pts.map((p) => p.mq_indeks),
        borderColor: '#0B6E4F',
        backgroundColor: makeAreaFill('11, 110, 79', 0.16),
      },
    ];

    const visibleSeries =
      parameter === 'all'
        ? allSeries
        : allSeries.filter((s) => s.key === parameter);

    return {
      labels,
      datasets: visibleSeries.map((s) => ({
        label: s.label,
        data: s.data,
        borderColor: s.borderColor,
        backgroundColor: s.backgroundColor,
        borderWidth: 2.2,
        pointRadius: basePointRadius,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#FFFFFF',
        pointHoverBorderWidth: 2.5,
        tension: 0.32,
        spanGaps: true,
        fill: parameter !== 'all' || s.key === 'pm25',
      })),
    };
  }, [historyResult.chart_data, parameter]);

  const yUnitLabel =
    parameter === 'suhu'
      ? '°C'
      : parameter === 'kelembapan'
      ? '%RH'
      : parameter === 'mq_indeks'
      ? 'Indeks (0-100)'
      : parameter === 'pm25'
      ? 'µg/m³'
      : 'Nilai';

  const chartOptions = useMemo(() => {
    const tickColor = '#3D5347';
    const gridColor = 'rgba(221, 232, 226, 0.75)';
    const legendColor = '#14281D';

    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          border: { display: false },
          grid: { display: false },
          ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor, maxTicksLimit: 8 },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          title: { display: true, text: yUnitLabel, color: tickColor, font: { size: 11, weight: '600' } },
          grid: { color: gridColor, tickLength: 0 },
          ticks: { font: { family: 'IBM Plex Mono', size: 11 }, color: tickColor },
        },
      },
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
            color: legendColor,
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
  }, [yUnitLabel]);

  return (
    <div className="space-y-6">
      <header className="border-b border-[#DDE8E2] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-tabular text-xs font-medium text-ink-muted">
            ARSIP TELEMETRI · {historyResult.total.toLocaleString()} CATATAN TIDB CLOUD
          </p>
          <h1 className="text-[clamp(1.375rem,1.2rem+0.75vw,1.875rem)] font-bold text-ink tracking-tight mt-0.5">
            Riwayat &amp; Ekspor Data
          </h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={historyResult.total === 0}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-surface hover:bg-subtle text-ink border border-[#7E9A8B] text-xs font-semibold transition-colors disabled:opacity-45 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Unduh CSV Sesuai Filter</span>
        </button>
      </header>

      {/* Filter Bar */}
      <form
        onSubmit={handleApplyFilter}
        className="bg-surface rounded-2xl p-4 sm:p-5 border border-[#DDE8E2] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        <div className="lg:col-span-2">
          <label htmlFor="history-range" className="block text-xs font-semibold text-ink mb-1">
            Rentang Waktu
          </label>
          <select
            id="history-range"
            value={rangeMode}
            onChange={(e) => setRangeMode(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink"
          >
            {QUICK_RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {rangeMode === 'custom' && (
          <>
            <div className="lg:col-span-2">
              <label htmlFor="history-start" className="block text-xs font-semibold text-ink mb-1">
                Tanggal Mulai
              </label>
              <input
                id="history-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-tabular text-ink"
                required
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="history-end" className="block text-xs font-semibold text-ink mb-1">
                Tanggal Akhir
              </label>
              <input
                id="history-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-tabular text-ink"
                required
              />
            </div>
          </>
        )}

        <div className={rangeMode === 'custom' ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <label htmlFor="history-param" className="block text-xs font-semibold text-ink mb-1">
            Parameter Grafik
          </label>
          <select
            id="history-param"
            value={parameter}
            onChange={(e) => setParameter(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink"
          >
            <option value="all">Semua Parameter</option>
            <option value="pm25">PM2.5 (µg/m³)</option>
            <option value="mq_indeks">Gas MQ-135 (Indeks)</option>
            <option value="suhu">Suhu (°C)</option>
            <option value="kelembapan">Kelembapan (%RH)</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="history-device" className="block text-xs font-semibold text-ink mb-1">
            Perangkat
          </label>
          <select
            id="history-device"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink"
          >
            <option value="all">Semua Perangkat</option>
            {(historyResult.devices || []).map((d) => (
              <option key={d.device_id} value={d.device_id}>
                {d.device_id}
              </option>
            ))}
          </select>
        </div>

        <div className={rangeMode === 'custom' ? 'lg:col-span-1' : 'lg:col-span-2'}>
          <span className="block text-xs font-semibold text-ink mb-1">Urutan</span>
          <button
            type="button"
            onClick={() => {
              const next = sortOrder === 'desc' ? 'asc' : 'desc';
              setSortOrder(next);
              loadData(1, { sortOrder: next });
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink flex items-center justify-center gap-1.5 hover:bg-subtle transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
            <span>{sortOrder === 'desc' ? 'Terbaru' : 'Terlama'}</span>
          </button>
        </div>

        <div className={rangeMode === 'custom' ? 'lg:col-span-2' : 'lg:col-span-2'}>
          <label htmlFor="history-search" className="block text-xs font-semibold text-ink mb-1">
            Cari Log
          </label>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="history-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ID / status..."
              className="w-full min-h-[44px] pl-8 pr-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs text-ink placeholder:text-ink-muted"
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg text-xs font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Filter className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Terapkan</span>
          </button>
        </div>
      </form>

      {error && <ErrorState message={error} onRetry={() => loadData(currentPage)} />}

      {/* Historical Chart */}
      <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DDE8E2] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink text-sm sm:text-base">
              Bagaimana pergerakan parameter terpilih pada periode ini?
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Satuan sumbu Y: {yUnitLabel}. Data diambil langsung dari TiDB Cloud.
            </p>
          </div>

          {historyResult.stats && (
            <div className="flex flex-wrap gap-2 text-xs font-tabular">
              <span className="px-2.5 py-1 rounded border chip-good font-semibold">
                Rata-rata PM2.5: {historyResult.stats.pm25?.avg ?? '--'} µg/m³
              </span>
              <span className="px-2.5 py-1 rounded border chip-warn font-semibold">
                Suhu: {historyResult.stats.suhu?.avg ?? '--'} °C
              </span>
              <span className="px-2.5 py-1 rounded border chip-mod font-semibold">
                RH: {historyResult.stats.kelembapan?.avg ?? '--'} %
              </span>
            </div>
          )}
        </div>

        <div className="p-5">
          {loading && historyResult.chart_data.length === 0 ? (
            <LoadingState message="Memuat grafik historis dari database..." />
          ) : historyResult.chart_data.length > 0 ? (
            <div className={`h-64 sm:h-72 w-full ${loading ? 'opacity-60' : 'opacity-100'}`}>
              <Line key={`hist-${parameter}-${theme}`} data={chartData} options={chartOptions} />
            </div>
          ) : (
            <EmptyState
              title="Belum ada data historis pada filter ini"
              description="Perluas rentang waktu atau pastikan perangkat ESP32 sudah mengirim data ke endpoint /api/readings."
            />
          )}
        </div>
      </section>

      {/* Paginated History Table */}
      <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex items-center justify-between gap-2">
          <h2 className="font-bold text-ink text-sm">Log Pembacaan Tersimpan</h2>
          <span className="text-xs font-tabular text-ink-muted">
            Halaman {currentPage} dari {totalPages}
          </span>
        </div>

        <div className={`overflow-x-auto ${loading && historyResult.rows.length > 0 ? 'opacity-65' : 'opacity-100'}`}>
          <table className="w-full text-left text-xs whitespace-nowrap border-collapse">
            <thead className="bg-subtle text-ink font-semibold border-b border-[#DDE8E2]">
              <tr>
                <th className="py-3 px-4">Waktu Ukur</th>
                <th className="py-3 px-3">Perangkat</th>
                <th className="py-3 px-3 text-right">PM2.5 (µg/m³)</th>
                <th className="py-3 px-3 text-right">Gas MQ-135</th>
                <th className="py-3 px-3 text-right">Suhu (°C)</th>
                <th className="py-3 px-3 text-right">RH (%)</th>
                <th className="py-3 px-3 text-right">Sinyal (dBm)</th>
                <th className="py-3 px-4">Status Kualitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE8E2]">
              {historyResult.rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-ink-muted">
                    {loading ? 'Mengambil data dari TiDB Cloud...' : 'Tidak ada catatan pada filter ini.'}
                  </td>
                </tr>
              ) : (
                historyResult.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-subtle/50 transition-colors">
                    <td className="py-2.5 px-4 font-tabular text-ink-muted">
                      {formatDateTimeId(row.measured_at)}
                    </td>
                    <td className="py-2.5 px-3 font-tabular font-semibold text-ink">
                      {row.device_id}
                    </td>
                    <td className="py-2.5 px-3 text-right font-tabular font-semibold text-brand">
                      {row.pm25 !== null ? Number(row.pm25).toFixed(1) : '--'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-tabular text-ink">
                      {row.mq_warmup
                        ? 'Pemanasan'
                        : row.gas_ppm !== null
                        ? `${Number(row.gas_ppm).toFixed(0)} ppm`
                        : row.mq_indeks !== null
                        ? `${row.mq_indeks} idx`
                        : row.mq_adc !== null
                        ? `ADC ${row.mq_adc}`
                        : '--'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-tabular text-ink">
                      {row.suhu !== null ? Number(row.suhu).toFixed(1) : '--'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-tabular text-ink">
                      {row.kelembapan !== null ? Number(row.kelembapan).toFixed(1) : '--'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-tabular text-ink-muted">
                      {row.rssi !== null && row.rssi !== undefined ? `${row.rssi} dBm` : '--'}
                    </td>
                    <td className="py-2.5 px-4">
                      {(() => {
                        const statusMeta = getHistoryStatusMeta(row);
                        return (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold !border-0 ${statusMeta.chipClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-[#DDE8E2] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-tabular text-ink-muted">
            Total {historyResult.total.toLocaleString()} baris
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => currentPage > 1 && loadData(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-[#7E9A8B] text-ink hover:bg-subtle disabled:opacity-35"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5 && currentPage > 3) {
                pageNum = Math.min(totalPages - 4 + i, currentPage - 2 + i);
              }
              const active = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => loadData(pageNum)}
                  className={`min-w-[44px] min-h-[44px] rounded-xl font-tabular text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-brand text-brand-fg'
                      : 'text-ink border border-[#DDE8E2] hover:bg-subtle'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => currentPage < totalPages && loadData(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-[#7E9A8B] text-ink hover:bg-subtle disabled:opacity-35"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
