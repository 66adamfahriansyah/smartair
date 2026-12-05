import React, { useEffect, useState } from 'react';
import {
  Bell,
  AlertTriangle,
  AlertOctagon,
  WifiOff,
  CheckCircle2,
  CheckCheck,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/api';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates';
import { formatDateTimeId } from '../utils/constants';

const ALERT_BADGE = {
  warning: {
    label: 'Peringatan',
    icon: AlertTriangle,
    iconBg: 'bg-amber-50 text-[#F59E0B] border-amber-200',
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  critical: {
    label: 'Kritis',
    icon: AlertOctagon,
    iconBg: 'bg-rose-50 text-[#EF4444] border-rose-200',
    pill: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  device_offline: {
    label: 'Perangkat Offline',
    icon: WifiOff,
    iconBg: 'bg-slate-100 text-slate-600 border-slate-200',
    pill: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  device_online: {
    label: 'Perangkat Online',
    icon: CheckCircle2,
    iconBg: 'bg-emerald-50 text-[#20B981] border-emerald-200',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  recovery: {
    label: 'Normal Kembali',
    icon: CheckCircle2,
    iconBg: 'bg-emerald-50 text-[#20B981] border-emerald-200',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export default function NotificationsPage({ onUnreadCountChange }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [readFilter, setReadFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({ rows: [], total: 0, unread_count: 0, per_page: 20 });

  const loadNotifications = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchNotifications({
        type: typeFilter,
        isRead: readFilter,
        page: targetPage,
        perPage: 20,
      });
      setData(res);
      setPage(res.page || targetPage);
      if (onUnreadCountChange) onUnreadCountChange(res.unread_count || 0);
    } catch (err) {
      setError(err.message || 'Gagal memuat notifikasi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications(1);
  }, [typeFilter, readFilter]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      await loadNotifications(page);
    } catch (err) {
      setError(err.message || 'Gagal memperbarui status notifikasi.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await loadNotifications(1);
    } catch (err) {
      setError(err.message || 'Gagal menandai semua notifikasi.');
    }
  };

  const totalPages = Math.max(1, Math.ceil((data.total || 0) / (data.per_page || 20)));

  return (
    <div className="space-y-6 pb-16 lg:pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] tracking-tight">
              Notifikasi
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              Riwayat kejadian berbasis aturan ambang batas pada data sensor aktual ({data.unread_count} belum dibaca)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={data.unread_count === 0 || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold disabled:opacity-45 transition-all duration-200 active:scale-[0.98]"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Tandai Semua Dibaca</span>
          </button>

          <button
            type="button"
            onClick={() => loadNotifications(page)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#EAF8F1] border border-[#D1FAE5] text-xs font-bold text-[#047857] transition-all duration-200 active:scale-[0.98]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Filters & Info Disclosure */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
            aria-label="Filter jenis notifikasi"
          >
            <option value="all">Semua Jenis</option>
            <option value="critical">Kritis</option>
            <option value="warning">Peringatan</option>
            <option value="device_offline">Perangkat Offline</option>
            <option value="device_online">Perangkat Online</option>
          </select>

          <select
            value={readFilter}
            onChange={(e) => setReadFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
            aria-label="Filter status baca"
          >
            <option value="all">Semua Status</option>
            <option value="unread">Belum Dibaca</option>
            <option value="read">Sudah Dibaca</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
          <Info className="w-3.5 h-3.5 text-[#059669] shrink-0" />
          <span>
            Notifikasi dicatat otomatis di database berdasarkan aturan ambang pada halaman Pengaturan (pengiriman push/email eksternal belum diaktifkan).
          </span>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadNotifications(page)} />}

      {loading && data.rows.length === 0 ? (
        <LoadingState message="Memuat riwayat notifikasi..." />
      ) : data.rows.length === 0 ? (
        <EmptyState
          title="Belum ada notifikasi kejadian"
          description="Sistem akan mencatat notifikasi secara otomatis ketika data sensor melampaui ambang batas atau perangkat melewati batas waktu offline."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-card divide-y divide-[#E5E7EB]/70">
          {data.rows.map((item) => {
            const cfg = ALERT_BADGE[item.alert_type] || ALERT_BADGE.warning;
            const Icon = cfg.icon;
            return (
              <div
                key={item.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  item.is_read ? 'bg-white' : 'bg-[#F5FBF7]'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${cfg.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.pill}`}>
                        {cfg.label}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#047857]">
                        {item.device_id}
                      </span>
                      {!item.is_read && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#059669] text-white">
                          Baru
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#1F2937]">{item.title}</h3>
                    <p className="text-xs text-[#4B5563] leading-relaxed">{item.message}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6B7280] pt-0.5">
                      <span>Parameter: <b className="text-[#1F2937]">{item.parameter}</b></span>
                      {item.reading_value !== null && (
                        <span>
                          Nilai: <b className="font-mono text-[#1F2937]">{item.reading_value} {item.unit || ''}</b>
                        </span>
                      )}
                      {item.threshold_value !== null && (
                        <span>
                          Ambang: <b className="font-mono text-[#4B5563]">{item.threshold_value} {item.unit || ''}</b>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <span className="text-[11px] font-mono text-[#6B7280]">
                    {formatDateTimeId(item.created_at)}
                  </span>
                  {!item.is_read ? (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white hover:bg-[#EAF8F1] text-[#047857] border border-[#D1FAE5] transition-colors"
                    >
                      Tandai Dibaca
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#6B7280] flex items-center gap-1">
                      <Bell className="w-3 h-3" /> Sudah dibaca
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => loadNotifications(page - 1)}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#EAF8F1] text-xs font-bold text-[#1F2937] disabled:opacity-40 transition-colors"
          >
            Sebelumnya
          </button>
          <span className="text-xs font-semibold text-[#6B7280]">
            Hal {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => loadNotifications(page + 1)}
            className="px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#EAF8F1] text-xs font-bold text-[#1F2937] disabled:opacity-40 transition-colors"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
