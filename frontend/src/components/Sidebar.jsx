import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Clock,
  Settings,
  Info,
  Wifi,
  Cpu,
  Menu,
  X,
  ArrowLeft
} from 'lucide-react';

export default function Sidebar({ isDeviceOnline, isMqttConnected, lastUpdateText }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Tepat empat menu utama sesuai instruksi Bagian 3.2
  const menuItems = [
    { to: '/dashboard/monitoring', label: 'Monitoring', icon: Activity },
    { to: '/dashboard/riwayat', label: 'Riwayat Data', icon: Clock },
    { to: '/dashboard/pengaturan', label: 'Pengaturan', icon: Settings },
    { to: '/dashboard/tentang', label: 'Tentang', icon: Info },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-emerald-100 px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-sm">
            <svg className="w-5 h-5" viewBox="0 0 48 48" fill="none">
              <path d="M7 29c7-8 13 8 20 0s13 8 20 0M7 37c7-8 13 8 20 0s13 8 20 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M23 20c0-7 5-12 13-13 0 8-4 13-12 14M22 22l10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-bold text-slate-800 text-lg">SmartAir <b className="text-emerald-600">Node</b></span>
        </Link>

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
            isDeviceOnline || isMqttConnected
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-100 text-slate-600 border-slate-200'
          }`}>
            <span className={`w-2 h-2 rounded-full ${isDeviceOnline || isMqttConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {isDeviceOnline || isMqttConnected ? 'Online' : 'Offline'}
          </span>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-emerald-100 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand & Menu */}
        <div>
          <div className="p-5 border-b border-emerald-50 flex items-center justify-between">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-left group"
              onClick={() => setMobileOpen(false)}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6" viewBox="0 0 48 48" fill="none">
                  <path d="M7 29c7-8 13 8 20 0s13 8 20 0M7 37c7-8 13 8 20 0s13 8 20 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  <path d="M23 20c0-7 5-12 13-13 0 8-4 13-12 14M22 22l10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-slate-800 block leading-tight">
                  SmartAir <span className="text-emerald-600 font-extrabold">Node</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Dashboard Pemantauan</span>
              </div>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigasi 4 Menu Dashboard */}
          <nav className="p-4 space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 font-bold'
                      : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
                </NavLink>
              );
            })}
          </nav>

          {/* Tombol kembali ke Landing Page */}
          <div className="px-4 pt-2">
            <Link
              to="/"
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Landing Page</span>
            </Link>
          </div>
        </div>

        {/* Hardware & MQTT Connection Status Card */}
        <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-green-50/40 border border-emerald-100/90 text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-600" />
              ESP32 Node
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isDeviceOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isDeviceOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
              {isDeviceOnline ? 'Terhubung' : 'Offline'}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-500 text-[11px] mb-2 pb-2 border-b border-emerald-100/60">
            <span className="flex items-center gap-1">
              <Wifi className="w-3 h-3 text-slate-400" />
              Koneksi MQTT
            </span>
            <span className={isMqttConnected ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
              {isMqttConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          <p className="text-[10px] text-slate-400 truncate">
            {lastUpdateText || 'Menunggu data sensor...'}
          </p>
        </div>
      </aside>
    </>
  );
}
