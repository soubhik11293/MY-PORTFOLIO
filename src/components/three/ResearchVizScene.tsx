import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ThemeId } from '../../types/portfolio';
import type { ResearchVizMode } from '../../utils/skillRelations';
import {
  applyStudioEnvironment,
  createStudioRenderer,
  detectSoftwareGl,
  hasWebGL,
  scheduleAfterDraw,
  THEME_PALETTES_3D,
} from './webglHelpers';

interface ResearchVizSceneProps {
  mode: ResearchVizMode;
  theme: ThemeId;
  reducedMotion: boolean;
  sliceIndex?: number; // 0..1 for segmentation mode
  className?: string;
}

export function ResearchVizScene({
  mode,
  theme,
  reducedMotion,
  sliceIndex = 0.5,
  className = 'h-[360px] w-full',
}: ResearchVizSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const [hintLabel, setHintLabel] = useState<string>('');
  const sliceRef = useRef(sliceIndex);
  sliceRef.current = sliceIndex;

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
    const width = Math.max(240, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(pal.bg, 0.045);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    if (mode === 'unet') {
      camera.position.set(0, 1.9, 9.0);
    } else if (mode === 'segmentation') {
      camera.position.set(3.2, 2.3, 6.2);
    } else {
      camera.position.set(0, 1.4, 7.6);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(width, height, isSoftwareGl);
    } catch {
      setFallback(true);
      return;
    }
    const envTex = applyStudioEnvironment(renderer, scene);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute(
      'aria-label',
      mode === 'unet'
        ? 'Interactive 3D U-Net encoder-decoder architecture'
        : mode === 'segmentation'
          ? 'Interactive 3D volumetric medical segmentation slices'
          : 'Interactive 3D neuromorphic spiking neural lattice',
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.0;
    controls.maxDistance = 14.0;

    scene.add(new THREE.HemisphereLight(pal.bright, 0x050807, 0.85));
    const key = new THREE.DirectionalLight(pal.bright, 1.9);
    key.position.set(5, 7, 5);
    scene.add(key);
    const rim = new THREE.PointLight(pal.altA, 1.8, 18);
    rim.position.set(-4.5, -1.5, -3.5);
    scene.add(rim);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    const root = new THREE.Group();
    scene.add(root);

    const pickables: THREE.Mesh[] = [];
    const animatedPackets: Array<{ mesh: THREE.Mesh; curve: THREE.Curve<THREE.Vector3>; t: number; speed: number; active: boolean }> = [];
    const sliceGroups: Array<{ group: THREE.Group; mat: THREE.LineBasicMaterial; maskMat: THREE.MeshBasicMaterial | null; norm: number }> = [];
    const neuronNodes: Array<{ mesh: THREE.Mesh; charge: number; basePos: THREE.Vector3; neighbors: number[] }> = [];
    const _v = new THREE.Vector3();

    if (mode === 'unet') {
      // Genuine 3D U-Net encoder-decoder architecture with skip connection bridges
      const levels = [
        { name: 'Input / Conv 64', w: 0.42, h: 2.3, d: 2.3, x: -3.2, y: 1.0, role: 'Encoder' },
        { name: 'Conv 128', w: 0.56, h: 1.75, d: 1.75, x: -2.05, y: 0.15, role: 'Encoder' },
        { name: 'Conv 256', w: 0.72, h: 1.25, d: 1.25, x: -1.0, y: -0.65, role: 'Encoder' },
        { name: 'Bottleneck 512', w: 0.92, h: 0.85, d: 0.85, x: 0.0, y: -1.35, role: 'Latent' },
        { name: 'UpConv 256', w: 0.72, h: 1.25, d: 1.25, x: 1.0, y: -0.65, role: 'Decoder' },
        { name: 'UpConv 128', w: 0.56, h: 1.75, d: 1.75, x: 2.05, y: 0.15, role: 'Decoder' },
        { name: 'Output Mask', w: 0.36, h: 2.3, d: 2.3, x: 3.2, y: 1.0, role: 'Segmentation' },
      ];

      levels.forEach((lv, idx) => {
        const geo = track(new THREE.BoxGeometry(lv.w, lv.h, lv.d));
        const isBot = lv.role === 'Latent';
        const isOut = lv.role === 'Segmentation';
        const mat = track(
          new THREE.MeshPhysicalMaterial({
            color: isOut ? pal.bright : isBot ? pal.altA : pal.dim,
            emissive: isOut ? pal.primary : isBot ? pal.altA : pal.primary,
            emissiveIntensity: isOut ? 0.55 : isBot ? 0.45 : 0.16,
            roughness: 0.25,
            metalness: 0.55,
            transparent: true,
            opacity: isOut ? 0.88 : 0.76,
          }),
        );
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(lv.x, lv.y, 0);
        mesh.userData = { label: `${lv.name} (${lv.role})` };
        root.add(mesh);
        pickables.push(mesh);

        const edgeGeo = track(new THREE.EdgesGeometry(geo));
        const edgeMat = track(
          new THREE.LineBasicMaterial({
            color: isOut ? pal.bright : pal.primary,
            transparent: true,
            opacity: isOut ? 0.9 : 0.55,
          }),
        );
        mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

        // Sequential encoder/decoder path connection
        if (idx < levels.length - 1) {
          const next = levels[idx + 1];
          const curve = new THREE.LineCurve3(
            new THREE.Vector3(lv.x + lv.w * 0.5, lv.y, 0),
            new THREE.Vector3(next.x - next.w * 0.5, next.y, 0),
          );
          const lg = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(8)));
          const lm = track(new THREE.LineBasicMaterial({ color: pal.primary, transparent: true, opacity: 0.55 }));
          root.add(new THREE.Line(lg, lm));

          const pMesh = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.1, 0.1, 0.1)),
            track(new THREE.MeshBasicMaterial({ color: pal.bright })),
          );
          root.add(pMesh);
          animatedPackets.push({ mesh: pMesh, curve, t: idx * 0.18, speed: 0.65, active: true });
        }
      });

      // Curved skip connection bridges across matching resolution levels
      const skipPairs: Array<[number, number]> = [[0, 6], [1, 5], [2, 4]];
      skipPairs.forEach(([aIdx, bIdx], pIdx) => {
        const a = levels[aIdx];
        const b = levels[bIdx];
        const start = new THREE.Vector3(a.x, a.y + a.h * 0.5, 0);
        const end = new THREE.Vector3(b.x, b.y + b.h * 0.5, 0);
        const mid = new THREE.Vector3(0, start.y + 0.72 + pIdx * 0.15, 0.25);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const tubeGeo = track(new THREE.TubeGeometry(curve, 28, 0.024, 8, false));
        const tubeMat = track(
          new THREE.MeshBasicMaterial({ color: pal.altA, transparent: true, opacity: 0.52 }),
        );
        root.add(new THREE.Mesh(tubeGeo, tubeMat));

        const pMesh = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.065, 8, 8)),
          track(new THREE.MeshBasicMaterial({ color: pal.bright })),
        );
        root.add(pMesh);
        animatedPackets.push({ mesh: pMesh, curve, t: pIdx * 0.31, speed: 0.38, active: true });
      });

      setHintLabel('Hover blocks to inspect U-Net layers & skip connections');
    } else if (mode === 'segmentation') {
      // Volumetric axial MRI-style slice stack with procedural segmented contour region
      const totalSlices = 14;
      for (let i = 0; i < totalSlices; i++) {
        const norm = i / (totalSlices - 1);
        const y = (norm - 0.5) * 3.1;
        const headProfile = Math.sin(norm * Math.PI);
        const rx = 1.65 * (0.45 + 0.55 * headProfile);
        const rz = 2.05 * (0.45 + 0.55 * headProfile);

        const group = new THREE.Group();
        group.position.y = y;

        // Outer skull/cortex contour loop
        const pts: THREE.Vector3[] = [];
        const segs = 48;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const wobble = 1 + 0.04 * Math.sin(a * 3 + i * 0.4);
          pts.push(new THREE.Vector3(Math.cos(a) * rx * wobble, 0, Math.sin(a) * rz * wobble));
        }
        const loopGeo = track(new THREE.BufferGeometry().setFromPoints(pts));
        const loopMat = track(
          new THREE.LineBasicMaterial({ color: pal.primary, transparent: true, opacity: 0.34 }),
        );
        group.add(new THREE.Line(loopGeo, loopMat));

        // Segmented target region on mid-volume slices (illustrative procedural contour)
        let maskMat: THREE.MeshBasicMaterial | null = null;
        if (norm > 0.28 && norm < 0.78) {
          const local = Math.sin(((norm - 0.28) / 0.5) * Math.PI);
          const mr = 0.24 + local * 0.42;
          const maskGeo = track(new THREE.RingGeometry(0.02, mr, 24));
          maskGeo.rotateX(-Math.PI / 2);
          maskMat = track(
            new THREE.MeshBasicMaterial({
              color: pal.bright,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.22,
            }),
          );
          const maskMesh = new THREE.Mesh(maskGeo, maskMat);
          maskMesh.position.set(0.38, 0.01, -0.22);
          maskMesh.userData = { label: `Axial slice ${i + 1} · illustrative mask contour` };
          group.add(maskMesh);
          pickables.push(maskMesh);
        }

        root.add(group);
        sliceGroups.push({ group, mat: loopMat, maskMat, norm });
      }
      setHintLabel('Use the slice scrubber or drag to inspect volumetric contours');
    } else {
      // Neuromorphic spiking neural lattice — click neurons to inject impulse!
      const cols = 4;
      const rows = 3;
      const layers = 3;
      const positions: THREE.Vector3[] = [];
      const nGeo = track(new THREE.IcosahedronGeometry(0.14, 1));

      for (let l = 0; l < layers; l++) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = (c - (cols - 1) / 2) * 1.38 + (l % 2 === 1 ? 0.25 : -0.15);
            const y = (r - (rows - 1) / 2) * 1.05;
            const z = (l - (layers - 1) / 2) * 1.45;
            const basePos = new THREE.Vector3(x, y, z);
            positions.push(basePos);

            const mat = track(
              new THREE.MeshStandardMaterial({
                color: pal.dim,
                emissive: pal.primary,
                emissiveIntensity: 0.25,
                roughness: 0.3,
                metalness: 0.6,
              }),
            );
            const mesh = new THREE.Mesh(nGeo, mat);
            mesh.position.copy(basePos);
            mesh.userData = { label: `Neuron L${l + 1} · click to trigger spike`, neuronIdx: positions.length - 1 };
            root.add(mesh);
            pickables.push(mesh);
            neuronNodes.push({ mesh, charge: 0, basePos, neighbors: [] });
          }
        }
      }

      // Connect nearby neurons across layers (sparse cortical wiring)
      for (let i = 0; i < neuronNodes.length; i++) {
        for (let j = i + 1; j < neuronNodes.length; j++) {
          const dist = neuronNodes[i].basePos.distanceTo(neuronNodes[j].basePos);
          if (dist < 2.25 && (i + j) % 2 === 0) {
            neuronNodes[i].neighbors.push(j);
            const curve = new THREE.LineCurve3(neuronNodes[i].basePos, neuronNodes[j].basePos);
            const lg = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(4)));
            const lm = track(new THREE.LineBasicMaterial({ color: pal.dim, transparent: true, opacity: 0.38 }));
            root.add(new THREE.Line(lg, lm));

            if (animatedPackets.length < 22) {
              const pMesh = new THREE.Mesh(
                track(new THREE.SphereGeometry(0.055, 8, 8)),
                track(new THREE.MeshBasicMaterial({ color: pal.bright })),
              );
              root.add(pMesh);
              animatedPackets.push({
                mesh: pMesh,
                curve,
                t: (i * 0.17 + j * 0.11) % 1,
                speed: 0.45 + ((i + j) % 4) * 0.14,
                active: true,
              });
            }
          }
        }
      }
      setHintLabel('Click any neuron to inject a spike pulse across the lattice');
    }

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let lastRaycast = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const triggerSpike = (idx: number) => {
      const target = neuronNodes[idx];
      if (!target) return;
      target.charge = 1.0;
      target.neighbors.forEach((nIdx) => {
        if (neuronNodes[nIdx]) neuronNodes[nIdx].charge = Math.max(neuronNodes[nIdx].charge, 0.72);
      });
    };

    const tick = (dt: number) => {
      if (!staticMode) {
        root.rotation.y += dt * (mode === 'unet' ? 0.065 : 0.11);
      }
      // Subtle scroll tilt
      const rect = container.getBoundingClientRect();
      const scrollNorm = ((rect.top + rect.height * 0.5) / Math.max(1, window.innerHeight) - 0.5) * 0.16;
      root.rotation.x += (scrollNorm - root.rotation.x) * Math.min(1, dt * 3);

      animatedPackets.forEach((pkt) => {
        if (!staticMode) pkt.t = (pkt.t + dt * pkt.speed) % 1;
        pkt.curve.getPointAt(pkt.t, _v);
        pkt.mesh.position.copy(_v);
      });

      if (mode === 'segmentation') {
        const active = sliceRef.current;
        sliceGroups.forEach((sg) => {
          const dist = Math.abs(sg.norm - active);
          const isFocus = dist < 0.09;
          sg.mat.opacity = isFocus ? 0.96 : Math.max(0.16, 0.42 - dist * 0.4);
          sg.mat.color.setHex(isFocus ? pal.bright : pal.primary);
          if (sg.maskMat) {
            sg.maskMat.opacity = isFocus ? 0.72 : 0.14;
          }
        });
      }

      if (mode === 'spiking') {
        neuronNodes.forEach((n, idx) => {
          if (!staticMode && Math.random() < dt * 0.25 && idx < 4) {
            n.charge = Math.max(n.charge, 0.9);
          }
          n.charge = Math.max(0, n.charge - dt * 0.95);
          const mat = n.mesh.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.22 + n.charge * 1.9;
          n.mesh.scale.setScalar(1 + n.charge * 0.42);
        });
      }

      controls.update();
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
        130,
      );
    };

    const hwLoop = () => {
      if (disposed) return;
      if (document.visibilityState === 'visible') renderOnce();
      else lastTime = performance.now();
      rafId = requestAnimationFrame(hwLoop);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycast < 55) return;
      lastRaycast = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const lbl = hits[0].object.userData.label as string | undefined;
        if (lbl) setHintLabel(lbl);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (mode !== 'spiking') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0 && typeof hits[0].object.userData.neuronIdx === 'number') {
        triggerSpike(hits[0].object.userData.neuronIdx);
      }
    };

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);

    if (isSoftwareGl) swLoop();
    else rafId = requestAnimationFrame(hwLoop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      envTex.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [mode, theme, reducedMotion]);

  if (fallback) {
    return (
      <div className={`flex items-center justify-center p-6 font-mono text-xs ${className}`} style={{ color: 'var(--os-text-dim)' }}>
        Scientific visualization unavailable in this browser.
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} data-testid={`research-viz-${mode}`}>
      <div ref={mountRef} className="h-full w-full" />
      <div
        className="pointer-events-none absolute bottom-3 left-3 max-w-[90%] truncate font-mono text-[10px] tracking-[0.06em]"
        style={{ color: 'var(--os-text-dim)' }}
      >
        {hintLabel}
      </div>
    </div>
  );
}
