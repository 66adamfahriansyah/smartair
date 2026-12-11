import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, RefreshCw, Settings } from 'lucide-react';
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
    <div className="space-y-6">
      <header className="border-b border-[#DDE8E2] pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-tabular text-xs font-medium text-ink-muted">
            SEBARAN GEOSPASIAL · OPENSTREETMAP
          </p>
          <h1 className="text-[clamp(1.375rem,1.2rem+0.75vw,1.875rem)] font-bold text-ink tracking-tight mt-0.5">
            Peta Titik Node
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Lokasi perangkat SmartAir Node berdasarkan koordinat GPS terdaftar di database.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <label htmlFor="map-search-input" className="sr-only">
              Cari ID atau nama perangkat
            </label>
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="map-search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari ID perangkat..."
              className="min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs text-ink placeholder:text-ink-muted w-44"
            />
          </div>

          <div>
            <label htmlFor="map-status-filter" className="sr-only">
              Filter status perangkat
            </label>
            <select
              id="map-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-surface border border-[#7E9A8B] text-xs font-semibold text-ink"
            >
              <option value="all">Status: Semua ({devices.length})</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="unknown">Belum Ada Data</option>
            </select>
          </div>

          <button
            type="button"
            onClick={loadDevices}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-surface hover:bg-subtle border border-[#7E9A8B] text-xs font-semibold text-ink transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Muat Ulang</span>
          </button>
        </div>
      </header>

      {error && <ErrorState message={error} onRetry={loadDevices} />}

      {loading && devices.length === 0 ? (
        <LoadingState message="Memuat daftar koordinat perangkat dari database..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8">
            <DeviceMap
              devices={filteredDevices}
              selectedDeviceId={selectedDevice?.device_id}
              onSelectDevice={(dev) => setSelectedDevice(dev)}
              heightClass="h-[380px] sm:h-[480px]"
              showViewAllLink={false}
            />
          </div>

          <div className="lg:col-span-4 space-y-5">
            {/* Registered Node List */}
            <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DDE8E2] flex items-center justify-between gap-2">
                <h2 className="font-bold text-ink text-sm">
                  Perangkat Terdaftar ({filteredDevices.length})
                </h2>
                <Link
                  to="/dashboard/pengaturan"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ubah Koordinat</span>
                </Link>
              </div>

              <div className="divide-y divide-[#DDE8E2] max-h-60 overflow-y-auto">
                {filteredDevices.length === 0 ? (
                  <p className="text-xs text-ink-muted py-6 px-4 text-center">
                    Tidak ada perangkat yang cocok dengan filter.
                  </p>
                ) : (
                  filteredDevices.map((dev) => {
                    const active = selectedDevice?.device_id === dev.device_id;
                    const chipClass = dev.online
                      ? 'chip-good'
                      : dev.status === 'offline'
                      ? 'chip-crit'
                      : 'chip-neutral';
                    return (
                      <button
                        key={dev.device_id}
                        type="button"
                        onClick={() => setSelectedDevice(dev)}
                        className={`relative w-full text-left px-4 py-3 min-h-[52px] flex items-center justify-between gap-2 transition-colors ${
                          active ? 'bg-brand-tint' : 'hover:bg-subtle/60'
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-brand" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">{dev.name}</p>
                          <p className="text-[11px] font-tabular text-ink-muted truncate">
                            {dev.device_id} · {dev.location_name || 'Lokasi belum diisi'}
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border shrink-0 ${chipClass}`}>
                          {dev.status_label}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </section>

            {/* Selected Node Inspection Sheet */}
            {selectedDevice && (
              <section className="bg-surface rounded-2xl border border-[#DDE8E2] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#DDE8E2]">
                  <p className="font-tabular text-[11px] text-ink-muted">INSPEKSI NODE</p>
                  <h3 className="text-sm font-bold text-ink mt-0.5">{selectedDevice.name}</h3>
                  <p className="font-tabular text-xs text-brand">{selectedDevice.device_id}</p>
                </div>

                <dl className="divide-y divide-[#DDE8E2] text-xs">
                  <div className="px-4 py-2.5 flex justify-between gap-2">
                    <dt className="text-ink-muted">Koordinat GPS</dt>
                    <dd className="font-tabular font-semibold text-ink text-right">
                      {selectedDevice.has_coordinates
                        ? `${selectedDevice.latitude.toFixed(5)}, ${selectedDevice.longitude.toFixed(5)}`
                        : 'Belum diisi'}
                    </dd>
                  </div>
                  <div className="px-4 py-2.5 flex justify-between gap-2">
                    <dt className="text-ink-muted">Data Terakhir</dt>
                    <dd className="font-tabular font-semibold text-ink text-right">
                      {formatDateTimeId(selectedDevice.last_seen_at)}
                    </dd>
                  </div>
                </dl>

                <div className="grid grid-cols-3 divide-x divide-[#DDE8E2] border-t border-[#DDE8E2] bg-subtle/40 text-center">
                  <div className="p-3">
                    <span className="text-[11px] text-ink-muted block">PM2.5</span>
                    <span className="font-tabular text-sm font-semibold text-ink mt-0.5 block">
                      {selectedDevice.latest_reading?.pm25 !== null &&
                      selectedDevice.latest_reading?.pm25 !== undefined
                        ? `${Number(selectedDevice.latest_reading.pm25).toFixed(1)}`
                        : '--'}
                    </span>
                  </div>
                  <div className="p-3">
                    <span className="text-[11px] text-ink-muted block">Suhu</span>
                    <span className="font-tabular text-sm font-semibold text-ink mt-0.5 block">
                      {selectedDevice.latest_reading?.suhu !== null &&
                      selectedDevice.latest_reading?.suhu !== undefined
                        ? `${Number(selectedDevice.latest_reading.suhu).toFixed(1)}°C`
                        : '--'}
                    </span>
                  </div>
                  <div className="p-3">
                    <span className="text-[11px] text-ink-muted block">RH</span>
                    <span className="font-tabular text-sm font-semibold text-ink mt-0.5 block">
                      {selectedDevice.latest_reading?.kelembapan !== null &&
                      selectedDevice.latest_reading?.kelembapan !== undefined
                        ? `${Number(selectedDevice.latest_reading.kelembapan).toFixed(0)}%`
                        : '--'}
                    </span>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
