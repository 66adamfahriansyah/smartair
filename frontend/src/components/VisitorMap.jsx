import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, AlertCircle, RefreshCw, CheckCircle2, ShieldCheck } from 'lucide-react';
import L from 'leaflet';

export default function VisitorMap() {
  const [status, setStatus] = useState('idle'); // 'idle' | 'requesting' | 'granted' | 'denied' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [coords, setCoords] = useState(null); // { lat, lng, accuracy }
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setStatus('error');
      setErrorMessage('Browser Anda tidak mendukung Geolocation API.');
      return;
    }

    setStatus('requesting');
    setErrorMessage('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setCoords({
          lat: latitude,
          lng: longitude,
          accuracy: Math.round(accuracy)
        });
        setStatus('granted');
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setStatus('denied');
          setErrorMessage('Izin akses lokasi browser ditolak. Lokasi Anda tidak dapat ditampilkan.');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setStatus('error');
          setErrorMessage('Informasi lokasi perangkat saat ini tidak tersedia.');
        } else if (error.code === error.TIMEOUT) {
          setStatus('error');
          setErrorMessage('Waktu permintaan lokasi habis. Silakan coba kembali.');
        } else {
          setStatus('error');
          setErrorMessage('Gagal memperoleh lokasi: ' + error.message);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  // Initialize or update Leaflet map when status === 'granted' and coords exist
  useEffect(() => {
    if (status !== 'granted' || !coords || !mapContainerRef.current) return;

    // Fix standard Leaflet default icon issues in Webpack/Vite
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [coords.lat, coords.lng],
        zoom: 14,
        zoomControl: true,
        scrollWheelZoom: false
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> kontributor',
        maxZoom: 19,
      }).addTo(map);

      // Custom green marker icon
      const customIcon = L.divIcon({
        className: 'custom-map-marker',
        html: `
          <div style="background-color: #16a34a; width: 28px; height: 28px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -28]
      });

      const marker = L.marker([coords.lat, coords.lng], { icon: customIcon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family: inherit; font-size: 13px; line-height: 1.4;">
          <b style="color: #16a34a;">Lokasi Pengunjung Anda</b><br/>
          Lat: ${coords.lat.toFixed(5)}<br/>
          Lng: ${coords.lng.toFixed(5)}<br/>
          Akurasi: ±${coords.accuracy} m
        </div>
      `).openPopup();

      const circle = L.circle([coords.lat, coords.lng], {
        radius: coords.accuracy,
        color: '#16a34a',
        fillColor: '#22c55e',
        fillOpacity: 0.15,
        weight: 1.5
      }).addTo(map);

      mapInstanceRef.current = map;
      markerRef.current = marker;
      circleRef.current = circle;
    } else {
      const map = mapInstanceRef.current;
      map.setView([coords.lat, coords.lng], 14);
      if (markerRef.current) markerRef.current.setLatLng([coords.lat, coords.lng]);
      if (circleRef.current) {
        circleRef.current.setLatLng([coords.lat, coords.lng]);
        circleRef.current.setRadius(coords.accuracy);
      }
    }

    return () => {
      // Don't necessarily destroy unless unmounting
    };
  }, [status, coords]);

  // Clean up map instance when component unmounts
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="bg-white/95 rounded-2xl p-5 border border-emerald-100 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
              <MapPin className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-slate-800 text-base">Peta Lokasi Pengunjung</h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Menampilkan posisi perangkat browser Anda saat ini. Posisi tidak dikirim ke server/database.
          </p>
        </div>

        {status === 'granted' && (
          <button
            onClick={requestLocation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Perbarui Posisi
          </button>
        )}
      </div>

      {status === 'idle' && (
        <div className="border border-dashed border-emerald-200 bg-emerald-50/40 rounded-xl p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
            <Navigation className="w-6 h-6" />
          </div>
          <h4 className="font-semibold text-slate-800 text-sm mb-1">Tampilkan Posisi Anda di Peta</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
            Fitur ini menggunakan Geolocation API browser untuk menandai koordinat Anda saat membuka monitoring. Koordinat bersifat lokal di browser dan tidak disimpan ke MySQL.
          </p>
          <button
            onClick={requestLocation}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-sm transition-all"
          >
            <MapPin className="w-4 h-4" />
            Izinkan Akses Lokasi Browser
          </button>
        </div>
      )}

      {status === 'requesting' && (
        <div className="border border-dashed border-emerald-200 bg-emerald-50/50 rounded-xl p-8 text-center animate-pulse">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3 animate-spin">
            <RefreshCw className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-slate-700">Menghubungi Geolocation API browser...</p>
          <p className="text-[11px] text-slate-400 mt-1">Harap pilih "Izinkan" jika browser meminta izin lokasi.</p>
        </div>
      )}

      {status === 'denied' && (
        <div className="border border-amber-200 bg-amber-50/60 rounded-xl p-4 text-slate-700">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-amber-900 mb-0.5">Izin Lokasi Browser Ditolak</p>
              <p className="text-slate-600 mb-3">{errorMessage}</p>
              <p className="text-[11px] text-slate-500 mb-3">
                Monitoring kualitas udara tetap berjalan normal tanpa peta lokasi. Jika ingin mengaktifkan, berikan izin lokasi pada setelan situs browser Anda lalu klik tombol di bawah.
              </p>
              <button
                onClick={requestLocation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Coba Minta Izin Ulang
              </button>
            </div>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="border border-rose-200 bg-rose-50/60 rounded-xl p-4 text-slate-700">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-rose-900 mb-0.5">Lokasi Tidak Dapat Diperoleh</p>
              <p className="text-slate-600 mb-3">{errorMessage}</p>
              <button
                onClick={requestLocation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-800 bg-rose-100 hover:bg-rose-200 border border-rose-300 rounded-lg transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      )}

      {status === 'granted' && coords && (
        <div className="space-y-3">
          <div className="h-64 sm:h-72 w-full rounded-xl overflow-hidden border border-emerald-100 relative">
            <div ref={mapContainerRef} className="h-full w-full" />
          </div>

          <div className="flex flex-wrap items-center justify-between text-xs text-slate-600 bg-emerald-50/60 px-3 py-2 rounded-lg border border-emerald-100 gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="font-medium text-slate-700">
                Koordinat Anda: <span className="font-mono">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span>
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Akurasi: ±{coords.accuracy} m (OpenStreetMap)</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
