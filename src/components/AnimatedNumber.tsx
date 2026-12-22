import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  delayMs?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  style?: React.CSSProperties;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Counts smoothly from 0 (or previous value) to `value` once scrolled into view.
 * Respects `prefers-reduced-motion` and uses IntersectionObserver so numbers animate
 * dynamically as visitors explore the page.
 */
export function AnimatedNumber({
  value,
  durationMs = 700,
  delayMs = 0,
  suffix = '',
  prefix = '',
  className,
  style,
}: AnimatedNumberProps) {
  const target = Number.isFinite(value) ? Math.round(value) : 0;
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [inView, setInView] = useState(false);
  const [display, setDisplay] = useState(0);
  const prevTargetRef = useRef(0);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      prevTargetRef.current = target;
      setDisplay(target);
      return;
    }

    const from = prevTargetRef.current;
    prevTargetRef.current = target;
    let rafId: number | null = null;
    let timerId: number | null = null;

    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const elapsed = Math.max(0, now - start);
        const progress = Math.min(1, elapsed / Math.max(120, durationMs));
        const next = Math.round(from + (target - from) * easeOutCubic(progress));
        setDisplay(next);
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    if (delayMs > 0) {
      timerId = window.setTimeout(run, delayMs);
    } else {
      run();
    }

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [inView, target, durationMs, delayMs]);

  return (
    <span ref={spanRef} className={className} style={style}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
