import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ThemeId } from '../types/portfolio';

export interface NeuralNode {
  id: string;
  label: string;
  category: string;
  detail?: string;
}

interface NeuralGlobeCanvasProps {
  nodes: NeuralNode[];
  theme: ThemeId;
  heightClass?: string;
  onSelectNode?: (node: NeuralNode) => void;
  title?: string;
  minimal?: boolean;
}

const THEME_HEX: Record<ThemeId, { primary: number; secondary: number; bg: number; grid: number }> = {
  emerald: { primary: 0x38c976, secondary: 0x103221, bg: 0x070b09, grid: 0x1f4b36 },
  amber: { primary: 0xf59e0b, secondary: 0x3a2407, bg: 0x0c0907, grid: 0x4b3518 },
  monochrome: { primary: 0xe4e4e7, secondary: 0x27272a, bg: 0x0a0a0c, grid: 0x3a3a42 },
};

const _vec3 = new THREE.Vector3();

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

export function NeuralGlobeCanvas({
  nodes,
  theme,
  heightClass = 'h-64',
  onSelectNode,
  title = 'Interactive 3D Neural Sphere',
  minimal = false,
}: NeuralGlobeCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectNode);
  onSelectRef.current = onSelectNode;

  const [hovered, setHovered] = useState<NeuralNode | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let glCheck: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      const testCanvas = document.createElement('canvas');
      glCheck = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    } catch {
      glCheck = null;
    }
    if (!glCheck) {
      setFallbackMode(true);
      return;
    }
    glCheck.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = detectSoftwareGl();
    const palette = THEME_HEX[theme];
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(180, container.clientWidth);
    const height = Math.max(180, container.clientHeight);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.15, minimal ? 4.35 : 4.9);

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
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Dense fine geodesic organic lattice matching the reference sphere
    const shellGeo = new THREE.IcosahedronGeometry(1.42, 3);
    const shellWireGeo = new THREE.WireframeGeometry(shellGeo);
    const shellWireMat = new THREE.LineBasicMaterial({
      color: palette.primary,
      transparent: true,
      opacity: minimal ? 0.34 : 0.42,
    });
    const outerMesh = new THREE.LineSegments(shellWireGeo, shellWireMat);
    rootGroup.add(outerMesh);

    const innerGeo = new THREE.IcosahedronGeometry(0.95, 2);
    const innerWireGeo = new THREE.WireframeGeometry(innerGeo);
    const innerWireMat = new THREE.LineBasicMaterial({
      color: palette.grid,
      transparent: true,
      opacity: 0.6,
    });
    const innerMesh = new THREE.LineSegments(innerWireGeo, innerWireMat);
    rootGroup.add(innerMesh);

    // Subtle vertex sparkle points on outer lattice
    const ptsGeo = new THREE.BufferGeometry();
    const posAttr = shellGeo.getAttribute('position');
    ptsGeo.setAttribute('position', posAttr.clone());
    const ptsMat = new THREE.PointsMaterial({
      color: palette.primary,
      size: minimal ? 0.025 : 0.032,
      transparent: true,
      opacity: 0.65,
    });
    const pts = new THREE.Points(ptsGeo, ptsMat);
    rootGroup.add(pts);

    // Interactive semantic nodes
    const activeNodes = nodes.slice(0, 18);
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeGeo = new THREE.SphereGeometry(minimal ? 0.038 : 0.05, 10, 10);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    activeNodes.forEach((node, idx) => {
      const y = 1 - (idx / Math.max(1, activeNodes.length - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * idx;
      const mat = new THREE.MeshBasicMaterial({
        color: palette.primary,
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(
        Math.cos(theta) * rAtY * 1.44,
        y * 1.44,
        Math.sin(theta) * rAtY * 1.44,
      );
      mesh.userData = { nodeData: node };
      rootGroup.add(mesh);
      nodeMeshes.push(mesh);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastMove = 0;
    let hoveredMesh: THREE.Mesh | null = null;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    let renderBusy = false;
    let renderDirty = false;
    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const setPointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMove < 50) return;
      lastMove = now;
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0].object as THREE.Mesh;
        if (hoveredMesh !== hit) {
          if (hoveredMesh) hoveredMesh.scale.setScalar(1);
          hoveredMesh = hit;
          hit.scale.setScalar(1.65);
          renderer.domElement.style.cursor = 'pointer';
          setHovered(hit.userData.nodeData as NeuralNode);
          if (isSoftwareGl || prefersReduced) requestRender();
        }
      } else if (hoveredMesh) {
        hoveredMesh.scale.setScalar(1);
        hoveredMesh = null;
        renderer.domElement.style.cursor = 'grab';
        setHovered(null);
        if (isSoftwareGl || prefersReduced) requestRender();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      if (hits.length > 0) {
        const n = hits[0].object.userData.nodeData as NeuralNode;
        onSelectRef.current?.(n);
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    controls.addEventListener('change', () => {
      if (isSoftwareGl || prefersReduced) requestRender();
    });

    const handleResize = () => {
      if (disposed || !container) return;
      const w = Math.max(180, container.clientWidth);
      const h = Math.max(180, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (isSoftwareGl || prefersReduced) {
      rootGroup.rotation.y = 0.55;
      rootGroup.rotation.x = 0.25;
      _vec3.set(0, 0, 0);
      controls.target.copy(_vec3);
      requestRender();
    } else {
      let lastTick = performance.now();
      const tick = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, (now - lastTick) / 1000);
        lastTick = now;
        rootGroup.rotation.y += dt * 0.16;
        innerMesh.rotation.x -= dt * 0.1;
        controls.update();
        renderer.render(scene, camera);
        frameId = requestAnimationFrame(tick);
      };
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      shellGeo.dispose();
      shellWireGeo.dispose();
      shellWireMat.dispose();
      innerGeo.dispose();
      innerWireGeo.dispose();
      innerWireMat.dispose();
      ptsGeo.dispose();
      ptsMat.dispose();
      nodeGeo.dispose();
      nodeMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, [nodes, theme, title, minimal]);

  if (fallbackMode) {
    return (
      <div className={`flex items-center justify-center ${heightClass}`}>
        <div className="h-36 w-36 rounded-full border border-dashed" style={{ borderColor: 'var(--os-accent)' }} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${heightClass}`} data-testid="neural-globe">
      <div ref={mountRef} className="h-full w-full" />
      {hovered && (
        <div
          className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap border px-2.5 py-1 font-mono text-[10px]"
          style={{
            backgroundColor: 'rgba(4, 7, 6, 0.92)',
            borderColor: 'var(--os-accent)',
            color: 'var(--os-accent)',
          }}
        >
          {hovered.label} · {hovered.category}
        </div>
      )}
    </div>
  );
}
