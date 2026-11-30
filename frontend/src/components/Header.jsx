import React from 'react';
import { Leaf, Activity, Clock, Settings, Info, Menu, X, Radio } from 'lucide-react';

export default function Header({ activeTab, setActiveTab, isDeviceOnline, isMqttConnected }) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navItems = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'monitoring', label: 'Monitoring' },
    { id: 'riwayat', label: 'Riwayat Data' },
    { id: 'pengaturan', label: 'Pengaturan' },
    { id: 'tentang', label: 'Tentang' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-emerald-100 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3.5 flex items-center justify-between">
        {/* Brand */}
        <button
          onClick={() => setActiveTab('beranda')}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <svg className="w-6 h-6" viewBox="0 0 48 48" fill="none">
              <path d="M7 29c7-8 13 8 20 0s13 8 20 0M7 37c7-8 13 8 20 0s13 8 20 0" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <path d="M23 20c0-7 5-12 13-13 0 8-4 13-12 14M22 22l10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">
            SmartAir <span className="text-emerald-600 font-extrabold">Node</span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5 bg-emerald-50/60 p-1.5 rounded-full border border-emerald-100/80">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-4 py-2 text-sm font-semibold rounded-full transition-all duration-200 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                    : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Status Pill */}
        <div className="hidden sm:flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            <span className={`w-2.5 h-2.5 rounded-full ${isDeviceOnline || isMqttConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
            <span>{isDeviceOnline || isMqttConnected ? 'Online' : 'Offline'}</span>
          </div>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-emerald-50"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Nav dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-emerald-100 px-4 pt-2 pb-4 space-y-1 shadow-lg">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === item.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-emerald-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100 mt-2 px-2">
            <span className="text-xs text-slate-500">Status Perangkat</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <span className={`w-2 h-2 rounded-full ${isDeviceOnline || isMqttConnected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              {isDeviceOnline || isMqttConnected ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
