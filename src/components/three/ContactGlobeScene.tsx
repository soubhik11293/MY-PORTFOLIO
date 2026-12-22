import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ThemeId } from '../../types/portfolio';
import {
  createStudioRenderer,
  detectSoftwareGl,
  hasWebGL,
  scheduleAfterDraw,
  THEME_PALETTES_3D,
} from './webglHelpers';

interface ContactGlobeSceneProps {
  theme: ThemeId;
  reducedMotion: boolean;
  rotationSpeed?: number;
  className?: string;
}

/**
 * Simple procedural landmass density function approximating recognizable continents
 * on a unit sphere so the contact wireframe globe reads distinctly like Earth
 * without shipping external GeoJSON or image textures.
 */
function isLandDot(latDeg: number, lonDeg: number): boolean {
  const blobs: Array<[number, number, number, number]> = [
    // [latCenter, lonCenter, latRad, lonRad]
    [48, -100, 18, 28],   // North America
    [32, -96, 12, 18],    // US / Mexico
    [62, -135, 9, 20],    // Alaska / NW Canada
    [72, -42, 10, 18],    // Greenland
    [-12, -58, 22, 16],   // South America north
    [-34, -64, 18, 9],    // South America south
    [52, 14, 12, 22],     // Europe
    [64, 20, 8, 18],      // Scandinavia
    [16, 18, 18, 24],     // North Africa
    [-10, 24, 20, 14],    // Central/South Africa
    [56, 76, 14, 48],     // Siberia / Russia
    [34, 96, 16, 30],     // East Asia / China
    [22, 78, 14, 12],     // India
    [26, 46, 10, 12],     // Arabian Peninsula
    [6, 108, 11, 14],     // SE Asia
    [36, 138, 6, 5],      // Japan
    [-25, 134, 12, 18],   // Australia
    [-78, 0, 9, 180],     // Antarctica cap
  ];
  for (const [clat, clon, rlat, rlon] of blobs) {
    const dlat = (latDeg - clat) / rlat;
    let dlon = lonDeg - clon;
    if (dlon > 180) dlon -= 360;
    if (dlon < -180) dlon += 360;
    const ndlon = dlon / rlon;
    const noise = Math.sin(latDeg * 0.42 + lonDeg * 0.25) * 0.18 + Math.cos(lonDeg * 0.5 - latDeg * 0.3) * 0.12;
    if (dlat * dlat + ndlon * ndlon < 0.88 + noise) return true;
  }
  return false;
}

/**
 * Minimal spinning 3D emerald wireframe Earth globe for the Contact Protocol panel,
 * directly matching the visual placement in the uploaded contact reference.
 */
export function ContactGlobeScene({
  theme,
  reducedMotion,
  rotationSpeed = 100,
  className = 'h-44 w-44',
}: ContactGlobeSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0, rotY: -1.1, rotX: 0.28, velY: 0 });
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    if (!hasWebGL()) {
      setFallback(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const browserReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const staticMode = reducedMotion || browserReduced;

    const pal = THEME_PALETTES_3D[theme];
    const width = Math.max(120, container.clientWidth);
    const height = Math.max(120, container.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 0, 3.6);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(width, height, isSoftwareGl);
    } catch {
      setFallback(true);
      return;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D wireframe globe');
    renderer.domElement.style.cursor = 'grab';

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const radius = 1.02;

    // Subtle dark translucent core for depth occlusion
    const coreGeo = new THREE.SphereGeometry(radius * 0.985, 32, 24);
    const coreMat = new THREE.MeshBasicMaterial({
      color: pal.bg,
      transparent: true,
      opacity: 0.82,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);

    // Thin latitude & longitude wireframe graticule
    const linePts: number[] = [];
    const latStep = 22.5;
    const lonStep = 22.5;
    const segs = 64;
    for (let lat = -67.5; lat <= 67.5; lat += latStep) {
      const phi = THREE.MathUtils.degToRad(90 - lat);
      for (let i = 0; i < segs; i++) {
        const t1 = (i / segs) * Math.PI * 2;
        const t2 = ((i + 1) / segs) * Math.PI * 2;
        linePts.push(
          radius * Math.sin(phi) * Math.cos(t1),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(t1),
          radius * Math.sin(phi) * Math.cos(t2),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(t2),
        );
      }
    }
    for (let lon = 0; lon < 180; lon += lonStep) {
      const theta = THREE.MathUtils.degToRad(lon);
      for (let i = 0; i < segs; i++) {
        const p1 = (i / segs) * Math.PI * 2;
        const p2 = ((i + 1) / segs) * Math.PI * 2;
        linePts.push(
          radius * Math.sin(p1) * Math.cos(theta),
          radius * Math.cos(p1),
          radius * Math.sin(p1) * Math.sin(theta),
          radius * Math.sin(p2) * Math.cos(theta),
          radius * Math.cos(p2),
          radius * Math.sin(p2) * Math.sin(theta),
        );
      }
    }

    const gratGeo = new THREE.BufferGeometry();
    gratGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    const gratMat = new THREE.LineBasicMaterial({
      color: pal.primary,
      transparent: true,
      opacity: 0.22,
    });
    const graticule = new THREE.LineSegments(gratGeo, gratMat);
    globeGroup.add(graticule);

    // Dotted continental contours
    const landCoords: number[] = [];
    for (let lat = -82; lat <= 82; lat += 4) {
      const ringScale = Math.max(0.18, Math.cos(THREE.MathUtils.degToRad(lat)));
      const dLon = Math.max(4, Math.round(4 / ringScale));
      for (let lon = -180; lon < 180; lon += dLon) {
        if (!isLandDot(lat, lon)) continue;
        const phi = THREE.MathUtils.degToRad(90 - lat);
        const theta = THREE.MathUtils.degToRad(lon);
        const r = radius * 1.008;
        landCoords.push(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(theta),
        );
      }
    }
    const landGeo = new THREE.BufferGeometry();
    landGeo.setAttribute('position', new THREE.Float32BufferAttribute(landCoords, 3));
    const landMat = new THREE.PointsMaterial({
      color: pal.bright,
      size: isSoftwareGl ? 0.036 : 0.032,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
    });
    const landPoints = new THREE.Points(landGeo, landMat);
    globeGroup.add(landPoints);

    // Subtle India beacon ring (Soubhik's location reference)
    const beaconPhi = THREE.MathUtils.degToRad(90 - 22.5);
    const beaconTheta = THREE.MathUtils.degToRad(88.3);
    const beaconGeo = new THREE.SphereGeometry(0.032, 10, 10);
    const beaconMat = new THREE.MeshBasicMaterial({ color: pal.bright });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(
      radius * 1.03 * Math.sin(beaconPhi) * Math.cos(beaconTheta),
      radius * 1.03 * Math.cos(beaconPhi),
      radius * 1.03 * Math.sin(beaconPhi) * Math.sin(beaconTheta),
    );
    globeGroup.add(beacon);

    // Outer subtle limb halo ring
    const ringGeo = new THREE.RingGeometry(radius * 1.03, radius * 1.055, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: pal.primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    scene.add(outerRing);

    const onDown = (e: PointerEvent) => {
      dragRef.current.active = true;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      dragRef.current.rotY += dx * 0.011;
      dragRef.current.rotX = Math.max(-0.9, Math.min(0.9, dragRef.current.rotX + dy * 0.009));
      dragRef.current.velY = dx * 0.002;
    };
    const onUp = () => {
      dragRef.current.active = false;
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const autoSpeed = 0.0045 * Math.max(0, rotationSpeed / 100);
    let disposed = false;
    let frameId = 0;
    let timerId = 0;

    const renderFrame = () => {
      const d = dragRef.current;
      if (!d.active && !staticMode) {
        d.rotY += autoSpeed + d.velY;
        d.velY *= 0.92;
      }
      globeGroup.rotation.y = d.rotY;
      globeGroup.rotation.x = d.rotX;
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed) return;
      renderFrame();
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, () => disposed, (id) => { timerId = id; }, tick, 95);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (staticMode) renderFrame();
    else tick();

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(120, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (staticMode) renderFrame();
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      coreGeo.dispose();
      coreMat.dispose();
      gratGeo.dispose();
      gratMat.dispose();
      landGeo.dispose();
      landMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [theme, reducedMotion, rotationSpeed]);

  if (fallback) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <svg viewBox="0 0 120 120" className="h-32 w-32 opacity-75" aria-hidden="true">
          <circle cx="60" cy="60" r="48" fill="none" stroke="var(--os-accent)" strokeWidth="0.9" />
          <ellipse cx="60" cy="60" rx="22" ry="48" fill="none" stroke="var(--os-accent)" strokeWidth="0.6" />
          <ellipse cx="60" cy="60" rx="48" ry="18" fill="none" stroke="var(--os-accent)" strokeWidth="0.6" />
          <line x1="12" y1="60" x2="108" y2="60" stroke="var(--os-accent)" strokeWidth="0.5" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="contact-globe-3d"
      className={`relative select-none ${className}`}
    />
  );
}
