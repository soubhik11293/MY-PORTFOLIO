import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ThemeId } from '../../types/portfolio';

export interface ThemePalette3D {
  primary: number;
  bright: number;
  dim: number;
  altA: number;
  altB: number;
  bg: number;
}

export const THEME_PALETTES_3D: Record<ThemeId, ThemePalette3D> = {
  emerald: {
    primary: 0x38c976,
    bright: 0x72f5ab,
    dim: 0x163828,
    altA: 0x2dd4bf,
    altB: 0x86efac,
    bg: 0x040706,
  },
  amber: {
    primary: 0xf59e0b,
    bright: 0xfcd34d,
    dim: 0x452c0c,
    altA: 0xf97316,
    altB: 0xfde68a,
    bg: 0x060504,
  },
  monochrome: {
    primary: 0xd4d4d8,
    bright: 0xffffff,
    dim: 0x2d2d34,
    altA: 0xa1a1aa,
    altB: 0xf4f4f5,
    bg: 0x050506,
  },
};

export function detectSoftwareGl(): boolean {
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

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function createStudioRenderer(
  width: number,
  height: number,
  isSoftwareGl: boolean,
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  return renderer;
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

/**
 * Software-WebGL-safe frame pacing using fenceSync so SwiftShader never starves the browser thread.
 */
export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  isDisposed: () => boolean,
  onTimer: (id: number) => void,
  next: () => void,
  delayMs = 95,
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
  if (typeof gl.flush === 'function') gl.flush();
  const poll = () => {
    if (isDisposed()) {
      if (sync && typeof gl.deleteSync === 'function') gl.deleteSync(sync);
      return;
    }
    const status = sync && typeof gl.getSyncParameter === 'function'
      ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
      : gl.SIGNALED;
    if (status === gl.UNSIGNALED) {
      onTimer(window.setTimeout(poll, 8));
    } else {
      if (sync && typeof gl.deleteSync === 'function') gl.deleteSync(sync);
      onTimer(window.setTimeout(next, delayMs));
    }
  };
  onTimer(window.setTimeout(poll, 8));
}
