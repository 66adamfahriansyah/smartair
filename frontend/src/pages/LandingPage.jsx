import React from 'react';
import { Activity, Bell, BarChart3, Wifi, ArrowRight, ShieldCheck, Cpu, Database, Eye } from 'lucide-react';

export default function LandingPage({ onStartMonitoring, onLearnMore, latestData, isDeviceOnline }) {
  const pm25 = latestData?.pm25 !== undefined && latestData?.pm25 !== null ? Number(latestData.pm25).toFixed(0) : '24';
  const suhu = latestData?.suhu !== undefined && latestData?.suhu !== null ? Number(latestData.suhu).toFixed(1) : '30.2';
  const hum = latestData?.kelembapan !== undefined && latestData?.kelembapan !== null ? Number(latestData.kelembapan).toFixed(0) : '71';

  return (
    <div className="relative overflow-hidden">
      {/* Background Hero Layer */}
      <div className="relative min-h-[580px] lg:min-h-[640px] bg-gradient-to-b from-[#eaf8f0] via-[#edf7f2] to-[#f2faf5] pt-10 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Subtle decorative leaf vectors */}
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full pointer-events-none overflow-hidden opacity-30">
          <div className="absolute top-10 right-10 w-96 h-96 rounded-full bg-emerald-300/30 blur-3xl" />
          <div className="absolute bottom-10 left-10 w-80 h-80 rounded-full bg-green-200/40 blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left Column: Headlines & Call to Action */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-300/80 text-emerald-800 text-xs font-semibold tracking-wide">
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
              <button
                onClick={onStartMonitoring}
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 hover:shadow-emerald-600/40 transition-all duration-200"
              >
                <Activity className="w-4 h-4" />
                <span>Mulai Monitoring</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onLearnMore}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/80 hover:bg-white text-slate-700 hover:text-emerald-700 font-semibold text-sm border border-emerald-200/90 shadow-sm transition-all"
              >
                Pelajari Lebih Lanjut
              </button>
            </div>

            <p className="text-xs text-slate-500 pt-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Prototipe penelitian berbasis ESP32, sensor partikulat Sharp GP2Y1010AU0F, gas MQ-135, dan DHT22.
              </span>
            </p>
          </div>

          {/* Right Column: Hero Visual Mockup Device with Surabaya Skyline Silhouette */}
          <div className="lg:col-span-5 flex justify-center relative">
            {/* Visual Node Enclosure representation matching mockup */}
            <div className="relative w-full max-w-sm sm:max-w-md">
              {/* Skyline Background Card */}
              <div className="rounded-3xl overflow-hidden bg-gradient-to-t from-emerald-100/90 via-emerald-50/50 to-white/70 border border-emerald-200/60 p-4 shadow-xl backdrop-blur-sm relative">
                {/* Surabaya City Silhouette Background */}
                <div className="h-44 sm:h-52 w-full rounded-2xl overflow-hidden bg-gradient-to-b from-sky-100 to-emerald-100/80 relative flex items-end justify-center">
                  {/* Sun / Sky */}
                  <div className="absolute top-4 right-8 w-14 h-14 rounded-full bg-amber-200/60 blur-md" />
                  {/* Monument / Tugu Pahlawan Silhouette */}
                  <div className="absolute bottom-6 flex items-end justify-center w-full opacity-60">
                    {/* Tugu Pahlawan shape */}
                    <div className="w-3 h-28 bg-emerald-800 rounded-t-full relative">
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-emerald-700 rotate-45" />
                    </div>
                  </div>
                  {/* Trees & greenery background layer */}
                  <div className="w-full h-16 bg-gradient-to-t from-emerald-600 via-emerald-500 to-transparent opacity-40 rounded-b-xl" />
                </div>

                {/* Physical Sensor Enclosure on Pole (Mockup Device) */}
                <div className="relative -mt-24 sm:-mt-28 mx-auto w-56 sm:w-64 bg-slate-100 rounded-2xl border-4 border-white shadow-2xl p-4 flex flex-col items-center">
                  {/* Weather Cap on Top */}
                  <div className="w-20 h-6 bg-slate-200 rounded-t-full border border-slate-300 -mt-7 shadow-sm flex items-center justify-center">
                    <div className="w-12 h-1 bg-slate-400 rounded-full" />
                  </div>

                  {/* Vents on Left & Right */}
                  <div className="w-full flex justify-between items-center px-1 py-1">
                    <div className="space-y-1">
                      <div className="w-2 h-0.5 bg-slate-300 rounded" />
                      <div className="w-2 h-0.5 bg-slate-300 rounded" />
                      <div className="w-2 h-0.5 bg-slate-300 rounded" />
                    </div>
                    {/* Digital LCD Screen */}
                    <div className="w-44 bg-[#0a2f1d] rounded-xl p-3 border-2 border-emerald-800 shadow-inner font-mono text-emerald-400 text-xs leading-relaxed">
                      <div className="flex justify-between items-center border-b border-emerald-900 pb-1 mb-1">
                        <span className="font-bold">PM2.5 : {pm25} µg/m³</span>
                      </div>
                      <div className="text-[11px] space-y-0.5 text-emerald-300">
                        <div>T : {suhu} °C</div>
                        <div>H : {hum} %</div>
                      </div>
                      <div className="text-[10px] text-emerald-500 font-sans font-bold pt-1.5 mt-1 border-t border-emerald-900/80 flex items-center justify-between">
                        <span>SmartAir Node</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="w-2 h-0.5 bg-slate-300 rounded" />
                      <div className="w-2 h-0.5 bg-slate-300 rounded" />
                      <div className="w-2 h-0.5 bg-slate-300 rounded" />
                    </div>
                  </div>

                  {/* Device Label & Logo on Chassis */}
                  <div className="mt-2 text-center">
                    <p className="text-[11px] font-bold text-slate-600 tracking-wider">SMARTAIR NODE</p>
                    <p className="text-[9px] text-slate-400">Outdoor Sensor Node</p>
                  </div>

                  {/* Pole Mount */}
                  <div className="w-7 h-10 bg-slate-300 border-x border-slate-400 -mb-4 mt-2" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Badges Banner (4 Floating Cards matching Mockup 1 bottom) */}
        <div className="max-w-6xl mx-auto mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Monitoring Real-Time</p>
              <p className="text-[11px] text-slate-500">Pembaruan berkala</p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Notifikasi Otomatis</p>
              <p className="text-[11px] text-slate-500">Peringatan ambang batas</p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-800">Grafik Data Lengkap</p>
              <p className="text-[11px] text-slate-500">Analisis tren parameter</p>
            </div>
          </div>

          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 border border-emerald-100 shadow-sm hover:shadow-md transition-all flex items-center gap-3">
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
    </div>
  );
}
