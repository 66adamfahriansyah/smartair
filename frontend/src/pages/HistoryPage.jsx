import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Calendar,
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

export default function HistoryPage() {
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

  const loadData = async (page = 1, overrides = {}) => {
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

    setLoading(true);
    setError('');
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
      setError(err.message || 'Gagal memuat riwayat data dari database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, []);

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
        : dt.toLocaleString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    });

    const allSeries = [
      {
        key: 'pm25',
        label: 'Estimasi PM2.5 (µg/m³)',
        data: pts.map((p) => p.pm25),
        borderColor: '#059669',
        backgroundColor: 'rgba(5, 150, 105, 0.08)',
      },
      {
        key: 'suhu',
        label: 'Suhu (°C)',
        data: pts.map((p) => p.suhu),
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
      },
      {
        key: 'kelembapan',
        label: 'Kelembapan (%)',
        data: pts.map((p) => p.kelembapan),
        borderColor: '#0284C7',
        backgroundColor: 'rgba(2, 132, 199, 0.08)',
      },
      {
        key: 'mq_indeks',
        label: 'Gas MQ-135 (Indeks)',
        data: pts.map((p) => p.mq_indeks),
        borderColor: '#374151',
        backgroundColor: 'rgba(55, 65, 81, 0.08)',
      },
    ];

    const visibleSeries =
      parameter === 'all'
        ? allSeries.slice(0, 3)
        : allSeries.filter((s) => s.key === parameter);

    return {
      labels,
      datasets: visibleSeries.map((s) => ({
        label: s.label,
        data: s.data,
        borderColor: s.borderColor,
        backgroundColor: s.backgroundColor,
        borderWidth: 2,
        pointRadius: 2.5,
        tension: 0.25,
      })),
    };
  }, [historyResult.chart_data, parameter]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 450,
      easing: 'easeOutQuart',
    },
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 10 }, color: '#6B7280', maxTicksLimit: 8 },
      },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(229, 231, 235, 0.85)' },
        ticks: { font: { size: 10 }, color: '#6B7280' },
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
  };

  return (
    <div className="space-y-6 pb-16 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] tracking-tight">
              Riwayat Data
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              Data pengukuran historis yang tersimpan di TiDB Cloud ({historyResult.total.toLocaleString()} catatan)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={historyResult.total === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#EAF8F1] text-[#047857] border border-[#D1FAE5] text-xs font-bold shadow-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Filter Bar matching Mockup */}
      <form
        onSubmit={handleApplyFilter}
        className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Rentang Waktu</label>
          <select
            value={rangeMode}
            onChange={(e) => setRangeMode(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
          >
            {QUICK_RANGES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        {rangeMode === 'custom' && (
          <>
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Tanggal Mulai</label>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] focus-within:border-[#059669]">
                <Calendar className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-[#1F2937] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Tanggal Akhir</label>
              <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] focus-within:border-[#059669]">
                <Calendar className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-[#1F2937] focus:outline-none"
                  required
                />
              </div>
            </div>
          </>
        )}

        <div className={rangeMode === 'custom' ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Parameter</label>
          <select
            value={parameter}
            onChange={(e) => setParameter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
          >
            <option value="all">Semua Parameter</option>
            <option value="pm25">Estimasi PM2.5 (GP2Y)</option>
            <option value="mq_indeks">Gas MQ-135</option>
            <option value="suhu">Suhu (°C)</option>
            <option value="kelembapan">Kelembapan (%)</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Perangkat</label>
          <select
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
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
          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Urutan</label>
          <button
            type="button"
            onClick={() => {
              const next = sortOrder === 'desc' ? 'asc' : 'desc';
              setSortOrder(next);
              loadData(1, { sortOrder: next });
            }}
            className="w-full px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-semibold text-[#1F2937] flex items-center justify-center gap-1.5 hover:bg-[#EAF8F1] transition-all duration-200 active:scale-[0.98]"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#059669]" />
            <span>{sortOrder === 'desc' ? 'Terbaru' : 'Terlama'}</span>
          </button>
        </div>

        <div className={rangeMode === 'custom' ? 'lg:col-span-1' : 'lg:col-span-2'}>
          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">Cari</label>
          <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] transition-colors focus-within:border-[#059669]">
            <Search className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ID / status..."
              className="w-full bg-transparent text-xs text-[#1F2937] focus:outline-none"
            />
          </div>
        </div>

        <div className="lg:col-span-1">
          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-65 disabled:active:scale-100 flex items-center justify-center gap-1.5"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Filter className="w-3.5 h-3.5" />}
            <span>Terapkan</span>
          </button>
        </div>
      </form>

      {error && <ErrorState message={error} onRetry={() => loadData(currentPage)} />}

      {/* Historical Chart + Summary Stats */}
      <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-[#1F2937] text-base">Grafik Historis Pengukuran</h2>
            <p className="text-xs text-[#6B7280]">
              Menampilkan data sesuai filter periode, parameter, dan perangkat yang aktif
            </p>
          </div>
          {historyResult.stats && (
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="px-2.5 py-1 rounded-lg bg-[#EAF8F1] border border-[#D1FAE5] font-semibold text-[#047857]">
                Rata² GP2Y: {historyResult.stats.pm25?.avg ?? '--'} µg/m³
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-semibold text-amber-800">
                Rata² Suhu: {historyResult.stats.suhu?.avg ?? '--'} °C
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 font-semibold text-[#0369A1]">
                Rata² RH: {historyResult.stats.kelembapan?.avg ?? '--'} %
              </span>
            </div>
          )}
        </div>

        {loading && historyResult.chart_data.length === 0 ? (
          <LoadingState message="Memuat grafik historis..." />
        ) : historyResult.chart_data.length > 0 ? (
          <div className={`h-64 sm:h-72 w-full transition-opacity duration-200 ${loading ? 'opacity-60' : 'opacity-100'}`}>
            <Line data={chartData} options={chartOptions} />
          </div>
        ) : (
          <EmptyState
            title="Belum ada data historis pada filter ini"
            description="Ubah rentang tanggal. Jika data hanya terlihat live melalui MQTT di browser, data itu belum tersimpan; kirim pembacaan ke POST /api/readings atau aktifkan MQTT Bridge agar data masuk ke database."
          />
        )}
      </div>

      {/* Paginated History Table */}
      <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-[#1F2937] text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#059669]" />
            Tabel Riwayat Pembacaan
          </h2>
          <span className="text-xs font-semibold text-[#6B7280]">
            Hal {currentPage} dari {totalPages}
          </span>
        </div>

        <div className={`overflow-x-auto rounded-xl border border-[#E5E7EB] transition-opacity duration-200 ${loading && historyResult.rows.length > 0 ? 'opacity-65' : 'opacity-100'}`}>
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-[#F5FBF7] text-[#1F2937] font-bold border-b border-[#D1FAE5]">
              <tr>
                <th className="py-3 px-3.5">Waktu Pengukuran</th>
                <th className="py-3 px-3">ID Perangkat</th>
                <th className="py-3 px-3 text-right">Partikulat (GP2Y)</th>
                <th className="py-3 px-3 text-right">Gas MQ-135</th>
                <th className="py-3 px-3 text-right">Suhu</th>
                <th className="py-3 px-3 text-right">Kelembapan</th>
                <th className="py-3 px-3">Status / Kualitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]/60">
              {historyResult.rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6B7280]">
                    {loading ? 'Memuat data dari TiDB Cloud...' : 'Tidak ada catatan pada filter ini.'}
                  </td>
                </tr>
              ) : (
                historyResult.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F5FBF7] transition-colors">
                    <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#4B5563]">
                      {formatDateTimeId(row.measured_at)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#1F2937]">
                      {row.device_id}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-[#059669]">
                      {row.pm25 !== null ? `${Number(row.pm25).toFixed(1)} µg/m³` : '--'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#374151]">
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
                    <td className="py-2.5 px-3 text-right font-mono text-amber-700 font-semibold">
                      {row.suhu !== null ? `${Number(row.suhu).toFixed(1)} °C` : '--'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[#0369A1] font-semibold">
                      {row.kelembapan !== null ? `${Number(row.kelembapan).toFixed(1)} %` : '--'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${row.data_quality === 'valid'
                          ? 'bg-[#EAF8F1] text-[#047857] border-[#D1FAE5]'
                          : row.data_quality === 'suspect'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-sky-50 text-[#0369A1] border-sky-200'
                          }`}
                      >
                        {row.data_quality === 'uncalibrated_estimate'
                          ? 'Estimasi (Belum Kalibrasi)'
                          : row.data_quality === 'suspect'
                            ? 'Perlu Cek Sensor'
                            : row.status_udara}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 pt-3 border-t border-[#E5E7EB]/80 flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#6B7280]">
            Total {historyResult.total.toLocaleString()} baris
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => currentPage > 1 && loadData(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#1F2937] hover:bg-[#EAF8F1] disabled:opacity-35 transition-colors"
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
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
                  className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${active
                    ? 'bg-[#059669] text-white'
                    : 'text-[#1F2937] hover:bg-[#EAF8F1]'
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
              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#1F2937] hover:bg-[#EAF8F1] disabled:opacity-35 transition-colors"
              aria-label="Halaman berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
