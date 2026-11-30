import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, LayoutDashboard, Home } from 'lucide-react';

export default function Header({ isDeviceOnline, isMqttConnected }) {
  const location = useLocation();
  const isLanding = location.pathname === '/' || location.pathname === '';

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-emerald-100 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3.5 flex items-center justify-between">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <svg className="w-6 h-6" viewBox="0 0 48 48" fill="none">
              <path d="M7 29c7-8 13 8 20 0s13 8 20 0M7 37c7-8 13 8 20 0s13 8 20 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M23 20c0-7 5-12 13-13 0 8-4 13-12 14M22 22l10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">
            SmartAir <span className="text-emerald-600 font-extrabold">Node</span>
          </span>
        </Link>

        {/* 
          Ketentuan Navigasi Landing Page (Bagian 3.1):
          Pada Landing Page, header HANYA menampilkan dua menu:
          1. Landing Page (/)
          2. Dashboard Monitoring (/dashboard/monitoring)
        */}
        <nav className="flex items-center gap-2 bg-emerald-50/70 p-1.5 rounded-full border border-emerald-100/90">
          <Link
            to="/"
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition-all duration-200 flex items-center gap-1.5 ${
              isLanding
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/50'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Landing Page</span>
          </Link>

          <Link
            to="/dashboard/monitoring"
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-full text-slate-700 hover:text-emerald-700 hover:bg-emerald-100/50 transition-all duration-200 flex items-center gap-1.5"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-emerald-600" />
            <span>Dashboard Monitoring</span>
          </Link>
        </nav>

        {/* Right Status Pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            <span className={`w-2.5 h-2.5 rounded-full ${isDeviceOnline || isMqttConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
            <span className="hidden sm:inline">{isDeviceOnline || isMqttConnected ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
