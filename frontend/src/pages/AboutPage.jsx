import React from 'react';
import {
  BookOpen,
  Cpu,
  Layers,
  Users,
  ExternalLink,
  Info,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { SCIENTIFIC_PARAMETER_TABLE } from '../utils/constants';
import { SkylineWaveAccent } from '../components/AtmosphereBg';
import { useInViewOnce } from '../hooks/useMotion';

export default function AboutPage() {
  const [flowRef, flowVisible] = useInViewOnce({ threshold: 0.2 });

  const pipelineFlow = [
    { step: '01', title: 'Sensor', detail: 'GP2Y · MQ-135 · DHT22' },
    { step: '02', title: 'ESP32', detail: 'Olahan JSON' },
    { step: '03', title: 'Pengiriman Data', detail: 'HTTPS API / MQTT' },
    { step: '04', title: 'Backend', detail: 'Express & Evaluasi' },
    { step: '05', title: 'Penyimpanan', detail: 'TiDB Cloud' },
    { step: '06', title: 'Dashboard', detail: 'Pantau Langsung' },
  ];
  const teamMembers = [
    { nim: '2425600066', name: 'Adam Firmansyah' },
    { nim: '2425600071', name: 'Pandhora Salwaa' },
    { nim: '2425600076', name: 'Anan Andika' },
    { nim: '2425600081', name: 'Ilham Rizqy' },
    { nim: '2425600086', name: 'Winindra Eka' },
  ];

  const hardwareList = [
    { name: 'ESP32', detail: 'Mikrokontroler Wi-Fi dual-core untuk pembacaan ADC/digital & pengiriman JSON' },
    { name: 'Sharp GP2Y1010AU0F', detail: 'Sensor debu optik inframerah (estimasi partikulat)' },
    { name: 'MQ-135', detail: 'Sensor gas semikonduktor SnO2 (respons relatif)' },
    { name: 'DHT22 (AM2302)', detail: 'Sensor suhu & kelembapan relatif digital 1-wire' },
  ];

  return (
    <div className="space-y-6 pb-16 lg:pb-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#059669] via-[#047857] to-[#065F46] rounded-3xl p-6 sm:p-8 text-white shadow-card relative overflow-hidden">
        <SkylineWaveAccent className="absolute bottom-0 right-0 w-full sm:w-3/4 h-28 sm:h-36 text-white" />
        <div className="relative z-10 max-w-3xl space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
            <Info className="w-3.5 h-3.5" />
            Dokumentasi Sistem &amp; Landasan Ilmiah
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Tentang SmartAir Node
          </h1>
          <p className="text-xs sm:text-sm text-[#D1FAE5] leading-relaxed">
            Sistem pemantauan kualitas udara berbasis IoT menggunakan mikrokontroler ESP32,
            backend Node.js + Express, dan database TiDB Cloud untuk pemantauan lingkungan secara
            transparan dan terstruktur.
          </p>
        </div>
      </div>

      {/* Top Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-2.5">
          <h2 className="font-bold text-[#1F2937] text-sm flex items-center gap-2">
            <Info className="w-4 h-4 text-[#059669]" />
            Apa itu SmartAir Node?
          </h2>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            SmartAir Node adalah sistem monitoring kualitas udara berbasis IoT yang dirancang untuk
            mengamati tren perubahan partikulat debu, respons gas, suhu, dan kelembapan di
            lingkungan kampus dan sekolah.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-2.5">
          <h2 className="font-bold text-[#1F2937] text-sm flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#059669]" />
            Perangkat Keras &amp; Sensor
          </h2>
          <ul className="space-y-1.5 text-xs text-[#4B5563]">
            {hardwareList.map((hw) => (
              <li key={hw.name} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                <span>
                  <b className="text-[#1F2937]">{hw.name}:</b> {hw.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-2.5">
          <h2 className="font-bold text-[#1F2937] text-sm flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#059669]" />
            Alur Kerja Sistem
          </h2>
          <div className="space-y-2 text-xs text-[#4B5563]">
            <p className="flex items-center gap-1.5">
              <span className="font-bold text-[#059669]">1.</span> Sensor membaca sinyal fisik lingkungan.
            </p>
            <p className="flex items-center gap-1.5">
              <span className="font-bold text-[#059669]">2.</span> ESP32 mengolah sinyal menjadi JSON.
            </p>
            <p className="flex items-center gap-1.5">
              <span className="font-bold text-[#059669]">3.</span> Data dikirim via HTTPS API / MQTT.
            </p>
            <p className="flex items-center gap-1.5">
              <span className="font-bold text-[#059669]">4.</span> Express menyimpan ke TiDB Cloud &amp; mengevaluasi peringatan.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card flex flex-col justify-between space-y-2">
          <div>
            <h2 className="font-bold text-[#1F2937] text-sm flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-[#059669]" />
              Tim Pengembang
            </h2>
            <p className="text-[11px] font-bold text-[#047857] mb-2">Kelompok 5 — 2 TRI C</p>
            <ul className="space-y-1 text-xs">
              {teamMembers.map((m) => (
                <li key={m.nim} className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-[#6B7280]">{m.nim}</span>
                  <span className="font-semibold text-[#1F2937]">{m.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[10px] text-[#6B7280] pt-2 border-t border-[#E5E7EB]/70 text-right">
            Politeknik Elektronika Negeri Surabaya
          </p>
        </div>
      </div>

      {/* Visualisasi Alur Data Sensor (Sequential One-Time Green Signal) */}
      <div
        ref={flowRef}
        className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E7EB] shadow-card space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#1F2937]">
              Visualisasi Alur Data Sensor ke Dashboard
            </h2>
            <p className="text-xs text-[#6B7280]">
              Rangkaian proses aktual mulai dari pembacaan sinyal lingkungan hingga penyajian data historis
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EAF8F1] border border-[#D1FAE5] text-[11px] font-bold text-[#047857]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
            6 Tahap Pemrosesan
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-stretch">
          {pipelineFlow.map((node, index) => (
            <div key={node.step} className="relative flex items-center">
              <div
                style={{ transitionDelay: `${index * 110}ms` }}
                className={`w-full h-full rounded-xl p-3 border transition-all duration-500 ease-out motion-reduce:transition-none motion-reduce:transform-none motion-reduce:opacity-100 ${
                  flowVisible
                    ? 'opacity-100 translate-y-0 bg-[#F5FBF7] border-[#D1FAE5]'
                    : 'opacity-0 translate-y-2 bg-white border-[#E5E7EB]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md bg-[#059669] text-white font-mono text-[10px] font-bold">
                    {node.step}
                  </span>
                  <span
                    style={{ transitionDelay: `${index * 110 + 180}ms` }}
                    className={`w-2 h-2 rounded-full transition-colors duration-300 motion-reduce:transition-none ${
                      flowVisible ? 'bg-[#10B981]' : 'bg-slate-200'
                    }`}
                  />
                </div>
                <p className="text-xs font-extrabold text-[#1F2937] leading-tight">{node.title}</p>
                <p className="text-[11px] text-[#047857] font-medium mt-0.5 leading-snug">{node.detail}</p>
              </div>

              {index < pipelineFlow.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center w-3 shrink-0 -mr-3 z-10 pointer-events-none"
                >
                  <span
                    style={{ transitionDelay: `${index * 110 + 140}ms` }}
                    className={`block h-[2px] w-full bg-[#10B981] origin-left transition-transform duration-300 motion-reduce:transition-none motion-reduce:scale-x-100 ${
                      flowVisible ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Pemisahan 3 Tingkat Interpretasi Data & Keterbatasan */}
      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#F59E0B]" />
          <h2 className="text-lg font-extrabold text-[#1F2937]">
            Pemisahan Pembacaan Sensor, Estimasi Konversi, dan Standar Tervalidasi
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-[#F5FBF7] border border-[#D1FAE5]">
            <span className="text-[10px] font-extrabold uppercase text-[#059669]">Tingkat 1</span>
            <h3 className="font-bold text-[#1F2937] text-sm mt-0.5 mb-1.5">
              Nilai Pembacaan Sensor Mentah
            </h3>
            <p className="text-[#4B5563] leading-relaxed">
              Sinyal listrik langsung dari perangkat keras, seperti tegangan analog Sharp GP2Y,
              nilai ADC 12-bit (0–4095) pada MQ-135, atau keluaran digital DHT22 sebelum konversi
              lebih lanjut.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5FBF7] border border-[#D1FAE5]">
            <span className="text-[10px] font-extrabold uppercase text-[#059669]">Tingkat 2</span>
            <h3 className="font-bold text-[#1F2937] text-sm mt-0.5 mb-1.5">
              Estimasi Hasil Konversi
            </h3>
            <p className="text-[#4B5563] leading-relaxed">
              Nilai turunan memakai kurva datasheet pabrikan (mis. estimasi µg/m³ Sharp GP2Y atau
              indeks relatif 0–100 MQ-135). Nilai ini berguna memantau perubahan tren, tetapi belum
              setara alat ukur referensi terkalibrasi.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5FBF7] border border-[#D1FAE5]">
            <span className="text-[10px] font-extrabold uppercase text-[#059669]">Tingkat 3</span>
            <h3 className="font-bold text-[#1F2937] text-sm mt-0.5 mb-1.5">
              Kategori Standar Tervalidasi
            </h3>
            <p className="text-[#4B5563] leading-relaxed">
              Kategori resmi (seperti ISPU Permen LHK No. 14/2020 rata-rata 24 jam atau WHO AQG
              2021) hanya ditetapkan bila perangkat telah dikalibrasi kolokasi. Jika belum, dashboard
              menandai status <b>Perlu Kalibrasi</b>.
            </p>
          </div>
        </div>
      </div>

      {/* Scientific Reference Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB] shadow-card space-y-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF8F1] border border-[#D1FAE5] text-[#047857] text-xs font-bold mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Referensi Ilmiah &amp; Regulasi Resmi
          </span>
          <h2 className="text-xl font-extrabold text-[#1F2937]">
            Tabel Parameter Sensor &amp; Dasar Penilaian
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">
            Seluruh rentang nilai, keterbatasan sensor berbiaya rendah, dan tautan sumber dapat diverifikasi langsung melalui referensi resmi di bawah ini.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#F5FBF7] text-[#1F2937] font-bold border-b border-[#D1FAE5]">
              <tr>
                <th className="py-3 px-3.5">Nama Parameter</th>
                <th className="py-3 px-3">Sensor</th>
                <th className="py-3 px-3">Satuan</th>
                <th className="py-3 px-3">Rentang Nilai</th>
                <th className="py-3 px-3">Kategori / Interpretasi</th>
                <th className="py-3 px-3.5">Dasar Penilaian</th>
                <th className="py-3 px-3.5">Referensi</th>
                <th className="py-3 px-3.5">Tautan Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]/70 bg-white">
              {SCIENTIFIC_PARAMETER_TABLE.map((row) => (
                <tr key={row.parameter} className="align-top hover:bg-[#F5FBF7]">
                  <td className="py-3.5 px-3.5 font-bold text-[#1F2937] min-w-[140px]">
                    {row.parameter}
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-[#047857] whitespace-nowrap">
                    {row.sensor}
                  </td>
                  <td className="py-3.5 px-3 font-mono text-[11px] text-[#374151]">
                    {row.unit}
                  </td>
                  <td className="py-3.5 px-3 whitespace-pre-line font-mono text-[11px] text-[#374151] min-w-[170px]">
                    {row.range}
                  </td>
                  <td className="py-3.5 px-3 whitespace-pre-line text-[11px] text-[#374151] min-w-[180px]">
                    {row.interpretation}
                  </td>
                  <td className="py-3.5 px-3.5 text-[11px] text-[#4B5563] leading-relaxed min-w-[200px]">
                    {row.basis}
                  </td>
                  <td className="py-3.5 px-3.5 text-[11px] font-medium text-[#1F2937] min-w-[160px]">
                    {row.reference}
                  </td>
                  <td className="py-3.5 px-3.5 text-[11px] space-y-1.5 min-w-[150px]">
                    {row.links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-[#059669] hover:text-[#065F46] hover:underline font-semibold"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rujukan tambahan Permen LHK 14/2020 */}
        <div className="p-4 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-[11px] text-[#4B5563] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <b className="text-[#1F2937]">Regulasi Nasional ISPU:</b> Peraturan Menteri Lingkungan Hidup dan Kehutanan Republik Indonesia Nomor P.14/MENLHK/SETJEN/KUM.1/7/2020 tentang Indeks Standar Pencemar Udara (ditetapkan 13 Juli 2020, Berita Negara RI Tahun 2020 Nomor 774).
          </div>
          <a
            href="https://peraturan.bpk.go.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#059669] hover:text-[#047857] font-bold hover:underline shrink-0"
          >
            <span>JDIH BPK RI</span>
            <ArrowRight className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
