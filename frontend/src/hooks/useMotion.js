import { useEffect, useRef, useState } from 'react';

/**
 * Mengamati saat elemen pertama kali masuk ke viewport (hanya berjalan sekali).
 */
export function useInViewOnce(options = { threshold: 0.15 }) {
  const ref = useRef(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    if (hasEntered) return undefined;
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setHasEntered(true);
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setHasEntered(true);
        observer.disconnect();
      }
    }, options);

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasEntered, options.threshold]);

  return [ref, hasEntered];
}

/**
 * Memberikan sinyal highlight singkat hanya ketika nilai sensor aktual benar-benar berubah.
 * Tidak memicu animasi jika nilai sama atau saat belum ada data.
 */
export function useValueChangePulse(value, durationMs = 750) {
  const prevValueRef = useRef(undefined);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    const normalized = value === null || value === undefined ? null : String(value);

    // Abaikan render awal dan kondisi kosong
    if (prevValueRef.current === undefined) {
      prevValueRef.current = normalized;
      return undefined;
    }

    if (normalized !== null && prevValueRef.current !== normalized) {
      prevValueRef.current = normalized;
      setPulsing(true);
      const timer = setTimeout(() => setPulsing(false), durationMs);
      return () => clearTimeout(timer);
    }

    prevValueRef.current = normalized;
    return undefined;
  }, [value, durationMs]);

  return pulsing;
}
