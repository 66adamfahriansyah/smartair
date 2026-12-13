import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  MapPin,
  Bell,
  BookOpen,
  Settings,
  Menu,
  X,
  Cpu,
  ArrowLeft,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { SmartAirLogoMark } from './Header';

export default function Sidebar({
  deviceStatus,
  lastUpdateText,
  unreadNotifications = 0,
  collapsed = true,
  onToggleCollapse,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const mobileTriggerRef = useRef(null);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const navGroups = [
    {
      heading: 'Pemantauan',
      items: [
        { to: '/dashboard', label: 'Monitoring', shortLabel: 'Pantau', icon: LayoutDashboard, exact: true },
        { to: '/dashboard/riwayat', label: 'Riwayat Data', shortLabel: 'Riwayat', icon: Clock },
        { to: '/dashboard/peta', label: 'Peta Lokasi', shortLabel: 'Peta', icon: MapPin },
        { to: '/dashboard/notifikasi', label: 'Notifikasi', shortLabel: 'Alert', icon: Bell, badge: unreadNotifications },
      ],
    },
    {
      heading: 'Sistem',
      items: [
        { to: '/dashboard/pengaturan', label: 'Pengaturan', shortLabel: 'Atur', icon: Settings },
        { to: '/dashboard/tentang', label: 'Tentang', shortLabel: 'Info', icon: BookOpen },
      ],
    },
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
    : 'Menunggu';

  const statusChipClass = online
    ? 'bg-[#E6F5EC] text-[#115E31] border-[#B2DFC4]'
    : deviceStatus?.status === 'offline'
    ? 'bg-[#FCEAE8] text-[#8E1C13] border-[#E8AFA9]'
    : 'bg-[#EDF3F0] text-[#3D5347] border-[#CFE5D8]';

  const statusDotClass = online
    ? 'bg-[#15803D]'
    : deviceStatus?.status === 'offline'
    ? 'bg-[#DC2626]'
    : 'bg-[#6E8578]';

  return (
    <>
      {/* Mobile & Tablet Top Bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-white border-b border-[#DDE8E2] px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] shrink-0"
          aria-label="SmartAir Node Beranda"
        >
          <SmartAirLogoMark className="h-9 w-auto" />
        </Link>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusChipClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusDotClass}`} aria-hidden="true" />
            <span>{statusBadgeText}</span>
          </span>

          <button
            ref={mobileTriggerRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-[#7E9A8B] bg-white text-[#14281D] hover:bg-[#F2FAF5] text-xs font-semibold transition-colors"
            aria-expanded={mobileOpen}
            aria-controls="dashboard-drawer"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => {
            setMobileOpen(false);
            mobileTriggerRef.current?.focus();
          }}
          className="lg:hidden fixed inset-0 z-40 bg-[#14281D]/35 backdrop-blur-sm"
          aria-hidden="true"
        />
      )}

      {/* Desktop Collapsible Icon-Rail & Mobile Drawer */}
      <aside
        id="dashboard-drawer"
        aria-label="Navigasi Dashboard SmartAir Node"
        className={`fixed top-0 bottom-0 left-0 z-50 bg-white border-r border-[#DDE8E2] text-[#14281D] flex flex-col justify-between transition-[transform,width] duration-200 ease-out shadow-overlay lg:shadow-none ${
          collapsed ? 'w-64 lg:w-[72px]' : 'w-64 lg:w-[244px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {/* Brand Logo Header */}
          <div
            className={`h-16 border-b border-[#DDE8E2] flex items-center ${
              collapsed ? 'justify-between px-4 lg:justify-center lg:px-2' : 'justify-between px-4'
            }`}
          >
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 min-h-[44px] min-w-0"
              aria-label="SmartAir Node Beranda"
              title="SmartAir Node: Monitoring Udara Berbasis IoT"
            >
              <SmartAirLogoMark
                className={collapsed ? 'h-9 w-12 lg:mx-auto shrink-0' : 'h-9 w-auto shrink-0'}
              />
              <span
                className={`text-[11px] font-semibold leading-tight text-[#3D5347] ${
                  collapsed ? 'lg:hidden' : ''
                }`}
              >
                Monitoring Udara
                <br />
                Berbasis IoT
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                mobileTriggerRef.current?.focus();
              }}
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-[#3D5347] hover:text-[#14281D] hover:bg-[#F2FAF5]"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation Groups */}
          <nav className="p-3 space-y-5" aria-label="Menu Dashboard">
            {navGroups.map((group) => (
              <div key={group.heading} className="space-y-1.5">
                <p
                  className={`px-3 pb-1 text-[11px] font-bold text-[#3D5347] ${
                    collapsed ? 'lg:hidden' : ''
                  }`}
                >
                  {group.heading}
                </p>
                {collapsed && (
                  <div className="hidden lg:block h-px bg-[#E6F5EC] mx-2 my-2" aria-hidden="true" />
                )}

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex items-center min-h-[44px] rounded-xl text-sm transition-colors ${
                        collapsed
                          ? 'gap-3 px-3 lg:justify-center lg:px-0 lg:mx-auto lg:w-11 lg:h-11'
                          : 'gap-3 px-3'
                      } ${
                        active
                          ? 'bg-[#15803D] text-white font-bold shadow-sm'
                          : 'text-[#3D5347] font-semibold hover:text-[#14281D] hover:bg-[#E6F5EC]'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 shrink-0 ${
                          active ? 'text-white' : 'text-[#3D5347] group-hover:text-[#15803D]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className={`flex-1 truncate ${collapsed ? 'lg:hidden' : ''}`}>
                        {item.label}
                      </span>
                      {item.badge > 0 && (
                        <span
                          className={`font-tabular text-[10px] font-bold rounded-full ${
                            collapsed
                              ? 'px-1.5 py-0.5 lg:absolute lg:top-1 lg:right-1 lg:min-w-[16px] lg:h-4 lg:flex lg:items-center lg:justify-center lg:px-1 bg-[#DC2626] text-white'
                              : active
                              ? 'px-2 py-0.5 bg-white text-[#15803D]'
                              : 'px-2 py-0.5 bg-[#DC2626] text-white'
                          }`}
                        >
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Back to Landing */}
          <div className="px-2.5 pt-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              title={collapsed ? 'Kembali ke Beranda' : undefined}
              aria-label="Kembali ke Beranda"
              className={`flex items-center min-h-[44px] rounded-xl text-xs font-semibold text-[#3D5347] hover:text-[#15803D] hover:bg-[#F2FAF5] transition-colors ${
                collapsed ? 'gap-2.5 px-3 lg:justify-center lg:px-0 lg:mx-auto lg:w-11' : 'gap-2.5 px-3'
              }`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className={collapsed ? 'lg:hidden' : ''}>Halaman Beranda</span>
            </Link>
          </div>
        </div>

        {/* Bottom Status + Desktop Expand/Collapse Toggle */}
        <div className="p-3 border-t border-[#DDE8E2] space-y-2.5">
          <div
            className={`p-3 rounded-xl bg-[#F2FAF5] border border-[#DDE8E2] text-xs space-y-1.5 ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#14281D] inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
                <span>ESP32 Node</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusChipClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} aria-hidden="true" />
                <span>{statusBadgeText}</span>
              </span>
            </div>
            <p className="text-[11px] font-tabular font-medium text-[#14281D] leading-snug" title={lastUpdateText}>
              {lastUpdateText || 'Menunggu data sensor...'}
            </p>
          </div>

          {collapsed && (
            <div
              className="hidden lg:flex justify-center py-1"
              title={`ESP32 Node: ${statusBadgeText} (${lastUpdateText || 'Menunggu data'})`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${statusDotClass}`} aria-hidden="true" />
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            className={`hidden lg:flex items-center min-h-[44px] w-full rounded-xl border border-[#7E9A8B] bg-white hover:bg-[#F2FAF5] text-[#14281D] text-xs font-semibold transition-colors ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3.5'
            }`}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Perlebar sidebar untuk melihat nama menu' : 'Kecilkan sidebar'}
            title={collapsed ? 'Perlebar menu' : 'Kecilkan menu'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            ) : (
              <>
                <span>Kecilkan Menu</span>
                <PanelLeftClose className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#CFE5D8] px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-around gap-1"
        aria-label="Navigasi cepat mobile"
      >
        {[
          { to: '/dashboard', label: 'Pantau', icon: LayoutDashboard, exact: true },
          { to: '/dashboard/riwayat', label: 'Riwayat', icon: Clock },
          { to: '/dashboard/peta', label: 'Peta', icon: MapPin },
          { to: '/dashboard/notifikasi', label: 'Alert', icon: Bell, badge: unreadNotifications },
        ].map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-w-[52px] min-h-[44px] px-2 py-1 rounded-xl text-[11px] font-semibold transition-colors ${
                active ? 'text-[#15803D] bg-[#E6F5EC]' : 'text-[#3D5347] hover:text-[#14281D]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span className="mt-0.5">{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-[#DC2626]" aria-hidden="true" />
              )}
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center min-w-[52px] min-h-[44px] px-2 py-1 rounded-xl text-[11px] font-semibold text-[#3D5347] hover:text-[#14281D]"
          aria-label="Buka menu lainnya"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span className="mt-0.5">Menu</span>
        </button>
      </nav>
    </>
  );
}
