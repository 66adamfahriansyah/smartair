import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  Download,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  BarChart3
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
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { fetchHistoryData } from '../services/api';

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

export default function HistoryPage() {
  // Date filter state: default 30 days
  const todayStr = new Date().toISOString().split('T')[0];
  const monthAgoStr = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [startDate, setStartDate] = useState(monthAgoStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyResult, setHistoryResult] = useState({
    rows: [],
    total: 0,
    page: 1,
    per_page: 10,
    stats: null,
    chart_data: []
  });

  const loadData = async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHistoryData({
        start: startDate,
        end: endDate,
        parameter: 'all',
        page,
        perPage: 10
      });
      setHistoryResult(data);
      setCurrentPage(data.page || page);
    } catch (err) {
      setError(err.message || 'Gagal memuat data riwayat.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1);
  }, []);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    if (startDate > endDate) {
      setError('Tanggal awal tidak boleh melebihi tanggal akhir.');
      return;
    }
    loadData(1);
  };

  const totalPages = Math.max(1, Math.ceil((historyResult.total || 0) / (historyResult.per_page || 10)));

  // Prepare chart data from chart_data
  const chartLabels = (historyResult.chart_data || []).map(d => d.label || d.waktu?.slice(5, 10) || '');
  const chartPointsPm25 = (historyResult.chart_data || []).map(d => d.pm25 !== null ? Number(d.pm25) : null);
  const chartPointsSuhu = (historyResult.chart_data || []).map(d => d.suhu !== null ? Number(d.suhu) : null);
  const chartPointsHum = (historyResult.chart_data || []).map(d => d.kelembapan !== null ? Number(d.kelembapan) : null);

  const chartData = {
    labels: chartLabels.length > 0 ? chartLabels : ['01/11', '07/11', '14/11', '21/11', '30/11'],
    datasets: [
      {
        label: 'PM2.5',
        data: chartPointsPm25.length > 0 ? chartPointsPm25 : [24, 28, 22, 26, 25],
        borderColor: '#16a34a',
        backgroundColor: 'rgba(22, 163, 74, 0.08)',
        borderWidth: 2,
        pointRadius: 2.5,
        tension: 0.25,
      },
      {
        label: 'Suhu (°C)',
        data: chartPointsSuhu.length > 0 ? chartPointsSuhu : [29.8, 30.2, 30.0, 30.5, 30.1],
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        borderWidth: 2,
        pointRadius: 2.5,
        tension: 0.25,
      },
      {
        label: 'Kelembapan (%)',
        data: chartPointsHum.length > 0 ? chartPointsHum : [70, 69, 71, 68, 70],
        borderColor: '#0284c7',
        backgroundColor: 'rgba(2, 132, 199, 0.08)',
        borderWidth: 2,
        pointRadius: 2.5,
        tension: 0.25,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 10 }, color: '#64748b' }
      },
      y: {
        beginAtZero: true,
        ticks: { stepSize: 50, font: { size: 10 }, color: '#64748b' },
        grid: { color: 'rgba(226, 232, 240, 0.6)' }
      }
    },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          font: { size: 11, weight: '600' },
          color: '#334155'
        }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Filter Bar Header matching Mockup 3 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
              Riwayat Data Sensor
            </h1>
            <p className="text-xs text-slate-500">
              {historyResult.total > 0
                ? `Total ${historyResult.total.toLocaleString()} data sensor tersimpan${historyResult.is_fallback ? ' (Mode Tinjauan Cloud)' : ' di database MySQL'}`
                : 'Memuat data riwayat sensor...'}
            </p>
          </div>
        </div>

        {/* Date Filter Form */}
        <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-2 bg-white/90 p-2 rounded-2xl border border-emerald-100 shadow-sm">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50/60 rounded-xl border border-emerald-200/60 text-xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none text-xs"
              required
            />
          </div>

          <span className="text-slate-400 text-xs font-semibold">—</span>

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50/60 rounded-xl border border-emerald-200/60 text-xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none text-xs"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5"
          >
            {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Filter className="w-3.5 h-3.5" />}
            Terapkan
          </button>
        </form>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Left Historical Chart + Right Latest Data Table (Mockup 3 Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Side: Historical Chart (7 cols on desktop) */}
        <div className="lg:col-span-7 bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Grafik Historis Parameter
              </h3>
              <span className="text-[11px] text-slate-400">
                Rentang: {startDate} s.d. {endDate}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Perubahan rata-rata parameter PM2.5, Suhu, dan Kelembapan.
            </p>
          </div>

          <div className="h-72 sm:h-80 w-full my-2">
            <Line data={chartData} options={chartOptions} />
          </div>

          {/* Summary Stat Pills */}
          {historyResult.stats && (
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-emerald-50 text-center">
              <div className="bg-emerald-50/60 p-2 rounded-xl border border-emerald-100">
                <span className="text-[10px] text-slate-500 block">Rata-rata PM2.5</span>
                <span className="font-bold text-emerald-700 text-xs sm:text-sm">
                  {historyResult.stats.pm25.avg !== null ? `${historyResult.stats.pm25.avg} µg/m³` : '--'}
                </span>
              </div>
              <div className="bg-amber-50/60 p-2 rounded-xl border border-amber-100">
                <span className="text-[10px] text-slate-500 block">Rata-rata Suhu</span>
                <span className="font-bold text-amber-700 text-xs sm:text-sm">
                  {historyResult.stats.suhu.avg !== null ? `${historyResult.stats.suhu.avg} °C` : '--'}
                </span>
              </div>
              <div className="bg-sky-50/60 p-2 rounded-xl border border-sky-100">
                <span className="text-[10px] text-slate-500 block">Rata-rata Kelembapan</span>
                <span className="font-bold text-sky-700 text-xs sm:text-sm">
                  {historyResult.stats.kelembapan.avg !== null ? `${historyResult.stats.kelembapan.avg} %` : '--'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Data Terbaru Table (5 cols on desktop) matching Mockup 3 */}
        <div className="lg:col-span-5 bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800 text-base">Data Terbaru</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Hal {currentPage} dari {totalPages}
              </span>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-emerald-50">
              <table className="w-full text-left text-xs">
                <thead className="bg-emerald-50/80 text-slate-600 font-semibold border-b border-emerald-100">
                  <tr>
                    <th className="py-2.5 px-3">Waktu</th>
                    <th className="py-2.5 px-2 text-center">PM2.5</th>
                    <th className="py-2.5 px-2 text-center">Suhu</th>
                    <th className="py-2.5 px-2 text-center">Kelembapan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {historyResult.rows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        {loading ? 'Memuat data dari MySQL...' : 'Tidak ada data pada rentang tanggal ini.'}
                      </td>
                    </tr>
                  ) : (
                    historyResult.rows.map((row) => (
                      <tr key={row.id} className="hover:bg-emerald-50/40 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-slate-600 text-[11px]">
                          {row.tanggal_jam || row.waktu}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold text-emerald-700">
                          {row.pm25 !== null ? Number(row.pm25).toFixed(0) : '--'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold text-amber-700">
                          {row.suhu !== null ? Number(row.suhu).toFixed(1) : '--'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold text-sky-700">
                          {row.kelembapan !== null ? Number(row.kelembapan).toFixed(0) : '--'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls matching Mockup 3 `< [1] 2 3 >` */}
          <div className="mt-4 pt-3 border-t border-emerald-50 flex items-center justify-center gap-1.5">
            <button
              onClick={() => currentPage > 1 && loadData(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              className="p-1.5 rounded-lg border border-emerald-200 text-slate-600 hover:bg-emerald-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Page number pills */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5 && currentPage > 3) {
                pageNum = currentPage - 3 + i;
                if (pageNum > totalPages) pageNum = totalPages - (4 - i);
              }
              const isActive = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  onClick={() => loadData(pageNum)}
                  className={`w-7 h-7 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white font-bold shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-50 border border-transparent'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              onClick={() => currentPage < totalPages && loadData(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              className="p-1.5 rounded-lg border border-emerald-200 text-slate-600 hover:bg-emerald-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
