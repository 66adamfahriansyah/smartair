import React, { useEffect, useState } from 'react';
import {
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

const ALERT_META = {
  warning: {
    label: 'Peringatan',
    icon: AlertTriangle,
    chip: 'chip-warn',
    stripe: 'var(--status-warn-mark)',
  },
  critical: {
    label: 'Kritis',
    icon: AlertOctagon,
    chip: 'chip-crit',
    stripe: 'var(--status-crit-mark)',
  },
  device_offline: {
    label: 'Perangkat Offline',
    icon: WifiOff,
    chip: 'chip-neutral',
    stripe: 'var(--status-neutral-mark)',
  },
  device_online: {
    label: 'Perangkat Online',
    icon: CheckCircle2,
    chip: 'chip-good',
    stripe: 'var(--status-good-mark)',
  },
  recovery: {
    label: 'Normal Kembali',
    icon: CheckCircle2,
    chip: 'chip-good',
    stripe: 'var(--status-good-mark)',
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
    <div className="space-y-6">
      <header className="border-b border-[#DDE8E2] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-tabular text-xs font-medium text-ink-muted">
            LOG KEJADIAN AMBANG · {data.unread_count} BELUM DIBACA
          </p>
          <h1 className="text-[clamp(1.375rem,1.2rem+0.75vw,1.875rem)] font-bold text-ink tracking-tight mt-0.5">
            Log Peringatan
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Catatan otomatis saat pembacaan melewati batas sistem atau status node berubah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={data.unread_count === 0 || loading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-brand-fg text-xs font-semibold disabled:opacity-45 transition-colors"
          >
            <CheckCheck className="w-4 h-4" aria-hidden="true" />
            <span>Tandai Semua Dibaca</span>
          </button>

          <button
            type="button"
            onClick={() => loadNotifications(page)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-surface hover:bg-subtle border border-[#7E9A8B] text-xs font-semibold text-ink transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Muat Ulang</span>
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="bg-surface rounded-2xl p-4 border border-[#DDE8E2] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label htmlFor="notif-type-filter" className="sr-only">
              Filter jenis peringatan
            </label>
            <select
              id="notif-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink"
            >
              <option value="all">Semua Jenis</option>
              <option value="critical">Kritis</option>
              <option value="warning">Peringatan</option>
              <option value="device_offline">Perangkat Offline</option>
              <option value="device_online">Perangkat Online</option>
            </select>
          </div>

          <div>
            <label htmlFor="notif-read-filter" className="sr-only">
              Filter status baca
            </label>
            <select
              id="notif-read-filter"
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink"
            >
              <option value="all">Semua Status</option>
              <option value="unread">Belum Dibaca</option>
              <option value="read">Sudah Dibaca</option>
            </select>
          </div>
        </div>

        <p className="flex items-start gap-1.5 text-xs text-ink-muted max-w-xl">
          <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Dicatat otomatis di TiDB Cloud berdasarkan aturan ambang pada halaman Konfigurasi &amp; Node.
          </span>
        </p>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadNotifications(page)} />}

      {loading && data.rows.length === 0 ? (
        <LoadingState message="Mengambil riwayat log peringatan..." />
      ) : data.rows.length === 0 ? (
        <EmptyState
          title="Belum ada kejadian peringatan"
          description="Log terisi otomatis ketika data sensor melampaui batas ambang atau perangkat melewati batas waktu offline."
        />
      ) : (
        <div className="bg-surface rounded-2xl border border-[#DDE8E2] divide-y divide-[#DDE8E2] overflow-hidden">
          {data.rows.map((item) => {
            const cfg = ALERT_META[item.alert_type] || ALERT_META.warning;
            const Icon = cfg.icon;
            return (
              <article
                key={item.id}
                className={`relative p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  item.is_read ? 'bg-surface' : 'bg-subtle/50'
                }`}
                style={{
                  borderLeft: !item.is_read ? `3px solid ${cfg.stripe}` : '3px solid transparent',
                }}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${cfg.chip}`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{cfg.label}</span>
                    </span>
                    <span className="font-tabular text-xs font-semibold text-brand">
                      {item.device_id}
                    </span>
                    {!item.is_read && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-accent text-accent-fg">
                        Belum Dibaca
                      </span>
                    )}
                  </div>

                  <h2 className={`text-sm text-ink ${item.is_read ? 'font-semibold' : 'font-bold'}`}>
                    {item.title}
                  </h2>
                  <p className="text-xs text-ink-muted leading-relaxed">{item.message}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-tabular text-ink-muted pt-0.5">
                    <span>
                      Parameter: <strong className="text-ink">{item.parameter}</strong>
                    </span>
                    {item.reading_value !== null && (
                      <span>
                        Nilai:{' '}
                        <strong className="text-ink">
                          {item.reading_value} {item.unit || ''}
                        </strong>
                      </span>
                    )}
                    {item.threshold_value !== null && (
                      <span>
                        Ambang:{' '}
                        <strong className="text-ink">
                          {item.threshold_value} {item.unit || ''}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <span className="text-xs font-tabular text-ink-muted">
                    {formatDateTimeId(item.created_at)}
                  </span>
                  {!item.is_read ? (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item.id)}
                      className="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-surface hover:bg-subtle text-ink border border-[#7E9A8B] transition-colors"
                    >
                      Tandai Dibaca
                    </button>
                  ) : (
                    <span className="text-xs text-ink-muted">Sudah dibaca</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => loadNotifications(page - 1)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-surface border border-[#7E9A8B] hover:bg-subtle text-xs font-semibold text-ink disabled:opacity-40"
          >
            Sebelumnya
          </button>
          <span className="text-xs font-tabular font-semibold text-ink-muted">
            Halaman {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => loadNotifications(page + 1)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-surface border border-[#7E9A8B] hover:bg-subtle text-xs font-semibold text-ink disabled:opacity-40"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
