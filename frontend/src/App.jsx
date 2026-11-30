import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import mqtt from 'mqtt';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import LandingPage from './pages/LandingPage';
import MonitoringPage from './pages/MonitoringPage';
import HistoryPage from './pages/HistoryPage';
import SettingsPage from './pages/SettingsPage';
import AboutPage from './pages/AboutPage';
import { fetchLatestTelemetry, fetchMqttSettings, postTelemetryData } from './services/api';
import { DEFAULT_SETTINGS } from './utils/constants';

function AppContent() {
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');

  const [latestData, setLatestData] = useState(null);
  const [historyPoints, setHistoryPoints] = useState([]);
  const [isDeviceOnline, setIsDeviceOnline] = useState(false);
  const [isMqttConnected, setIsMqttConnected] = useState(false);
  const [lastSeenTime, setLastSeenTime] = useState('');

  // Pengaturan MQTT dari localStorage atau default
  const [mqttSettings, setMqttSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('smartair_mqtt_settings');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return DEFAULT_SETTINGS;
  });

  const clientRef = useRef(null);
  const lastMsgTimeRef = useRef(0);

  // 1. Fetch data awal dari MySQL (jika backend tersedia)
  const loadLatestFromDb = async () => {
    try {
      const res = await fetchLatestTelemetry();
      if (res && res.latest) {
        setLatestData(res.latest);
        setIsDeviceOnline(Boolean(res.device_online));
        if (res.latest.waktu) {
          const t = new Date(res.latest.waktu.replace(' ', 'T'));
          setLastSeenTime(t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB');
        }
      }
      if (res && res.history && Array.isArray(res.history)) {
        setHistoryPoints(res.history);
      }
    } catch (err) {
      // Backend offline atau Vercel static
    }
  };

  useEffect(() => {
    loadLatestFromDb();
    const interval = setInterval(() => {
      const now = Date.now();
      if (now - lastMsgTimeRef.current > 12000) {
        loadLatestFromDb();
      }
      if (lastMsgTimeRef.current > 0 && now - lastMsgTimeRef.current > 15000) {
        setIsDeviceOnline(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // 2. Load pengaturan MQTT dari backend / sync localStorage
  useEffect(() => {
    let isMounted = true;
    fetchMqttSettings()
      .then(res => {
        if (isMounted && res && res.settings) {
          setMqttSettings(res.settings);
          try {
            localStorage.setItem('smartair_mqtt_settings', JSON.stringify(res.settings));
          } catch (_) {}
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, []);

  // 3. Koneksi MQTT WebSocket Real-time
  useEffect(() => {
    let isSubscribed = true;

    const host = mqttSettings.broker_host || DEFAULT_SETTINGS.broker_host;
    const wsPort = mqttSettings.websocket_port || DEFAULT_SETTINGS.websocket_port;
    const topic = mqttSettings.topic_subscribe || DEFAULT_SETTINGS.topic_subscribe;
    const clientId = (mqttSettings.client_id || 'smartair_web') + '_' + Math.random().toString(16).slice(2, 8);

    if (clientRef.current) {
      clientRef.current.end(true);
    }

    const brokerUrl = `wss://${host}:${wsPort}/mqtt`;
    const client = mqtt.connect(brokerUrl, {
      clientId,
      reconnectPeriod: 4000,
      connectTimeout: 8000,
      username: mqttSettings.username || undefined,
      password: mqttSettings.password && mqttSettings.password !== '••••••••' ? mqttSettings.password : undefined
    });

    client.on('connect', () => {
      if (!isSubscribed) return;
      setIsMqttConnected(true);
      client.subscribe(topic, (err) => {
        if (err) {
          console.error('MQTT subscribe error:', err);
        }
      });
    });

    client.on('reconnect', () => {
      if (!isSubscribed) return;
      setIsMqttConnected(false);
    });

    client.on('close', () => {
      if (!isSubscribed) return;
      setIsMqttConnected(false);
    });

    client.on('error', (err) => {
      console.error('MQTT Client Error:', err);
      if (!isSubscribed) return;
      setIsMqttConnected(false);
    });

    client.on('message', async (recvTopic, message) => {
      if (!isSubscribed) return;
      if (recvTopic !== topic) return;

      try {
        const rawPayload = message.toString();
        const data = JSON.parse(rawPayload);

        lastMsgTimeRef.current = Date.now();
        setIsDeviceOnline(true);
        const now = new Date();
        const timeLabel = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
        setLastSeenTime(timeLabel);

        const formatted = {
          ...data,
          waktu: now.toISOString().replace('T', ' ').slice(0, 19),
          jam: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        };
        setLatestData(formatted);

        setHistoryPoints(prev => {
          const next = [...prev, formatted];
          return next.length > 60 ? next.slice(next.length - 60) : next;
        });

        postTelemetryData(data).catch(() => {});
      } catch (err) {
        console.error('Gagal memproses pesan MQTT:', err);
      }
    });

    clientRef.current = client;

    return () => {
      isSubscribed = false;
      if (clientRef.current) {
        clientRef.current.end(true);
        clientRef.current = null;
      }
    };
  }, [mqttSettings.broker_host, mqttSettings.websocket_port, mqttSettings.topic_subscribe]);

  const handleSettingsUpdated = (newSettings) => {
    setMqttSettings(newSettings);
    try {
      localStorage.setItem('smartair_mqtt_settings', JSON.stringify(newSettings));
    } catch (_) {}
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f2faf5] text-slate-800 font-sans selection:bg-emerald-500 selection:text-white">
      {/* 
        Ketentuan Navigasi (Bagian 3):
        - Pada Landing Page: HANYA menampilkan Header atas (2 menu: Landing Page & Dashboard Monitoring).
        - Pada Dashboard: HANYA menampilkan Sidebar di sebelah kiri (4 menu: Monitoring, Riwayat Data, Pengaturan, Tentang).
        - Header Landing Page TIDAK ditampilkan di Dashboard!
      */}
      {!isDashboard ? (
        <Header
          isDeviceOnline={isDeviceOnline}
          isMqttConnected={isMqttConnected}
        />
      ) : (
        <Sidebar
          isDeviceOnline={isDeviceOnline}
          isMqttConnected={isMqttConnected}
          lastUpdateText={lastSeenTime ? `Terakhir update ${lastSeenTime}` : 'Menunggu data...'}
        />
      )}

      {/* Main Content Area */}
      <main className={`flex-1 ${isDashboard ? 'lg:pl-64 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full transition-all' : ''}`}>
        <Routes>
          {/* Landing Page Route */}
          <Route
            path="/"
            element={
              <LandingPage
                latestData={latestData}
                isDeviceOnline={isDeviceOnline}
              />
            }
          />

          {/* Dashboard Routes dengan Sidebar Kiri */}
          <Route
            path="/dashboard/monitoring"
            element={
              <MonitoringPage
                latestData={latestData}
                historyPoints={historyPoints}
                isDeviceOnline={isDeviceOnline}
                isMqttConnected={isMqttConnected}
                lastSeenTime={lastSeenTime}
                mqttTopic={mqttSettings.topic_subscribe}
              />
            }
          />

          <Route
            path="/dashboard/riwayat"
            element={<HistoryPage />}
          />

          <Route
            path="/dashboard/pengaturan"
            element={
              <SettingsPage
                isMqttConnected={isMqttConnected}
                lastSeenTime={lastSeenTime}
                onSettingsUpdated={handleSettingsUpdated}
              />
            }
          />

          <Route
            path="/dashboard/tentang"
            element={<AboutPage />}
          />

          {/* Redirects */}
          <Route path="/dashboard" element={<Navigate to="/dashboard/monitoring" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer */}
      <footer className={`${isDashboard ? 'lg:pl-64' : ''} bg-white/70 border-t border-emerald-100 py-6 px-4 text-center text-xs text-slate-500 mt-auto`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">SmartAir Node</span>
            <span>— Sistem Monitoring Kualitas Udara Berbasis IoT</span>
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
  // Dukungan otomatis basename untuk Apache subfolder (misal /smartair_node) maupun root domain (Vercel)
  const basename = typeof window !== 'undefined' && window.location.pathname.startsWith('/smartair_node')
    ? '/smartair_node'
    : '';

  return (
    <BrowserRouter basename={basename}>
      <AppContent />
    </BrowserRouter>
  );
}
