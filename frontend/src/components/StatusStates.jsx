import React from 'react';
import { RefreshCw, AlertCircle, Inbox } from 'lucide-react';

export function LoadingState({ message = 'Memuat data dari server...' }) {
  return (
    <div className="bg-white rounded-2xl p-8 border border-[#E5E7EB] shadow-card flex flex-col items-center justify-center text-center">
      <div className="w-10 h-10 rounded-full bg-[#EAF8F1] text-[#059669] flex items-center justify-center mb-3 animate-spin">
        <RefreshCw className="w-5 h-5" />
      </div>
      <p className="text-sm font-semibold text-[#1F2937]">{message}</p>
    </div>
  );
}

export function EmptyState({ title = 'Belum ada data', description = 'Belum ada catatan yang tersedia untuk kriteria ini.', action = null }) {
  return (
    <div className="bg-white rounded-2xl p-8 border border-dashed border-[#D1FAE5] flex flex-col items-center justify-center text-center">
      <div className="w-11 h-11 rounded-full bg-[#F5FBF7] text-[#059669] flex items-center justify-center mb-3 border border-[#D1FAE5]">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-bold text-[#1F2937] mb-1">{title}</h3>
      <p className="text-xs text-[#6B7280] max-w-md mb-4">{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Gagal memuat data', message, onRetry = null }) {
  return (
    <div className="bg-rose-50/80 rounded-2xl p-5 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-bold text-rose-900">{title}</h3>
          <p className="text-xs text-rose-700 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-rose-100 text-rose-800 border border-rose-200 shrink-0 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Coba Lagi
        </button>
      )}
    </div>
  );
}
