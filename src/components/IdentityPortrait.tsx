import { useEffect, useRef, useState } from 'react';
import type { PortraitMode, PortraitPresentation, ThemeId } from '../types/portfolio';
import { SafeImage } from './SafeImage';

interface IdentityPortraitProps {
  src: string;
  alt: string;
  fallbackLabel: string;
  mode?: PortraitMode;
  effectsEnabled?: boolean;
  parallaxStrength?: number; // 0..100
  lightIntensity?: number;   // 0..100
  desktopMode?: PortraitPresentation;
  mobileMode?: PortraitPresentation;
  theme?: ThemeId;
  className?: string;
}

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

// Real-time depth-displacement, chiaroscuro grading, Sobel relief & directional light shader
const FRAG_SRC = `
  precision mediump float;
  uniform sampler2D u_tex;
  uniform vec2 u_res;
  uniform vec2 u_imgRes;
  uniform vec2 u_mouse;
  uniform float u_reveal;
  uniform float u_parallax;
  uniform float u_light;
  uniform float u_mode; // 0=chiaroscuro_depth, 1=holographic_matrix, 2=neural_relief, 3=minimal_monochrome
  uniform vec3 u_accent;
  varying vec2 v_uv;

  vec2 coverUv(vec2 uv, vec2 res, vec2 imgRes) {
    float ra = res.x / max(res.y, 1.0);
    float ia = imgRes.x / max(imgRes.y, 1.0);
    vec2 outUv = uv;
    if (ra > ia) {
      float scale = ia / ra;
      outUv.y = uv.y * scale + (1.0 - scale) * 0.14; // bias slightly toward face/eyes at top
    } else {
      float scale = ra / ia;
      outUv.x = uv.x * scale + (1.0 - scale) * 0.5;
    }
    return outUv;
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec2 baseUv = coverUv(v_uv, u_res, u_imgRes);

    // Sample luminance depth map from portrait (bright facial planes sit closer)
    vec3 rawCenter = texture2D(u_tex, clamp(baseUv, 0.002, 0.998)).rgb;
    float d0 = luma(rawCenter);
    // Smooth depth slightly to avoid harsh displacement tearing
    float dx = luma(texture2D(u_tex, clamp(baseUv + vec2(0.012, 0.0), 0.002, 0.998)).rgb);
    float dy = luma(texture2D(u_tex, clamp(baseUv + vec2(0.0, 0.012), 0.002, 0.998)).rgb);
    float depth = (d0 * 0.5 + dx * 0.25 + dy * 0.25);

    // Edge-protected parallax displacement based on mouse pointer
    float edgeMask = smoothstep(0.0, 0.12, v_uv.x) * smoothstep(1.0, 0.88, v_uv.x)
                   * smoothstep(0.0, 0.10, v_uv.y) * smoothstep(1.0, 0.86, v_uv.y);
    float warpScale = (u_mode > 2.5) ? 0.0 : u_parallax * 0.028 * edgeMask;
    vec2 dispUv = baseUv - u_mouse * (depth - 0.35) * warpScale;
    dispUv = clamp(dispUv, 0.002, 0.998);

    vec3 sampled = texture2D(u_tex, dispUv).rgb;
    float lum = luma(sampled);

    // Chiaroscuro S-curve contrast preserving genuine facial identity
    float contrast = pow(clamp(lum, 0.0, 1.0), 1.18);
    contrast = smoothstep(0.03, 0.94, contrast);

    // Directional cursor-reactive lighting & surface normal approximation from luminance
    vec2 texel = vec2(1.0 / max(u_imgRes.x, 1.0), 1.0 / max(u_imgRes.y, 1.0)) * 2.0;
    float lx = luma(texture2D(u_tex, clamp(dispUv + vec2(texel.x, 0.0), 0.0, 1.0)).rgb)
             - luma(texture2D(u_tex, clamp(dispUv - vec2(texel.x, 0.0), 0.0, 1.0)).rgb);
    float ly = luma(texture2D(u_tex, clamp(dispUv + vec2(0.0, texel.y), 0.0, 1.0)).rgb)
             - luma(texture2D(u_tex, clamp(dispUv - vec2(0.0, texel.y), 0.0, 1.0)).rgb);
    float edgeMag = clamp(length(vec2(lx, ly)) * 5.2, 0.0, 1.0);

    vec3 normal = normalize(vec3(-lx * 3.8, -ly * 3.8, 0.65));
    vec3 lightDir = normalize(vec3(u_mouse.x * 1.15, -u_mouse.y * 1.05, 0.85));
    float spec = pow(max(dot(normal, lightDir), 0.0), 8.0) * u_light * 0.48;
    float rim = (1.0 - smoothstep(0.08, 0.52, length(v_uv - vec2(0.5, 0.36)))) * u_light * 0.14;

    // Soft radial pointer pool
    vec2 ptrUv = vec2(u_mouse.x * 0.5 + 0.5, 0.5 - u_mouse.y * 0.5);
    float spot = exp(-distance(v_uv, ptrUv) * 3.0) * u_light * 0.22;

    vec3 col;
    if (u_mode < 0.5) {
      // chiaroscuro_depth — signature dramatic monochrome + subtle emerald contour light
      vec3 baseMono = mix(vec3(0.02, 0.032, 0.028), vec3(0.92, 0.96, 0.94), contrast);
      col = baseMono + u_accent * (spec * 0.26 + rim * 0.45 + spot * 0.18 + edgeMag * 0.04 * u_light);
    } else if (u_mode < 1.5) {
      // holographic_matrix — emerald duotone + crisp raster micro-scanlines
      float scan = 0.88 + 0.12 * sin(v_uv.y * u_res.y * 1.25);
      float grid = 0.96 + 0.04 * sin(v_uv.x * u_res.x * 0.9);
      vec3 duo = mix(vec3(0.015, 0.035, 0.028), mix(u_accent * 0.85, vec3(0.9, 0.98, 0.93), contrast * 0.65), contrast);
      col = duo * scan * grid + u_accent * (edgeMag * 0.22 * u_light + spec * 0.35 + spot * 0.24);
    } else if (u_mode < 2.5) {
      // neural_relief — sculptural monochrome base with crisp emerald neural ridge contours
      vec3 baseMono = mix(vec3(0.015, 0.025, 0.022), vec3(0.76, 0.82, 0.79), contrast * 0.86);
      float contour = smoothstep(0.14, 0.58, edgeMag);
      col = baseMono + u_accent * (contour * (0.38 + spot * 1.3) * max(u_light, 0.25) + spec * 0.32);
    } else {
      // minimal_monochrome — clean editorial monochrome
      col = mix(vec3(0.02, 0.03, 0.026), vec3(0.92, 0.94, 0.93), contrast);
    }

    // Seamless fade to deep terminal black at bottom and subtle vignette on sides/top
    float bottomFade = smoothstep(1.0, 0.72, v_uv.y);
    float topVignette = smoothstep(0.0, 0.12, v_uv.y) * 0.22 + 0.78;
    float sideVignette = (1.0 - smoothstep(0.32, 0.72, abs(v_uv.x - 0.5) * 1.15)) * 0.26 + 0.74;
    col *= bottomFade * topVignette * sideVignette;

    // Subtle deep-emerald background blend
    vec3 bg = vec3(0.015, 0.027, 0.023);
    col = mix(bg, col, clamp(u_reveal, 0.0, 1.0));

    // Soft one-shot vertical reveal wipe
    float revealEdge = smoothstep(u_reveal + 0.04, u_reveal - 0.06, v_uv.y);
    float revealGlow = exp(-abs(v_uv.y - u_reveal) * 38.0) * (1.0 - smoothstep(0.92, 1.0, u_reveal)) * 0.55;
    col = mix(bg, col, revealEdge) + u_accent * revealGlow;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const THEME_ACCENT_RGB: Record<ThemeId, [number, number, number]> = {
  emerald: [0.22, 0.79, 0.46],
  amber: [0.96, 0.62, 0.04],
  monochrome: [0.85, 0.85, 0.88],
};

const MODE_INDEX: Record<PortraitMode, number> = {
  chiaroscuro_depth: 0,
  holographic_matrix: 1,
  neural_relief: 2,
  minimal_monochrome: 3,
};

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function IdentityPortrait({
  src,
  alt,
  fallbackLabel,
  mode = 'chiaroscuro_depth',
  effectsEnabled = true,
  parallaxStrength = 60,
  lightIntensity = 70,
  desktopMode = 'interactive',
  mobileMode = 'subtle',
  theme = 'emerald',
  className = '',
}: IdentityPortraitProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasRevealedRef = useRef(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = wrapRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || !src) {
      setFallback(true);
      return;
    }

    const isMobile = window.matchMedia?.('(max-width: 767px)').matches ?? false;
    const browserReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const activePresentation: PortraitPresentation = isMobile ? mobileMode : desktopMode;
    const allowMotion = effectsEnabled && !browserReduced && activePresentation !== 'static';
    const strengthMul = !allowMotion ? 0 : activePresentation === 'subtle' ? 0.45 : 1.0;

    setFallback(false);

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      setFallback(true);
      return;
    }

    gl.useProgram(prog);
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTex = gl.getUniformLocation(prog, 'u_tex');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uImgRes = gl.getUniformLocation(prog, 'u_imgRes');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uReveal = gl.getUniformLocation(prog, 'u_reveal');
    const uParallax = gl.getUniformLocation(prog, 'u_parallax');
    const uLight = gl.getUniformLocation(prog, 'u_light');
    const uMode = gl.getUniformLocation(prog, 'u_mode');
    const uAccent = gl.getUniformLocation(prog, 'u_accent');

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let disposed = false;
    let rafId = 0;
    let imgReady = false;
    let imgW = 1;
    let imgH = 1;
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    let reveal = hasRevealedRef.current || !allowMotion ? 1.0 : 0.0;
    const accentRgb = THEME_ACCENT_RGB[theme] ?? THEME_ACCENT_RGB.emerald;

    const sizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(120, Math.round(rect.width * dpr));
      const h = Math.max(160, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const drawFrame = () => {
      if (disposed || !imgReady) return;
      rafId = 0;

      const lerp = allowMotion ? 0.1 : 1.0;
      currentMouse.x += (targetMouse.x - currentMouse.x) * lerp;
      currentMouse.y += (targetMouse.y - currentMouse.y) * lerp;

      if (reveal < 1.0) {
        reveal = Math.min(1.0, reveal + 0.045);
        if (reveal >= 1.0) hasRevealedRef.current = true;
      }

      gl.useProgram(prog);
      gl.uniform1i(uTex, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uImgRes, imgW, imgH);
      gl.uniform2f(uMouse, currentMouse.x, currentMouse.y);
      gl.uniform1f(uReveal, reveal);
      gl.uniform1f(uParallax, (parallaxStrength / 100) * strengthMul);
      gl.uniform1f(uLight, (lightIntensity / 100) * (effectsEnabled ? (activePresentation === 'subtle' ? 0.65 : 1.0) : 0.0));
      gl.uniform1f(uMode, MODE_INDEX[mode] ?? 0);
      gl.uniform3f(uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const needsMore =
        reveal < 1.0 ||
        Math.abs(targetMouse.x - currentMouse.x) > 0.002 ||
        Math.abs(targetMouse.y - currentMouse.y) > 0.002;
      if (needsMore && !disposed) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const scheduleDraw = () => {
      if (!rafId && !disposed && imgReady) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      try {
        imgW = img.naturalWidth || 1;
        imgH = img.naturalHeight || 1;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        imgReady = true;
        sizeCanvas();
        scheduleDraw();
      } catch {
        setFallback(true);
      }
    };
    img.onerror = () => {
      if (!disposed) setFallback(true);
    };
    img.src = src;

    const onPointerMove = (e: PointerEvent) => {
      if (!allowMotion) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      targetMouse.x = Math.max(-1, Math.min(1, nx));
      targetMouse.y = Math.max(-1, Math.min(1, ny));
      scheduleDraw();
    };

    const onPointerLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
      scheduleDraw();
    };

    const onResize = () => {
      sizeCanvas();
      scheduleDraw();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('resize', onResize);
    canvas.addEventListener('webglcontextlost', onContextLost);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [src, mode, effectsEnabled, parallaxStrength, lightIntensity, desktopMode, mobileMode, theme]);

  return (
    <div
      ref={wrapRef}
      data-testid="identity-portrait"
      data-portrait-mode={mode}
      className={`relative overflow-hidden select-none bg-[#040706] ${className}`}
      role="img"
      aria-label={alt}
    >
      {fallback ? (
        <>
          <SafeImage
            src={src}
            alt={alt}
            fallbackLabel={fallbackLabel}
            className={`h-full w-full object-cover object-top ${
              mode === 'holographic_matrix'
                ? 'grayscale contrast-125 brightness-90 sepia hue-rotate-[95deg] saturate-[1.8]'
                : 'grayscale contrast-125 brightness-95'
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
            style={{ background: 'linear-gradient(to top, #040706 10%, transparent)' }}
          />
        </>
      ) : (
        <canvas ref={canvasRef} className="block h-full w-full" />
      )}

      {/* Subtle architectural corner reticle framing matching SOUBHIK OS language */}
      <div aria-hidden="true" className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 border-t border-l opacity-70" style={{ borderColor: 'var(--os-accent)' }} />
      <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-3.5 w-3.5 border-t border-r opacity-70" style={{ borderColor: 'var(--os-accent)' }} />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b border-l opacity-50" style={{ borderColor: 'var(--os-accent)' }} />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 border-b border-r opacity-50" style={{ borderColor: 'var(--os-accent)' }} />
    </div>
  );
}
