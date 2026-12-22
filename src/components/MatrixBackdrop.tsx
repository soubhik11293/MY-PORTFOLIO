import { useEffect, useRef } from 'react';
import type { AnimationIntensity, ReducedMotionPolicy, ThemeId } from '../types/portfolio';

interface MatrixBackdropProps {
  enabled: boolean;
  theme: ThemeId;
  pulseCount: number;
  particleDensity?: number;
  intensity?: AnimationIntensity;
  reducedMotionMode?: ReducedMotionPolicy;
}

const ACCENT_RGB: Record<ThemeId, string> = {
  emerald: '56, 201, 118',
  amber: '245, 158, 11',
  monochrome: '228, 228, 231',
};

export function MatrixBackdrop({
  enabled,
  theme,
  pulseCount,
  particleDensity = 65,
  intensity = 'balanced',
  reducedMotionMode = 'auto',
}: MatrixBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(0);

  useEffect(() => {
    if (pulseCount > 0) {
      pulseRef.current = 1;
    }
  }, [pulseCount]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const browserReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const shouldReduce =
      reducedMotionMode === 'always' ||
      (reducedMotionMode === 'auto' && browserReduced);

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const density = Math.max(0.2, Math.min(1, particleDensity / 100));
    const spacing = Math.round(92 - density * 48); // 44..82px
    const intensityMul = intensity === 'minimal' ? 0.55 : intensity === 'cinematic' ? 1.35 : 1.0;

    const columns = Math.max(8, Math.floor(width / spacing));
    const particles = Array.from({ length: columns }, (_, i) => ({
      x: i * spacing + ((i * 19) % Math.max(12, spacing - 10)),
      y: (i * 73) % Math.max(200, height),
      speed: (0.22 + (i % 5) * 0.14) * intensityMul,
      length: 3 + (i % 4),
      alpha: (0.04 + (i % 4) * 0.022) * intensityMul,
    }));

    const chars = '01ABCDEF+-:.';
    const rgb = ACCENT_RGB[theme];

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = '11px "JetBrains Mono", monospace';
      for (const p of particles) {
        ctx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
        ctx.fillText(chars[Math.floor(p.x + p.y) % chars.length], p.x, p.y);
      }
    };

    if (shouldReduce) {
      drawStatic();
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    let rafId = 0;
    let lastTime = 0;

    const frame = (now: number) => {
      if (document.visibilityState === 'visible' && now - lastTime >= 55) {
        lastTime = now;
        ctx.clearRect(0, 0, width, height);
        ctx.font = '11px "JetBrains Mono", monospace';
        const boost = pulseRef.current;
        if (boost > 0) {
          pulseRef.current = Math.max(0, boost - 0.025);
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.y += p.speed * (1.8 + boost * 6);
          if (p.y > height + 40) p.y = -30;
          const baseAlpha = Math.min(0.42, p.alpha + boost * 0.22);
          for (let j = 0; j < p.length; j++) {
            const cy = p.y - j * 16;
            if (cy < -16 || cy > height + 16) continue;
            const fade = (1 - j / p.length) * baseAlpha;
            ctx.fillStyle = `rgba(${rgb}, ${fade.toFixed(3)})`;
            const ch = chars[(i + j + Math.floor(p.y / 28)) % chars.length];
            ctx.fillText(ch, p.x, cy);
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, theme, particleDensity, intensity, reducedMotionMode]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 opacity-75"
    />
  );
}
