import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  BarChart3,
  Wifi,
  ArrowRight,
  ShieldCheck,
  RotateCw,
  Cpu,
  Layers,
  CheckCircle2,
  Boxes
} from 'lucide-react';
import SmartAirNode3D from '../components/SmartAirNode3D';

export default function LandingPage({ latestData, isDeviceOnline }) {
  const modelSectionRef = useRef(null);

  const scrollToModel = () => {
    if (modelSectionRef.current) {
      modelSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Background Hero Layer */}
      <div className="relative min-h-[640px] bg-gradient-to-b from-[#eaf8f0] via-[#edf7f2] to-[#f2faf5] pt-8 pb-16 px-4 sm:px-6 lg:px-8">
        {/* Subtle decorative glow elements */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none overflow-hidden opacity-30">
          <div className="absolute top-10 right-10 w-96 h-96 rounded-full bg-emerald-300/30 blur-3xl" />
          <div className="absolute bottom-10 left-10 w-80 h-80 rounded-full bg-green-200/40 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left Column: Headlines & Call to Action */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/90 border border-emerald-300 text-emerald-800 text-xs font-semibold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
              Sistem IoT Pemantauan Kualitas Udara
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-slate-800 tracking-tight leading-[1.15]">
              Kenali Kualitas Udara <br className="hidden sm:inline" />
              <span className="text-emerald-600">di Sekitarmu</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl font-normal">
              SmartAir Node hadir untuk memantau konsentrasi PM2.5 secara real-time di sekolah dan kampus Surabaya.
            </p>

            {/* Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/dashboard/monitoring"
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 transition-all duration-200"
              >
                <Activity className="w-4 h-4" />
                <span>Mulai Monitoring</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <button
                type="button"
                onClick={scrollToModel}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-emerald-700 font-semibold text-sm border border-emerald-200/90 shadow-sm transition-all"
              >
                <Boxes className="w-4 h-4 text-emerald-600" />
                <span>Lihat Perangkat 3D</span>
              </button>
            </div>

            <p className="text-xs text-slate-500 pt-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Dilengkapi model 3D interaktif yang menampilkan pembacaan sensor aktual pada layar OLED.
              </span>
            </p>
          </div>

          {/* Right Column: Model 3D SmartAir Node Interaktif Three.js */}
          <div ref={modelSectionRef} className="lg:col-span-6 flex justify-center relative">
            <div className="w-full max-w-lg bg-gradient-to-t from-emerald-100/70 via-white/80 to-emerald-50/50 rounded-3xl p-3 border border-emerald-200/80 shadow-2xl backdrop-blur-sm relative">
              <SmartAirNode3D
                latestData={latestData}
                isOnline={isDeviceOnline}
              />
            </div>
          </div>
        </div>

        {/* Feature Badges Banner (4 Floating Cards matching Mockup 1 bottom) */}
        <div className="max-w-6xl mx-auto mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Monitoring Real-Time</p>
              <p className="text-[11px] text-slate-500">Pembaruan berkala</p>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Notifikasi Otomatis</p>
              <p className="text-[11px] text-slate-500">Peringatan ambang batas</p>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Grafik Data Lengkap</p>
              <p className="text-[11px] text-slate-500">Analisis tren parameter</p>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Terhubung via Wi-Fi</p>
              <p className="text-[11px] text-slate-500">Protokol MQTT efisien</p>
            </div>
          </div>
        </div>
      </div>

      {/* Alur Kerja Singkat & Nilai Manfaat */}
      <div className="max-w-6xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Arsitektur Terintegrasi</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mt-1">
            Data Lingkungan yang Mudah Dipahami
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Dari sensor mikrokontroler di lapangan hingga visualisasi interaktif di dashboard Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-card">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm mb-4">
              01
            </div>
            <h3 className="font-bold text-slate-800 text-base mb-1.5">Sensor Membaca Udara</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sharp GP2Y1010AU0F mendeteksi partikel debu, MQ-135 merespons gas reduksi, dan DHT22 mengukur suhu serta kelembapan relatif.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-card">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm mb-4">
              02
            </div>
            <h3 className="font-bold text-slate-800 text-base mb-1.5">ESP32 Mengolah & Mengirim</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mikrokontroler ESP32 memproses sinyal ADC, menyusun JSON payload, lalu mempublikasikan data berkala melalui broker MQTT.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-card">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm mb-4">
              03
            </div>
            <h3 className="font-bold text-slate-800 text-base mb-1.5">Dashboard Menampilkan</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Website menerima stream real-time melalui WebSocket TLS, mencatat ke MySQL, serta menyajikan visualisasi grafik dan lokasi pengunjung.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
