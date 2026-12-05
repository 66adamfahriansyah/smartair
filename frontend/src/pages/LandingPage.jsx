import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  MapPin,
  Clock,
  Bell,
  ArrowRight,
  Cpu,
  Radio,
  Database,
  Monitor,
  Wind,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import heroAccentBg from '../assets/background.png';
import { useInViewOnce } from '../hooks/useMotion';

const SmartAirNode3D = lazy(() => import('../components/SmartAirNode3D'));

export default function LandingPage({ latestData, deviceStatus }) {
  const [workflowRef, workflowVisible] = useInViewOnce({ threshold: 0.15 });
  const [techRef, techVisible] = useInViewOnce({ threshold: 0.15 });

  const features = [
    {
      icon: Activity,
      title: 'Monitoring Real-Time',
      desc: 'Pembaruan berkala kondisi partikulat, gas, suhu, dan kelembapan.',
    },
    {
      icon: BarChart3,
      title: 'Grafik Interaktif',
      desc: 'Visualisasi tren antar parameter dalam berbagai rentang waktu.',
    },
    {
      icon: MapPin,
      title: 'Peta Lokasi Perangkat',
      desc: 'Pantau posisi titik sensor pada peta interaktif OpenStreetMap.',
    },
    {
      icon: Clock,
      title: 'Riwayat Pengukuran',
      desc: 'Telusuri data historis tersimpan dengan filter serta ekspor CSV.',
    },
    {
      icon: Bell,
      title: 'Notifikasi Peringatan',
      desc: 'Pencatatan kejadian otomatis saat pembacaan melewati ambang batas.',
    },
  ];

  const workflowSteps = [
    {
      step: '01',
      icon: Wind,
      title: 'Sensor Membaca Kondisi Lingkungan',
      desc: 'Sharp GP2Y1010AU0F mendeteksi partikulat debu, MQ-135 merespons gas, dan DHT22 mengukur suhu serta kelembapan.',
    },
    {
      step: '02',
      icon: Cpu,
      title: 'ESP32 Memproses Pembacaan',
      desc: 'Mikrokontroler membaca sinyal analog dan digital sensor lalu menyusun payload terstruktur.',
    },
    {
      step: '03',
      icon: Radio,
      title: 'Data Dikirim ke Server',
      desc: 'Payload dikirim melalui HTTPS REST API yang terautentikasi atau diteruskan lewat broker MQTT.',
    },
    {
      step: '04',
      icon: Database,
      title: 'Disimpan di Database',
      desc: 'Backend Node.js + Express memvalidasi data, mengevaluasi ambang peringatan, dan menyimpan ke TiDB Cloud.',
    },
    {
      step: '05',
      icon: Monitor,
      title: 'Ditampilkan di Website',
      desc: 'Dashboard menyajikan lima indikator utama, grafik historis, peta perangkat, dan notifikasi sistem.',
    },
  ];

  const hardwareStack = [
    { name: 'ESP32', role: 'Mikrokontroler Wi-Fi IoT' },
    { name: 'Sharp GP2Y1010AU0F', role: 'Sensor Debu Optik' },
    { name: 'MQ-135', role: 'Sensor Respons Gas SnO2' },
    { name: 'DHT22', role: 'Sensor Suhu & Kelembapan' },
  ];

  const platformStack = [
    { name: 'MQTT & HTTPS API', role: 'Komunikasi Telemetri' },
    { name: 'Node.js + Express', role: 'Backend REST API Serverless' },
    { name: 'TiDB Cloud', role: 'Database Relasional MySQL-Compatible' },
    { name: 'React + Tailwind + Leaflet', role: 'Antarmuka Web & Peta Interaktif' },
  ];

  return (
    <div id="beranda" className="bg-[#EAF8F1] text-[#1F2937] overflow-x-hidden">
      {/* Hero Section: background.png menonjol + Living Air + Model 3D Transparan */}
      <section className="relative overflow-hidden bg-[#EAF8F1] border-b border-[#D1FAE5]">
        {/* Lapisan background.png sebagai gambar utama hero yang jelas */}
        <div
          className="absolute inset-0 bg-no-repeat bg-cover bg-center sm:bg-right-bottom opacity-100 pointer-events-none select-none"
          style={{ backgroundImage: `url(${heroAccentBg})` }}
          aria-hidden="true"
        />
        {/* Veil keterbacaan tipis hanya di sisi kiri agar teks tetap kontras tanpa menutupi gambar */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#EAF8F1]/55 via-[#EAF8F1]/15 to-transparent lg:bg-gradient-to-r lg:from-[#EAF8F1]/65 lg:via-[#EAF8F1]/20 lg:to-transparent pointer-events-none select-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-10 sm:pb-14 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Kolom Kiri: Teks Pengenalan */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 border border-[#059669]/20 text-[#047857] text-xs font-bold shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#059669]" />
                Sistem Monitoring Kualitas Udara IoT
              </div>

              <div className="space-y-2.5">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1F2937] tracking-tight leading-[1.15]">
                  SmartAir Node
                </h1>
                <p className="text-xl sm:text-2xl lg:text-[32px] font-extrabold text-[#047857] tracking-tight leading-snug">
                  Pantau Kualitas Udara di Sekitarmu, Real-Time.
                </p>
              </div>

              <p className="text-sm sm:text-base text-[#1F2937]/85 leading-relaxed max-w-xl font-medium">
                Sistem pemantauan kualitas udara berbasis IoT yang membaca kondisi lingkungan melalui
                sensor partikulat, gas, suhu, serta kelembapan pada mikrokontroler ESP32, lalu
                menyajikan hasil pengukurannya secara langsung melalui dashboard interaktif.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/dashboard"
                  className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-bold text-sm shadow-md shadow-[#059669]/20 transition-all duration-200 active:translate-y-[1px]"
                >
                  <span>Lihat Dashboard</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>

                <a
                  href="#cara-kerja"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/95 hover:bg-[#F5FBF7] text-[#1F2937] hover:text-[#047857] font-semibold text-sm border border-[#E5E7EB] shadow-sm transition-all duration-200 active:translate-y-[1px]"
                >
                  <span>Pelajari Lebih Lanjut</span>
                </a>
              </div>

              <p className="text-xs text-[#1F2937]/75 pt-1 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span>
                  Dilengkapi model 3D interaktif dengan layar OLED yang menampilkan pembacaan sensor saat data tersedia.
                </span>
              </p>
            </div>

            {/* Kolom Kanan: Living Air Streams + Model 3D Transparan */}
            <div className="lg:col-span-6 flex justify-center relative">
              {/* Cahaya lembut di belakang perangkat tanpa menutupi ilustrasi kota */}
              <div
                className="absolute inset-8 rounded-full bg-white/25 blur-2xl animate-living-glow pointer-events-none"
                aria-hidden="true"
              />

              {/* Garis lengkung aliran udara Living Air (hanya di area belakang model 3D, tidak melewati teks) */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none select-none"
                viewBox="0 0 520 460"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M20,150 C140,95 290,210 495,120"
                  stroke="#059669"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  className="animate-living-air-1"
                />
                <path
                  d="M35,245 C175,185 320,295 505,215"
                  stroke="#047857"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  className="animate-living-air-2"
                />
                <path
                  d="M15,325 C165,275 305,365 485,305"
                  stroke="#10B981"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  className="animate-living-air-3"
                />
              </svg>

              <div className="w-full max-w-lg relative z-10">
                <Suspense
                  fallback={
                    <div className="w-full h-[400px] sm:h-[460px] flex flex-col items-center justify-center text-xs font-semibold text-[#059669]">
                      <div className="w-9 h-9 rounded-full border-2 border-[#059669] border-t-transparent animate-spin mb-2.5" />
                      Memuat visual 3D SmartAir Node...
                    </div>
                  }
                >
                  <SmartAirNode3D
                    latestData={latestData}
                    deviceStatus={deviceStatus}
                  />
                </Suspense>
              </div>
            </div>
          </div>

          {/* Strip 5 Fitur Utama */}
          <div id="fitur" className="scroll-mt-20 mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-[#D1FAE5] shadow-sm hover:border-[#059669]/40 transition-colors duration-200 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xs sm:text-sm font-bold text-[#1F2937] leading-snug">{feat.title}</h2>
                    <p className="text-[11px] text-[#6B7280] leading-relaxed mt-1">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bagaimana Cara Kerjanya? */}
      <section id="cara-kerja" ref={workflowRef} className="scroll-mt-20 bg-white border-b border-[#E5E7EB]">
        <div
          className={`max-w-7xl mx-auto py-14 sm:py-16 px-4 sm:px-6 lg:px-8 transition-all duration-500 ${
            workflowVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#059669]">
              Alur Sistem
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] mt-1">
              Bagaimana Cara Kerjanya?
            </h2>
            <p className="text-sm text-[#6B7280] mt-2">
              Alur akuisisi data dari sensor perangkat keras hingga tampil di antarmuka pemantauan.
            </p>
          </div>

          <div className="relative">
            <div
              className={`hidden lg:block absolute top-6 left-8 right-8 h-px bg-[#D1FAE5] origin-left transition-transform duration-700 ${
                workflowVisible ? 'scale-x-100' : 'scale-x-0'
              }`}
              aria-hidden="true"
            />
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 relative">
              {workflowSteps.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="relative flex flex-col transition-all duration-500"
                    style={{ transitionDelay: workflowVisible ? `${idx * 75}ms` : '0ms' }}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center relative z-10 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-extrabold text-[#047857] bg-[#D1FAE5]/70 px-2.5 py-0.5 rounded-full">
                        Langkah {item.step}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1F2937] mb-1.5">{item.title}</h3>
                    <p className="text-xs text-[#6B7280] leading-relaxed">{item.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Arsitektur Teknologi */}
      <section ref={techRef} className="bg-[#F5FBF7]">
        <div
          className={`max-w-7xl mx-auto py-14 sm:py-16 px-4 sm:px-6 lg:px-8 transition-all duration-500 ${
            techVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                Arsitektur Teknologi
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] leading-tight">
                Perangkat Keras, Backend, dan Infrastruktur Cloud
              </h2>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                Setiap pembacaan sensor dari node ESP32 dikirim menuju backend serverless dan dicatat di TiDB Cloud dengan pemisahan antara nilai mentah, estimasi konversi, serta acuan standar ilmiah.
              </p>
              <div className="pt-2">
                <Link
                  to="/dashboard/tentang"
                  className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs shadow-sm transition-all duration-200 active:translate-y-[1px]"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Baca Dokumentasi &amp; Referensi Ilmiah</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-sm">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#047857] pb-3 mb-3 border-b border-[#EAF8F1]">
                  Perangkat &amp; Sensor IoT
                </h3>
                <dl className="divide-y divide-[#EAF8F1]">
                  {hardwareStack.map((tech) => (
                    <div key={tech.name} className="py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-sm font-bold text-[#1F2937]">{tech.name}</dt>
                      <dd className="text-xs text-[#6B7280] mt-0.5">{tech.role}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-sm">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#047857] pb-3 mb-3 border-b border-[#EAF8F1]">
                  Komunikasi, Backend &amp; Web
                </h3>
                <dl className="divide-y divide-[#EAF8F1]">
                  {platformStack.map((tech) => (
                    <div key={tech.name} className="py-2.5 first:pt-0 last:pb-0">
                      <dt className="text-sm font-bold text-[#1F2937]">{tech.name}</dt>
                      <dd className="text-xs text-[#6B7280] mt-0.5">{tech.role}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
