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

interface ContactSignalSceneProps {
  theme: ThemeId;
  reducedMotion: boolean;
  className?: string;
}

/**
 * Minimalist cursor-reactive electromagnetic signal horizon & transmission arc.
 * Intentionally distinct from sphere/network visualizations elsewhere in the portfolio.
 */
export function ContactSignalScene({
  theme,
  reducedMotion,
  className = 'h-48 w-full',
}: ContactSignalSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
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
    const width = Math.max(200, container.clientWidth);
    const height = Math.max(140, container.clientHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(pal.bg, 0.14);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
    camera.position.set(0, 1.55, 4.4);
    camera.lookAt(0, 0.05, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(width, height, isSoftwareGl);
    } catch {
      setFallback(true);
      return;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Interactive signal wave horizon');

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    const planeGeo = track(new THREE.PlaneGeometry(8.5, 4.5, 38, 18));
    planeGeo.rotateX(-Math.PI / 2);
    const posAttr = planeGeo.getAttribute('position');
    const baseZ = new Float32Array(posAttr.count);
    const baseX = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      baseX[i] = posAttr.getX(i);
      baseZ[i] = posAttr.getZ(i);
    }

    const waveMat = track(
      new THREE.MeshBasicMaterial({
        color: pal.primary,
        wireframe: true,
        transparent: true,
        opacity: 0.34,
      }),
    );
    const wavePlane = new THREE.Mesh(planeGeo, waveMat);
    wavePlane.position.y = -0.3;
    scene.add(wavePlane);

    // Three curved transmission arcs meeting over the horizon
    const arcs: Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number }> = [];
    const arcConfigs: Array<[number, number, number]> = [
      [-2.1, 1.35, 1.8],
      [-1.4, 1.85, 2.2],
      [-2.4, 1.05, 1.1],
    ];
    const pktGeo = track(new THREE.BoxGeometry(0.08, 0.08, 0.08));
    const pktMat = track(new THREE.MeshBasicMaterial({ color: pal.bright }));

    arcConfigs.forEach(([sx, peak, ex], idx) => {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sx, -0.25, -0.4 + idx * 0.35),
        new THREE.Vector3((sx + ex) * 0.5, peak, 0),
        new THREE.Vector3(ex, -0.25, 0.3 - idx * 0.25),
      );
      const lg = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(32)));
      const lm = track(new THREE.LineBasicMaterial({ color: idx === 1 ? pal.bright : pal.altA, transparent: true, opacity: 0.55 }));
      scene.add(new THREE.Line(lg, lm));

      const mesh = new THREE.Mesh(pktGeo, pktMat);
      scene.add(mesh);
      arcs.push({ mesh, curve, t: idx * 0.33 });
    });

    const mouse = { x: 0, y: 0 };
    const _v = new THREE.Vector3();
    let elapsed = 0;
    let lastTime = performance.now();
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const tick = (dt: number) => {
      elapsed += staticMode ? 0 : dt;
      for (let i = 0; i < posAttr.count; i++) {
        const x = baseX[i];
        const z = baseZ[i];
        const dist = Math.hypot(x - mouse.x * 2.5, z + mouse.y * 1.2);
        const ripple = Math.sin(dist * 2.4 - elapsed * 2.6) * Math.exp(-dist * 0.28) * 0.36;
        posAttr.setY(i, ripple + Math.sin(x * 0.6 + elapsed * 1.1) * 0.09);
      }
      posAttr.needsUpdate = true;

      arcs.forEach((a, idx) => {
        if (!staticMode) a.t = (a.t + dt * (0.28 + idx * 0.08)) % 1;
        a.curve.getPointAt(a.t, _v);
        a.mesh.position.copy(_v);
      });
    };

    const renderOnce = () => {
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;
      tick(dt);
      renderer.render(scene, camera);
    };

    const swLoop = () => {
      if (disposed) return;
      renderOnce();
      scheduleAfterDraw(
        renderer,
        () => disposed,
        (id) => { timerId = id; },
        () => { if (document.visibilityState === 'visible') swLoop(); },
        150,
      );
    };

    const hwLoop = () => {
      if (disposed) return;
      if (document.visibilityState === 'visible') renderOnce();
      else lastTime = performance.now();
      rafId = requestAnimationFrame(hwLoop);
    };

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      mouse.y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    };

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(140, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    container.addEventListener('pointermove', onMove);
    window.addEventListener('resize', onResize);

    if (isSoftwareGl) swLoop();
    else rafId = requestAnimationFrame(hwLoop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      container.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [theme, reducedMotion]);

  if (fallback) return null;

  return (
    <div className={`relative overflow-hidden ${className}`} data-testid="contact-signal-3d">
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}
