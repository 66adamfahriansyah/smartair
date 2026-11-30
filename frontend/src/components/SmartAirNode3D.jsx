import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw, Pause, Play, RefreshCw, ZoomIn, Eye } from 'lucide-react';

export default function SmartAirNode3D({ latestData, isOnline = true }) {
  const mountRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const screenTextureRef = useRef(null);
  const oledCanvasRef = useRef(null);

  // Ambil data aktual
  const pm25 = latestData?.pm25 !== null && latestData?.pm25 !== undefined ? Number(latestData.pm25).toFixed(0) : '24';
  const suhu = latestData?.suhu !== null && latestData?.suhu !== undefined ? Number(latestData.suhu).toFixed(1) : '30.2';
  const hum = latestData?.kelembapan !== null && latestData?.kelembapan !== undefined ? Number(latestData.kelembapan).toFixed(0) : '71';
  const mq = latestData?.gas_ppm !== null && latestData?.gas_ppm !== undefined 
    ? `${Number(latestData.gas_ppm).toFixed(0)} ppm` 
    : (latestData?.mq_indeks !== null && latestData?.mq_indeks !== undefined ? `${latestData.mq_indeks} idx` : '52 idx');
  const airStatus = latestData?.status_udara || 'BAIK';
  const score = latestData?.skor_polusi || 40;

  // Pergantian halaman otomatis di layar OLED setiap 3.5 detik
  useEffect(() => {
    const timer = setInterval(() => {
      setActivePageIndex(prev => (prev === 0 ? 1 : 0));
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  // Update canvas OLED Texture ketika data atau halaman berubah
  useEffect(() => {
    if (!oledCanvasRef.current || !screenTextureRef.current) return;
    const canvas = oledCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Bersihkan canvas dengan latar belakang hitam pekat khas OLED
    ctx.fillStyle = '#040d08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid garis halus OLED
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.height; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(canvas.width, i);
      ctx.stroke();
    }

    // Header layar OLED
    // 1. Icon daun hijau di kiri
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(36, 42, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#040d08';
    ctx.beginPath();
    ctx.arc(42, 38, 10, 0, Math.PI * 2);
    ctx.fill();

    // 2. Teks Smart Air Node
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Smart Air Node', 60, 48);

    // 3. Icon Wi-Fi biru di kanan
    ctx.strokeStyle = isOnline ? '#38bdf8' : '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(460, 52, 20, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(460, 52, 13, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = isOnline ? '#38bdf8' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(460, 48, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Garis pemisah header
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 72);
    ctx.lineTo(488, 72);
    ctx.stroke();

    // Konten halaman OLED
    if (activePageIndex === 0) {
      // Halaman 1: Parameter Utama
      ctx.font = '600 24px monospace';
      
      // PM2.5
      ctx.fillStyle = '#86efac';
      ctx.fillText('PM2.5  :', 32, 125);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${pm25} µg/m³`, 180, 125);

      // Suhu DHT22
      ctx.fillStyle = '#fdba74';
      ctx.fillText('DHT22  :', 32, 175);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${suhu} °C`, 180, 175);

      // Kelembapan DHT22 & MQ135
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('MQT135 :', 32, 225);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${mq}`, 180, 225);

      // Footer bar indikator status
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(32, 270, 10, 10);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '500 16px sans-serif';
      ctx.fillText(`Status: ${airStatus}  •  Hum: ${hum}% RH`, 52, 280);

    } else {
      // Halaman 2: Status Jaringan & Indeks
      ctx.font = '600 22px monospace';

      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('STATUS :', 32, 125);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${airStatus} (${score}%)`, 180, 125);

      ctx.fillStyle = '#86efac';
      ctx.fillText('KELEMB :', 32, 175);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${hum} %RH`, 180, 175);

      ctx.fillStyle = '#fde047';
      ctx.fillText('JARING :', 32, 225);
      ctx.fillStyle = isOnline ? '#86efac' : '#fca5a5';
      ctx.fillText(isOnline ? 'MQTT Terhubung' : 'Offline', 180, 225);

      // Footer
      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('Mode Pembacaan Real-time ESP32', 32, 280);
    }

    screenTextureRef.current.needsUpdate = true;
  }, [pm25, suhu, hum, mq, airStatus, score, isOnline, activePageIndex]);

  // Three.js Scene Setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 450;

    // 1. Scene & Camera
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
    camera.position.set(0, 0.5, 23);
    cameraRef.current = camera;

    // 2. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren(renderer.domElement);

    // 3. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 14;
    controls.maxDistance = 35;
    controls.minPolarAngle = Math.PI * 0.15;
    controls.maxPolarAngle = Math.PI * 0.85;
    controlsRef.current = controls;

    // 4. Lighting Realistis
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 2.0);
    dirLight1.position.set(10, 15, 15);
    dirLight1.castShadow = true;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa7f3d0, 0.8);
    dirLight2.position.set(-15, -10, 10);
    scene.add(dirLight2);

    const backLight = new THREE.DirectionalLight(0xffffff, 1.2);
    backLight.position.set(0, 10, -15);
    scene.add(backLight);

    // 5. Materials
    const casingMaterial = new THREE.MeshStandardMaterial({
      color: 0xebedf0,
      roughness: 0.38,
      metalness: 0.08
    });

    const blackPlasticMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.7,
      metalness: 0.2
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.85
    });

    const screwMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.2,
      metalness: 0.95
    });

    const dhtWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.05
    });

    const mqBlueMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.35,
      metalness: 0.1
    });

    // Root Group
    const deviceGroup = new THREE.Group();
    scene.add(deviceGroup);

    // -------------------------------------------------------------
    // A. CASING UTAMA (Ukuran Proporsi 12 cm x 6 cm x 3.8 cm)
    // -------------------------------------------------------------
    const casingWidth = 6.4;
    const casingHeight = 12.0;
    const casingDepth = 3.6;
    const casingRadius = 0.5;

    // Membuat rounded rectangle casing via ExtrudeGeometry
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

    const extrudeSettings = {
      depth: casingDepth,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.25,
      bevelThickness: 0.25
    };

    const casingGeom = new THREE.ExtrudeGeometry(casingShape, extrudeSettings);
    casingGeom.center();
    const casingMesh = new THREE.Mesh(casingGeom, casingMaterial);
    casingMesh.castShadow = true;
    casingMesh.receiveShadow = true;
    deviceGroup.add(casingMesh);

    // 4 Sekrup Perak di Sudut Depan Casing
    const screwPositions = [
      [-2.5, 5.2, casingDepth / 2 + 0.26],
      [2.5, 5.2, casingDepth / 2 + 0.26],
      [-2.5, -5.2, casingDepth / 2 + 0.26],
      [2.5, -5.2, casingDepth / 2 + 0.26]
    ];
    screwPositions.forEach(([sx, sy, sz]) => {
      const screwGeom = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16);
      screwGeom.rotateX(Math.PI / 2);
      const screw = new THREE.Mesh(screwGeom, screwMat);
      screw.position.set(sx, sy, sz);
      deviceGroup.add(screw);

      // Garis silang sekrup
      const slotGeom = new THREE.BoxGeometry(0.35, 0.06, 0.02);
      const slot = new THREE.Mesh(slotGeom, blackPlasticMat);
      slot.position.set(sx, sy, sz + 0.04);
      deviceGroup.add(slot);
    });

    // -------------------------------------------------------------
    // B. LAYAR OLED DENGAN DYNAMIC CANVAS TEXTURE
    // -------------------------------------------------------------
    const oledCanvas = document.createElement('canvas');
    oledCanvas.width = 512;
    oledCanvas.height = 320;
    oledCanvasRef.current = oledCanvas;

    const oledTexture = new THREE.CanvasTexture(oledCanvas);
    oledTexture.minFilter = THREE.LinearFilter;
    oledTexture.magFilter = THREE.LinearFilter;
    screenTextureRef.current = oledTexture;

    // Bezel Layar Hitam
    const bezelGeom = new THREE.BoxGeometry(4.7, 3.2, 0.12);
    const bezelMesh = new THREE.Mesh(bezelGeom, blackPlasticMat);
    bezelMesh.position.set(0, 0.3, casingDepth / 2 + 0.28);
    deviceGroup.add(bezelMesh);

    // Panel Layar Aktif
    const screenGeom = new THREE.PlaneGeometry(4.4, 2.9);
    const screenMat = new THREE.MeshStandardMaterial({
      map: oledTexture,
      roughness: 0.1,
      metalness: 0.1,
      emissive: 0xffffff,
      emissiveMap: oledTexture,
      emissiveIntensity: 0.85
    });
    const screenMesh = new THREE.Mesh(screenGeom, screenMat);
    screenMesh.position.set(0, 0.3, casingDepth / 2 + 0.35);
    deviceGroup.add(screenMesh);

    // -------------------------------------------------------------
    // C. KOMPONEN BAGIAN ATAS
    // -------------------------------------------------------------
    // 1. Antena Eksternal ESP32 (Atas Kiri)
    const antennaGroup = new THREE.Group();
    antennaGroup.position.set(-2.0, casingHeight / 2 + 0.25, 0);

    // SMA Connector Kuningan
    const smaGeom = new THREE.CylinderGeometry(0.42, 0.42, 0.65, 8);
    const smaMesh = new THREE.Mesh(smaGeom, brassMat);
    smaMesh.position.y = 0.32;
    antennaGroup.add(smaMesh);

    // Batang Antena Hitam
    const antBaseGeom = new THREE.CylinderGeometry(0.38, 0.4, 1.2, 16);
    const antBase = new THREE.Mesh(antBaseGeom, blackPlasticMat);
    antBase.position.y = 1.2;
    antennaGroup.add(antBase);

    const antRodGeom = new THREE.CylinderGeometry(0.32, 0.36, 5.8, 16);
    const antRod = new THREE.Mesh(antRodGeom, blackPlasticMat);
    antRod.position.y = 4.6;
    antennaGroup.add(antRod);

    const antTipGeom = new THREE.SphereGeometry(0.32, 16, 8);
    const antTip = new THREE.Mesh(antTipGeom, blackPlasticMat);
    antTip.position.y = 7.5;
    antennaGroup.add(antTip);

    deviceGroup.add(antennaGroup);

    // 2. Tiga LED Indikator (Merah, Kuning, Hijau) di Bagian Atas Tengah
    const ledColors = [
      { color: 0xef4444, emissive: 0xdc2626, x: -0.6 },
      { color: 0xeab308, emissive: 0xca8a04, x: 0.0 },
      { color: 0x22c55e, emissive: 0x16a34a, x: 0.6 }
    ];

    ledColors.forEach(({ color, emissive, x }) => {
      const ledBaseGeom = new THREE.CylinderGeometry(0.22, 0.22, 0.2, 16);
      const ledBase = new THREE.Mesh(ledBaseGeom, blackPlasticMat);
      ledBase.position.set(x, casingHeight / 2 + 0.35, 0);
      deviceGroup.add(ledBase);

      const ledDomeGeom = new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const ledMat = new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        transparent: true,
        opacity: 0.95
      });
      const ledDome = new THREE.Mesh(ledDomeGeom, ledMat);
      ledDome.position.set(x, casingHeight / 2 + 0.45, 0);
      deviceGroup.add(ledDome);
    });

    // 3. Buzzer Hitam (Atas Kanan)
    const buzzerGeom = new THREE.CylinderGeometry(0.62, 0.62, 0.9, 24);
    const buzzerMesh = new THREE.Mesh(buzzerGeom, blackPlasticMat);
    buzzerMesh.position.set(1.9, casingHeight / 2 + 0.65, 0);
    deviceGroup.add(buzzerMesh);

    // Lubang Resonator Buzzer
    const holeGeom = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16);
    const holeMesh = new THREE.Mesh(holeGeom, new THREE.MeshBasicMaterial({ color: 0x050505 }));
    holeMesh.position.set(1.9, casingHeight / 2 + 1.11, 0);
    deviceGroup.add(holeMesh);

    // -------------------------------------------------------------
    // D. SENSOR SISI KIRI & SISI KANAN
    // -------------------------------------------------------------
    // 1. Sensor Sharp GP2Y1010AU0F (Sisi Kiri Casing)
    const sharpGroup = new THREE.Group();
    sharpGroup.position.set(-casingWidth / 2 - 0.45, -0.4, 0);

    const sharpBodyGeom = new THREE.BoxGeometry(0.9, 2.5, 2.0);
    const sharpBody = new THREE.Mesh(sharpBodyGeom, blackPlasticMat);
    sharpGroup.add(sharpBody);

    // Kisi-kisi debu sensor Sharp
    for (let row = -0.8; row <= 0.8; row += 0.4) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.15, 1.4), casingMaterial);
      slot.position.set(0, row, 0);
      sharpGroup.add(slot);
    }
    deviceGroup.add(sharpGroup);

    // 2. Sensor DHT22 (Sisi Kanan Atas Casing)
    const dhtGroup = new THREE.Group();
    dhtGroup.position.set(casingWidth / 2 + 0.48, 1.2, 0);

    const dhtBodyGeom = new THREE.BoxGeometry(0.95, 2.0, 1.7);
    const dhtBody = new THREE.Mesh(dhtBodyGeom, dhtWhiteMat);
    dhtGroup.add(dhtBody);

    // Kisi-kisi ventilasi DHT22
    for (let r = -0.6; r <= 0.6; r += 0.35) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 1.2), blackPlasticMat);
      vent.position.set(0, r, 0);
      dhtGroup.add(vent);
    }
    deviceGroup.add(dhtGroup);

    // 3. Sensor MQ-135 (Sisi Kanan Bawah Casing)
    const mqGroup = new THREE.Group();
    mqGroup.position.set(casingWidth / 2 + 0.5, -2.4, 0);

    const mqBodyGeom = new THREE.BoxGeometry(0.95, 1.8, 1.7);
    const mqBody = new THREE.Mesh(mqBodyGeom, mqBlueMat);
    mqGroup.add(mqBody);

    // Kisi-kisi mesh logam MQ-135
    const meshDomeGeom = new THREE.CylinderGeometry(0.55, 0.55, 0.8, 16);
    meshDomeGeom.rotateZ(Math.PI / 2);
    const meshDome = new THREE.Mesh(meshDomeGeom, screwMat);
    meshDome.position.set(0.2, 0, 0);
    mqGroup.add(meshDome);

    deviceGroup.add(mqGroup);

    // -------------------------------------------------------------
    // E. SOKET JACK CONNECTOR (WAJIB DI BAGIAN BAWAH KIRI CASING)
    // -------------------------------------------------------------
    // Ketentuan posisi jack connector wajib dipatuhi: berada di bawah kiri casing!
    const jackGroup = new THREE.Group();
    // Offset ke sisi kiri bawah: x = -1.6
    jackGroup.position.set(-1.6, -casingHeight / 2 - 0.25, 0);

    // Soket DC Jack Flange
    const jackFlangeGeom = new THREE.CylinderGeometry(0.55, 0.55, 0.45, 16);
    const jackFlange = new THREE.Mesh(jackFlangeGeom, blackPlasticMat);
    jackFlange.position.y = -0.15;
    jackGroup.add(jackFlange);

    // Relief Boot Berulir/Bersegmen
    for (let i = 0; i < 4; i++) {
      const ringGeom = new THREE.CylinderGeometry(0.42 - i * 0.04, 0.42 - i * 0.04, 0.22, 16);
      const ring = new THREE.Mesh(ringGeom, blackPlasticMat);
      ring.position.y = -0.45 - i * 0.28;
      jackGroup.add(ring);
    }

    // Kabel Daya Hitam Menjulur ke Bawah
    const cableGeom = new THREE.CylinderGeometry(0.24, 0.24, 4.0, 16);
    const cableMesh = new THREE.Mesh(cableGeom, blackPlasticMat);
    cableMesh.position.y = -3.4;
    jackGroup.add(cableMesh);

    deviceGroup.add(jackGroup);

    // Orientasi Awal Estetik (Sedikit miring perspektif 3D)
    deviceGroup.rotation.y = -0.32;
    deviceGroup.rotation.x = 0.08;

    // 6. Animation Loop
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (autoRotate && controlsRef.current) {
        deviceGroup.rotation.y += 0.006;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 7. Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 0.5, 23);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.reset();
      setAutoRotate(false);
    }
  };

  return (
    <div className="relative w-full h-[420px] sm:h-[500px] flex items-center justify-center select-none">
      {/* 3D Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Control Buttons Bar */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-emerald-200/80 shadow-md text-xs font-semibold text-slate-700 z-20">
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full transition-all ${
            autoRotate
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'hover:bg-emerald-50 text-slate-700'
          }`}
          title={autoRotate ? 'Hentikan Putaran' : 'Putar Otomatis'}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{autoRotate ? 'Jeda' : 'Putar'}</span>
        </button>

        <button
          onClick={handleResetView}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-emerald-50 text-slate-700 transition-colors"
          title="Reset Tampilan"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400 pl-2 border-l border-slate-200">
          <Eye className="w-3.5 h-3.5 text-emerald-600" />
          <span>360° Interaktif</span>
        </div>
      </div>

      {/* Floating Sensor Callout Badges */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/90 text-slate-700 border border-emerald-200 shadow-sm backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Layar LCD Aktual
        </span>
      </div>
    </div>
  );
}
