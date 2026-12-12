import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  Wind,
  Cpu,
  Radio,
  Database,
  Monitor,
  BookOpen,
  CheckCircle2,
} from 'lucide-react';
import heroSurabayaBg from '../assets/background.png';
import { useInViewOnce } from '../hooks/useMotion';

const SmartAirNode3D = lazy(() => import('../components/SmartAirNode3D'));

export default function LandingPage({ latestData, deviceStatus }) {
  const [workflowRef, workflowVisible] = useInViewOnce({ threshold: 0.12 });
  const [aboutRef, aboutVisible] = useInViewOnce({ threshold: 0.12 });

  const workflowSteps = [
    {
      step: '01',
      icon: Wind,
      title: 'Sensor Membaca Udara',
      desc: 'Sharp GP2Y1010AU0F membaca partikulat debu, MQ-135 mendeteksi gas, dan DHT22 mengukur suhu serta kelembapan.',
    },
    {
      step: '02',
      icon: Cpu,
      title: 'ESP32 Mengolah Data',
      desc: 'Mikrokontroler membaca sinyal sensor, menampilkannya di layar OLED perangkat, lalu menyusun paket JSON.',
    },
    {
      step: '03',
      icon: Radio,
      title: 'Kirim ke Server',
      desc: 'Data dikirim melalui koneksi Wi-Fi langsung ke endpoint HTTPS API backend terautentikasi.',
    },
    {
      step: '04',
      icon: Database,
      title: 'Tersimpan di Database',
      desc: 'Backend Express memvalidasi data, mengevaluasi ambang peringatan, dan menyimpan ke TiDB Cloud.',
    },
    {
      step: '05',
      icon: Monitor,
      title: 'Tampil di Dashboard',
      desc: 'Pengguna memantau kondisi udara terkini, grafik tren, peta perangkat, dan log notifikasi dari web.',
    },
  ];

  const techStack = [
    'ESP32 Wi-Fi',
    'Sharp GP2Y1010AU0F',
    'MQ-135',
    'DHT22',
    '3 LED + 1 Buzzer',
    'HTTPS API',
    'Node.js + Express',
    'TiDB Cloud',
  ];

  const quickLinks = [
    { to: '/dashboard', label: 'Dashboard Monitoring' },
    { to: '/dashboard/riwayat', label: 'Riwayat Data & CSV' },
    { to: '/dashboard/peta', label: 'Peta Lokasi Node' },
    { to: '/dashboard/notifikasi', label: 'Notifikasi Peringatan' },
  ];

  return (
    <div id="beranda" className="bg-[#F2FAF5] text-[#14281D] overflow-x-clip">
      {/* Section 1: Hero dengan background.png tampil utuh tanpa lapisan penutup */}
      <section className="relative overflow-hidden bg-white border-b border-[#DDE8E2] lg:min-h-[calc(100dvh-4.5rem)] lg:flex lg:flex-col lg:justify-center">
        <img
          src={heroSurabayaBg}
          alt=""
          width="1920"
          height="1080"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          aria-hidden="true"
        />

        {/* Local readability scrim only on narrow mobile screens where text overlaps trees */}
        <div
          className="lg:hidden absolute inset-0 bg-white/70 pointer-events-none select-none"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:pt-8 sm:pb-9 lg:py-2">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Left Column: Headline, Deskripsi Langsung (Bebas Gaya AI), dan Dua Tombol */}
            <div className="lg:col-span-6 space-y-5">
              <h1 className="text-[clamp(2.125rem,1.5rem+2.3vw,3.35rem)] font-extrabold text-[#0B3D26] tracking-[-0.025em] leading-[1.12] [text-shadow:0_1px_12px_rgba(255,255,255,0.65)]">
                Kenali Kualitas Udara{' '}
                <span className="text-[#115E31]">di Sekitarmu</span>
              </h1>

              <p className="text-base sm:text-lg text-[#0F291E] leading-relaxed max-w-xl font-medium [text-shadow:0_1px_8px_rgba(255,255,255,0.75)]">
                Sistem pemantauan kualitas udara berbasis IoT yang membaca partikulat debu, gas,
                suhu, dan kelembapan melalui ESP32, lalu menampilkan hasil pengukurannya langsung
                di dashboard.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-full bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-sm shadow-sm transition-colors"
                >
                  <span>Mulai Monitoring</span>
                </Link>

                <a
                  href="#cara-kerja"
                  className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-full bg-white hover:bg-[#E6F5EC] text-[#0B3D26] font-semibold text-sm border border-[#7E9A8B] shadow-sm transition-colors"
                >
                  Lihat Alur Sistem
                </a>
              </div>
            </div>

            {/* Right Column: Clean 3D Hardware Model Floating Directly Over Backdrop */}
            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-lg">
                <Suspense
                  fallback={
                    <div className="w-full h-[360px] sm:h-[430px] lg:h-[calc(100dvh-5rem)] lg:max-h-[600px] flex items-center justify-center text-xs font-semibold text-[#15803D]">
                      Memuat tampilan 3D SmartAir Node...
                    </div>
                  }
                >
                  <SmartAirNode3D latestData={latestData} deviceStatus={deviceStatus} />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 5 Langkah Alur Kerja Sistem */}
      <section id="cara-kerja" ref={workflowRef} className="scroll-mt-20 bg-white border-b border-[#DDE8E2]">
        <div
          className={`max-w-7xl mx-auto py-14 sm:py-16 px-4 sm:px-6 lg:px-8 transition-all duration-500 ${workflowVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
        >
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold text-[#15803D] uppercase tracking-wider">Alur Sistem</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14281D] mt-1 tracking-tight">
              Cara Kerja SmartAir Node
            </h2>
            <p className="text-sm text-[#3D5347] mt-2 leading-relaxed">
              Lima tahap pemrosesan data dari pembacaan sensor di titik pemasangan hingga tampil
              di dashboard monitoring.
            </p>
          </div>

          <div className="relative">
            <div
              className={`hidden lg:block absolute top-6 left-8 right-8 h-px bg-[#DDE8E2] origin-left transition-transform duration-700 motion-reduce:transition-none ${workflowVisible ? 'scale-x-100' : 'scale-x-0'
                }`}
              aria-hidden="true"
            />
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 relative">
              {workflowSteps.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="relative flex flex-col transition-all duration-500 motion-reduce:transition-none"
                    style={{ transitionDelay: workflowVisible ? `${idx * 65}ms` : '0ms' }}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#E6F5EC] border border-[#DDE8E2] text-[#15803D] flex items-center justify-center relative z-10 shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="font-tabular text-xs font-bold text-[#15803D] bg-[#E6F5EC] border border-[#DDE8E2] px-2.5 py-0.5 rounded-md">
                        Langkah {item.step}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#14281D] mb-1.5">{item.title}</h3>
                    <p className="text-xs text-[#3D5347] leading-relaxed">{item.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Section 3: Mengenal SmartAir Node & Teknologi (Matches Bottom Mockup Panel + Skyline Silhouette) */}
      <section id="spesifikasi" ref={aboutRef} className="scroll-mt-20 relative bg-[#F2FAF5] overflow-hidden">
        {/* Subtle green Surabaya skyline silhouette at bottom */}
        <svg
          className="absolute bottom-0 left-0 w-full h-24 sm:h-32 text-[#15803D]/[0.09] pointer-events-none select-none"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,160 L0,115 L45,115 L45,85 L80,85 L80,115 L125,115 L125,65 L165,65 L165,115 L220,115 L220,95 L260,95 L260,115 L330,115 L330,50 L375,50 L375,115 L440,115 L440,80 L485,80 L485,115 L570,115 L570,58 L615,58 L615,115 L690,115 L690,90 L735,90 L735,115 L825,115 L825,42 L870,42 L870,115 L940,115 L940,76 L985,76 L985,115 L1075,115 L1075,64 L1120,64 L1120,115 L1195,115 L1195,88 L1240,88 L1240,115 L1330,115 L1330,60 L1375,60 L1375,115 L1440,115 L1440,160 Z"
          />
        </svg>

        <div
          className={`relative z-10 max-w-7xl mx-auto py-14 sm:py-16 px-4 sm:px-6 lg:px-8 transition-all duration-500 ${aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-bold text-[#15803D] uppercase tracking-wider">
                Mengenal SmartAir Node
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#14281D] leading-tight">
                Pemantauan Udara Terbuka untuk Sekolah &amp; Kampus
              </h2>
              <p className="text-sm text-[#3D5347] leading-relaxed">
                Dikembangkan oleh Kelompok 5 (2 TRI C, Politeknik Elektronika Negeri Surabaya)
                dalam Project Based Learning (PBL) bertema Smart City menggunakan ESP32 dan sensor
                lingkungan untuk memantau kualitas udara secara berkelanjutan.
              </p>

              <ul className="space-y-2 text-xs text-[#14281D] pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  <span>Pemantauan langsung konsentrasi PM2.5, gas, suhu, dan kelembapan</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  <span>Riwayat pengukuran tersimpan otomatis dengan fitur ekspor CSV</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  <span>Peta titik lokasi node dan pencatatan notifikasi ambang batas</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  <span>Indikator lokal pada perangkat: 3 LED (Hijau, Kuning, Merah) dan 1 buzzer peringatan</span>
                </li>
              </ul>

              <div className="pt-2">
                <Link
                  to="/dashboard/tentang"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-xs shadow-sm transition-colors"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Lihat Profil Tim &amp; Referensi</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white rounded-2xl p-6 border border-[#DDE8E2] shadow-sm">
                <h3 className="text-sm font-bold text-[#14281D] mb-3">Teknologi yang Digunakan</h3>
                <div className="flex flex-wrap gap-2">
                  {techStack.map((item) => (
                    <span
                      key={item}
                      className="font-tabular text-xs font-semibold text-[#14281D] bg-[#E6F5EC] border border-[#DDE8E2] px-3 py-1.5 rounded-xl"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#DDE8E2] shadow-sm">
                <h3 className="text-sm font-bold text-[#14281D] mb-3">Akses Cepat Dashboard</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {quickLinks.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="flex items-center justify-between gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F2FAF5] hover:bg-[#E6F5EC] border border-[#7E9A8B] text-xs font-semibold text-[#14281D] transition-colors"
                    >
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
