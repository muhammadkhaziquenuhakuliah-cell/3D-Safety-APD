'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import fallbackHeroImg from '@/src/assets/images/hero_3d_isometric_ppe_fallback_1797333167919.jpg';
import {
  MACHINE_STATE_CONFIG,
  MachineState,
  PATENT_STEPS,
  ViewMode,
} from '@/lib/patent-data';

export interface ProjectedHotspot {
  id: number;
  idx: number;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

interface PpeThreeCanvasProps {
  currentStep: number;
  freeOrbit: boolean;
  isDark: boolean;
  machineState: MachineState;
  viewMode: ViewMode;
  showHotspots: boolean;
  onSelectStep?: (idx: number) => void;
  onUserOrbitStart?: () => void;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createArduinoSilkscreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#00878F';
    ctx.fillRect(0, 0, 512, 384);

    // Subtle PCB copper trace grid
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    for (let i = 40; i < 480; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 45);
      ctx.lineTo(i, 340);
      ctx.stroke();
    }

    // White silkscreen border
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 484, 356);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('ARDUINO UNO R3', 135, 115);

    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#4EDEA3';
    ctx.fillText('COM3 · 9600 UART', 140, 145);

    // Digital pin labels along top
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('GND  13  12  11  10   9   8   7   6   5   4   3   2  TX  RX', 96, 40);

    // Highlight active patent pins
    ctx.fillStyle = '#FBBF24';
    ctx.fillText('P8(CH1) P9(CH2)', 260, 62);
    ctx.fillText('P3(MAT)', 386, 62);

    // Power & analog pins along bottom
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('RST  3V3  5V  GND  VIN    A0  A1  A2  A3  A4  A5', 112, 354);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createRelaySilkscreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 484, 356);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('2-CH RELAY MODULE', 150, 44);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('ACTIVE-LOW 5V', 180, 70);

    ctx.fillStyle = '#4EDEA3';
    ctx.fillText('IN1 (PIN 8)', 340, 128);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillText('IN2 (PIN 9)', 340, 260);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('VCC  GND', 360, 195);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function cubicEaseInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function PpeThreeCanvas({
  currentStep,
  freeOrbit,
  isDark,
  machineState,
  viewMode,
  showHotspots,
  onSelectStep,
  onUserOrbitStart,
}: PpeThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglOk, setWebglOk] = useState(true);
  const [hotspots, setHotspots] = useState<ProjectedHotspot[]>([]);

  const stepRef = useRef(currentStep);
  const freeOrbitRef = useRef(freeOrbit);
  const isDarkRef = useRef(isDark);
  const machineStateRef = useRef(machineState);
  const viewModeRef = useRef(viewMode);
  const showHotspotsRef = useRef(showHotspots);
  const onUserOrbitStartRef = useRef(onUserOrbitStart);

  // Camera cubic ease-in-out transition state
  const transitionRef = useRef({
    active: false,
    elapsed: 0,
    duration: 0.85,
    startCam: new THREE.Vector3(),
    endCam: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
  });
  const pendingStepTargetRef = useRef<number | null>(null);

  useEffect(() => {
    if (stepRef.current !== currentStep) {
      stepRef.current = currentStep;
      pendingStepTargetRef.current = currentStep;
    }
  }, [currentStep]);

  useEffect(() => {
    freeOrbitRef.current = freeOrbit;
  }, [freeOrbit]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    machineStateRef.current = machineState;
  }, [machineState]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    showHotspotsRef.current = showHotspots;
  }, [showHotspots]);

  useEffect(() => {
    onUserOrbitStartRef.current = onUserOrbitStart;
  }, [onUserOrbitStart]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader, llvmpipe, WARP)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglOk(false));
      return;
    }

    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;

    renderer.setSize(initW, initH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglOk(false);
    };
    const onContextRestored = () => {
      setWebglOk(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const lightBg = new THREE.Color(0xF8FAFC);
    const darkBg = new THREE.Color(0x0B1117);
    scene.background = (isDarkRef.current ? darkBg : lightBg).clone();
    scene.fog = new THREE.Fog(scene.background.getHex(), 18, 40);

    // Procedural Studio Environment Map for metallic CAD reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 100);
    const initialStepData = PATENT_STEPS[stepRef.current] || PATENT_STEPS[0];
    camera.position.set(...initialStepData.camPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.8;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(...initialStepData.target);
    controls.enabled = freeOrbitRef.current;

    const handleControlStart = () => {
      transitionRef.current.active = false;
      if (!freeOrbitRef.current) {
        onUserOrbitStartRef.current?.();
      }
    };
    controls.addEventListener('start', handleControlStart);

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xFFFFFF, 0xCBD5E1, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xFFFBEB, 1.15);
    keyLight.position.set(7, 14, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xBAE6FD, 0.65);
    rimLight.position.set(-7, 6, -5);
    scene.add(rimLight);

    const matSpotGlow = new THREE.PointLight(0x10B981, 0.8, 5);
    matSpotGlow.position.set(0, 0.55, 0.35);
    scene.add(matSpotGlow);

    // Floor & Architectural Grid
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xF1F5F9,
      roughness: 0.9,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const lightGrid = new THREE.GridHelper(28, 28, 0x94A3B8, 0xE2E8F0);
    lightGrid.position.y = 0.01;
    (lightGrid.material as THREE.Material).polygonOffset = true;
    (lightGrid.material as THREE.Material).polygonOffsetFactor = -1;
    scene.add(lightGrid);

    const darkGrid = new THREE.GridHelper(28, 28, 0x1E3A5F, 0x142233);
    darkGrid.position.y = 0.012;
    (darkGrid.material as THREE.Material).polygonOffset = true;
    (darkGrid.material as THREE.Material).polygonOffsetFactor = -1;
    darkGrid.visible = isDarkRef.current;
    scene.add(darkGrid);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // =========================================================================
    // 1. BEVELED PRESSURE-SENSOR FLOOR MAT (PIN 3)
    // =========================================================================
    const matGroup = new THREE.Group();
    const matShape = createRoundedRectShape(1.78, 2.18, 0.13);
    const matGeo = new THREE.ExtrudeGeometry(matShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.016,
      bevelSegments: 4,
    });
    matGeo.rotateX(Math.PI / 2);
    const matDeckMat = new THREE.MeshStandardMaterial({
      color: 0x1E293B,
      roughness: 0.58,
      metalness: 0.22,
    });
    const matBase = new THREE.Mesh(matGeo, matDeckMat);
    matBase.position.set(0, 0.06, 0.35);
    matBase.receiveShadow = true;
    matBase.castShadow = true;
    matGroup.add(matBase);

    const matGlowMat = new THREE.MeshStandardMaterial({
      color: 0x10B981,
      emissive: 0x059669,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });
    const matBorderShape = createRoundedRectShape(1.88, 2.28, 0.16);
    const matBorderGeo = new THREE.ExtrudeGeometry(matBorderShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    matBorderGeo.rotateX(Math.PI / 2);
    const matBorder = new THREE.Mesh(matBorderGeo, matGlowMat);
    matBorder.position.set(0, 0.032, 0.35);
    matGroup.add(matBorder);

    // Ribbed traction bars + subtle internal copper pressure grid (visible in X-Ray)
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
    for (let rz = -0.72; rz <= 0.72; rz += 0.24) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.01, 0.065), ribMat);
      rib.position.set(0, 0.076, 0.35 + rz);
      rib.receiveShadow = true;
      matGroup.add(rib);
    }

    // Junction terminal block on side of floor mat for Pin 3 & GND wires
    const matTerminal = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.4, metalness: 0.3 })
    );
    matTerminal.position.set(0.92, 0.04, 0.75);
    matTerminal.castShadow = true;
    matGroup.add(matTerminal);
    scene.add(matGroup);

    // =========================================================================
    // 2. POLISHED CAD WORKER (CapsuleGeometry 32+ segments + Rounded Hard Hat)
    // =========================================================================
    const worker = new THREE.Group();
    worker.position.set(0, 0.076, 0.35);

    const soleMat = new THREE.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.85 });
    const bootUpperMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.22 });
    const navyPantMat = new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.78 });
    const vestYellowMat = new THREE.MeshStandardMaterial({
      color: 0xFACC15,
      emissive: 0xCA8A04,
      emissiveIntensity: 0.14,
      roughness: 0.48,
    });
    const silverStripeMat = new THREE.MeshStandardMaterial({
      color: 0xF8FAFC,
      metalness: 0.9,
      roughness: 0.16,
      emissive: 0x94A3B8,
      emissiveIntensity: 0.12,
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xEABFA0, roughness: 0.52 });
    const helmetYellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xFBBF24,
      roughness: 0.18,
      metalness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
    });

    // Contact Shadow under boots
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 32),
      new THREE.MeshBasicMaterial({ color: 0x0F172A, transparent: true, opacity: 0.22, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.005;
    worker.add(contactShadow);

    // Boots & Smooth Capsule Limbs (32 radial segments)
    [-0.17, 0.17].forEach((xPos) => {
      const soleShape = createRoundedRectShape(0.18, 0.30, 0.05);
      const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      soleGeo.rotateX(Math.PI / 2);
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(xPos, 0.04, 0.04);
      sole.castShadow = true;
      worker.add(sole);

      const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.13, 32), bootUpperMat);
      bootShaft.position.set(xPos, 0.105, 0.01);
      bootShaft.castShadow = true;
      worker.add(bootShaft);

      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 32, 20), bootUpperMat);
      toeCap.scale.set(1.0, 0.68, 1.38);
      toeCap.position.set(xPos, 0.08, 0.105);
      toeCap.castShadow = true;
      worker.add(toeCap);

      // Smooth Capsule Calf & Thigh
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.28, 12, 32), navyPantMat);
      calf.position.set(xPos, 0.36, 0);
      calf.castShadow = true;
      worker.add(calf);

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.102, 0.26, 12, 32), navyPantMat);
      thigh.position.set(xPos, 0.74, 0);
      thigh.castShadow = true;
      worker.add(thigh);
    });

    // Pelvis
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.19, 32), navyPantMat);
    pelvis.scale.set(1.1, 1, 0.72);
    pelvis.position.set(0, 0.99, 0);
    pelvis.castShadow = true;
    worker.add(pelvis);

    // Contoured High-Vis Safety Vest Torso (32 radial segments)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.65, 32), vestYellowMat);
    torso.scale.set(1.08, 1, 0.66);
    torso.position.set(0, 1.38, 0);
    torso.castShadow = true;
    worker.add(torso);

    // Horizontal & Vertical Reflective Vest Stripes
    [1.22, 1.44].forEach((yPos) => {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.278, 0.278, 0.056, 32), silverStripeMat);
      stripe.scale.set(1.09, 1, 0.678);
      stripe.position.set(0, yPos, 0);
      worker.add(stripe);
    });
    [-0.12, 0.12].forEach((xPos) => {
      const vStripe = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.44, 0.37), silverStripeMat);
      vStripe.position.set(xPos, 1.48, 0);
      worker.add(vStripe);
    });

    // Articulated Capsule Arms & Hands
    [-0.33, 0.33].forEach((xPos, idx) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 24), navyPantMat);
      shoulder.position.set(xPos, 1.63, 0);
      shoulder.castShadow = true;
      worker.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.22, 10, 32), navyPantMat);
      upperArm.position.set(xPos + (idx === 0 ? -0.025 : 0.025), 1.45, 0);
      upperArm.rotation.z = idx === 0 ? 0.09 : -0.09;
      upperArm.castShadow = true;
      worker.add(upperArm);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.21, 10, 32), navyPantMat);
      forearm.position.set(xPos + (idx === 0 ? -0.035 : 0.035), 1.16, 0.045);
      forearm.rotation.x = -0.18;
      forearm.castShadow = true;
      worker.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 20), skinMat);
      hand.scale.set(0.85, 1.2, 0.72);
      hand.position.set(xPos + (idx === 0 ? -0.035 : 0.035), 0.99, 0.078);
      worker.add(hand);
    });

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.086, 0.13, 32), skinMat);
    neck.position.set(0, 1.74, 0);
    worker.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 32, 32), skinMat);
    head.scale.set(0.92, 1.08, 0.98);
    head.position.set(0, 1.90, 0);
    head.castShadow = true;
    worker.add(head);

    // Polished Industrial Hard Hat (Half-Dome + Curved Visor Brim + Crest + Reflective Stripe)
    const helmetGroup = new THREE.Group();
    helmetGroup.position.set(0, 1.945, 0);

    const helmetDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.196, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
      helmetYellowMat
    );
    helmetDome.scale.set(0.96, 1.05, 1.05);
    helmetDome.castShadow = true;
    helmetGroup.add(helmetDome);

    // Beveled crown crest ridge
    const crestShape = createRoundedRectShape(0.048, 0.28, 0.018);
    const crestGeo = new THREE.ExtrudeGeometry(crestShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    crestGeo.rotateX(Math.PI / 2);
    const helmetCrest = new THREE.Mesh(crestGeo, helmetYellowMat);
    helmetCrest.position.set(0, 0.205, 0);
    helmetGroup.add(helmetCrest);

    // Reflective safety stripe curving around the helmet
    const helmetReflectiveBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.186, 0.012, 12, 36),
      silverStripeMat
    );
    helmetReflectiveBand.rotation.x = Math.PI / 2;
    helmetReflectiveBand.scale.set(0.97, 1.06, 1);
    helmetReflectiveBand.position.y = 0.045;
    helmetGroup.add(helmetReflectiveBand);

    // Curved front visor brim
    const helmetBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.214, 0.224, 0.018, 32, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
      helmetYellowMat
    );
    helmetBrim.position.set(0, 0.012, 0.055);
    helmetBrim.rotation.x = 0.09;
    helmetGroup.add(helmetBrim);

    // Inner suspension band
    const suspensionBand = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.012, 10, 32), soleMat);
    suspensionBand.rotation.x = Math.PI / 2;
    suspensionBand.position.y = 0.004;
    helmetGroup.add(suspensionBand);

    worker.add(helmetGroup);

    // Translucent Cyan Holographic YOLOv8 Scan Bounding Boxes
    const holoCyanMat = new THREE.MeshBasicMaterial({
      color: 0x0284C7,
      wireframe: true,
      transparent: true,
      opacity: 0.6,
    });
    const helmetBox = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.42, 0.52), holoCyanMat);
    helmetBox.position.set(0, 2.02, 0.02);
    worker.add(helmetBox);

    const vestBox = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.74, 0.44), holoCyanMat);
    vestBox.position.set(0, 1.38, 0);
    worker.add(vestBox);

    scene.add(worker);

    // =========================================================================
    // 3. YOLOv8 VISION CAMERA MAST & OPTICAL CONE
    // =========================================================================
    const cameraMast = new THREE.Group();
    cameraMast.position.set(1.25, 0, -0.85);

    const stainlessMat = new THREE.MeshStandardMaterial({
      color: 0xCBD5E1,
      metalness: 0.84,
      roughness: 0.22,
    });
    const darkBezelMat = new THREE.MeshStandardMaterial({
      color: 0x0F172A,
      roughness: 0.38,
      metalness: 0.32,
    });

    const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 32), darkBezelMat);
    mastBase.position.y = 0.02;
    cameraMast.add(mastBase);

    const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.35, 32), stainlessMat);
    mastPole.position.y = 1.18;
    mastPole.castShadow = true;
    cameraMast.add(mastPole);

    const camHead = new THREE.Group();
    camHead.position.set(0, 2.32, 0);
    camHead.lookAt(0, 1.75, 0.35);

    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), darkBezelMat);
    camBody.castShadow = true;
    camHead.add(camBody);

    const camLensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.08, 32), stainlessMat);
    camLensBarrel.rotation.x = Math.PI / 2;
    camLensBarrel.position.z = 0.14;
    camHead.add(camLensBarrel);

    const camGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.02, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x38BDF8,
        roughness: 0.05,
        metalness: 0.1,
        clearcoat: 1.0,
      })
    );
    camGlass.rotation.x = Math.PI / 2;
    camGlass.position.z = 0.18;
    camHead.add(camGlass);

    // Subtle Optical Scan Cone
    const scanConeGeo = new THREE.ConeGeometry(0.82, 1.65, 32, 1, true);
    scanConeGeo.translate(0, -0.825, 0);
    scanConeGeo.rotateX(-Math.PI / 2);
    const scanConeMat = new THREE.MeshBasicMaterial({
      color: 0x38BDF8,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanCone = new THREE.Mesh(scanConeGeo, scanConeMat);
    scanCone.position.z = 0.18;
    camHead.add(scanCone);

    cameraMast.add(camHead);
    scene.add(cameraMast);

    // =========================================================================
    // 4. BRUSHED STAINLESS-STEEL TURNSTILE GATE + EDGE-LIT GLASS WINGS
    // =========================================================================
    const gate = new THREE.Group();
    gate.position.set(-0.9, 0, -1.15);

    const ledStripMat = new THREE.MeshStandardMaterial({
      color: 0x10B981,
      emissive: 0x10B981,
      emissiveIntensity: 1.25,
    });

    const pillarShape = createRoundedRectShape(0.28, 1.52, 0.09);
    const pillarGeo = new THREE.ExtrudeGeometry(pillarShape, {
      depth: 1.15,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.032,
      bevelSegments: 4,
    });
    pillarGeo.rotateX(-Math.PI / 2);

    const pillarMeshes: THREE.Mesh[] = [];
    [-0.95, 0.95].forEach((xPos) => {
      const pillar = new THREE.Mesh(pillarGeo, stainlessMat);
      pillar.position.set(xPos, 0.032, 0);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      gate.add(pillar);
      pillarMeshes.push(pillar);

      // Base mounting plate
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 1.62), darkBezelMat);
      flange.position.set(xPos, 0.01, 0);
      gate.add(flange);

      // Top LED Status Strip
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 1.28), ledStripMat);
      ledStrip.position.set(xPos, 1.22, 0);
      gate.add(ledStrip);

      // RFID / Optical Scanner Bezel
      const scanner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.24), darkBezelMat);
      scanner.position.set(xPos, 1.215, 0.54);
      gate.add(scanner);
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x34D399,
      transparent: true,
      opacity: 0.42,
      roughness: 0.05,
      metalness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const edgeLightMat = new THREE.MeshStandardMaterial({
      color: 0x10B981,
      emissive: 0x10B981,
      emissiveIntensity: 1.4,
    });

    function createWingPivot(xPivot: number, xOffset: number): THREE.Group {
      const pivot = new THREE.Group();
      pivot.position.set(xPivot, 0.68, 0);

      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.82, 24), stainlessMat);
      pivot.add(hinge);

      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.78, 0.032), glassMat);
      glass.position.set(xOffset, 0, 0);
      glass.renderOrder = 2;
      pivot.add(glass);

      const topEdge = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.022, 0.044), edgeLightMat);
      topEdge.position.set(xOffset, 0.39, 0);
      pivot.add(topEdge);

      const botEdge = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.022, 0.044), edgeLightMat);
      botEdge.position.set(xOffset, -0.39, 0);
      pivot.add(botEdge);
      return pivot;
    }

    const leftWingPivot = createWingPivot(-0.8, 0.38);
    const rightWingPivot = createWingPivot(0.8, -0.38);
    gate.add(leftWingPivot);
    gate.add(rightWingPivot);
    scene.add(gate);

    // =========================================================================
    // 5. HIGH-PRECISION ARDUINO UNO PCB (Beveled + Silkscreen + USB-B + Pins)
    // =========================================================================
    const arduino = new THREE.Group();
    arduino.position.set(1.85, 0.04, 1.15);

    const pcbShape = createRoundedRectShape(0.98, 0.70, 0.035);
    const pcbGeo = new THREE.ExtrudeGeometry(pcbShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
    });
    pcbGeo.rotateX(Math.PI / 2);
    const arduinoPcbMat = new THREE.MeshStandardMaterial({
      color: 0x00878F,
      roughness: 0.32,
      metalness: 0.16,
    });
    const pcb = new THREE.Mesh(pcbGeo, arduinoPcbMat);
    pcb.position.y = 0.04;
    pcb.castShadow = true;
    arduino.add(pcb);

    // Silkscreen decal plate on top of Arduino PCB
    const arduinoTex = createArduinoSilkscreenTexture(maxAnisotropy);
    const arduinoSilk = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.64),
      new THREE.MeshStandardMaterial({
        map: arduinoTex,
        roughness: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    arduinoSilk.rotation.x = -Math.PI / 2;
    arduinoSilk.position.y = 0.048;
    arduino.add(arduinoSilk);

    // Metallic USB-B Port (polished chrome reflection)
    const usbMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.92, roughness: 0.16 });
    const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.17), usbMat);
    usbPort.position.set(-0.42, 0.11, -0.14);
    usbPort.castShadow = true;
    arduino.add(usbPort);

    // Black DC Power Jack
    const dcJack = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.14), darkBezelMat);
    dcJack.position.set(-0.42, 0.105, 0.18);
    dcJack.castShadow = true;
    arduino.add(dcJack);

    // ATmega328P DIP-28 Microcontroller + 28 Metallic Legs
    const atmega = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.11), darkBezelMat);
    atmega.position.set(0.1, 0.072, 0.05);
    arduino.add(atmega);

    const pinSilverMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, metalness: 0.92, roughness: 0.15 });
    for (let px = -0.18; px <= 0.18; px += 0.03) {
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.02), pinSilverMat);
      leg1.position.set(0.1 + px, 0.058, 0.115);
      arduino.add(leg1);
      const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.026, 0.02), pinSilverMat);
      leg2.position.set(0.1 + px, 0.058, -0.015);
      arduino.add(leg2);
    }

    // 16MHz Crystal Oscillator + Reset Button + TX/RX LEDs
    const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.045), pinSilverMat);
    crystal.position.set(-0.14, 0.064, -0.02);
    arduino.add(crystal);

    const resetBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.35 })
    );
    resetBtn.position.set(-0.36, 0.068, -0.27);
    arduino.add(resetBtn);

    // Black Female Pin Headers (Digital & Analog)
    const headerDigital = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.082, 0.046), darkBezelMat);
    headerDigital.position.set(0.12, 0.084, -0.29);
    arduino.add(headerDigital);

    const headerAnalog = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.082, 0.046), darkBezelMat);
    headerAnalog.position.set(0.16, 0.084, 0.29);
    arduino.add(headerAnalog);

    // USB Serial Cable curving to Vision Host
    const usbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 0.10, -0.14),
      new THREE.Vector3(-0.85, 0.08, -0.12),
      new THREE.Vector3(-1.18, 0.035, -0.45),
      new THREE.Vector3(-0.60, 0.035, -1.95),
    ]);
    const usbCable = new THREE.Mesh(
      new THREE.TubeGeometry(usbCurve, 28, 0.026, 12, false),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
    );
    usbCable.castShadow = true;
    arduino.add(usbCable);
    scene.add(arduino);

    // =========================================================================
    // 6. 2-CHANNEL BLUE RELAY MODULE (Beveled + Silkscreen + Glass-Dome LEDs)
    // =========================================================================
    const relayGroup = new THREE.Group();
    relayGroup.position.set(2.65, 0.04, 0.65);

    const relayShape = createRoundedRectShape(0.78, 0.60, 0.035);
    const relayGeo = new THREE.ExtrudeGeometry(relayShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 3,
    });
    relayGeo.rotateX(Math.PI / 2);
    const relayBoard = new THREE.Mesh(
      relayGeo,
      new THREE.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.42 })
    );
    relayBoard.position.y = 0.035;
    relayBoard.castShadow = true;
    relayGroup.add(relayBoard);

    const relayTex = createRelaySilkscreenTexture(maxAnisotropy);
    const relaySilk = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.54),
      new THREE.MeshStandardMaterial({
        map: relayTex,
        roughness: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    relaySilk.rotation.x = -Math.PI / 2;
    relaySilk.position.y = 0.043;
    relayGroup.add(relaySilk);

    const relayCubeMat = new THREE.MeshStandardMaterial({ color: 0x0284C7, roughness: 0.28, metalness: 0.12 });
    const terminalGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803D, roughness: 0.48 });

    [-0.15, 0.15].forEach((zPos) => {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.21), relayCubeMat);
      cube.position.set(-0.08, 0.15, zPos);
      cube.castShadow = true;
      relayGroup.add(cube);

      const term = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.22), terminalGreenMat);
      term.position.set(-0.3, 0.098, zPos);
      relayGroup.add(term);

      const opto = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.042, 0.06), darkBezelMat);
      opto.position.set(0.14, 0.06, zPos);
      relayGroup.add(opto);
    });

    const greenLedMat = new THREE.MeshStandardMaterial({
      color: 0x10B981,
      emissive: 0x10B981,
      emissiveIntensity: 2.0,
      roughness: 0.1,
    });
    const greenLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 20), greenLedMat);
    greenLed.position.set(0.25, 0.062, -0.14);
    relayGroup.add(greenLed);

    const redLedMat = new THREE.MeshStandardMaterial({
      color: 0xDC2626,
      emissive: 0xDC2626,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    const redLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 20), redLedMat);
    redLed.position.set(0.25, 0.062, 0.14);
    relayGroup.add(redLed);
    scene.add(relayGroup);

    // =========================================================================
    // 7. CURVED 3D JUMPER WIRES (Arduino Pin 3/8/9/5V/GND <-> Mat & Relay & Gate)
    // =========================================================================
    const wireSpecs: Array<{ color: number; points: [number, number, number][]; radius?: number }> = [
      // Arduino Digital Pin 8 -> Relay IN1 (Emerald)
      {
        color: 0x10B981,
        points: [
          [1.95, 0.12, 0.86],
          [2.25, 0.28, 0.78],
          [2.65, 0.22, 0.64],
          [2.94, 0.09, 0.51],
        ],
      },
      // Arduino Digital Pin 9 -> Relay IN2 (Crimson)
      {
        color: 0xEF4444,
        points: [
          [2.01, 0.12, 0.86],
          [2.32, 0.30, 0.81],
          [2.68, 0.23, 0.72],
          [2.94, 0.09, 0.79],
        ],
      },
      // Arduino 5V -> Relay VCC (Amber)
      {
        color: 0xF59E0B,
        points: [
          [2.01, 0.12, 1.44],
          [2.42, 0.22, 1.38],
          [2.85, 0.19, 1.02],
          [2.94, 0.09, 0.61],
        ],
      },
      // Arduino GND -> Relay GND (Slate)
      {
        color: 0x334155,
        points: [
          [2.07, 0.12, 1.44],
          [2.46, 0.20, 1.35],
          [2.88, 0.16, 1.00],
          [2.94, 0.09, 0.69],
        ],
      },
      // Arduino Pin 3 (INPUT_PULLUP) -> Floor Sensor Mat Terminal (Cyan)
      {
        color: 0x0284C7,
        points: [
          [2.13, 0.12, 0.86],
          [1.75, 0.18, 0.74],
          [1.35, 0.06, 0.92],
          [0.95, 0.06, 1.08],
        ],
      },
      // Arduino GND -> Floor Sensor Mat Return (Black)
      {
        color: 0x0F172A,
        points: [
          [1.95, 0.12, 1.44],
          [1.52, 0.08, 1.42],
          [1.22, 0.05, 1.28],
          [0.95, 0.06, 1.14],
        ],
      },
      // Relay Output Load Cable -> Turnstile Right Pillar Actuator
      {
        color: 0xF97316,
        radius: 0.017,
        points: [
          [2.35, 0.12, 0.50],
          [1.95, 0.05, 0.18],
          [0.92, 0.04, -0.45],
          [0.05, 0.06, -0.82],
        ],
      },
    ];

    wireSpecs.forEach((ws) => {
      const curve = new THREE.CatmullRomCurve3(
        ws.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
      );
      const wireMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, ws.radius || 0.013, 10, false),
        new THREE.MeshStandardMaterial({ color: ws.color, roughness: 0.42 })
      );
      wireMesh.castShadow = true;
      scene.add(wireMesh);
    });

    // Reusable math vectors (zero GC in loop)
    const _projVec = new THREE.Vector3();
    const clock = new THREE.Clock();
    let frameId = 0;
    let frameCount = 0;
    let lastHotspotSignature = '';

    // Pre-warm shaders on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function onResize() {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h2 = container.clientHeight || window.innerHeight;
      camera.aspect = w / h2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h2);
    }
    window.addEventListener('resize', onResize);

    const resizeObserver = new ResizeObserver(() => onResize());
    resizeObserver.observe(container);

    function animate() {
      const delta = Math.min(clock.getDelta(), 0.1);
      frameCount++;

      // 1. Update Theme Background / Fog / Floor
      const dark = isDarkRef.current;
      const targetBg = dark ? darkBg : lightBg;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBg, 0.15);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.copy(scene.background);
        }
      }
      floorMat.color.setHex(dark ? 0x0E151E : 0xF1F5F9);
      lightGrid.visible = !dark;
      darkGrid.visible = dark;
      hemiLight.intensity = dark ? 0.65 : 0.92;

      // 2. Handle Cubic Ease-In-Out Camera Transitions between Patent Steps 1..7
      if (pendingStepTargetRef.current !== null) {
        const nextStep = PATENT_STEPS[pendingStepTargetRef.current] || PATENT_STEPS[0];
        pendingStepTargetRef.current = null;
        if (!freeOrbitRef.current) {
          transitionRef.current = {
            active: true,
            elapsed: 0,
            duration: 0.85,
            startCam: camera.position.clone(),
            endCam: new THREE.Vector3(...nextStep.camPos),
            startTarget: controls.target.clone(),
            endTarget: new THREE.Vector3(...nextStep.target),
          };
        }
      }

      controls.enabled = freeOrbitRef.current;

      if (!freeOrbitRef.current && transitionRef.current.active) {
        transitionRef.current.elapsed += delta;
        const rawT = Math.min(transitionRef.current.elapsed / transitionRef.current.duration, 1);
        const easedT = cubicEaseInOut(rawT);
        camera.position.lerpVectors(
          transitionRef.current.startCam,
          transitionRef.current.endCam,
          easedT
        );
        controls.target.lerpVectors(
          transitionRef.current.startTarget,
          transitionRef.current.endTarget,
          easedT
        );
        if (rawT >= 1) {
          transitionRef.current.active = false;
        }
      }
      controls.update();

      // 3. Synchronize 3D Hardware State (Gate Wings, Mat Glow, Relay LEDs, X-Ray, Vision Box)
      const activeStepObj = PATENT_STEPS[stepRef.current] || PATENT_STEPS[0];
      const stateInfo = MACHINE_STATE_CONFIG[machineStateRef.current];
      const isXray = viewModeRef.current === 'X-RAY';

      // Holographic bounding boxes & optical scan cone
      const showBbox =
        activeStepObj.id === 2 || activeStepObj.id === 7 || isXray;
      helmetBox.visible = showBbox;
      vestBox.visible = showBbox;
      scanCone.visible = activeStepObj.id === 2 || isXray;

      // X-Ray translucent CAD inspection mode on turnstile pillars & worker torso
      pillarMeshes.forEach((p) => {
        const m = p.material as THREE.MeshStandardMaterial;
        m.transparent = isXray;
        m.opacity = isXray ? 0.34 : 1.0;
        m.wireframe = isXray;
      });
      torso.material.transparent = isXray;
      torso.material.opacity = isXray ? 0.45 : 1.0;

      // Turnstile wings smooth exponential damping
      const targetWingAngle = stateInfo.gateOpen ? 1.25 : 0.0;
      leftWingPivot.rotation.y = THREE.MathUtils.damp(
        leftWingPivot.rotation.y,
        targetWingAngle,
        5.5,
        delta
      );
      rightWingPivot.rotation.y = THREE.MathUtils.damp(
        rightWingPivot.rotation.y,
        -targetWingAngle,
        5.5,
        delta
      );

      // LEDs & Floor Mat Perimeter Glow
      const stateColor = stateInfo.gateOpen
        ? 0x10B981
        : stateInfo.matActive
        ? 0xF59E0B
        : 0xEF4444;

      ledStripMat.color.setHex(stateColor);
      ledStripMat.emissive.setHex(stateColor);
      edgeLightMat.color.setHex(stateColor);
      edgeLightMat.emissive.setHex(stateColor);
      glassMat.color.setHex(stateInfo.gateOpen ? 0x34D399 : 0x38BDF8);

      matGlowMat.color.setHex(stateInfo.matActive ? 0x10B981 : 0x475569);
      matGlowMat.emissive.setHex(stateInfo.matActive ? 0x059669 : 0x1E293B);
      matGlowMat.emissiveIntensity = stateInfo.matActive ? 1.05 : 0.25;
      matSpotGlow.color.setHex(stateInfo.matActive ? 0x10B981 : 0x38BDF8);
      matSpotGlow.intensity = stateInfo.matActive ? 0.85 : 0.3;

      greenLedMat.emissiveIntensity = stateInfo.greenLedOn ? 2.2 : 0.1;
      redLedMat.emissiveIntensity = stateInfo.redLedOn ? 2.0 : 0.12;

      // 4. Project 2D Hotspot Coordinates (every 2 frames when visible)
      if (showHotspotsRef.current && frameCount % 2 === 0 && container) {
        const cw = container.clientWidth || window.innerWidth;
        const ch = container.clientHeight || window.innerHeight;
        const nextHotspots: ProjectedHotspot[] = PATENT_STEPS.map((st, idx) => {
          _projVec.set(st.hotspotPos[0], st.hotspotPos[1], st.hotspotPos[2]);
          _projVec.project(camera);
          return {
            id: st.id,
            idx,
            label: st.hotspotLabel,
            x: Math.round((_projVec.x * 0.5 + 0.5) * cw),
            y: Math.round((-_projVec.y * 0.5 + 0.5) * ch),
            visible: _projVec.z < 1,
          };
        });
        const sig = nextHotspots.map((n) => `${n.x},${n.y},${n.visible}`).join('|');
        if (sig !== lastHotspotSignature) {
          lastHotspotSignature = sig;
          setHotspots(nextHotspots);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        frameId = requestAnimationFrame(animate);
      }
    }

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envTarget.dispose();
      arduinoTex.dispose();
      relayTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />

      {!webglOk && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-alabaster-canvas dark:bg-slate-canvas p-6">
          <Image
            src={fallbackHeroImg}
            alt="3D Isometric Smart Safety Monitoring PPE System"
            className="max-w-xl w-full h-auto rounded-xl object-contain"
            referrerPolicy="no-referrer"
            priority
          />
        </div>
      )}

      {webglOk && showHotspots && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {hotspots.map((hs) => {
            if (!hs.visible || hs.x < 40 || hs.y < 56) return null;
            const isAct = currentStep === 6 ? true : hs.idx === currentStep;
            return (
              <button
                key={hs.id}
                type="button"
                onClick={() => onSelectStep?.(hs.idx)}
                style={{
                  left: `${hs.x}px`,
                  top: `${hs.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`pointer-events-auto absolute inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[11px] font-medium whitespace-nowrap transition-colors duration-150 ${
                  isAct
                    ? 'bg-emerald-verified text-white border border-emerald-verified shadow-md'
                    : 'bg-white/92 dark:bg-hud-glass/92 text-deep-slate dark:text-dark-on-surface border border-sky-telemetry/45 dark:border-cyan-telemetry/45 hover:border-sky-telemetry dark:hover:border-cyan-telemetry'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isAct ? 'bg-white' : 'bg-sky-telemetry dark:bg-cyan-telemetry'
                  }`}
                />
                <span>{hs.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
