import React, { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { Crosshair, Settings } from 'lucide-react';
import { formatDateTimeId } from '../utils/constants';

// Kampus Politeknik Elektronika Negeri Surabaya (PENS)
const PENS_CENTER = [-7.275847, 112.793756];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function DeviceMap({
  devices = [],
  selectedDeviceId = null,
  onSelectDevice = null,
  heightClass = 'h-64 sm:h-72',
  showHeader = true,
  showViewAllLink = true,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  const realDevicesWithCoords = useMemo(
    () =>
      devices.filter(
        (d) =>
          d.latitude !== null &&
          d.latitude !== undefined &&
          d.longitude !== null &&
          d.longitude !== undefined
      ),
    [devices]
  );

  const hasRealCoordinates = realDevicesWithCoords.length > 0;
  const activeMapNodes = realDevicesWithCoords;
  const lastCenteredKeyRef = useRef('');

  const centerOnNodes = () => {
    const map = mapRef.current;
    if (!map) return;

    if (activeMapNodes.length === 0) {
      map.setView(PENS_CENTER, 16, { animate: true });
      return;
    }

    if (selectedDeviceId) {
      const target = activeMapNodes.find((d) => d.device_id === selectedDeviceId);
      if (target) {
        map.setView([Number(target.latitude), Number(target.longitude)], 16, { animate: true });
        return;
      }
    }

    if (activeMapNodes.length === 1) {
      map.setView([Number(activeMapNodes[0].latitude), Number(activeMapNodes[0].longitude)], 16, {
        animate: true,
      });
      return;
    }

    const bounds = L.latLngBounds(
      activeMapNodes.map((d) => [Number(d.latitude), Number(d.longitude)])
    );
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const initialCenter =
        activeMapNodes.length > 0
          ? [Number(activeMapNodes[0].latitude), Number(activeMapNodes[0].longitude)]
          : PENS_CENTER;

      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: 16,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap kontributor',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 200);
    }

    const map = mapRef.current;
    const layer = markersLayerRef.current;
    layer.clearLayers();

    if (activeMapNodes.length === 0) {
      // Penanda lokasi kampus PENS Surabaya ketika koordinat node belum diisi
      const pensIcon = L.divIcon({
        className: 'smartair-map-pin',
        html: `
          <div style="background:#15803D; width:30px; height:30px; border-radius:8px; border:2px solid #ffffff; box-shadow:0 4px 10px rgba(20,40,29,0.28); display:flex; align-items:center; justify-content:center; color:#ffffff;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -30],
      });

      const marker = L.marker(PENS_CENTER, { icon: pensIcon }).addTo(layer);
      marker.bindPopup(`
        <div style="min-width:190px; font-family:inherit; font-size:12px; line-height:1.45; color:#14281D;">
          <div style="font-weight:700; font-size:13px; margin-bottom:2px;">Kampus PENS Surabaya</div>
          <div style="color:#3D5347; font-size:11px;">Jl. Raya ITS, Sukolilo, Surabaya</div>
        </div>
      `);
    } else {
      activeMapNodes.forEach((node) => {
        const lat = Number(node.latitude);
        const lng = Number(node.longitude);
        const isSim = Boolean(node.is_simulation);
        const isOnline = Boolean(node.online);
        const isSelected = selectedDeviceId && selectedDeviceId === node.device_id;

        const pinColor = isSim
          ? '#D97706'
          : isOnline
          ? '#15803D'
          : node.status === 'offline'
          ? '#DC2626'
          : '#6E8578';

        const size = isSelected ? 32 : 26;
        const customIcon = L.divIcon({
          className: 'smartair-map-pin',
          html: `
            <div style="background:${pinColor}; width:${size}px; height:${size}px; border-radius:8px; border:2px solid #ffffff; box-shadow:0 4px 10px rgba(20,40,29,0.28); display:flex; align-items:center; justify-content:center; color:#ffffff;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            </div>
          `,
          iconSize: [size, size],
          iconAnchor: [size / 2, size],
          popupAnchor: [0, -size],
        });

        const reading = node.latest_reading;
        const pmText =
          reading?.pm25 !== null && reading?.pm25 !== undefined
            ? `${Number(reading.pm25).toFixed(1)} µg/m³`
            : '--';
        const tempText =
          reading?.suhu !== null && reading?.suhu !== undefined
            ? `${Number(reading.suhu).toFixed(1)} °C`
            : '--';
        const humText =
          reading?.kelembapan !== null && reading?.kelembapan !== undefined
            ? `${Number(reading.kelembapan).toFixed(0)} %`
            : '--';
        const rssiVal = reading?.rssi ?? node.last_rssi;
        const rssiText =
          rssiVal !== null && rssiVal !== undefined ? `${Number(rssiVal)} dBm` : '--';
        const statusText = isSim
          ? 'SIMULASI'
          : node.status_label || 'Belum Ada Data';
        const timeText = isSim ? 'Contoh tampilan' : formatDateTimeId(node.last_seen_at);

        const marker = L.marker([lat, lng], { icon: customIcon }).addTo(layer);
        marker.bindPopup(`
          <div style="min-width:190px; font-family:inherit; font-size:12px; line-height:1.45; color:#14281D;">
            <div style="font-weight:700; font-size:13px; margin-bottom:2px;">${escapeHtml(node.name || node.device_id)}</div>
            <div style="color:#3D5347; font-size:11px; margin-bottom:6px;">ID: <code>${escapeHtml(node.device_id)}</code> · ${escapeHtml(node.location_name || '')}</div>
            <div style="font-weight:600; font-size:11px; margin-bottom:6px;">Status: ${escapeHtml(statusText)}</div>
            <div style="border-top:1px solid #DDE8E2; padding-top:6px; margin-bottom:4px;">
              <div>PM2.5: <b>${escapeHtml(pmText)}</b></div>
              <div>Suhu: <b>${escapeHtml(tempText)}</b> · RH: <b>${escapeHtml(humText)}</b></div>
              <div>Sinyal Wi-Fi: <b>${escapeHtml(rssiText)}</b></div>
            </div>
            <div style="color:#3D5347; font-size:10px;">Pembaruan: ${escapeHtml(timeText)}</div>
          </div>
        `);

        marker.on('click', () => {
          if (onSelectDevice && !isSim) {
            onSelectDevice(node);
          }
        });

        if (isSelected) {
          marker.openPopup();
        }
      });
    }

    const nodesKey = `${activeMapNodes
      .map((n) => `${n.device_id}:${n.latitude}:${n.longitude}`)
      .join('|')}#${selectedDeviceId || ''}`;
    if (lastCenteredKeyRef.current !== nodesKey) {
      lastCenteredKeyRef.current = nodesKey;
      centerOnNodes();
    }
    setTimeout(() => map.invalidateSize(), 150);
  }, [activeMapNodes, selectedDeviceId]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-[#DDE8E2] shadow-card flex flex-col justify-between h-full overflow-hidden">
      {showHeader && (
        <div className="px-5 py-3.5 border-b border-[#DDE8E2] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-[#14281D] text-sm">Peta Lokasi Perangkat</h3>
            <p className="text-xs font-tabular text-[#3D5347]">
              {hasRealCoordinates
                ? `${realDevicesWithCoords.length} titik koordinat terdaftar`
                : 'Berpusat di Kampus PENS Surabaya'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={centerOnNodes}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-xs font-semibold bg-white hover:bg-[#F2FAF5] text-[#14281D] border border-[#7E9A8B] transition-colors"
              title="Pusatkan peta"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              <span>Pusatkan</span>
            </button>

            {!hasRealCoordinates && (
              <Link
                to="/dashboard/pengaturan"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-xs font-semibold bg-[#E6F5EC] hover:bg-[#D5EFE0] text-[#115E31] border border-[#7E9A8B] transition-colors"
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Atur Koordinat</span>
              </Link>
            )}

            {showViewAllLink && (
              <Link
                to="/dashboard/peta"
                className="inline-flex items-center min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#15803D] hover:bg-[#E6F5EC] transition-colors"
              >
                Buka Peta Penuh
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="p-4">
        <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-[#DDE8E2] relative bg-[#E6F5EC]`}>
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>
      </div>
    </div>
  );
}
