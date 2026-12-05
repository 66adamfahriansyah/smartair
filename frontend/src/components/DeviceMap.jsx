import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { MapPin, Crosshair, ArrowRight, AlertTriangle, Settings } from 'lucide-react';
import { formatDateTimeId } from '../utils/constants';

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
    () => devices.filter((d) => d.latitude !== null && d.longitude !== null),
    [devices]
  );

  const hasRealCoordinates = realDevicesWithCoords.length > 0;
  const activeMapNodes = realDevicesWithCoords;
  const lastCenteredKeyRef = useRef('');

  const centerOnNodes = () => {
    const map = mapRef.current;
    if (!map || activeMapNodes.length === 0) return;

    if (selectedDeviceId) {
      const target = activeMapNodes.find((d) => d.device_id === selectedDeviceId);
      if (target) {
        map.setView([Number(target.latitude), Number(target.longitude)], 15, { animate: true });
        return;
      }
    }

    if (activeMapNodes.length === 1) {
      map.setView([Number(activeMapNodes[0].latitude), Number(activeMapNodes[0].longitude)], 15, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(
      activeMapNodes.map((d) => [Number(d.latitude), Number(d.longitude)])
    );
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  };

  useEffect(() => {
    if (!mapContainerRef.current || activeMapNodes.length === 0) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersLayerRef.current = null;
      }
      return;
    }

    if (!mapRef.current) {
      const first = activeMapNodes[0];
      const map = L.map(mapContainerRef.current, {
        center: [Number(first.latitude), Number(first.longitude)],
        zoom: 14,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap kontributor',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    const layer = markersLayerRef.current;
    layer.clearLayers();

    activeMapNodes.forEach((node) => {
      const lat = Number(node.latitude);
      const lng = Number(node.longitude);
      const isSim = Boolean(node.is_simulation);
      const isOnline = Boolean(node.online);
      const isSelected = selectedDeviceId && selectedDeviceId === node.device_id;

      const pinColor = isSim
        ? '#F59E0B'
        : isOnline
        ? '#059669'
        : node.status === 'offline'
        ? '#EF4444'
        : '#6B7280';

      const customIcon = L.divIcon({
        className: 'smartair-map-pin',
        html: `
          <div style="background:${pinColor}; width:${isSelected ? 34 : 28}px; height:${isSelected ? 34 : 28}px; border-radius:9999px; border:3px solid #ffffff; box-shadow:0 4px 12px rgba(31,41,55,0.28); display:flex; align-items:center; justify-content:center; color:#ffffff;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          </div>
        `,
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 34 : 28],
        popupAnchor: [0, -28],
      });

      const reading = node.latest_reading;
      const pmText = reading?.pm25 !== null && reading?.pm25 !== undefined ? `${Number(reading.pm25).toFixed(1)} µg/m³` : '--';
      const tempText = reading?.suhu !== null && reading?.suhu !== undefined ? `${Number(reading.suhu).toFixed(1)} °C` : '--';
      const humText = reading?.kelembapan !== null && reading?.kelembapan !== undefined ? `${Number(reading.kelembapan).toFixed(0)} %` : '--';
      const statusText = isSim ? 'SIMULASI (Non-Produksi)' : (node.status_label || 'Belum Ada Data');
      const timeText = isSim ? 'Contoh tampilan' : formatDateTimeId(node.last_seen_at);

      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(layer);
      marker.bindPopup(`
        <div style="min-width:190px; font-family:inherit; color:#1F2937; font-size:12px; line-height:1.45;">
          <div style="font-weight:800; font-size:13px; margin-bottom:2px;">${escapeHtml(node.name || node.device_id)}</div>
          <div style="color:#6B7280; font-size:11px; margin-bottom:6px;">ID: <code>${escapeHtml(node.device_id)}</code> • ${escapeHtml(node.location_name || '')}</div>
          <div style="display:inline-block; padding:2px 8px; border-radius:99px; font-weight:700; font-size:10px; background:#EAF8F1; color:#047857; border:1px solid #D1FAE5; margin-bottom:6px;">
            Status: ${escapeHtml(statusText)}
          </div>
          <div style="background:#F5FBF7; border:1px solid #D1FAE5; padding:6px 8px; border-radius:8px; margin-bottom:4px;">
            <div>Partikulat: <b>${escapeHtml(pmText)}</b></div>
            <div>Suhu: <b>${escapeHtml(tempText)}</b> • Kelembapan: <b>${escapeHtml(humText)}</b></div>
          </div>
          <div style="color:#6B7280; font-size:10px;">Pembaruan: ${escapeHtml(timeText)}</div>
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

    const nodesKey = `${activeMapNodes.map((n) => `${n.device_id}:${n.latitude}:${n.longitude}`).join('|')}#${selectedDeviceId || ''}`;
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
    <div className="bg-white rounded-2xl p-5 border border-[#E5E7EB] shadow-card flex flex-col justify-between h-full">
      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669]">
              <MapPin className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-bold text-[#1F2937] text-sm sm:text-base">Lokasi Perangkat</h3>
              <p className="text-[11px] text-[#6B7280]">
                {hasRealCoordinates
                  ? `${realDevicesWithCoords.length} perangkat terkonfigurasi`
                  : 'Koordinat perangkat belum dikonfigurasi'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeMapNodes.length > 0 && (
              <button
                type="button"
                onClick={centerOnNodes}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F5FBF7] hover:bg-[#EAF8F1] text-[#047857] border border-[#D1FAE5] transition-colors"
                title="Pusatkan peta ke perangkat"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Pusatkan</span>
              </button>
            )}
            {showViewAllLink && (
              <Link
                to="/dashboard/peta"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#059669] hover:text-[#047857] transition-colors"
              >
                <span>Lihat Peta</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}

      {activeMapNodes.length > 0 ? (
        <div className={`${heightClass} w-full rounded-xl overflow-hidden border border-[#E5E7EB] relative`}>
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>
      ) : (
        <div className={`${heightClass} w-full rounded-xl border border-dashed border-[#D1FAE5] bg-[#F5FBF7] p-5 flex flex-col items-center justify-center text-center`}>
          <div className="w-11 h-11 rounded-full bg-[#EAF8F1] border border-[#D1FAE5] text-[#059669] flex items-center justify-center mb-2.5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#1F2937] mb-1">
            Lokasi Perangkat Belum Dikonfigurasi
          </p>
          <p className="text-xs text-[#6B7280] max-w-sm mb-4">
            Koordinat GPS/lokasi perangkat belum diisi pada database. Sistem tidak menampilkan koordinat fiktif sebagai lokasi nyata.
          </p>
          <Link
            to="/dashboard/pengaturan"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#059669] hover:bg-[#047857] text-white transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            Atur Koordinat Perangkat
          </Link>
        </div>
      )}
    </div>
  );
}
