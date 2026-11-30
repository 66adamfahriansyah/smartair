import React from 'react';
import {
  BarChart2,
  Leaf,
  Wind,
  CloudRain,
  Thermometer,
  Droplets,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  Cpu,
  Clock,
  Radio,
  Info
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import VisitorMap from '../components/VisitorMap';
import { getPm25Status, getTemperatureStatus, getHumidityStatus, getGasStatus } from '../utils/constants';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function MonitoringPage({
  latestData,
  historyPoints = [],
  isDeviceOnline,
  isMqttConnected,
  lastSeenTime,
  mqttTopic
}) {
  // Extract values safely
  const pm25 = latestData?.pm25 !== null && latestData?.pm25 !== undefined ? Number(latestData.pm25) : null;
  const suhu = latestData?.suhu !== null && latestData?.suhu !== undefined ? Number(latestData.suhu) : null;
  const hum = latestData?.kelembapan !== null && latestData?.kelembapan !== undefined ? Number(latestData.kelembapan) : null;
  const gasPpm = latestData?.gas_ppm !== null && latestData?.gas_ppm !== undefined ? Number(latestData.gas_ppm) : null;
  const mqIndeks = latestData?.mq_indeks !== null && latestData?.mq_indeks !== undefined ? Number(latestData.mq_indeks) : null;
  const mqAdc = latestData?.mq_adc !== null && latestData?.mq_adc !== undefined ? Number(latestData.mq_adc) : null;
  const skorPolusi = latestData?.skor_polusi !== null && latestData?.skor_polusi !== undefined ? Number(latestData.skor_polusi) : (pm25 ? Math.min(100, Math.round((pm25 / 150) * 100)) : 68);

  const pm25Status = getPm25Status(pm25);
  const tempStatus = getTemperatureStatus(suhu);
  const humStatus = getHumidityStatus(hum);
  const gasStatus = getGasStatus(mqIndeks, mqAdc, gasPpm);

  // Status index text
  const airConditionLabel = skorPolusi <= 33 ? 'Baik' : (skorPolusi <= 66 ? 'Sedang' : 'Tinggi');

  // Chart configuration with 3 lines matching mockup
  const chartLabels = historyPoints.length > 0
    ? historyPoints.map(p => p.jam || p.label || p.waktu?.slice(11, 16) || '')
    : ['13:00', '13:10', '13:20', '13:30', '13:40'];

  const chartData = {
    labels: chartLabels,
    datasets: [
      {
        label: 'PM2.5',
        data: historyPoints.length > 0 ? historyPoints.map(p => p.pm25) : [20, 24, 22, 25, 24],
        borderColor: '#16a34a', // Emerald Green
        backgroundColor: 'rgba(22, 163, 74, 0.08)',
        borderWidth: 2.5,
        pointRadius: 3,
        pointBackgroundColor: '#16a34a',
        tension: 0.3,
        fill: false,
      },
      {
        label: 'Suhu (°C)',
        data: historyPoints.length > 0 ? historyPoints.map(p => p.suhu) : [29.5, 30.2, 30.0, 30.5, 30.2],
        borderColor: '#f59e0b', // Amber / Orange
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        borderWidth: 2.5,
        pointRadius: 3,
        pointBackgroundColor: '#f59e0b',
        tension: 0.3,
        fill: false,
      },
      {
        label: 'Kelembapan (%)',
        data: historyPoints.length > 0 ? historyPoints.map(p => p.kelembapan) : [72, 71, 70, 73, 71],
        borderColor: '#0284c7', // Sky Blue
        backgroundColor: 'rgba(2, 132, 199, 0.08)',
        borderWidth: 2.5,
        pointRadius: 3,
        pointBackgroundColor: '#0284c7',
        tension: 0.3,
        fill: false,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: '#64748b' }
      },
      y: {
        min: 0,
        max: 150,
        ticks: { stepSize: 50, font: { size: 11 }, color: '#64748b' },
        grid: { color: 'rgba(226, 232, 240, 0.6)' }
      }
    },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          font: { size: 12, weight: '600' },
          color: '#334155'
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.9)',
        padding: 10,
        titleFont: { size: 12, weight: 'bold' },
        bodyFont: { size: 12 }
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
          <BarChart2 className="w-6 h-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
          Monitoring Kualitas Udara
        </h1>
      </div>

      {/* Top Grid: Circular Gauge + 4 Metric Cards + Hardware Status Column */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        {/* Left: Circular Air Quality Gauge Card (3 cols on desktop) */}
        <div className="lg:col-span-3 bg-white/95 rounded-2xl p-6 border border-emerald-100 shadow-card flex flex-col items-center justify-between text-center relative overflow-hidden">
          <div className="w-full text-left mb-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Indeks Polusi</span>
          </div>

          {/* Circular Progress Gauge */}
          <div className="relative w-44 h-44 my-2 flex items-center justify-center">
            {/* SVG Ring Progress */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="#e2e8f0"
                strokeWidth="8"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="#22c55e"
                strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - (skorPolusi / 100))}`}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-1000 ease-out"
              />
            </svg>

            {/* Inner Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-4xl font-extrabold text-slate-800 tracking-tight">
                {skorPolusi}%
              </span>
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mt-1">
                <Leaf className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Condition Pill */}
          <div className="w-full mt-2">
            <span className="inline-block w-full py-1.5 px-4 rounded-xl text-sm font-bold bg-emerald-100/80 text-emerald-800 border border-emerald-200">
              {airConditionLabel}
            </span>
            <p className="text-[11px] text-slate-400 mt-2">
              Berdasarkan estimasi PM2.5 real-time
            </p>
          </div>
        </div>

        {/* Center: 4 Sensor Metric Cards (2x2 Grid) (6 cols on desktop) */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* 1. PM2.5 */}
          <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">PM2.5</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                {pm25 !== null ? pm25.toFixed(0) : '--'}{' '}
                <span className="text-sm font-semibold text-slate-500">µg/m³</span>
              </div>
              <div className="mt-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${pm25Status.color}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${pm25Status.dot}`}></span>
                  {pm25Status.label}
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shrink-0">
              <Wind className="w-6 h-6" />
            </div>
          </div>

          {/* 2. Gas (MQ-135) */}
          <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Gas (MQ-135)</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                {gasPpm !== null ? `${gasPpm.toFixed(0)} ` : (mqIndeks !== null ? `${mqIndeks} ` : '-- ')}
                <span className="text-sm font-semibold text-slate-500">{gasPpm !== null ? 'ppm' : 'indeks'}</span>
              </div>
              <div className="mt-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${gasStatus.color}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${gasStatus.dot}`}></span>
                  {gasStatus.label}
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200 shrink-0">
              <CloudRain className="w-6 h-6" />
            </div>
          </div>

          {/* 3. Suhu */}
          <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Suhu</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                {suhu !== null ? suhu.toFixed(1) : '--'}{' '}
                <span className="text-sm font-semibold text-slate-500">°C</span>
              </div>
              <div className="mt-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tempStatus.color}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${tempStatus.dot}`}></span>
                  {tempStatus.label}
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100 shrink-0">
              <Thermometer className="w-6 h-6" />
            </div>
          </div>

          {/* 4. Kelembapan */}
          <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-1">Kelembapan</span>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">
                {hum !== null ? hum.toFixed(0) : '--'}{' '}
                <span className="text-sm font-semibold text-slate-500">%</span>
              </div>
              <div className="mt-3">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${humStatus.color}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${humStatus.dot}`}></span>
                  {humStatus.label}
                </span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
              <Droplets className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Right Column: Hardware Status Card & MQTT Connection Card (3 cols on desktop) */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Status Perangkat */}
          <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Status Perangkat
              </span>
            </div>

            <div className="my-2 flex flex-col items-center justify-center text-center">
              {/* Circular ESP32 badge */}
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-emerald-700 mb-2 shadow-inner">
                <Cpu className="w-8 h-8" />
              </div>
              <p className="text-[11px] font-semibold text-slate-400">ESP32 Node</p>
              <h4 className={`text-xl font-extrabold ${isDeviceOnline ? 'text-emerald-600' : 'text-slate-500'}`}>
                {isDeviceOnline ? 'Terhubung' : 'Offline'}
              </h4>
              <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {lastSeenTime ? `Terakhir Update ${lastSeenTime}` : 'Belum ada data'}
              </p>
            </div>
          </div>

          {/* Koneksi MQTT */}
          <div className="bg-white/95 rounded-2xl p-4 border border-emerald-100 shadow-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                  <Wifi className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Koneksi MQTT</p>
                  <p className="text-[10px] text-slate-400 truncate max-w-[130px]" title={mqttTopic}>
                    {mqttTopic || 'broker.hivemq.com'}
                  </p>
                </div>
              </div>

              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                isMqttConnected
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isMqttConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                {isMqttConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Parameter Chart & Visitor Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Parameter Line Chart (Mockup bottom) (7 cols) */}
        <div className="lg:col-span-7 bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold text-slate-800 text-base">Grafik Parameter</h3>
              <p className="text-xs text-slate-400">Tren pembacaan PM2.5, Suhu, dan Kelembapan terkini</p>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* Right: Visitor Map using Leaflet & OpenStreetMap (5 cols) */}
        <div className="lg:col-span-5">
          <VisitorMap />
        </div>
      </div>
    </div>
  );
}
