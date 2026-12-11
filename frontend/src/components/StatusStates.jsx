import React from 'react';
import { RefreshCw, AlertCircle, Inbox } from 'lucide-react';

export function LoadingState({ message = 'Mengambil data dari database...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white rounded-2xl p-8 border border-[#DDE8E2] flex flex-col items-center justify-center text-center gap-3"
    >
      <RefreshCw className="w-5 h-5 text-brand animate-spin" aria-hidden="true" />
      <p className="text-sm font-semibold text-ink">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = 'Belum ada data tercatat',
  description = 'Belum ada pembacaan yang cocok dengan kriteria saat ini.',
  action = null,
}) {
  return (
    <div className="bg-white rounded-2xl p-8 border border-dashed border-[#7E9A8B] flex flex-col items-center justify-center text-center">
      <div className="w-10 h-10 rounded-xl bg-[#E6F5EC] border border-[#DDE8E2] text-[#3D5347] flex items-center justify-center mb-3">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-bold text-ink mb-1">{title}</h3>
      <p className="text-xs text-ink-muted max-w-md mb-4 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Gagal memuat data', message, onRetry = null }) {
  return (
    <div
      role="alert"
      className="chip-crit rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-bold">{title}</h3>
          <p className="text-xs mt-1 leading-relaxed opacity-90">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-white text-[#14281D] border border-[#7E9A8B] hover:bg-[#F2FAF5] shrink-0 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Coba Muat Ulang</span>
        </button>
      )}
    </div>
  );
}
