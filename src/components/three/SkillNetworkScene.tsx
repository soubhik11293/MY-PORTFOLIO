import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SkillData, ThemeId } from '../../types/portfolio';
import {
  buildSkillGraph,
  getRelatedSkillIds,
  normalizeSkillDomain,
} from '../../utils/skillRelations';
import {
  applyStudioEnvironment,
  createStudioRenderer,
  detectSoftwareGl,
  hasWebGL,
  scheduleAfterDraw,
  THEME_PALETTES_3D,
} from './webglHelpers';

interface SkillNetworkSceneProps {
  skills: SkillData[];
  theme: ThemeId;
  activeSkillId: number | null;
  activeDomain: string;
  reducedMotion: boolean;
  onHoverSkill?: (id: number | null) => void;
  onSelectSkill?: (id: number) => void;
  className?: string;
}

const DOMAIN_COLORS = (theme: ThemeId): Record<string, number> => {
  const pal = THEME_PALETTES_3D[theme];
  return {
    Languages: pal.bright,
    'AI & Vision': pal.primary,
    'Web & Systems': pal.altA,
    Research: pal.altB,
    'Tools & Platforms': pal.dim,
  };
};

export function SkillNetworkScene({
  skills,
  theme,
  activeSkillId,
  activeDomain,
  reducedMotion,
  onHoverSkill,
  onSelectSkill,
  className = 'h-[420px] w-full',
}: SkillNetworkSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const [localHover, setLocalHover] = useState<{ name: string; domain: string; level: number } | null>(null);

  const onHoverRef = useRef(onHoverSkill);
  onHoverRef.current = onHoverSkill;
  const onSelectRef = useRef(onSelectSkill);
  onSelectRef.current = onSelectSkill;
  const activeIdRef = useRef<number | null>(activeSkillId);
  activeIdRef.current = activeSkillId;
  const activeDomainRef = useRef(activeDomain);
  activeDomainRef.current = activeDomain;

  const graph = useMemo(() => buildSkillGraph(skills), [skills]);
  const graphRef = useRef(graph);
  graphRef.current = graph;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || skills.length === 0) return;
    if (!hasWebGL()) {
      setFallback(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const browserReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const staticMode = reducedMotion || browserReduced;

    const pal = THEME_PALETTES_3D[theme];
    const domainColorMap = DOMAIN_COLORS(theme);
    const width = Math.max(240, container.clientWidth);
    const height = Math.max(260, container.clientHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(pal.bg, 0.048);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 2.35, 8.2);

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
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D technology relationship network');

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.4;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.minPolarAngle = Math.PI * 0.16;

    const hemi = new THREE.HemisphereLight(pal.bright, 0x050908, 0.75);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(pal.bright, 1.8);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(pal.altA, 2.1, 20);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    const root = new THREE.Group();
    scene.add(root);

    // Subtle concentric orbital domain reference planes (distinct flat architecture, not a sphere!)
    const ringGeoA = track(new THREE.RingGeometry(1.85, 1.865, 96));
    ringGeoA.rotateX(-Math.PI / 2);
    const ringMatA = track(new THREE.MeshBasicMaterial({ color: pal.dim, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }));
    root.add(new THREE.Mesh(ringGeoA, ringMatA));

    const ringGeoB = track(new THREE.RingGeometry(3.25, 3.265, 96));
    ringGeoB.rotateX(-Math.PI / 2);
    const ringMatB = track(new THREE.MeshBasicMaterial({ color: pal.dim, side: THREE.DoubleSide, transparent: true, opacity: 0.4 }));
    const ringB = new THREE.Mesh(ringGeoB, ringMatB);
    ringB.position.y = -0.35;
    root.add(ringB);

    // Vertical anchor axis lines for domain depth cues
    const domains = graph.domains;
    const nodePositions = new Map<number, THREE.Vector3>();
    const nodeMeshes = new Map<number, { mesh: THREE.Mesh; ring: THREE.Mesh; baseScale: number; color: number; domain: string; skill: SkillData }>();
    const pickTargets: THREE.Mesh[] = [];

    const octGeo = track(new THREE.OctahedronGeometry(0.15, 0));
    const coreGeo = track(new THREE.BoxGeometry(0.18, 0.18, 0.18));
    const haloGeo = track(new THREE.RingGeometry(0.21, 0.228, 28));

    const domainGroups = new Map<string, SkillData[]>();
    skills.forEach((s) => {
      const d = normalizeSkillDomain(s.category);
      const arr = domainGroups.get(d) ?? [];
      arr.push(s);
      domainGroups.set(d, arr);
    });

    domains.forEach((dom, dIdx) => {
      const angleBase = (dIdx / Math.max(1, domains.length)) * Math.PI * 2;
      const clusterRadius = dom === 'AI & Vision' || dom === 'Languages' ? 1.85 : 3.2;
      const domItems = domainGroups.get(dom) ?? [];
      const center = new THREE.Vector3(
        Math.cos(angleBase) * clusterRadius,
        Math.sin(dIdx * 1.7) * 0.55,
        Math.sin(angleBase) * clusterRadius,
      );

      // Subtle vertical stem anchoring domain center
      const stemGeo = track(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(center.x, -0.9, center.z),
        center,
      ]));
      const stemMat = track(new THREE.LineBasicMaterial({ color: pal.dim, transparent: true, opacity: 0.45 }));
      root.add(new THREE.Line(stemGeo, stemMat));

      domItems.forEach((skill, i) => {
        const subAngle = (i / Math.max(1, domItems.length)) * Math.PI * 2 + dIdx * 0.4;
        const spread = domItems.length === 1 ? 0 : 0.62 + (i % 2) * 0.28;
        const pos = center.clone().add(
          new THREE.Vector3(
            Math.cos(subAngle) * spread,
            Math.sin(i * 1.9 + dIdx) * 0.62,
            Math.sin(subAngle) * spread,
          ),
        );
        nodePositions.set(skill.id, pos);

        const col = domainColorMap[dom] ?? pal.primary;
        const scale = 0.72 + (skill.level / 100) * 0.62;
        const mat = track(
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.45,
            roughness: 0.28,
            metalness: 0.65,
          }),
        );
        const geo = dom === 'Languages' || dom === 'Web & Systems' ? coreGeo : octGeo;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pos);
        mesh.scale.setScalar(scale);
        mesh.rotation.set(i * 0.4, dIdx * 0.6, 0);
        mesh.userData = { skill };

        const haloMat = track(
          new THREE.MeshBasicMaterial({
            color: col,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.25,
          }),
        );
        const halo = new THREE.Mesh(haloGeo, haloMat);
        mesh.add(halo);

        root.add(mesh);
        nodeMeshes.set(skill.id, { mesh, ring: halo, baseScale: scale, color: col, domain: dom, skill });
        pickTargets.push(mesh);
      });
    });

    // Edge connections (semantic + domain)
    const edgeRecords: Array<{
      line: THREE.Line;
      mat: THREE.LineBasicMaterial;
      sourceId: number;
      targetId: number;
      reason: 'domain' | 'semantic';
      baseColor: number;
    }> = [];

    graph.edges.forEach((edge) => {
      const pa = nodePositions.get(edge.sourceId);
      const pb = nodePositions.get(edge.targetId);
      if (!pa || !pb) return;
      const mid = pa.clone().lerp(pb, 0.5);
      mid.y += edge.reason === 'semantic' ? 0.34 : 0.08;
      const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
      const geo = track(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)));
      const baseColor = edge.reason === 'semantic' ? pal.primary : pal.dim;
      const mat = track(
        new THREE.LineBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: edge.reason === 'semantic' ? 0.26 : 0.14,
        }),
      );
      const line = new THREE.Line(geo, mat);
      root.add(line);
      edgeRecords.push({ line, mat, sourceId: edge.sourceId, targetId: edge.targetId, reason: edge.reason, baseColor });
    });

    // Traveling data packets along semantic edges (instanced style via small pool)
    const semanticEdges = graph.edges.filter((e) => e.reason === 'semantic').slice(0, 14);
    const pulseGeo = track(new THREE.BoxGeometry(0.055, 0.055, 0.055));
    const pulseMat = track(new THREE.MeshBasicMaterial({ color: pal.bright }));
    const pulses: Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number; speed: number; sourceId: number; targetId: number }> = [];
    const _pt = new THREE.Vector3();

    semanticEdges.forEach((e, idx) => {
      const pa = nodePositions.get(e.sourceId);
      const pb = nodePositions.get(e.targetId);
      if (!pa || !pb) return;
      const mid = pa.clone().lerp(pb, 0.5);
      mid.y += 0.34;
      const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
      const mesh = new THREE.Mesh(pulseGeo, pulseMat);
      root.add(mesh);
      pulses.push({ mesh, curve, t: (idx * 0.21) % 1, speed: 0.18 + (idx % 4) * 0.05, sourceId: e.sourceId, targetId: e.targetId });
    });

    let hoveredSkillId: number | null = null;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let lastRaycast = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const applyVisualState = () => {
      const focusId = hoveredSkillId ?? activeIdRef.current;
      const domainFilter = activeDomainRef.current;
      const related = getRelatedSkillIds(graphRef.current, focusId);

      nodeMeshes.forEach((rec, id) => {
        const mat = rec.mesh.material as THREE.MeshStandardMaterial;
        const haloMat = rec.ring.material as THREE.MeshBasicMaterial;
        const inDomain = domainFilter === 'All' || rec.domain === domainFilter;

        if (focusId !== null) {
          if (id === focusId) {
            rec.mesh.scale.setScalar(rec.baseScale * 1.42);
            mat.emissiveIntensity = 1.55;
            mat.opacity = 1;
            mat.transparent = false;
            haloMat.opacity = 0.78;
            haloMat.color.setHex(pal.bright);
          } else if (related.has(id)) {
            rec.mesh.scale.setScalar(rec.baseScale * 1.12);
            mat.emissiveIntensity = 0.92;
            mat.opacity = 1;
            mat.transparent = false;
            haloMat.opacity = 0.36;
            haloMat.color.setHex(pal.primary);
          } else {
            rec.mesh.scale.setScalar(rec.baseScale * 0.78);
            mat.emissiveIntensity = 0.1;
            mat.transparent = true;
            mat.opacity = inDomain ? 0.26 : 0.1;
            haloMat.opacity = 0.03;
          }
        } else {
          rec.mesh.scale.setScalar(inDomain ? rec.baseScale : rec.baseScale * 0.78);
          mat.emissiveIntensity = inDomain ? 0.55 : 0.08;
          mat.transparent = !inDomain;
          mat.opacity = inDomain ? 1 : 0.2;
          haloMat.opacity = inDomain ? 0.18 : 0.03;
          haloMat.color.setHex(rec.color);
        }
      });

      edgeRecords.forEach((edge) => {
        if (focusId !== null) {
          const connected = edge.sourceId === focusId || edge.targetId === focusId;
          edge.mat.opacity = connected ? 0.92 : 0.04;
          edge.mat.color.setHex(connected ? pal.bright : edge.baseColor);
        } else {
          const aDom = nodeMeshes.get(edge.sourceId)?.domain;
          const bDom = nodeMeshes.get(edge.targetId)?.domain;
          const visible = domainFilter === 'All' || aDom === domainFilter || bDom === domainFilter;
          edge.mat.opacity = visible ? (edge.reason === 'semantic' ? 0.28 : 0.16) : 0.03;
          edge.mat.color.setHex(edge.baseColor);
        }
      });

      pulses.forEach((p) => {
        if (focusId !== null) {
          p.mesh.visible = p.sourceId === focusId || p.targetId === focusId;
        } else {
          p.mesh.visible = !staticMode;
        }
      });
    };

    const tick = (dt: number) => {
      if (!staticMode) {
        root.rotation.y += dt * 0.085;
        pulses.forEach((p) => {
          p.t = (p.t + dt * p.speed) % 1;
          p.curve.getPointAt(p.t, _pt);
          p.mesh.position.copy(_pt);
        });
      }
      nodeMeshes.forEach((rec) => {
        rec.ring.lookAt(camera.position);
      });
      // Subtle scroll parallax relative to viewport center
      const rect = container.getBoundingClientRect();
      const scrollNorm = ((rect.top + rect.height * 0.5) / Math.max(1, window.innerHeight) - 0.5) * 0.22;
      root.rotation.x += (scrollNorm - root.rotation.x) * Math.min(1, dt * 3);
      controls.update();
    };

    const renderFrame = () => {
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;
      applyVisualState();
      tick(dt);
      renderer.render(scene, camera);
    };

    const swLoop = () => {
      if (disposed) return;
      renderFrame();
      scheduleAfterDraw(
        renderer,
        () => disposed,
        (id) => { timerId = id; },
        () => {
          if (document.visibilityState === 'visible' && !staticMode) swLoop();
        },
        130,
      );
    };

    const hwLoop = () => {
      if (disposed) return;
      if (document.visibilityState === 'visible') {
        renderFrame();
      } else {
        lastTime = performance.now();
      }
      rafId = requestAnimationFrame(hwLoop);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycast < 45) return;
      lastRaycast = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0) {
        const sk = hits[0].object.userData.skill as SkillData;
        if (hoveredSkillId !== sk.id) {
          hoveredSkillId = sk.id;
          renderer.domElement.style.cursor = 'pointer';
          setLocalHover({ name: sk.name, domain: normalizeSkillDomain(sk.category), level: sk.level });
          onHoverRef.current?.(sk.id);
        }
      } else if (hoveredSkillId !== null) {
        hoveredSkillId = null;
        renderer.domElement.style.cursor = 'grab';
        setLocalHover(null);
        onHoverRef.current?.(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0) {
        const sk = hits[0].object.userData.skill as SkillData;
        onSelectRef.current?.(sk.id);
      }
    };

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);

    if (isSoftwareGl) {
      swLoop();
    } else {
      rafId = requestAnimationFrame(hwLoop);
    }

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
  }, [skills, graph, theme, reducedMotion]);

  if (fallback) {
    return (
      <div className={`flex items-center justify-center p-6 font-mono text-xs ${className}`} style={{ color: 'var(--os-text-dim)' }}>
        Interactive 3D network unavailable — use the skill index to inspect relationships.
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} data-testid="skill-network-3d">
      <div ref={mountRef} className="h-full w-full" />
      {localHover && (
        <div
          className="pointer-events-none absolute top-3 left-3 border px-2.5 py-1 font-mono text-[11px] tabular-nums"
          style={{
            backgroundColor: 'rgba(4, 7, 6, 0.92)',
            borderColor: 'var(--os-accent)',
            color: 'var(--os-text)',
          }}
        >
          <span style={{ color: 'var(--os-accent)' }}>{localHover.name}</span>
          <span className="mx-1.5" style={{ color: 'var(--os-text-dim)' }}>·</span>
          <span>{localHover.domain}</span>
          <span className="mx-1.5" style={{ color: 'var(--os-text-dim)' }}>·</span>
          <span>{localHover.level}%</span>
        </div>
      )}
      <div
        className="pointer-events-none absolute bottom-3 left-3 font-mono text-[10px] tracking-[0.06em]"
        style={{ color: 'var(--os-text-dim)' }}
      >
        Drag to orbit · Scroll to zoom · Click nodes to highlight connections
      </div>
    </div>
  );
}
