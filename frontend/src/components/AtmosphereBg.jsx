import React from 'react';

/**
 * Latar belakang atmosfer udara bersih & gelombang air untuk Landing Page,
 * mengacu pada komposisi visual `mockup gambar.png`.
 */
export function LandingAtmosphere() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Sky-to-ice base gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#C7E9FF] via-[#E5F5FF] to-[#F4FAFE]" />

      {/* Soft atmospheric light washes */}
      <div className="absolute -top-24 right-[-6%] w-[540px] h-[540px] rounded-full bg-white/55 blur-3xl" />
      <div className="absolute top-24 left-[-8%] w-[420px] h-[420px] rounded-full bg-[#38BDF8]/20 blur-3xl" />
      <div className="absolute bottom-12 left-1/3 w-[480px] h-[260px] rounded-full bg-[#BAE6FD]/45 blur-3xl" />

      {/* Subtle air-grid dot pattern */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(#087ECA 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Crisp airy skyline silhouette at horizon */}
      <svg
        className="absolute bottom-12 left-0 w-full h-44 sm:h-56 text-[#087ECA]/[0.10]"
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,240 L0,180 L45,180 L45,140 L78,140 L78,180 L115,180 L115,115 L155,115 L155,180 L190,180 L190,152 L220,152 L220,180 L280,180 L280,95 L320,95 L320,180 L365,180 L365,125 L410,125 L410,180 L480,180 L480,148 L525,148 L525,180 L610,180 L610,85 L655,85 L655,180 L710,180 L710,130 L755,130 L755,180 L835,180 L835,105 L880,105 L880,180 L940,180 L940,150 L990,150 L990,180 L1065,180 L1065,75 L1115,75 L1115,180 L1165,180 L1165,120 L1215,120 L1215,180 L1295,180 L1295,140 L1345,140 L1345,180 L1440,180 L1440,240 Z"
        />
      </svg>

      {/* Layered flowing water-mist waves */}
      <svg
        className="absolute bottom-0 left-0 w-full h-32 sm:h-40"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
      >
        <path
          fill="#BAE6FD"
          fillOpacity="0.45"
          d="M0,96 C240,145 480,45 720,92 C960,139 1200,55 1440,95 L1440,160 L0,160 Z"
        />
        <path
          fill="#38BDF8"
          fillOpacity="0.16"
          d="M0,118 C320,70 640,150 960,105 C1180,75 1330,110 1440,122 L1440,160 L0,160 Z"
        />
        <path
          fill="#F4FAFE"
          d="M0,134 C360,105 720,155 1080,126 C1260,112 1365,128 1440,136 L1440,160 L0,160 Z"
        />
      </svg>
    </div>
  );
}

/**
 * Latar belakang bertekstur halus untuk area Dashboard & halaman monitoring
 * agar kartu informasi putih memiliki kedalaman visual dan tidak terasa polos.
 */
export function DashboardAtmosphere() {
  return (
    <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
      {/* Clean mint-white base */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#EAF8F1] via-[#F5FBF7] to-[#EAF8F1]" />

      {/* Subtle emerald ambient washes */}
      <div className="absolute -top-32 right-0 w-[520px] h-[520px] rounded-full bg-[#10B981]/[0.09] blur-3xl" />
      <div className="absolute bottom-[-120px] left-56 w-[460px] h-[460px] rounded-full bg-[#059669]/[0.07] blur-3xl" />

      {/* Subtle architectural dot matrix */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: 'radial-gradient(#059669 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Gentle bottom green organic airflow waves */}
      <svg
        className="absolute bottom-0 left-0 right-0 w-full h-36 sm:h-44"
        viewBox="0 0 1440 180"
        preserveAspectRatio="none"
      >
        <path
          fill="#059669"
          fillOpacity="0.045"
          d="M0,110 C280,160 560,60 880,112 C1140,154 1310,88 1440,104 L1440,180 L0,180 Z"
        />
        <path
          fill="#10B981"
          fillOpacity="0.06"
          d="M0,136 C340,92 680,168 1040,122 C1220,98 1350,128 1440,138 L1440,180 L0,180 Z"
        />
      </svg>
    </div>
  );
}

/**
 * Dekorasi skyline + gelombang air untuk banner header halaman Tentang & Footer.
 */
export function SkylineWaveAccent({ className = '' }) {
  return (
    <svg
      className={`pointer-events-none select-none ${className}`}
      viewBox="0 0 1200 160"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        fillOpacity="0.16"
        d="M0,160 L0,115 L35,115 L35,82 L65,82 L65,115 L110,115 L110,60 L145,60 L145,115 L195,115 L195,92 L225,92 L225,115 L290,115 L290,48 L330,48 L330,115 L385,115 L385,78 L420,78 L420,115 L500,115 L500,55 L540,55 L540,115 L605,115 L605,88 L645,88 L645,115 L725,115 L725,40 L768,40 L768,115 L830,115 L830,74 L870,74 L870,115 L950,115 L950,62 L990,62 L990,115 L1060,115 L1060,85 L1095,85 L1095,115 L1145,115 L1145,58 L1180,58 L1180,115 L1200,115 L1200,160 Z"
      />
      <path
        fill="currentColor"
        fillOpacity="0.22"
        d="M0,128 C260,96 520,154 780,120 C980,94 1100,126 1200,132 L1200,160 L0,160 Z"
      />
    </svg>
  );
}
