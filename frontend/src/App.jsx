import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import MonitoringPage from './pages/MonitoringPage';
import HistoryPage from './pages/HistoryPage';
import MapPage from './pages/MapPage';
import NotificationsPage from './pages/NotificationsPage';
import AboutPage from './pages/AboutPage';
import SettingsPage from './pages/SettingsPage';
import { fetchHealthStatus, fetchLatestTelemetry } from './services/api';
import { DEFAULT_SYSTEM_SETTINGS, formatDateTimeId } from './utils/constants';
import { useTheme } from './hooks/useTheme';

function AppContent() {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');
  const { theme, toggleTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      const saved = window.localStorage.getItem('smartair-sidebar-collapsed');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('smartair-sidebar-collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const [selectedDeviceId, setSelectedDeviceId] = useState('all');
  const [selectedRange, setSelectedRange] = useState('24h');
  const rangeInitializedRef = useRef(false);

  const [latestData, setLatestData] = useState(null);
  const [indexMeta, setIndexMeta] = useState(null);
  const [historyPoints, setHistoryPoints] = useState([]);
  const [devices, setDevices] = useState([]);
  const [activeDevice, setActiveDevice] = useState(null);
  const [deviceStatus, setDeviceStatus] = useState({ status: 'unknown', label: 'Belum Ada Data', online: false });
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [settingsSummary, setSettingsSummary] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [healthStatus, setHealthStatus] = useState(null);

  const [loadingTelemetry, setLoadingTelemetry] = useState(false);
  const [telemetryError, setTelemetryError] = useState('');
  const [telemetryErrorCode, setTelemetryErrorCode] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadData = useCallback(async (overrideRange = null, overrideDeviceId = null) => {
    const activeRange = overrideRange ?? selectedRange;
    const activeDev = overrideDeviceId ?? selectedDeviceId;
    setLoadingTelemetry(true);

    try {
      const [telemetryRes, healthRes] = await Promise.all([
        fetchLatestTelemetry({ deviceId: activeDev, range: activeRange }),
        fetchHealthStatus().catch(() => null),
      ]);

      if (healthRes) {
        setHealthStatus(healthRes);
      }

      if (telemetryRes) {
        const serverLatest = telemetryRes.latest || null;
        setLatestData(serverLatest);
        setIndexMeta(telemetryRes.index_meta || null);
        setHistoryPoints(Array.isArray(telemetryRes.history) ? telemetryRes.history : []);
        setDevices(Array.isArray(telemetryRes.devices) ? telemetryRes.devices : []);
        setActiveDevice(telemetryRes.device || null);
        setDeviceStatus(telemetryRes.device_status || { status: 'unknown', label: 'Belum Ada Data', online: false });
        setUnreadNotifications(Number(telemetryRes.unread_notifications || 0));

        if (telemetryRes.settings_summary) {
          setSettingsSummary((prev) => ({ ...prev, ...telemetryRes.settings_summary }));
          if (!rangeInitializedRef.current && telemetryRes.settings_summary.default_chart_range) {
            rangeInitializedRef.current = true;
            setSelectedRange(telemetryRes.settings_summary.default_chart_range);
          }
        }
        setTelemetryError('');
        setTelemetryErrorCode('');
      }
    } catch (err) {
      const healthFallback = await fetchHealthStatus().catch(() => null);
      if (healthFallback) {
        setHealthStatus(healthFallback);
      }
      setTelemetryError(err.message || 'Gagal menghubungi backend API.');
      setTelemetryErrorCode(err.code || '');
    } finally {
      setLoadingTelemetry(false);
    }
  }, [selectedRange, selectedDeviceId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (telemetryErrorCode === 'DB_NOT_CONFIGURED') {
      return undefined;
    }
    const intervalMs = Math.max(3000, (Number(settingsSummary.refresh_interval_sec) || 10) * 1000);
    const timer = setInterval(() => {
      loadData();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [loadData, settingsSummary.refresh_interval_sec, telemetryErrorCode]);

  useEffect(() => {
    if (!isDashboard) return undefined;
    const ticker = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(ticker);
  }, [isDashboard]);

  const handleRangeChange = (nextRange) => {
    rangeInitializedRef.current = true;
    setSelectedRange(nextRange);
    loadData(nextRange, selectedDeviceId);
  };

  const handleDeviceChange = (nextDeviceId) => {
    setSelectedDeviceId(nextDeviceId);
    loadData(selectedRange, nextDeviceId);
  };

  const handleSettingsSaved = (newSettings) => {
    setSettingsSummary((prev) => ({ ...prev, ...newSettings }));
    loadData();
  };

  const lastUpdateText = (() => {
    if (!latestData?.measured_at) return 'Menunggu data sensor...';
    const dt = new Date(latestData.measured_at);
    const baseText = `Update ${formatDateTimeId(latestData.measured_at)}`;
    if (Number.isNaN(dt.getTime())) return baseText;
    const diffSec = Math.max(0, Math.floor((nowMs - dt.getTime()) / 1000));
    if (diffSec < 60) return `${baseText} · ${diffSec} dtk lalu`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${baseText} · ${diffMin} mnt lalu`;
    return baseText;
  })();

  const sidebarOffsetClass = sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[244px]';

  return (
    <div className="min-h-dvh flex flex-col font-sans bg-[#F2FAF5] text-[#14281D]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#15803D] focus:text-white focus:font-semibold focus:text-sm"
      >
        Langsung ke konten utama
      </a>

      {!isDashboard ? (
        <Header deviceStatus={deviceStatus} />
      ) : (
        <Sidebar
          deviceStatus={deviceStatus}
          lastUpdateText={lastUpdateText}
          unreadNotifications={unreadNotifications}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
        />
      )}

      <main
        id="main-content"
        className={`flex-1 transition-[padding] duration-200 ${
          isDashboard ? `${sidebarOffsetClass} pb-24 sm:pb-8` : ''
        }`}
      >
        <div
          className={
            isDashboard
              ? `max-w-[1360px] mx-auto w-full ${
                  settingsSummary.display_density === 'compact'
                    ? 'px-4 py-4 sm:px-6 sm:py-5 lg:px-8'
                    : 'px-4 py-5 sm:px-6 sm:py-6 lg:px-10 xl:px-12 lg:py-8'
                }`
              : ''
          }
        >
          <Routes>
            <Route
              path="/"
              element={
                <LandingPage
                  latestData={latestData}
                  deviceStatus={deviceStatus}
                  theme={theme}
                />
              }
            />

            <Route
              path="/dashboard"
              element={
                <MonitoringPage
                  latestData={latestData}
                  indexMeta={indexMeta}
                  historyPoints={historyPoints}
                  devices={devices}
                  activeDevice={activeDevice}
                  selectedDeviceId={selectedDeviceId}
                  onChangeDeviceId={handleDeviceChange}
                  selectedRange={selectedRange}
                  onChangeRange={handleRangeChange}
                  deviceStatus={deviceStatus}
                  healthStatus={healthStatus}
                  lastUpdateText={lastUpdateText}
                  loading={loadingTelemetry}
                  error={telemetryError}
                  errorCode={telemetryErrorCode}
                  onRefresh={() => loadData()}
                  theme={theme}
                />
              }
            />

            <Route path="/dashboard/monitoring" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard/riwayat" element={<HistoryPage theme={theme} />} />
            <Route path="/dashboard/peta" element={<MapPage />} />
            <Route
              path="/dashboard/notifikasi"
              element={<NotificationsPage onUnreadCountChange={setUnreadNotifications} />}
            />
            <Route path="/dashboard/tentang" element={<AboutPage />} />
            <Route
              path="/dashboard/pengaturan"
              element={
                <SettingsPage
                  healthStatus={healthStatus}
                  onSettingsSaved={handleSettingsSaved}
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>

      <footer
        className={`border-t border-[#DDE8E2] bg-white py-5 text-xs text-[#3D5347] mt-auto transition-[padding] duration-200 ${
          isDashboard ? `${sidebarOffsetClass} hidden sm:block` : ''
        }`}
      >
        <div
          className={`${
            isDashboard
              ? 'max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12'
              : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'
          } flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left`}
        >
          <p className="font-medium text-[#3D5347]">
            Project Based Learning (PBL) · Tema Smart City
          </p>
          <p className="font-medium text-[#3D5347]">
            &copy; 2026 Smart Air Node. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
