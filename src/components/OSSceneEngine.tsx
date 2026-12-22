import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type {
  AnimationIntensity,
  ReducedMotionPolicy,
  ThemeId,
} from '../types/portfolio';

export type SceneMode = 'profile' | 'skills' | 'research' | 'system' | 'contact';

export interface SceneNode {
  id: string;
  label: string;
  category: string;
  level?: number;
  detail?: string;
}

export interface SceneMotionConfig {
  enabled: boolean;
  intensity: AnimationIntensity;
  particleDensity: number; // 10..100
  rotationSpeed: number;   // 0..200 (%)
  neuralMovement: boolean;
  reducedMotionMode: ReducedMotionPolicy;
}

interface OSSceneEngineProps {
  mode: SceneMode;
  nodes: SceneNode[];
  theme: ThemeId;
  motion: SceneMotionConfig;
  selectedNodeId?: string | null;
  heightClass?: string;
  title?: string;
  onSelectNode?: (node: SceneNode) => void;
  showHint?: boolean;
}

const THEME_PALETTES: Record<
  ThemeId,
  { primary: number; bright: number; dim: number; altA: number; altB: number }
> = {
  emerald: {
    primary: 0x38c976,
    bright: 0x6ff0a4,
    dim: 0x163828,
    altA: 0x2dd4bf,
    altB: 0x86efac,
  },
  amber: {
    primary: 0xf59e0b,
    bright: 0xfcd34d,
    dim: 0x452c0c,
    altA: 0xf97316,
    altB: 0xfde68a,
  },
  monochrome: {
    primary: 0xd4d4d8,
    bright: 0xffffff,
    dim: 0x333338,
    altA: 0xa1a1aa,
    altB: 0xf4f4f5,
  },
};

function categoryColor(category: string, pal: (typeof THEME_PALETTES)[ThemeId]): number {
  const c = category.toLowerCase();
  if (c.includes('ai') || c.includes('intelligence') || c.includes('learning')) return pal.bright;
  if (c.includes('web') || c.includes('software')) return pal.altA;
  if (c.includes('research') || c.includes('math')) return pal.altB;
  if (c.includes('tool')) return pal.dim;
  return pal.primary;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function OSSceneEngine({
  mode,
  nodes,
  theme,
  motion,
  selectedNodeId,
  heightClass = 'h-64 w-full',
  title = 'Interactive 3D Scene',
  onSelectNode,
  showHint = false,
}: OSSceneEngineProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;
  const selectedIdRef = useRef<string | null>(selectedNodeId ?? null);
  selectedIdRef.current = selectedNodeId ?? null;

  const [hovered, setHovered] = useState<SceneNode | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let glCheck: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      const c = document.createElement('canvas');
      glCheck = c.getContext('webgl2') || c.getContext('webgl');
    } catch {
      glCheck = null;
    }
    if (!glCheck) {
      setFallbackMode(true);
      return;
    }
    glCheck.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = detectSoftwareGl();
    const browserReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const shouldReduce =
      !motion.enabled ||
      motion.reducedMotionMode === 'always' ||
      (motion.reducedMotionMode === 'auto' && browserReduced);

    const intensityMul =
      motion.intensity === 'minimal' ? 0.55 : motion.intensity === 'cinematic' ? 1.35 : 1.0;
    const speedFactor = shouldReduce ? 0 : Math.max(0, motion.rotationSpeed / 100) * intensityMul;
    const densityFactor = Math.max(0.15, Math.min(1, motion.particleDensity / 100));

    const pal = THEME_PALETTES[theme];
    const width = Math.max(180, container.clientWidth);
    const height = Math.max(180, container.clientHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(
      0,
      mode === 'research' ? 1.7 : mode === 'skills' ? 0.35 : 0.12,
      mode === 'skills' ? 5.8 : mode === 'system' ? 6.25 : mode === 'research' ? 5.6 : mode === 'contact' ? 4.0 : 4.95,
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', title);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = mode === 'skills' || mode === 'system';
    controls.minDistance = 2.8;
    controls.maxDistance = 9.0;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;

    // Subtle dynamic lighting for depth
    const ambLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambLight);
    const keyLight = new THREE.PointLight(pal.bright, 2.6, 20);
    keyLight.position.set(3.2, 2.8, 3.6);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(pal.altA, 1.4, 20);
    rimLight.position.set(-3.4, -2.0, -2.6);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const interactiveMeshes: THREE.Mesh[] = [];
    const edgeRecords: Array<{
      line: THREE.Line;
      mat: THREE.LineBasicMaterial;
      aId: string;
      bId: string;
    }> = [];

    // Ambient depth particle cloud (scaled by admin particleDensity)
    const particleCount = Math.round((mode === 'contact' ? 45 : 160) * densityFactor);
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.9 + ((i * 73) % 100) / 36;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, particleCount));
      pPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      pPositions[i * 3 + 1] = Math.cos(phi) * r * 0.85;
      pPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const cloudGeo = track(new THREE.BufferGeometry());
    cloudGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const cloudMat = track(
      new THREE.PointsMaterial({
        color: pal.primary,
        size: mode === 'contact' ? 0.025 : 0.03,
        transparent: true,
        opacity: 0.45 * intensityMul,
      }),
    );
    const particleCloud = new THREE.Points(cloudGeo, cloudMat);
    rootGroup.add(particleCloud);

    // Extra animated refs per scene
    const spinRefs: Array<{ obj: THREE.Object3D; x: number; y: number; z: number }> = [];
    let waveGeo: THREE.PlaneGeometry | null = null;
    let waveBaseY: Float32Array | null = null;

    if (mode === 'profile' || mode === 'contact') {
      const radius = mode === 'contact' ? 1.15 : 1.42;
      const shellGeo = track(new THREE.IcosahedronGeometry(radius, mode === 'contact' ? 2 : 3));
      const wireGeo = track(new THREE.WireframeGeometry(shellGeo));
      const wireMat = track(
        new THREE.LineBasicMaterial({
          color: pal.primary,
          transparent: true,
          opacity: mode === 'contact' ? 0.3 : 0.38,
        }),
      );
      const outer = new THREE.LineSegments(wireGeo, wireMat);
      rootGroup.add(outer);
      spinRefs.push({ obj: outer, x: 0.02, y: 0.14, z: 0 });

      const innerGeo = track(new THREE.IcosahedronGeometry(radius * 0.66, 2));
      const innerWire = track(new THREE.WireframeGeometry(innerGeo));
      const innerMat = track(
        new THREE.LineBasicMaterial({
          color: pal.dim,
          transparent: true,
          opacity: 0.72,
        }),
      );
      const inner = new THREE.LineSegments(innerWire, innerMat);
      rootGroup.add(inner);
      spinRefs.push({ obj: inner, x: -0.09, y: -0.18, z: 0.04 });

      // Tilted orbital ring
      const ringGeo = track(new THREE.TorusGeometry(radius * 1.24, 0.008, 8, 96));
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: pal.bright,
          transparent: true,
          opacity: 0.35,
        }),
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.38;
      ring.rotation.y = Math.PI * 0.16;
      rootGroup.add(ring);
      spinRefs.push({ obj: ring, x: 0.02, y: 0.0, z: 0.18 });

      const activeNodes = nodes.slice(0, 18);
      const nodeGeo = track(new THREE.SphereGeometry(mode === 'contact' ? 0.032 : 0.044, 12, 12));
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      activeNodes.forEach((node, idx) => {
        const y = 1 - (idx / Math.max(1, activeNodes.length - 1)) * 2;
        const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * idx;
        const mat = track(
          new THREE.MeshStandardMaterial({
            color: categoryColor(node.category, pal),
            emissive: categoryColor(node.category, pal),
            emissiveIntensity: 0.85,
            roughness: 0.3,
          }),
        );
        const mesh = new THREE.Mesh(nodeGeo, mat);
        mesh.position.set(
          Math.cos(theta) * rAtY * (radius + 0.03),
          y * (radius + 0.03),
          Math.sin(theta) * rAtY * (radius + 0.03),
        );
        mesh.userData = { nodeData: node, baseColor: categoryColor(node.category, pal) };
        rootGroup.add(mesh);
        interactiveMeshes.push(mesh);
      });
    } else if (mode === 'skills') {
      // Interconnected 3D skill ecosystem clustered by category
      const categories = Array.from(new Set(nodes.map((n) => n.category)));
      const nodePositions = new Map<string, THREE.Vector3>();
      const nodeGeo = track(new THREE.SphereGeometry(0.11, 14, 14));
      const haloGeo = track(new THREE.RingGeometry(0.145, 0.175, 20));

      nodes.forEach((node, idx) => {
        const catIdx = Math.max(0, categories.indexOf(node.category));
        const catAngle = (catIdx / Math.max(1, categories.length)) * Math.PI * 2;
        const clusterCenter = new THREE.Vector3(
          Math.cos(catAngle) * 1.55,
          Math.sin(catIdx * 1.9) * 0.65,
          Math.sin(catAngle) * 1.45,
        );
        const localAngle = idx * 2.1;
        const localRadius = 0.55 + ((idx % 4) * 0.28);
        const pos = clusterCenter.clone().add(
          new THREE.Vector3(
            Math.cos(localAngle) * localRadius,
            Math.sin(idx * 1.37) * 0.65,
            Math.sin(localAngle) * localRadius,
          ),
        );
        nodePositions.set(node.id, pos);

        const col = categoryColor(node.category, pal);
        const scale = 0.72 + ((node.level ?? 60) / 100) * 0.65;
        const mat = track(
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.75,
            roughness: 0.25,
            metalness: 0.2,
          }),
        );
        const mesh = new THREE.Mesh(nodeGeo, mat);
        mesh.position.copy(pos);
        mesh.scale.setScalar(scale);
        mesh.userData = { nodeData: node, baseColor: col, baseScale: scale };

        const haloMat = track(
          new THREE.MeshBasicMaterial({
            color: col,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.32,
          }),
        );
        const halo = new THREE.Mesh(haloGeo, haloMat);
        mesh.add(halo);
        rootGroup.add(mesh);
        interactiveMeshes.push(mesh);
      });

      // Synapse edges within same category + ring connections between adjacent nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const sameCat = a.category === b.category;
          const neighbor = j === i + 1;
          if (!sameCat && !neighbor) continue;
          const pa = nodePositions.get(a.id);
          const pb = nodePositions.get(b.id);
          if (!pa || !pb) continue;
          const geo = track(new THREE.BufferGeometry().setFromPoints([pa, pb]));
          const mat = track(
            new THREE.LineBasicMaterial({
              color: sameCat ? categoryColor(a.category, pal) : pal.dim,
              transparent: true,
              opacity: sameCat ? 0.42 : 0.2,
            }),
          );
          const line = new THREE.Line(geo, mat);
          rootGroup.add(line);
          edgeRecords.push({ line, mat, aId: a.id, bId: b.id });
        }
      }
    } else if (mode === 'research') {
      // Scientific layered computational wave lattice + floating research nodes
      const planeGeo = track(new THREE.PlaneGeometry(5.2, 3.6, 26, 18));
      planeGeo.rotateX(-Math.PI / 2);
      waveGeo = planeGeo;
      const posAttr = planeGeo.getAttribute('position');
      waveBaseY = new Float32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        const y = Math.sin(x * 1.1) * Math.cos(z * 1.2) * 0.28 - 0.55;
        posAttr.setY(i, y);
        waveBaseY[i] = y;
      }
      planeGeo.computeVertexNormals();

      const meshWire = track(
        new THREE.MeshBasicMaterial({
          color: pal.primary,
          wireframe: true,
          transparent: true,
          opacity: 0.32,
        }),
      );
      const surface = new THREE.Mesh(planeGeo, meshWire);
      rootGroup.add(surface);

      const upperRingGeo = track(new THREE.OctahedronGeometry(0.65, 1));
      const upperWire = track(new THREE.WireframeGeometry(upperRingGeo));
      const upperMat = track(
        new THREE.LineBasicMaterial({
          color: pal.bright,
          transparent: true,
          opacity: 0.52,
        }),
      );
      const tensorCore = new THREE.LineSegments(upperWire, upperMat);
      tensorCore.position.set(0, 0.85, 0);
      rootGroup.add(tensorCore);
      spinRefs.push({ obj: tensorCore, x: 0.14, y: 0.25, z: 0.08 });

      const rNodes = nodes.length > 0 ? nodes : [
        { id: 'r-core', label: 'Neural Tensor', category: 'Research' },
      ];
      const nodeGeo = track(new THREE.OctahedronGeometry(0.14, 0));
      rNodes.slice(0, 10).forEach((node, idx) => {
        const angle = (idx / Math.max(1, rNodes.length)) * Math.PI * 2;
        const r = 1.65;
        const pos = new THREE.Vector3(
          Math.cos(angle) * r,
          0.35 + (idx % 3) * 0.38,
          Math.sin(angle) * r * 0.78,
        );
        const col = idx % 2 === 0 ? pal.bright : pal.altA;
        const mat = track(
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.9,
            roughness: 0.2,
          }),
        );
        const mesh = new THREE.Mesh(nodeGeo, mat);
        mesh.position.copy(pos);
        mesh.userData = { nodeData: node, baseColor: col, baseScale: 1 };
        rootGroup.add(mesh);
        interactiveMeshes.push(mesh);
        spinRefs.push({ obj: mesh, x: 0.3, y: 0.45, z: 0 });

        const stemGeo = track(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(pos.x, -0.55, pos.z),
            pos,
            new THREE.Vector3(0, 0.85, 0),
          ]),
        );
        const stemMat = track(
          new THREE.LineBasicMaterial({
            color: pal.primary,
            transparent: true,
            opacity: 0.36,
          }),
        );
        rootGroup.add(new THREE.Line(stemGeo, stemMat));
      });
    } else if (mode === 'system') {
      // Digital reactor core with 3 counter-rotating gyroscope rings
      const coreGeo = track(new THREE.IcosahedronGeometry(0.68, 1));
      const coreMat = track(
        new THREE.MeshStandardMaterial({
          color: pal.dim,
          emissive: pal.primary,
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.75,
        }),
      );
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      rootGroup.add(coreMesh);
      spinRefs.push({ obj: coreMesh, x: 0.16, y: 0.32, z: 0.08 });

      const coreWireGeo = track(new THREE.WireframeGeometry(coreGeo));
      const coreWireMat = track(
        new THREE.LineBasicMaterial({
          color: pal.bright,
          transparent: true,
          opacity: 0.85,
        }),
      );
      const coreWire = new THREE.LineSegments(coreWireGeo, coreWireMat);
      coreMesh.add(coreWire);

      const ringConfigs = [
        { r: 1.18, t: 0.018, rx: 0.45, ry: 0.1, sx: 0.18, sy: 0.32, sz: 0.08, col: pal.primary },
        { r: 1.52, t: 0.014, rx: 1.15, ry: 0.5, sx: -0.22, sy: 0.15, sz: 0.24, col: pal.altA },
        { r: 1.88, t: 0.012, rx: 0.2, ry: 1.25, sx: 0.08, sy: -0.2, sz: 0.16, col: pal.bright },
      ];
      ringConfigs.forEach((rc) => {
        const g = track(new THREE.TorusGeometry(rc.r, rc.t, 12, 96));
        const m = track(
          new THREE.MeshBasicMaterial({
            color: rc.col,
            transparent: true,
            opacity: 0.65,
          }),
        );
        const mesh = new THREE.Mesh(g, m);
        mesh.rotation.x = rc.rx;
        mesh.rotation.y = rc.ry;
        rootGroup.add(mesh);
        spinRefs.push({ obj: mesh, x: rc.sx, y: rc.sy, z: rc.sz });
      });

      const satGeo = track(new THREE.BoxGeometry(0.11, 0.11, 0.11));
      const sNodes = nodes.length > 0 ? nodes.slice(0, 8) : [
        { id: 'sys-k', label: 'Kernel', category: 'System' },
        { id: 'sys-g', label: '3D Engine', category: 'System' },
        { id: 'sys-d', label: 'PostgreSQL', category: 'System' },
        { id: 'sys-a', label: 'Auth Layer', category: 'System' },
      ];
      sNodes.forEach((node, idx) => {
        const pivot = new THREE.Group();
        const a = (idx / sNodes.length) * Math.PI * 2;
        const m = track(
          new THREE.MeshStandardMaterial({
            color: pal.bright,
            emissive: pal.primary,
            emissiveIntensity: 0.9,
          }),
        );
        const sat = new THREE.Mesh(satGeo, m);
        sat.position.set(Math.cos(a) * 1.9, Math.sin(idx) * 0.45, Math.sin(a) * 1.9);
        sat.userData = { nodeData: node, baseColor: pal.bright, baseScale: 1 };
        pivot.add(sat);
        rootGroup.add(pivot);
        interactiveMeshes.push(sat);
        spinRefs.push({ obj: pivot, x: 0.03 * (idx % 2 === 0 ? 1 : -1), y: 0.18 + idx * 0.02, z: 0 });
      });
    }

    const applyHighlights = (activeId: string | null) => {
      interactiveMeshes.forEach((mesh) => {
        const n = mesh.userData.nodeData as SceneNode;
        const baseScale = (mesh.userData.baseScale as number) || 1;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!activeId) {
          mesh.scale.setScalar(baseScale);
          if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 0.78;
        } else if (n.id === activeId) {
          mesh.scale.setScalar(baseScale * 1.55);
          if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 1.9;
        } else {
          mesh.scale.setScalar(baseScale * 0.88);
          if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 0.35;
        }
      });
      edgeRecords.forEach((edge) => {
        if (!activeId) {
          edge.mat.opacity = 0.36;
        } else if (edge.aId === activeId || edge.bId === activeId) {
          edge.mat.opacity = 0.95;
          edge.mat.color.setHex(pal.bright);
        } else {
          edge.mat.opacity = 0.1;
        }
      });
    };

    // Mouse parallax target
    const parallax = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastMove = 0;
    let hoveredMesh: THREE.Mesh | null = null;
    let disposed = false;
    let frameId = 0;
    let timerId = 0;
    let elapsed = 0;
    let prevTime = performance.now();

    const updateSimulation = (dt: number) => {
      elapsed += dt;
      if (motion.neuralMovement && speedFactor > 0) {
        rootGroup.rotation.y += dt * 0.14 * speedFactor;
        particleCloud.rotation.y -= dt * 0.04 * speedFactor;
        spinRefs.forEach((ref) => {
          ref.obj.rotation.x += dt * ref.x * speedFactor;
          ref.obj.rotation.y += dt * ref.y * speedFactor;
          ref.obj.rotation.z += dt * ref.z * speedFactor;
        });
        if (waveGeo && waveBaseY) {
          const posAttr = waveGeo.getAttribute('position');
          for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const z = posAttr.getZ(i);
            posAttr.setY(
              i,
              waveBaseY[i] + Math.sin(elapsed * 1.45 + x * 1.2 + z * 0.9) * 0.14 * intensityMul,
            );
          }
          posAttr.needsUpdate = true;
        }
      }
      // Smooth mouse-responsive tilt parallax
      rootGroup.rotation.x += (parallax.y * 0.25 - rootGroup.rotation.x) * Math.min(1, dt * 3.5);
      controls.update();
    };

    const drawSoftwareLoop = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - prevTime) / 1000);
      prevTime = now;
      applyHighlights(hoveredMesh ? (hoveredMesh.userData.nodeData as SceneNode).id : selectedIdRef.current);
      updateSimulation(dt);
      renderer.render(scene, camera);
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          if (!shouldReduce && document.visibilityState === 'visible') {
            timerId = window.setTimeout(drawSoftwareLoop, 140);
          }
        }
      };
      timerId = window.setTimeout(poll, 8);
    };

    const drawHardwareLoop = (now: number) => {
      if (disposed) return;
      if (document.visibilityState === 'visible') {
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;
        applyHighlights(hoveredMesh ? (hoveredMesh.userData.nodeData as SceneNode).id : selectedIdRef.current);
        updateSimulation(dt);
        renderer.render(scene, camera);
      } else {
        prevTime = now;
      }
      frameId = requestAnimationFrame(drawHardwareLoop);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      parallax.x = nx;
      parallax.y = ny;

      const now = performance.now();
      if (now - lastMove < 50) return;
      lastMove = now;
      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0].object as THREE.Mesh;
        if (hoveredMesh !== hit) {
          hoveredMesh = hit;
          renderer.domElement.style.cursor = 'pointer';
          setHovered(hit.userData.nodeData as SceneNode);
        }
      } else if (hoveredMesh) {
        hoveredMesh = null;
        renderer.domElement.style.cursor = 'grab';
        setHovered(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const n = hits[0].object.userData.nodeData as SceneNode;
        onSelectRef.current?.(n);
      }
    };

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(180, container.clientWidth);
      const h = Math.max(180, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);

    // Start render loop (software GL still animates cleanly at ~6fps paced via fenceSync)
    if (isSoftwareGl) {
      drawSoftwareLoop();
    } else {
      frameId = requestAnimationFrame(drawHardwareLoop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [
    mode,
    nodes,
    theme,
    title,
    motion.enabled,
    motion.intensity,
    motion.particleDensity,
    motion.rotationSpeed,
    motion.neuralMovement,
    motion.reducedMotionMode,
  ]);

  if (fallbackMode) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 font-mono text-[11px] ${heightClass}`} style={{ color: 'var(--os-text-dim)' }}>
        <div className="h-28 w-28 rounded-full border border-dashed" style={{ borderColor: 'var(--os-accent)' }} />
        <span>WebGL unavailable — minimal display active</span>
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col overflow-hidden ${heightClass}`} data-testid={`scene-3d-${mode}`}>
      <div className="relative flex-1 min-h-0 w-full">
        <div ref={mountRef} className="h-full w-full" />
        {hovered && (
          <div
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.06em]"
            style={{
              backgroundColor: 'rgba(4, 7, 6, 0.94)',
              borderColor: 'var(--os-accent)',
              color: 'var(--os-accent)',
            }}
          >
            {hovered.label} · {hovered.category}
            {typeof hovered.level === 'number' ? ` · ${hovered.level}%` : ''}
          </div>
        )}
      </div>
      {showHint && (
        <div
          className="shrink-0 border-t px-3 py-1.5 text-center font-mono text-[10px] uppercase tracking-[0.08em]"
          style={{
            borderColor: 'var(--os-border)',
            backgroundColor: 'var(--os-surface)',
            color: 'var(--os-text-dim)',
          }}
        >
          Drag to orbit · Click nodes to inspect
        </div>
      )}
    </div>
  );
}
