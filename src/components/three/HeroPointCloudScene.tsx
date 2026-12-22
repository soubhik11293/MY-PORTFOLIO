import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { AnimationIntensity, ThemeId } from '../../types/portfolio';
import {
  createStudioRenderer,
  detectSoftwareGl,
  hasWebGL,
  scheduleAfterDraw,
  THEME_PALETTES_3D,
} from './webglHelpers';

interface HeroPointCloudSceneProps {
  theme: ThemeId;
  reducedMotion: boolean;
  intensity?: AnimationIntensity;
  particleDensity?: number; // 10..100
  rotationSpeed?: number; // 0..200
  className?: string;
}

const VERT_SHADER = `
  uniform float u_time;
  uniform float u_amp;
  uniform float u_pointSize;
  uniform vec2 u_pointer;
  attribute float a_seed;
  varying float v_depth;
  varying float v_crest;

  void main() {
    vec3 p = normalize(position);
    float theta = atan(p.z, p.x);
    float phi = acos(clamp(p.y, -1.0, 1.0));

    // Harmonic sculptural lobes inspired by the organic reference cluster
    float lobe1 = sin(phi * 3.0 + u_time * 0.55) * cos(theta * 3.0 - u_time * 0.35);
    float lobe2 = sin(phi * 5.0 - u_time * 0.42 + a_seed * 6.2831) * cos(theta * 4.0 + u_time * 0.28);
    float ridge = sin(p.x * 4.2 + p.y * 3.5 + u_time * 0.48) * cos(p.z * 4.0 - u_time * 0.36);

    float disp = (lobe1 * 0.24 + lobe2 * 0.14 + ridge * 0.12) * u_amp;
    vec3 pos = p * (0.98 + disp);

    // Subtle pointer attraction field
    pos.x += u_pointer.x * 0.12 * smoothstep(-0.6, 1.0, pos.z);
    pos.y += u_pointer.y * 0.12 * smoothstep(-0.6, 1.0, pos.z);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(-mvPos.z, 1.0);
    gl_PointSize = clamp((u_pointSize * (1.1 + a_seed * 0.65)) / dist, 1.2, 4.6);

    v_depth = clamp((mvPos.z + 4.4) / 2.2, 0.0, 1.0);
    v_crest = clamp(0.45 + disp * 2.1, 0.0, 1.0);
  }
`;

const FRAG_SHADER = `
  uniform vec3 u_colorPrimary;
  uniform vec3 u_colorBright;
  varying float v_depth;
  varying float v_crest;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.06, r);
    vec3 col = mix(u_colorPrimary, u_colorBright, v_crest * 0.85);
    float alpha = soft * (0.28 + v_depth * 0.62) * (0.65 + v_crest * 0.35);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Reference-matched organic morphing emerald point-cloud sculpture
 * for the Hero Performance/Metrics panel.
 */
export function HeroPointCloudScene({
  theme,
  reducedMotion,
  intensity = 'balanced',
  particleDensity = 70,
  rotationSpeed = 100,
  className = 'h-48 w-full',
}: HeroPointCloudSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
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
    const width = Math.max(160, container.clientWidth);
    const height = Math.max(160, container.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.05, 3.35);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(width, height, isSoftwareGl);
    } catch {
      setFallback(true);
      return;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Morphing 3D emerald neural point cloud sculpture');

    const root = new THREE.Group();
    scene.add(root);

    const countScale = Math.max(0.4, Math.min(1.15, particleDensity / 80));
    const pointCount = Math.round(2400 * countScale);

    // Fibonacci sphere distribution for even organic coverage
    const positions = new Float32Array(pointCount * 3);
    const seeds = new Float32Array(pointCount);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < pointCount; i++) {
      const y = 1 - (i / (pointCount - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const shellJitter = 0.88 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 0.24;
      positions[i * 3] = Math.cos(theta) * radius * shellJitter;
      positions[i * 3 + 1] = y * shellJitter;
      positions[i * 3 + 2] = Math.sin(theta) * radius * shellJitter;
      seeds[i] = ((Math.sin(i * 78.233) * 19532.423) % 1 + 1) % 1;
    }

    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pointGeo.setAttribute('a_seed', new THREE.BufferAttribute(seeds, 1));

    const amp = intensity === 'minimal' ? 0.55 : intensity === 'cinematic' ? 1.25 : 0.92;
    const speedFactor = Math.max(0, rotationSpeed / 100);

    const pointMat = new THREE.ShaderMaterial({
      vertexShader: VERT_SHADER,
      fragmentShader: FRAG_SHADER,
      uniforms: {
        u_time: { value: 0 },
        u_amp: { value: amp },
        u_pointSize: { value: isSoftwareGl ? 6.4 : 7.8 },
        u_pointer: { value: new THREE.Vector2(0, 0) },
        u_colorPrimary: { value: new THREE.Color(pal.primary) },
        u_colorBright: { value: new THREE.Color(pal.bright) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const cloud = new THREE.Points(pointGeo, pointMat);
    root.add(cloud);

    // Subtle delicate inner wireframe lattice matching organic depth
    const coreGeo = new THREE.IcosahedronGeometry(0.68, 2);
    const edgeGeo = new THREE.EdgesGeometry(coreGeo);
    coreGeo.dispose();
    const edgeMat = new THREE.LineBasicMaterial({
      color: pal.primary,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const lattice = new THREE.LineSegments(edgeGeo, edgeMat);
    root.add(lattice);

    // Pointer listeners scoped cleanly
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.tx = Math.max(-1, Math.min(1, nx));
      pointerRef.current.ty = Math.max(-1, Math.min(1, ny));
    };
    const onPointerLeave = () => {
      pointerRef.current.tx = 0;
      pointerRef.current.ty = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let disposed = false;
    let frameId = 0;
    let timerId = 0;
    const startTime = performance.now();

    const renderFrame = (elapsedSec: number) => {
      const ptr = pointerRef.current;
      ptr.x += (ptr.tx - ptr.x) * 0.08;
      ptr.y += (ptr.ty - ptr.y) * 0.08;
      pointMat.uniforms.u_time.value = elapsedSec;
      pointMat.uniforms.u_pointer.value.set(ptr.x, ptr.y);

      root.rotation.y = elapsedSec * 0.24 * speedFactor + ptr.x * 0.35;
      root.rotation.x = Math.sin(elapsedSec * 0.18 * speedFactor) * 0.18 + ptr.y * 0.22;
      lattice.rotation.y = -elapsedSec * 0.16 * speedFactor;
      lattice.rotation.z = elapsedSec * 0.09 * speedFactor;
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (disposed) return;
      const elapsedSec = (performance.now() - startTime) * 0.001;
      renderFrame(elapsedSec);
      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, () => disposed, (id) => { timerId = id; }, tick, 95);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (staticMode) {
      renderFrame(1.4);
    } else {
      tick();
    }

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (staticMode) renderFrame(1.4);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      ro.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      pointGeo.dispose();
      pointMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      renderer.dispose();
    };
  }, [theme, reducedMotion, intensity, particleDensity, rotationSpeed]);

  if (fallback) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        aria-label="Neural sculpture fallback"
      >
        <svg viewBox="0 0 180 180" className="h-36 w-36 opacity-70" aria-hidden="true">
          <circle cx="90" cy="90" r="62" fill="none" stroke="var(--os-accent)" strokeWidth="0.7" strokeDasharray="2 4" />
          <ellipse cx="90" cy="90" rx="62" ry="26" fill="none" stroke="var(--os-accent)" strokeWidth="0.6" />
          <ellipse cx="90" cy="90" rx="28" ry="62" fill="none" stroke="var(--os-accent)" strokeWidth="0.6" />
          <circle cx="90" cy="90" r="3" fill="var(--os-accent)" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="hero-pointcloud-3d"
      className={`relative overflow-hidden ${className}`}
    />
  );
}
