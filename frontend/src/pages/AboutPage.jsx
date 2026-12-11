import React from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { SCIENTIFIC_PARAMETER_TABLE } from '../utils/constants';

export default function AboutPage() {
  const pipelineFlow = [
    { step: '01', title: 'Sensor', detail: 'GP2Y · MQ-135 · DHT22' },
    { step: '02', title: 'ESP32', detail: 'Olahan JSON' },
    { step: '03', title: 'Transmisi', detail: 'HTTPS API' },
    { step: '04', title: 'Backend', detail: 'Express & Evaluasi' },
    { step: '05', title: 'Database', detail: 'TiDB Cloud' },
    { step: '06', title: 'Konsol', detail: 'Pemantauan Web' },
  ];

  const teamMembers = [
    { nim: '2425600066', name: 'Adam Fahriansyah' },
    { nim: '2425600071', name: 'Pandhora Salwaa' },
    { nim: '2425600076', name: 'Anan Andika' },
    { nim: '2425600081', name: 'Ilham Rizqy' },
    { nim: '2425600086', name: 'Winindra Eka' },
  ];

  const hardwareList = [
    { name: 'ESP32', detail: 'Mikrokontroler Wi-Fi dual-core untuk pembacaan ADC/digital dan pengiriman JSON.' },
    { name: 'Sharp GP2Y1010AU0F', detail: 'Sensor debu optik inframerah untuk estimasi partikulat sesaat.' },
    { name: 'MQ-135', detail: 'Sensor gas semikonduktor SnO2 untuk respons relatif gas campuran.' },
    { name: 'DHT22 (AM2302)', detail: 'Sensor suhu dan kelembapan relatif digital 1-wire.' },
    {
      name: 'Indikator Lokal (3 LED & 1 Buzzer)',
      detail: 'LED Hijau (Baik), Kuning (Sedang), Merah (Tidak Sehat/Berbahaya), serta 1 buzzer peringatan langsung pada perangkat.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Document Masthead */}
      <header className="border-b border-[#DDE8E2] pb-5">
        <p className="font-tabular text-xs font-medium text-brand">
          DOKUMENTASI SISTEM &amp; LANDASAN ILMIAH
        </p>
        <h1 className="text-[clamp(1.375rem,1.2rem+0.75vw,1.875rem)] font-bold text-ink tracking-tight mt-1">
          Metodologi &amp; Tim SmartAir Node
        </h1>
        <p className="text-sm text-ink-muted mt-2 max-w-3xl leading-relaxed">
          Sistem pemantauan kualitas udara berbasis IoT yang dikembangkan dalam Project Based
          Learning (PBL) bertema Smart City, mengintegrasikan mikrokontroler ESP32, backend
          Node.js + Express, dan database TiDB Cloud dengan pemisahan transparan antara sinyal
          sensor mentah, estimasi konversi, dan kategori standar tervalidasi.
        </p>
      </header>

      {/* Top Row: Hardware & Team Sheet (Asymmetric 7:5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-surface border border-[#DDE8E2] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DDE8E2]">
            <h2 className="text-sm font-bold text-ink">Perangkat Keras &amp; Sensor</h2>
          </div>
          <dl className="divide-y divide-[#DDE8E2] text-xs">
            {hardwareList.map((hw) => (
              <div key={hw.name} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4">
                <dt className="font-bold text-ink sm:w-44 shrink-0">{hw.name}</dt>
                <dd className="text-ink-muted leading-relaxed">{hw.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-5 bg-surface border border-[#DDE8E2] rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">Tim Pengembang</h2>
              <span className="font-tabular text-xs text-brand font-semibold">Kelompok 5 · 2 TRI C</span>
            </div>
            <ul className="divide-y divide-[#DDE8E2] text-xs">
              {teamMembers.map((m) => (
                <li key={m.nim} className="px-5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-tabular text-ink-muted">{m.nim}</span>
                  <span className="font-semibold text-ink">{m.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="px-5 py-3 border-t border-[#DDE8E2] bg-subtle/50 text-[11px] font-tabular text-ink-muted text-right">
            Politeknik Elektronika Negeri Surabaya
          </div>
        </section>
      </div>

      {/* 6-Stage Data Flow */}
      <section className="bg-surface border border-[#DDE8E2] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">Alur Data Sensor ke Konsol</h2>
          <span className="font-tabular text-xs text-ink-muted">6 Tahap Pemrosesan</span>
        </div>
        <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#DDE8E2]">
          {pipelineFlow.map((node) => (
            <li key={node.step} className="p-4 space-y-1">
              <span className="font-tabular text-xs font-semibold text-brand block">{node.step}</span>
              <p className="text-xs font-bold text-ink">{node.title}</p>
              <p className="text-[11px] text-ink-muted">{node.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Three Interpretation Tiers */}
      <section className="bg-surface border border-[#DDE8E2] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-ink">
            Pemisahan Pembacaan Sensor, Estimasi Konversi, dan Standar Tervalidasi
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DDE8E2] text-xs">
          <div className="p-5 space-y-1.5">
            <span className="font-tabular text-[11px] font-semibold text-brand">TINGKAT 1</span>
            <h3 className="text-sm font-bold text-ink">Nilai Pembacaan Sensor Mentah</h3>
            <p className="text-ink-muted leading-relaxed">
              Sinyal listrik langsung dari perangkat keras, seperti tegangan analog Sharp GP2Y,
              nilai ADC 12-bit (0-4095) pada MQ-135, atau keluaran digital DHT22 sebelum konversi.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <span className="font-tabular text-[11px] font-semibold text-brand">TINGKAT 2</span>
            <h3 className="text-sm font-bold text-ink">Estimasi Hasil Konversi</h3>
            <p className="text-ink-muted leading-relaxed">
              Nilai turunan memakai kurva datasheet pabrikan (estimasi µg/m³ Sharp GP2Y atau indeks
              relatif 0-100 MQ-135). Berguna memantau perubahan tren, tetapi belum setara alat ukur
              referensi terkalibrasi.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <span className="font-tabular text-[11px] font-semibold text-brand">TINGKAT 3</span>
            <h3 className="text-sm font-bold text-ink">Kategori Standar Tervalidasi</h3>
            <p className="text-ink-muted leading-relaxed">
              Kategori resmi (ISPU Permen LHK No. 14/2020 rata-rata 24 jam atau WHO AQG 2021) hanya
              ditetapkan bila perangkat telah dikalibrasi kolokasi. Jika belum, konsol menandai
              status <strong className="text-ink">Perlu Kalibrasi</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Scientific Reference Table */}
      <section className="bg-surface border border-[#DDE8E2] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DDE8E2]">
          <p className="font-tabular text-[11px] text-brand font-semibold">
            REFERENSI ILMIAH &amp; REGULASI RESMI
          </p>
          <h2 className="text-base font-bold text-ink mt-0.5">
            Tabel Parameter Sensor &amp; Dasar Penilaian
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-subtle text-ink font-semibold border-b border-[#DDE8E2]">
              <tr>
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-3">Sensor</th>
                <th className="py-3 px-3">Satuan</th>
                <th className="py-3 px-3">Rentang Nilai</th>
                <th className="py-3 px-3">Interpretasi</th>
                <th className="py-3 px-4">Dasar Penilaian</th>
                <th className="py-3 px-4">Referensi</th>
                <th className="py-3 px-4">Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE8E2] bg-surface">
              {SCIENTIFIC_PARAMETER_TABLE.map((row) => (
                <tr key={row.parameter} className="align-top hover:bg-subtle/40">
                  <td className="py-3.5 px-4 font-bold text-ink min-w-[140px]">{row.parameter}</td>
                  <td className="py-3.5 px-3 font-tabular font-semibold text-brand whitespace-nowrap">
                    {row.sensor}
                  </td>
                  <td className="py-3.5 px-3 font-tabular text-[11px] text-ink">{row.unit}</td>
                  <td className="py-3.5 px-3 whitespace-pre-line font-tabular text-[11px] text-ink min-w-[170px]">
                    {row.range}
                  </td>
                  <td className="py-3.5 px-3 whitespace-pre-line text-[11px] text-ink-muted min-w-[180px]">
                    {row.interpretation}
                  </td>
                  <td className="py-3.5 px-4 text-[11px] text-ink-muted leading-relaxed min-w-[200px]">
                    {row.basis}
                  </td>
                  <td className="py-3.5 px-4 text-[11px] text-ink min-w-[160px]">{row.reference}</td>
                  <td className="py-3.5 px-4 text-[11px] space-y-1.5 min-w-[150px]">
                    {row.links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-brand hover:underline font-semibold"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 border-t border-[#DDE8E2] bg-subtle/50 text-xs text-ink-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <strong className="text-ink">Regulasi Nasional ISPU:</strong> Peraturan Menteri Lingkungan
            Hidup dan Kehutanan RI Nomor P.14/MENLHK/SETJEN/KUM.1/7/2020 (ditetapkan 13 Juli 2020,
            Berita Negara RI Tahun 2020 Nomor 774).
          </div>
          <a
            href="https://peraturan.bpk.go.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-brand font-semibold hover:underline shrink-0"
          >
            <span>JDIH BPK RI</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
