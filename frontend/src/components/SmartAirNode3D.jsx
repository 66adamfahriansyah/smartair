import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw, Pause, Play } from 'lucide-react';

export default function SmartAirNode3D({ latestData = null, deviceStatus = null }) {
  const mountRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [webglError, setWebglError] = useState(false);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const screenTextureRef = useRef(null);
  const oledCanvasRef = useRef(null);
  const isDraggingRef = useRef(false);
  const targetParallaxRef = useRef({ x: 0, y: 0, rotX: 0, rotY: 0 });
  const currentParallaxRef = useRef({ x: 0, y: 0, rotX: 0, rotY: 0 });

  const hasReading = Boolean(latestData && latestData.pm25 !== null && latestData.pm25 !== undefined);
  const isOnline = Boolean(deviceStatus?.online);

  const pm25 = hasReading ? Number(latestData.pm25).toFixed(1) : '--';
  const suhu = latestData?.suhu !== null && latestData?.suhu !== undefined ? Number(latestData.suhu).toFixed(1) : '--';
  const hum = latestData?.kelembapan !== null && latestData?.kelembapan !== undefined ? Number(latestData.kelembapan).toFixed(0) : '--';

  let mqText = '--';
  if (latestData) {
    if (latestData.mq_warmup) {
      mqText = 'Pemanasan';
    } else if (latestData.gas_ppm !== null && latestData.gas_ppm !== undefined) {
      mqText = `${Number(latestData.gas_ppm).toFixed(0)} ppm`;
    } else if (latestData.mq_indeks !== null && latestData.mq_indeks !== undefined) {
      mqText = `${latestData.mq_indeks} idx`;
    } else if (latestData.mq_adc !== null && latestData.mq_adc !== undefined) {
      mqText = `ADC ${latestData.mq_adc}`;
    }
  }

  const airStatus = hasReading
    ? (latestData.status_udara === 'PERLU_KALIBRASI' ? 'ESTIMASI' : latestData.status_udara)
    : 'MENUNGGU';

  // Pergantian halaman di layar OLED (berhenti otomatis jika prefers-reduced-motion aktif)
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const timer = setInterval(() => {
      setActivePageIndex((prev) => (prev === 0 ? 1 : 0));
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  // Update canvas OLED Texture ketika data atau halaman berubah
  useEffect(() => {
    if (!oledCanvasRef.current || !screenTextureRef.current) return;
    const canvas = oledCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Latar belakang hitam pekat OLED
    ctx.fillStyle = '#040d08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid garis halus OLED bernuansa hijau natural
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.height; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvas.width, i);
      ctx.stroke();
    }

    // Header layar OLED: ikon daun hijau + SmartAir Node + ikon Wi-Fi
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(36, 42, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#040d08';
    ctx.beginPath();
    ctx.arc(41, 38, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('SmartAir Node', 62, 48);

    // Ikon Wi-Fi status
    const wifiColor = isOnline ? '#22c55e' : '#94a3b8';
    ctx.strokeStyle = wifiColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(460, 52, 20, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(460, 52, 13, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = wifiColor;
    ctx.beginPath();
    ctx.arc(460, 48, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Garis pemisah header
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 72);
    ctx.lineTo(488, 72);
    ctx.stroke();

    if (activePageIndex === 0) {
      ctx.font = '600 23px monospace';

      ctx.fillStyle = '#86efac';
      ctx.fillText('GP2Y  :', 32, 125);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(hasReading ? `${pm25} µg/m³` : '-- µg/m³', 170, 125);

      ctx.fillStyle = '#fdba74';
      ctx.fillText('DHT22 :', 32, 175);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(suhu !== '--' ? `${suhu} °C` : '-- °C', 170, 175);

      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('MQ135 :', 32, 225);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(mqText, 170, 225);

      ctx.fillStyle = hasReading ? '#22c55e' : '#94a3b8';
      ctx.fillRect(32, 270, 10, 10);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '500 16px sans-serif';
      ctx.fillText(`Status: ${airStatus}  •  Hum: ${hum}% RH`, 52, 280);
    } else {
      ctx.font = '600 22px monospace';

      ctx.fillStyle = '#86efac';
      ctx.fillText('PERANGKAT:', 32, 125);
      ctx.fillStyle = isOnline ? '#6ee7b7' : '#cbd5e1';
      ctx.fillText(isOnline ? 'Online' : (deviceStatus?.label || 'Menunggu'), 200, 125);

      ctx.fillStyle = '#a7f3d0';
      ctx.fillText('KELEMB.  :', 32, 175);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(hum !== '--' ? `${hum} %RH` : '-- %RH', 200, 175);

      ctx.fillStyle = '#fde047';
      ctx.fillText('DATA DB  :', 32, 225);
      ctx.fillStyle = hasReading ? '#6ee7b7' : '#94a3b8';
      ctx.fillText(hasReading ? 'Tersimpan' : 'Belum Ada', 200, 225);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('ESP32 • GP2Y1010AU0F • MQ-135 • DHT22', 32, 280);
    }

    screenTextureRef.current.needsUpdate = true;
  }, [pm25, suhu, hum, mqText, airStatus, hasReading, isOnline, deviceStatus?.label, activePageIndex]);

  // Three.js Scene Setup (Mempertahankan seluruh geometri, proporsi & komponen perangkat asli)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 450;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 0.8, 35.5);
    cameraRef.current = camera;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return undefined;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.3, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 16;
    controls.maxDistance = 48;
    controls.minPolarAngle = Math.PI * 0.15;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.addEventListener('start', () => {
      isDraggingRef.current = true;
    });
    controls.addEventListener('end', () => {
      isDraggingRef.current = false;
    });
    controlsRef.current = controls;

    // Pencahayaan realistis bernuansa natural + mint lembut
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.25);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 2.0);
    dirLight1.position.set(10, 15, 15);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa7f3d0, 0.85);
    dirLight2.position.set(-15, -10, 10);
    scene.add(dirLight2);

    const backLight = new THREE.DirectionalLight(0xffffff, 1.2);
    backLight.position.set(0, 10, -15);
    scene.add(backLight);

    // Materials
    const casingMaterial = new THREE.MeshStandardMaterial({
      color: 0xebedf0,
      roughness: 0.38,
      metalness: 0.08,
    });

    const blackPlasticMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.7,
      metalness: 0.2,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.85,
    });

    const screwMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.2,
      metalness: 0.95,
    });

    const dhtWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.05,
    });

    const mqBlueMat = new THREE.MeshStandardMaterial({
      color: 0x087eca,
      roughness: 0.35,
      metalness: 0.1,
    });

    const deviceGroup = new THREE.Group();
    scene.add(deviceGroup);

    // A. Casing Utama
    const casingWidth = 6.4;
    const casingHeight = 12.0;
    const casingDepth = 3.6;
    const casingRadius = 0.5;

    const casingShape = new THREE.Shape();
    const x = -casingWidth / 2;
    const y = -casingHeight / 2;
    const w = casingWidth;
    const h = casingHeight;
    const r = casingRadius;

    casingShape.moveTo(x + r, y);
    casingShape.lineTo(x + w - r, y);
    casingShape.quadraticCurveTo(x + w, y, x + w, y + r);
    casingShape.lineTo(x + w, y + h - r);
    casingShape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    casingShape.lineTo(x + r, y + h);
    casingShape.quadraticCurveTo(x, y + h, x, y + h - r);
    casingShape.lineTo(x, y + r);
    casingShape.quadraticCurveTo(x, y, x + r, y);

    const casingGeom = new THREE.ExtrudeGeometry(casingShape, {
      depth: casingDepth,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.25,
      bevelThickness: 0.25,
    });
    casingGeom.center();
    const casingMesh = new THREE.Mesh(casingGeom, casingMaterial);
    casingMesh.castShadow = true;
    casingMesh.receiveShadow = true;
    deviceGroup.add(casingMesh);

    // 4 Sekrup Sudut
    const screwPositions = [
      [-2.5, 5.2, casingDepth / 2 + 0.26],
      [2.5, 5.2, casingDepth / 2 + 0.26],
      [-2.5, -5.2, casingDepth / 2 + 0.26],
      [2.5, -5.2, casingDepth / 2 + 0.26],
    ];
    screwPositions.forEach(([sx, sy, sz]) => {
      const screwGeom = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16);
      screwGeom.rotateX(Math.PI / 2);
      const screw = new THREE.Mesh(screwGeom, screwMat);
      screw.position.set(sx, sy, sz);
      deviceGroup.add(screw);

      const slotGeom = new THREE.BoxGeometry(0.35, 0.06, 0.02);
      const slot = new THREE.Mesh(slotGeom, blackPlasticMat);
      slot.position.set(sx, sy, sz + 0.04);
      deviceGroup.add(slot);
    });

    // B. Layar OLED Dynamic Canvas Texture
    const oledCanvas = document.createElement('canvas');
    oledCanvas.width = 512;
    oledCanvas.height = 320;
    oledCanvasRef.current = oledCanvas;

    const oledTexture = new THREE.CanvasTexture(oledCanvas);
    oledTexture.minFilter = THREE.LinearFilter;
    oledTexture.magFilter = THREE.LinearFilter;
    screenTextureRef.current = oledTexture;

    const bezelGeom = new THREE.BoxGeometry(4.7, 3.2, 0.12);
    const bezelMesh = new THREE.Mesh(bezelGeom, blackPlasticMat);
    bezelMesh.position.set(0, 0.3, casingDepth / 2 + 0.28);
    deviceGroup.add(bezelMesh);

    const screenGeom = new THREE.PlaneGeometry(4.4, 2.9);
    const screenMat = new THREE.MeshStandardMaterial({
      map: oledTexture,
      roughness: 0.1,
      metalness: 0.1,
      emissive: 0xffffff,
      emissiveMap: oledTexture,
      emissiveIntensity: 0.85,
    });
    const screenMesh = new THREE.Mesh(screenGeom, screenMat);
    screenMesh.position.set(0, 0.3, casingDepth / 2 + 0.35);
    deviceGroup.add(screenMesh);

    // C. Komponen Bagian Atas (Antena SMA, 3 LED, Buzzer)
    const antennaGroup = new THREE.Group();
    antennaGroup.position.set(-2.0, casingHeight / 2 + 0.25, 0);

    const smaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.65, 8), brassMat);
    smaMesh.position.y = 0.32;
    antennaGroup.add(smaMesh);

    const antBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 1.2, 16), blackPlasticMat);
    antBase.position.y = 1.2;
    antennaGroup.add(antBase);

    const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.8, 16), blackPlasticMat);
    antRod.position.y = 4.6;
    antennaGroup.add(antRod);

    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 8), blackPlasticMat);
    antTip.position.y = 7.5;
    antennaGroup.add(antTip);

    deviceGroup.add(antennaGroup);

    const ledColors = [
      { color: 0xef4444, emissive: 0xdc2626, x: -0.6 },
      { color: 0xeab308, emissive: 0xca8a04, x: 0.0 },
      { color: 0x20b981, emissive: 0x059669, x: 0.6 },
    ];
    ledColors.forEach(({ color, emissive, x: lx }) => {
      const ledBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 16), blackPlasticMat);
      ledBase.position.set(lx, casingHeight / 2 + 0.35, 0);
      deviceGroup.add(ledBase);

      const ledMat = new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        transparent: true,
        opacity: 0.95,
      });
      const ledDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        ledMat
      );
      ledDome.position.set(lx, casingHeight / 2 + 0.45, 0);
      deviceGroup.add(ledDome);
    });

    const buzzerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 24), blackPlasticMat);
    buzzerMesh.position.set(1.9, casingHeight / 2 + 0.65, 0);
    deviceGroup.add(buzzerMesh);

    const holeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16),
      new THREE.MeshBasicMaterial({ color: 0x050505 })
    );
    holeMesh.position.set(1.9, casingHeight / 2 + 1.11, 0);
    deviceGroup.add(holeMesh);

    // D. Sensor Sisi Kiri (Sharp GP2Y1010AU0F) & Sisi Kanan (DHT22 + MQ-135)
    const sharpGroup = new THREE.Group();
    sharpGroup.position.set(-casingWidth / 2 - 0.45, -0.4, 0);
    sharpGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.5, 2.0), blackPlasticMat));
    for (let row = -0.8; row <= 0.8; row += 0.4) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 1.4), casingMaterial);
      slot.position.set(0, row, 0);
      sharpGroup.add(slot);
    }
    deviceGroup.add(sharpGroup);

    const dhtGroup = new THREE.Group();
    dhtGroup.position.set(casingWidth / 2 + 0.48, 1.2, 0);
    dhtGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 1.7), dhtWhiteMat));
    for (let rPos = -0.6; rPos <= 0.6; rPos += 0.35) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 1.2), blackPlasticMat);
      vent.position.set(0, rPos, 0);
      dhtGroup.add(vent);
    }
    deviceGroup.add(dhtGroup);

    const mqGroup = new THREE.Group();
    mqGroup.position.set(casingWidth / 2 + 0.5, -2.4, 0);
    mqGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, 1.7), mqBlueMat));
    const meshDomeGeom = new THREE.CylinderGeometry(0.55, 0.55, 0.8, 16);
    meshDomeGeom.rotateZ(Math.PI / 2);
    const meshDome = new THREE.Mesh(meshDomeGeom, screwMat);
    meshDome.position.set(0.2, 0, 0);
    mqGroup.add(meshDome);
    deviceGroup.add(mqGroup);

    // E. Soket Jack Connector di Bawah Kiri Casing
    const jackGroup = new THREE.Group();
    jackGroup.position.set(-1.6, -casingHeight / 2 - 0.25, 0);
    const jackFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 16), blackPlasticMat);
    jackFlange.position.y = -0.15;
    jackGroup.add(jackFlange);

    for (let i = 0; i < 4; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42 - i * 0.04, 0.42 - i * 0.04, 0.22, 16),
        blackPlasticMat
      );
      ring.position.y = -0.45 - i * 0.28;
      jackGroup.add(ring);
    }
    const cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.0, 16), blackPlasticMat);
    cableMesh.position.y = -3.4;
    jackGroup.add(cableMesh);
    deviceGroup.add(jackGroup);

    const baseRotX = 0.08;
    let baseRotY = -0.32;
    deviceGroup.rotation.y = baseRotY;
    deviceGroup.rotation.x = baseRotX;

    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      if (autoRotate && controlsRef.current && !isDraggingRef.current) {
        baseRotY += 0.0055;
      }

      // Parallax halus yang berhenti saat drag manual dan kembali lembut saat pointer keluar
      const target = isDraggingRef.current
        ? { x: 0, y: 0, rotX: 0, rotY: 0 }
        : targetParallaxRef.current;
      const cur = currentParallaxRef.current;
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      cur.rotX += (target.rotX - cur.rotX) * 0.06;
      cur.rotY += (target.rotY - cur.rotY) * 0.06;

      deviceGroup.position.x = cur.x;
      deviceGroup.position.y = cur.y;
      deviceGroup.rotation.x = baseRotX + cur.rotX;
      deviceGroup.rotation.y = baseRotY + cur.rotY;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (!cw || !ch) return;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(handleResize)
      : null;
    if (resizeObserver) resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      oledTexture.dispose();
      renderer.dispose();
    };
  }, []);

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 0.8, 35.5);
      controlsRef.current.target.set(0, 0.3, 0);
      controlsRef.current.update();
      setAutoRotate(false);
    }
  };

  const handlePointerMove = (e) => {
    if (isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetParallaxRef.current = {
      x: Math.max(-1, Math.min(1, nx)) * 0.28,
      y: Math.max(-1, Math.min(1, -ny)) * 0.2,
      rotX: Math.max(-1, Math.min(1, ny)) * 0.04,
      rotY: Math.max(-1, Math.min(1, nx)) * 0.06,
    };
  };

  const handlePointerLeave = () => {
    targetParallaxRef.current = { x: 0, y: 0, rotX: 0, rotY: 0 };
  };

  return (
    <div
      className="w-full flex flex-col items-center select-none animate-device-enter"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="relative w-full h-[340px] sm:h-[400px] lg:h-[450px] flex items-center justify-center">
        {webglError ? (
          <div className="p-6 text-center text-xs text-ink-muted">
            <p className="font-bold text-ink mb-1">Pratinjau 3D Tidak Tersedia</p>
            <p>Browser atau perangkat Anda saat ini tidak mendukung akselerasi WebGL.</p>
          </div>
        ) : (
          <div
            ref={mountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            aria-label="Model 3D interaktif perangkat SmartAir Node, seret untuk memutar"
          />
        )}
      </div>
    </div>
  );
}
