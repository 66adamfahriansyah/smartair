import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

export function SmartAirLogoMark({ className = 'w-8 h-8', light = false, variant = 'blue' }) {
  const isGreen = variant === 'green';
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M7 29c7-8 13 8 20 0s13 8 20 0M7 37c7-8 13 8 20 0s13 8 20 0"
        stroke={light ? '#FFFFFF' : (isGreen ? '#059669' : '#087ECA')}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M23 20c0-7 5-12 13-13 0 8-4 13-12 14M22 22l10-10"
        stroke={light ? '#BAE6FD' : (isGreen ? '#047857' : '#38BDF8')}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Header({ deviceStatus }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const statusLabel = deviceStatus?.online
    ? 'Perangkat Online'
    : deviceStatus?.status === 'offline'
    ? 'Perangkat Offline'
    : 'Menunggu Data Tersimpan';

  const statusDot = deviceStatus?.online
    ? 'bg-[#059669]'
    : deviceStatus?.status === 'offline'
    ? 'bg-[#EF4444]'
    : 'bg-slate-400';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group focus:outline-none">
          <div className="w-9 h-9 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] flex items-center justify-center group-hover:scale-105 transition-transform">
            <SmartAirLogoMark className="w-6 h-6" variant="green" />
          </div>
          <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#1F2937]">
            SmartAir <span className="text-[#059669]">Node</span>
          </span>
        </Link>

        {/* Desktop Nav: Beranda, Fitur, Tentang, Dashboard */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#6B7280]" aria-label="Navigasi utama">
          <a href="#beranda" className="hover:text-[#059669] transition-colors">
            Beranda
          </a>
          <a href="#fitur" className="hover:text-[#059669] transition-colors">
            Fitur
          </a>
          <Link to="/dashboard/tentang" className="hover:text-[#059669] transition-colors">
            Tentang
          </Link>
          <Link
            to="/dashboard"
            className="px-5 py-2 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-bold shadow-sm transition-colors"
          >
            Dashboard
          </Link>
        </nav>

        {/* Status Indicator + Mobile Menu Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EAF8F1] border border-[#D1FAE5] text-xs font-semibold text-[#047857]">
            <span className={`w-2 h-2 rounded-full ${statusDot}`} />
            <span>{statusLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-[#1F2937] hover:bg-[#EAF8F1] transition-colors"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-[#E5E7EB] px-4 py-3 space-y-2 shadow-sm">
          <a
            href="#beranda"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#1F2937] hover:bg-[#F0FAF5]"
          >
            Beranda
          </a>
          <a
            href="#fitur"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#1F2937] hover:bg-[#F0FAF5]"
          >
            Fitur
          </a>
          <Link
            to="/dashboard/tentang"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-semibold text-[#1F2937] hover:bg-[#F0FAF5]"
          >
            Tentang
          </Link>
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2.5 rounded-full text-sm font-bold text-center bg-[#059669] hover:bg-[#047857] text-white"
          >
            Dashboard
          </Link>
        </div>
      )}
    </header>
  );
}
