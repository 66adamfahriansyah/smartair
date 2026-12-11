import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import smartAirLogo from '../assets/logo.png';

export function SmartAirLogoMark({ className = 'h-10 w-auto', alt = 'SmartAir Node' }) {
  return (
    <img
      src={smartAirLogo}
      alt={alt}
      draggable={false}
      className={`${className} object-contain select-none`}
    />
  );
}

export default function Header({ deviceStatus }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const online = Boolean(deviceStatus?.online);
  const statusLabel = online
    ? 'Online'
    : deviceStatus?.status === 'offline'
    ? 'Offline'
    : 'Menunggu Data';

  const statusChipClass = online
    ? 'chip-good'
    : deviceStatus?.status === 'offline'
    ? 'chip-crit'
    : 'chip-neutral';

  const statusDotClass = online
    ? 'dot-good'
    : deviceStatus?.status === 'offline'
    ? 'dot-crit'
    : 'dot-neutral';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#DDE8E2] select-none caret-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] shrink-0"
          aria-label="SmartAir Node Beranda"
        >
          <SmartAirLogoMark className="h-14 sm:h-16 w-auto" />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#14281D]" aria-label="Navigasi beranda">
          <a href="#beranda" className="py-2 hover:text-[#15803D] transition-colors">
            Beranda
          </a>
          <a href="#cara-kerja" className="py-2 hover:text-[#15803D] transition-colors">
            Cara Kerja
          </a>
          <a href="#spesifikasi" className="py-2 hover:text-[#15803D] transition-colors">
            Perangkat
          </a>
          <Link to="/dashboard/tentang" className="py-2 hover:text-[#15803D] transition-colors">
            Tentang
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold border ${statusChipClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusDotClass}`} aria-hidden="true" />
            <span>{statusLabel}</span>
          </div>

          <Link
            to="/dashboard"
            className="hidden md:inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-sm transition-colors"
          >
            Dashboard
          </Link>

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[#7E9A8B] bg-white text-[#14281D] hover:bg-[#E6F5EC] text-xs font-semibold transition-colors"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-landing-nav"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-landing-nav"
          aria-label="Navigasi mobile beranda"
          className="md:hidden bg-white border-t border-[#DDE8E2] px-4 py-3 space-y-1.5 shadow-sm"
        >
          <a
            href="#beranda"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#14281D] hover:bg-[#E6F5EC]"
          >
            Beranda
          </a>
          <a
            href="#cara-kerja"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#14281D] hover:bg-[#E6F5EC]"
          >
            Cara Kerja
          </a>
          <a
            href="#spesifikasi"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#14281D] hover:bg-[#E6F5EC]"
          >
            Perangkat
          </a>
          <Link
            to="/dashboard/tentang"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-semibold text-[#14281D] hover:bg-[#E6F5EC]"
          >
            Tentang
          </Link>
          <div className="pt-2 border-t border-[#DDE8E2]">
            <Link
              to="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center min-h-[44px] px-4 rounded-full text-sm font-semibold bg-[#15803D] hover:bg-[#166534] text-white"
            >
              Mulai Monitoring
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
