import React, { useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  MapPin,
  Bell,
  Info,
  Settings,
  Menu,
  X,
  Cpu,
  ArrowLeft,
  MoreHorizontal,
} from 'lucide-react';
import { SmartAirLogoMark } from './Header';

export default function Sidebar({
  deviceStatus,
  lastUpdateText,
  unreadNotifications = 0,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const menuItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
    { to: '/dashboard/riwayat', label: 'Riwayat Data', icon: Clock },
    { to: '/dashboard/peta', label: 'Peta Lokasi', icon: MapPin },
    { to: '/dashboard/notifikasi', label: 'Notifikasi', icon: Bell, badge: unreadNotifications },
    { to: '/dashboard/tentang', label: 'Tentang', icon: Info },
    { to: '/dashboard/pengaturan', label: 'Pengaturan', icon: Settings },
  ];

  const isRouteActive = (item) => {
    if (item.exact) {
      return location.pathname === '/dashboard' || location.pathname === '/dashboard/monitoring';
    }
    return location.pathname.startsWith(item.to);
  };

  const online = Boolean(deviceStatus?.online);
  const statusBadgeText = online
    ? 'Online'
    : deviceStatus?.status === 'offline'
    ? 'Offline'
    : 'Belum Ada Data';

  return (
    <>
      {/* Mobile Top Header */}
      <div className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#EAF8F1] border border-[#D1FAE5] flex items-center justify-center">
            <SmartAirLogoMark className="w-5 h-5" variant="green" />
          </div>
          <span className="font-extrabold text-[#1F2937] text-base">
            SmartAir <span className="text-[#059669]">Node</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              online
                ? 'bg-[#EAF8F1] text-[#047857] border-[#D1FAE5]'
                : deviceStatus?.status === 'offline'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-slate-100 text-[#6B7280] border-[#E5E7EB]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                online ? 'bg-[#059669]' : deviceStatus?.status === 'offline' ? 'bg-[#EF4444]' : 'bg-slate-400'
              }`}
            />
            {statusBadgeText}
          </span>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-[#1F2937] hover:bg-[#EAF8F1] transition-colors"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Backdrop for Mobile Drawer */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-[#1F2937]/30 backdrop-blur-sm"
        />
      )}

      {/* Desktop & Drawer Sidebar (Gaya Hijau-Putih Bersih) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-[#E5E7EB] text-[#1F2937] flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-lg lg:shadow-none ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Brand + Nav */}
        <div className="relative z-10 flex-1 overflow-y-auto">
          <div className="px-5 py-5 border-b border-[#E5E7EB] flex items-center justify-between">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] flex items-center justify-center group-hover:scale-105 transition-transform">
                <SmartAirLogoMark className="w-6 h-6" variant="green" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-[#1F2937] block leading-tight">
                  SmartAir <span className="text-[#059669]">Node</span>
                </span>
                <span className="text-[11px] text-[#6B7280] font-medium">Air Quality Monitor</span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:text-[#1F2937] hover:bg-[#EAF8F1] transition-colors"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3.5 space-y-1.5" aria-label="Menu Dashboard">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-[#059669] text-white shadow-sm font-bold'
                      : 'text-[#4B5563] hover:text-[#047857] hover:bg-[#EAF8F1]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#6B7280]'}`} />
                  <span className="flex-1">{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        active ? 'bg-white text-[#047857]' : 'bg-[#EF4444] text-white'
                      }`}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="px-4 pt-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#6B7280] hover:text-[#047857] hover:bg-[#F5FBF7] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Halaman Beranda</span>
            </Link>
          </div>
        </div>

        {/* Bottom Status Card */}
        <div className="relative z-10 p-3.5 border-t border-[#E5E7EB]/80">
          <div className="p-3.5 rounded-2xl bg-[#F5FBF7] border border-[#D1FAE5] text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#1F2937] flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#059669]" />
                ESP32 Node
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  online
                    ? 'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]'
                    : deviceStatus?.status === 'offline'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-white text-[#6B7280] border-[#E5E7EB]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    online ? 'bg-[#059669]' : deviceStatus?.status === 'offline' ? 'bg-[#EF4444]' : 'bg-slate-400'
                  }`}
                />
                {statusBadgeText}
              </span>
            </div>

            <p className="text-[10px] text-[#6B7280] truncate" title={lastUpdateText}>
              {lastUpdateText || 'Menunggu data sensor...'}
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] px-2 py-1.5 flex items-center justify-around shadow-lg"
        aria-label="Navigasi Mobile"
      >
        <NavLink
          to="/dashboard"
          className={() =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
              location.pathname === '/dashboard' || location.pathname === '/dashboard/monitoring'
                ? 'text-[#059669]'
                : 'text-[#6B7280]'
            }`
          }
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/dashboard/peta"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
              isActive ? 'text-[#059669]' : 'text-[#6B7280]'
            }`
          }
        >
          <MapPin className="w-4 h-4" />
          <span>Peta</span>
        </NavLink>

        <NavLink
          to="/dashboard/notifikasi"
          className={({ isActive }) =>
            `relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
              isActive ? 'text-[#059669]' : 'text-[#6B7280]'
            }`
          }
        >
          <Bell className="w-4 h-4" />
          {unreadNotifications > 0 && (
            <span className="absolute top-0.5 right-2 w-2 h-2 rounded-full bg-[#EF4444]" />
          )}
          <span>Notifikasi</span>
        </NavLink>

        <NavLink
          to="/dashboard/riwayat"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
              isActive ? 'text-[#059669]' : 'text-[#6B7280]'
            }`
          }
        >
          <Clock className="w-4 h-4" />
          <span>Riwayat</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold text-[#6B7280]"
        >
          <MoreHorizontal className="w-4 h-4" />
          <span>Lainnya</span>
        </button>
      </nav>
    </>
  );
}
