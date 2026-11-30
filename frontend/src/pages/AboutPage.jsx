import React from 'react';
import {
  Leaf,
  Target,
  Cpu,
  Layers,
  Users,
  ArrowRight,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Info
} from 'lucide-react';

export default function AboutPage() {
  const teamMembers = [
    { nim: '2425600066', name: 'Adam Firmansyah' },
    { nim: '2425600071', name: 'Pandhora Salwaa' },
    { nim: '2425600076', name: 'Anan Andika' },
    { nim: '2425600081', name: 'Ilham Rizqy' },
    { nim: '2425600086', name: 'Winindra Eka' },
  ];

  const parametersData = [
    {
      sensor: 'Sharp GP2Y1010AU0F',
      param: 'Partikulat Debu / Estimasi PM2.5',
      unit: 'µg/m³',
      range: '0 – 15.5 µg/m³\n15.6 – 55.4 µg/m³\n55.5 – 150.0 µg/m³\n> 150.0 µg/m³',
      status: 'Baik\nSedang\nTidak Sehat\nSangat Tinggi',
      method: 'Photodiode inframerah (Optical Dust Scattering) mengukur pulsa LED 0.32 ms. Tegangan ADC dikonversi linear: Density = (V_out - V_clean) × K. Nilai bersifat estimasi sesaat (real-time).',
      standard: 'Permen LHK No. 14 Tahun 2020 (Rentang kategori ISPU 24-jam PM2.5) & Bučar et al. (2020)',
      refText: 'Bučar et al. (2020), Sensors 20(23):6707 & JOP v11i1.48688',
      refUrl: 'https://doi.org/10.3390/s20236707'
    },
    {
      sensor: 'MQ-135',
      param: 'Respons Relatif Gas Reduksi/Oksidasi',
      unit: 'Indeks (0–100) / ADC',
      range: 'ADC 0 – 1500 (Indeks < 40)\nADC 1501 – 2500 (Indeks 40–70)\nADC > 2500 (Indeks > 70)',
      status: 'Relatif Bersih\nRelatif Sedang\nRespons Tinggi\n(Indikator Relatif)',
      method: 'Resistansi SnO2 terhadap gas (NH3, NOx, alkohol, benzena, asap, CO2). Ditampilkan sebagai indikator respons relatif atau ADC mentah karena belum melalui kurva kalibrasi konsentrasi gas spesifik di laboratorium terkontrol.',
      standard: 'Karakterisasi Sensor Gas MOX & Techno (2024)',
      refText: 'Penelitian MQ-135 Techno v25i2.24100',
      refUrl: 'https://doi.org/10.30595/techno.v25i2.24100'
    },
    {
      sensor: 'DHT22 (AM2302)',
      param: 'Suhu Udara',
      unit: '°C',
      range: '20.5 – 30.0 °C\n30.1 – 35.0 °C\n< 20.5 atau > 35.0 °C',
      status: 'Nyaman / Normal\nHangat\nDi Luar Kenyamanan',
      method: 'Thermistor NTC terintegrasi. Ketidakpastian pengukuran diperluas U95 = ±0.46 °C pada rentang uji laboratorium.',
      standard: 'SNI 03-6572-2001 (Kenyamanan Termal Bangunan Gedung) & Satya & Puspasari (2019)',
      refText: 'Satya & Puspasari (2019), JIF 11(2):102-110',
      refUrl: 'https://doi.org/10.25077/jif.11.2.102-110.2019'
    },
    {
      sensor: 'DHT22 (AM2302)',
      param: 'Kelembapan Relatif',
      unit: '%RH',
      range: '40 – 70 %RH\n< 40 %RH\n> 70 %RH',
      status: 'Ideal / Nyaman\nKering\nLembap',
      method: 'Polymer capacitor sensor. Ketidakpastian pengukuran diperluas U95 = ±2.3 %RH.',
      standard: 'SNI 03-6572-2001 / ASHRAE Standard 55 & Satya & Puspasari (2019)',
      refText: 'Satya & Puspasari (2019), JIF 11(2):102-110',
      refUrl: 'https://doi.org/10.25077/jif.11.2.102-110.2019'
    }
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* 4 Cards Section matching Mockup 5 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {/* Card 1: Mengenal SmartAir Node */}
        <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Leaf className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-sm">Mengenal SmartAir Node</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              SmartAir Node adalah proyek IoT untuk memantau kualitas udara khususnya PM2.5 secara real-time di lingkungan sekolah dan kampus. Dengan teknologi ESP32 dan sensor modern, sistem ini membantu Anda mengetahui kondisi udara dengan cepat dan mudah.
            </p>
          </div>
          <div className="mt-4 pt-2">
            <a
              href="#cara-kerja"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-all"
            >
              <span>Pelajari Cara Kerja</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Card 2: Tujuan Kami & Teknologi yang Digunakan */}
        <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-sm">Tujuan Kami</h3>
            </div>
            <ul className="text-xs text-slate-600 space-y-1.5 mb-3">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Memberikan informasi kualitas udara secara real-time</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Meningkatkan kesadaran akan pentingnya udara bersih</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>Mendorong lingkungan kampus yang lebih sehat</span>
              </li>
            </ul>
          </div>

          <div className="border-t border-emerald-50 pt-2.5">
            <span className="text-[11px] font-bold text-slate-700 block mb-1.5 flex items-center gap-1">
              <Cpu className="w-3 h-3 text-emerald-600" />
              Teknologi yang Digunakan
            </span>
            <div className="flex flex-wrap gap-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">ESP32</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">PMS5003 / Sharp GP2Y1010AU0F</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">DHT22</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">MQTT</span>
            </div>
          </div>
        </div>

        {/* Card 3: Cara Kerja Sistem */}
        <div id="cara-kerja" className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-sm">Cara Kerja Sistem</h3>
            </div>
            <div className="flex items-center justify-between gap-1 my-3 text-center">
              {/* Step 1 */}
              <div className="flex-1 flex flex-col items-center">
                <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 mb-1">
                  <div className="w-4 h-4 rounded-sm bg-slate-400" />
                </div>
                <span className="text-[10px] font-bold text-slate-700 leading-tight">Sensor</span>
                <span className="text-[9px] text-slate-400">Membaca Udara</span>
              </div>
              <span className="text-emerald-500 font-bold text-xs">→</span>

              {/* Step 2 */}
              <div className="flex-1 flex flex-col items-center">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-1">
                  <Cpu className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-700 leading-tight">ESP32</span>
                <span className="text-[9px] text-slate-400">Mengolah Data</span>
              </div>
              <span className="text-emerald-500 font-bold text-xs">→</span>

              {/* Step 3 */}
              <div className="flex-1 flex flex-col items-center">
                <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mb-1">
                  <ExternalLink className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-700 leading-tight">Kirim ke</span>
                <span className="text-[9px] text-slate-400">Dashboard</span>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 border-t border-emerald-50 pt-2">
            Protokol MQTT mengirimkan JSON payload melalui broker HiveMQ ke frontend web dan MySQL.
          </p>
        </div>

        {/* Card 4: Tim Pengembang */}
        <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-sm">Tim Pengembang</h3>
            </div>
            <p className="text-[11px] font-semibold text-emerald-700 mb-2.5">
              Kelompok 5 - 2 TRI C
            </p>
            <ul className="text-xs text-slate-700 space-y-1 font-mono">
              {teamMembers.map((member) => (
                <li key={member.nim} className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">{member.nim}</span>
                  <span className="font-sans font-medium text-slate-800">{member.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-[10px] text-slate-400 border-t border-emerald-50 pt-2 text-right">
            Politeknik Elektronika Negeri Surabaya
          </div>
        </div>
      </div>

      {/* Decorative Skyline Banner matching mockup bottom */}
      <div className="relative h-14 w-full rounded-2xl overflow-hidden bg-gradient-to-r from-emerald-100 via-green-100 to-emerald-200 flex items-end justify-center opacity-80">
        <svg className="w-full h-10 text-emerald-600 opacity-30" viewBox="0 0 1200 120" preserveAspectRatio="none">
          <path d="M0,120 L0,70 L40,70 L40,40 L60,40 L60,70 L90,70 L90,20 L110,20 L110,70 L140,70 L140,50 L160,50 L160,70 L200,70 L200,30 L230,30 L230,70 L280,70 L280,10 L300,10 L300,70 L340,70 L340,60 L360,60 L360,70 L400,70 L400,25 L420,25 L420,70 L500,70 L500,45 L520,45 L520,70 L600,70 L600,15 L620,15 L620,70 L700,70 L700,55 L720,55 L720,70 L800,70 L800,35 L820,35 L820,70 L900,70 L900,40 L930,40 L930,70 L1000,70 L1000,20 L1020,20 L1020,70 L1100,70 L1100,60 L1120,60 L1120,70 L1200,70 L1200,120 Z" fill="currentColor" />
        </svg>
      </div>

      {/* Scientific Reference Section (Section 5 from prompt) */}
      <div className="bg-white/95 rounded-2xl p-6 sm:p-8 border border-emerald-100 shadow-card space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Landasan Teori & Standar Mutu
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
            Dasar Penentuan Parameter Sensor
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
            Sistem SmartAir Node menggunakan sensor berbiaya rendah (low-cost sensors). Untuk menjaga transparansi ilmiah, tabel berikut merinci karakteristik pengukuran, metode konversi, batasan kalibrasi, serta referensi baku mutu lingkungan yang digunakan sebagai dasar logika program.
          </p>
        </div>

        {/* Responsive Scientific Parameter Table */}
        <div className="overflow-x-auto rounded-xl border border-emerald-100 shadow-sm">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-emerald-50/90 text-slate-700 font-bold border-b border-emerald-200">
              <tr>
                <th className="py-3 px-3.5">Nama Sensor</th>
                <th className="py-3 px-3">Parameter yang Diukur</th>
                <th className="py-3 px-2 text-center">Satuan</th>
                <th className="py-3 px-3">Rentang Nilai / Ambang Batas</th>
                <th className="py-3 px-3">Kategori Status</th>
                <th className="py-3 px-4">Metode Pengukuran / Kalibrasi</th>
                <th className="py-3 px-3">Dasar Ilmiah / Standar</th>
                <th className="py-3 px-3.5">Referensi & Tautan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100/80 bg-white">
              {parametersData.map((item, idx) => (
                <tr key={idx} className="hover:bg-emerald-50/30 transition-colors align-top">
                  <td className="py-3.5 px-3.5 font-bold text-slate-800 whitespace-nowrap">
                    {item.sensor}
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-emerald-800">
                    {item.param}
                  </td>
                  <td className="py-3.5 px-2 text-center font-mono font-bold text-slate-600">
                    {item.unit}
                  </td>
                  <td className="py-3.5 px-3 whitespace-pre-line font-mono text-slate-700 text-[11px] leading-relaxed">
                    {item.range}
                  </td>
                  <td className="py-3.5 px-3 whitespace-pre-line font-medium text-slate-700 text-[11px] leading-relaxed">
                    {item.status}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-[11px] leading-relaxed min-w-[200px]">
                    {item.method}
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 font-medium text-[11px] leading-relaxed">
                    {item.standard}
                  </td>
                  <td className="py-3.5 px-3.5 text-[11px] whitespace-nowrap">
                    <a
                      href={item.refUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-800 hover:underline font-semibold"
                    >
                      <span>Lihat Sumber</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="block text-[10px] text-slate-400 mt-0.5 truncate max-w-[140px]" title={item.refText}>
                      {item.refText}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Critical Scientific Clarifications & Notes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-emerald-50 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-600 shrink-0" />
              Estimasi Partikulat Sharp GP2Y
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Sensor memanfaatkan hamburan optik debu. Kategori ISPU PM2.5 menurut Permen LHK No. 14 Tahun 2020 berbasis rata-rata konsentrasi 24 jam. Nilai yang ditampilkan pada sistem ini adalah pembacaan sesaat (instantaneous estimate) untuk pemantauan tren dan tidak menggantikan stasiun monitoring referensi (BAM/TEOM).
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-600 shrink-0" />
              Karakteristik Sensor MQ-135
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              MQ-135 adalah sensor semikonduktor oksida logam dengan selektivitas gas luas (cross-sensitivity). Nilai tidak diklaim sebagai ppm gas tunggal tanpa kalibrasi gas chamber bersertifikat, melainkan sebagai indikator respons relatif sensor terhadap perubahan lingkungan sekitar.
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <h4 className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-emerald-600 shrink-0" />
              Kenyamanan Lingkungan DHT22
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Berdasarkan studi ketidakpastian Satya & Puspasari (2019), DHT22 memiliki ketidakpastian ~±0.5 °C dan ~±2.3 %RH. Kategori kondisi suhu/kelembapan mengacu pada standar kenyamanan termal ruangan tropis SNI 03-6572-2001, bukan ukuran langsung polusi kimia udara.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
