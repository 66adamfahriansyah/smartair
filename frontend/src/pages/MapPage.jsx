import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, RefreshCw, Cpu, Clock, Settings, Wind, Thermometer, Droplets } from 'lucide-react';
import { fetchDevices } from '../services/api';
import DeviceMap from '../components/DeviceMap';
import { ErrorState, LoadingState } from '../components/StatusStates';
import { formatDateTimeId } from '../utils/constants';

export default function MapPage() {
  const [devices, setDevices] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDevices = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDevices();
      const list = res.devices || [];
      setDevices(list);
      if (list.length > 0 && !selectedDevice) {
        setSelectedDevice(list[0]);
      } else if (selectedDevice) {
        const refreshed = list.find((d) => d.device_id === selectedDevice.device_id);
        if (refreshed) setSelectedDevice(refreshed);
      }
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar perangkat.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        return (
          d.device_id.toLowerCase().includes(q) ||
          (d.name || '').toLowerCase().includes(q) ||
          (d.location_name || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [devices, statusFilter, searchTerm]);

  return (
    <div className="space-y-6 pb-16 lg:pb-6">
      {/* Header + Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1F2937] tracking-tight">
              Peta Lokasi
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              Lokasi perangkat SmartAir Node berdasarkan koordinat terdaftar di database
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs focus-within:border-[#059669] transition-colors">
            <Search className="w-3.5 h-3.5 text-[#6B7280]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari ID perangkat..."
              className="bg-transparent text-xs text-[#1F2937] focus:outline-none w-36"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#059669]"
            aria-label="Filter status perangkat"
          >
            <option value="all">Status: Semua ({devices.length})</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="unknown">Belum Ada Data</option>
          </select>

          <button
            type="button"
            onClick={loadDevices}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#EAF8F1] border border-[#D1FAE5] text-xs font-bold text-[#047857] transition-all duration-200 active:scale-[0.98]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadDevices} />}

      {loading && devices.length === 0 ? (
        <LoadingState message="Memuat lokasi perangkat..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Map */}
          <div className="lg:col-span-8">
            <DeviceMap
              devices={filteredDevices}
              selectedDeviceId={selectedDevice?.device_id}
              onSelectDevice={(dev) => setSelectedDevice(dev)}
              heightClass="h-[380px] sm:h-[460px]"
              showViewAllLink={false}
            />
          </div>

          {/* Device List + Selected Detail Panel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-[#1F2937] text-sm">
                  Perangkat Terdaftar ({filteredDevices.length})
                </h2>
                <Link
                  to="/dashboard/pengaturan"
                  className="text-[11px] font-bold text-[#059669] hover:text-[#047857] hover:underline flex items-center gap-1"
                >
                  <Settings className="w-3 h-3" />
                  Ubah Koordinat
                </Link>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {filteredDevices.length === 0 ? (
                  <p className="text-xs text-[#6B7280] py-4 text-center">
                    Tidak ada perangkat yang cocok dengan filter.
                  </p>
                ) : (
                  filteredDevices.map((dev) => {
                    const active = selectedDevice?.device_id === dev.device_id;
                    return (
                      <button
                        key={dev.device_id}
                        type="button"
                        onClick={() => setSelectedDevice(dev)}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#EAF8F1] border-[#059669]'
                            : 'bg-[#F5FBF7] border-[#D1FAE5]/80 hover:border-[#059669]/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1F2937] truncate">{dev.name}</p>
                          <p className="text-[11px] text-[#6B7280] truncate">
                            <span className="font-mono">{dev.device_id}</span> • {dev.location_name}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            dev.online
                              ? 'bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]'
                              : dev.status === 'offline'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-white text-[#6B7280] border border-[#E5E7EB]'
                          }`}
                        >
                          {dev.status_label}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {selectedDevice && (
              <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                      Detail Perangkat
                    </span>
                    <h3 className="text-base font-extrabold text-[#1F2937]">{selectedDevice.name}</h3>
                    <p className="text-xs text-[#6B7280] font-mono">ID: {selectedDevice.device_id}</p>
                  </div>
                  <Cpu className="w-5 h-5 text-[#059669]" />
                </div>

                <div className="text-xs space-y-1.5 pt-2 border-t border-[#E5E7EB]/80">
                  <div className="flex justify-between">
                    <span className="text-[#6B7280] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#059669]" /> Koordinat
                    </span>
                    <span className="font-mono font-semibold text-[#1F2937]">
                      {selectedDevice.has_coordinates
                        ? `${selectedDevice.latitude.toFixed(5)}, ${selectedDevice.longitude.toFixed(5)}`
                        : 'Belum Dikonfigurasi'}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[#6B7280] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#059669]" /> Data Terakhir
                    </span>
                    <span className="font-semibold text-[#1F2937]">
                      {formatDateTimeId(selectedDevice.last_seen_at)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="p-2.5 rounded-xl bg-[#F5FBF7] border border-[#D1FAE5] text-center">
                    <Wind className="w-3.5 h-3.5 text-[#059669] mx-auto mb-1" />
                    <span className="text-[10px] text-[#6B7280] block">GP2Y</span>
                    <span className="text-xs font-extrabold text-[#1F2937] font-mono">
                      {selectedDevice.latest_reading?.pm25 !== null && selectedDevice.latest_reading?.pm25 !== undefined
                        ? `${Number(selectedDevice.latest_reading.pm25).toFixed(1)}`
                        : '--'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-center">
                    <Thermometer className="w-3.5 h-3.5 text-[#F59E0B] mx-auto mb-1" />
                    <span className="text-[10px] text-[#6B7280] block">Suhu</span>
                    <span className="text-xs font-extrabold text-[#1F2937] font-mono">
                      {selectedDevice.latest_reading?.suhu !== null && selectedDevice.latest_reading?.suhu !== undefined
                        ? `${Number(selectedDevice.latest_reading.suhu).toFixed(1)}°C`
                        : '--'}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200/80 text-center">
                    <Droplets className="w-3.5 h-3.5 text-[#0284C7] mx-auto mb-1" />
                    <span className="text-[10px] text-[#6B7280] block">RH</span>
                    <span className="text-xs font-extrabold text-[#1F2937] font-mono">
                      {selectedDevice.latest_reading?.kelembapan !== null && selectedDevice.latest_reading?.kelembapan !== undefined
                        ? `${Number(selectedDevice.latest_reading.kelembapan).toFixed(0)}%`
                        : '--'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
