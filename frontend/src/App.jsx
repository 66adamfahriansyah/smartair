import React, { useState, useEffect, useRef } from 'react';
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

export default function App() {
  const [activeTab, setActiveTab] = useState('beranda');
  const [latestData, setLatestData] = useState(null);
  const [historyPoints, setHistoryPoints] = useState([]);
  const [isDeviceOnline, setIsDeviceOnline] = useState(false);
  const [isMqttConnected, setIsMqttConnected] = useState(false);
  const [lastSeenTime, setLastSeenTime] = useState('');
  const [mqttSettings, setMqttSettings] = useState(DEFAULT_SETTINGS);

  const clientRef = useRef(null);
  const lastMsgTimeRef = useRef(0);

  // 1. Initial fetch of latest telemetry from MySQL
  const loadLatestFromDb = async () => {
    try {
      const res = await fetchLatestTelemetry();
      if (res.latest) {
        setLatestData(res.latest);
        setIsDeviceOnline(Boolean(res.device_online));
        if (res.latest.waktu) {
          const t = new Date(res.latest.waktu.replace(' ', 'T'));
          setLastSeenTime(t.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB');
        }
      }
      if (res.history && Array.isArray(res.history)) {
        setHistoryPoints(res.history);
      }
    } catch (err) {
      console.warn('Gagal memuat telemetry awal dari database:', err);
    }
  };

  useEffect(() => {
    loadLatestFromDb();
    // Poll DB every 5s if MQTT is idle or disconnected
    const interval = setInterval(() => {
      const now = Date.now();
      if (now - lastMsgTimeRef.current > 12000) {
        loadLatestFromDb();
      }
      // Check offline status
      if (lastMsgTimeRef.current > 0 && now - lastMsgTimeRef.current > 15000) {
        setIsDeviceOnline(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // 2. Load MQTT settings and establish WebSocket MQTT connection
  useEffect(() => {
    let isSubscribed = true;

    async function setupMqtt() {
      try {
        const res = await fetchMqttSettings();
        if (!isSubscribed) return;
        const s = res.settings || DEFAULT_SETTINGS;
        setMqttSettings(s);

        const host = s.broker_host || DEFAULT_SETTINGS.broker_host;
        const wsPort = s.websocket_port || DEFAULT_SETTINGS.websocket_port;
        const topic = s.topic_subscribe || DEFAULT_SETTINGS.topic_subscribe;
        const clientId = (s.client_id || 'smartair_web') + '_' + Math.random().toString(16).slice(2, 8);

        // Disconnect existing client
        if (clientRef.current) {
          clientRef.current.end(true);
        }

        const brokerUrl = `wss://${host}:${wsPort}/mqtt`;
        const client = mqtt.connect(brokerUrl, {
          clientId,
          reconnectPeriod: 4000,
          connectTimeout: 8000,
          username: s.username || undefined,
          password: s.password && s.password !== '••••••••' ? s.password : undefined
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

            // Update live state
            lastMsgTimeRef.current = Date.now();
            setIsDeviceOnline(true);
            const now = new Date();
            const timeLabel = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
            setLastSeenTime(timeLabel);

            // Format telemetry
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

            // Persist to MySQL via PHP API
            postTelemetryData(data).catch(err => {
              console.warn('Gagal menyimpan telemetry ke database:', err);
            });
          } catch (err) {
            console.error('Gagal memproses pesan MQTT:', err);
          }
        });

        clientRef.current = client;
      } catch (err) {
        console.warn('Gagal menginisialisasi MQTT:', err);
      }
    }

    setupMqtt();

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
  };

  const isLandingPage = activeTab === 'beranda';

  return (
    <div className="min-h-screen flex flex-col bg-[#f2faf5] text-slate-800 font-sans selection:bg-emerald-500 selection:text-white">
      {/* 
        Header Layout Logic (as specifically requested):
        - When on Landing Page ('beranda'): Top Header.
        - When user clicks 'Mulai Monitoring' or is in dashboard tabs: Left Sidebar Layout!
      */}
      {isLandingPage ? (
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isDeviceOnline={isDeviceOnline}
          isMqttConnected={isMqttConnected}
        />
      ) : (
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isDeviceOnline={isDeviceOnline}
          isMqttConnected={isMqttConnected}
          lastUpdateText={lastSeenTime ? `Terakhir update ${lastSeenTime}` : 'Menunggu data...'}
        />
      )}

      {/* Main Content Area */}
      <main className={`flex-1 ${!isLandingPage ? 'lg:pl-64 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full transition-all' : ''}`}>
        {activeTab === 'beranda' && (
          <LandingPage
            onStartMonitoring={() => setActiveTab('monitoring')}
            onLearnMore={() => setActiveTab('tentang')}
            latestData={latestData}
            isDeviceOnline={isDeviceOnline}
          />
        )}

        {activeTab === 'monitoring' && (
          <MonitoringPage
            latestData={latestData}
            historyPoints={historyPoints}
            isDeviceOnline={isDeviceOnline}
            isMqttConnected={isMqttConnected}
            lastSeenTime={lastSeenTime}
            mqttTopic={mqttSettings.topic_subscribe}
          />
        )}

        {activeTab === 'riwayat' && <HistoryPage />}

        {activeTab === 'pengaturan' && (
          <SettingsPage
            isMqttConnected={isMqttConnected}
            lastSeenTime={lastSeenTime}
            onSettingsUpdated={handleSettingsUpdated}
          />
        )}

        {activeTab === 'tentang' && <AboutPage />}
      </main>

      {/* Footer (for all views) */}
      <footer className={`${!isLandingPage ? 'lg:pl-64' : ''} bg-white/70 border-t border-emerald-100 py-6 px-4 text-center text-xs text-slate-500 mt-auto`}>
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
