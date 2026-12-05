import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import { DashboardAtmosphere } from './components/AtmosphereBg';
import LandingPage from './pages/LandingPage';
import MonitoringPage from './pages/MonitoringPage';
import HistoryPage from './pages/HistoryPage';
import MapPage from './pages/MapPage';
import NotificationsPage from './pages/NotificationsPage';
import AboutPage from './pages/AboutPage';
import SettingsPage from './pages/SettingsPage';
import { fetchHealthStatus, fetchLatestTelemetry } from './services/api';
import { DEFAULT_SYSTEM_SETTINGS, formatDateTimeId } from './utils/constants';

function AppContent() {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');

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

  // Polling sesuai interval yang dikonfigurasi pada database (Pengaturan)
  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (telemetryErrorCode === 'DB_NOT_CONFIGURED') {
      return undefined;
    }
    const intervalMs = Math.max(5000, (Number(settingsSummary.refresh_interval_sec) || 10) * 1000);
    const timer = setInterval(() => {
      loadData();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [loadData, settingsSummary.refresh_interval_sec, telemetryErrorCode]);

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

  const lastUpdateText = latestData?.measured_at
    ? `Update ${formatDateTimeId(latestData.measured_at)}`
    : 'Menunggu data sensor...';

  return (
    <div
      className="min-h-screen flex flex-col font-sans relative bg-[#EAF8F1] text-[#1F2937]"
    >
      {isDashboard && <DashboardAtmosphere />}
      {!isDashboard ? (
        <Header deviceStatus={deviceStatus} />
      ) : (
        <Sidebar
          deviceStatus={deviceStatus}
          lastUpdateText={lastUpdateText}
          unreadNotifications={unreadNotifications}
        />
      )}

      <main
        className={`relative z-10 flex-1 ${
          isDashboard
            ? `lg:pl-64 ${settingsSummary.display_density === 'compact' ? 'p-3 sm:p-5' : 'p-4 sm:p-6 lg:p-8'} max-w-[1440px] mx-auto w-full`
            : ''
        }`}
      >
        <Routes>
          <Route
            path="/"
            element={
              <LandingPage
                latestData={latestData}
                deviceStatus={deviceStatus}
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
                loading={loadingTelemetry}
                error={telemetryError}
                errorCode={telemetryErrorCode}
                onRefresh={() => loadData()}
              />
            }
          />

          <Route path="/dashboard/monitoring" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard/riwayat" element={<HistoryPage />} />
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
      </main>

      <footer
        className={`relative z-10 ${
          isDashboard
            ? 'lg:pl-64 hidden lg:block bg-white/90 backdrop-blur-md border-t border-[#E5E7EB]'
            : 'bg-white border-t border-[#D1FAE5]'
        } py-5 px-4 text-xs text-[#6B7280] mt-auto`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-[#065F46]">
              SmartAir Node
            </span>
            <span>— Monitoring Kualitas Udara IoT</span>
          </div>
          <div>
            <span>Kelompok 5 • 2 TRI C • Politeknik Elektronika Negeri Surabaya</span>
          </div>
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
