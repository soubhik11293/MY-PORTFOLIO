import { useEffect, useRef, useState } from 'react';

interface SegmentedBarProps {
  percent: number;
  segments?: number;
  highlighted?: boolean;
  delayMs?: number;
  stepMs?: number;
  ambientPulse?: boolean;
  animateOnView?: boolean;
}

/**
 * Dynamic segmented proficiency/progress bar.
 * Boxes ignite sequentially one-by-one when scrolled into view (or when `percent` changes),
 * then maintain a restrained GPU-composited traveling pulse so cards stay alive rather than static.
 */
export function SegmentedBar({
  percent,
  segments = 22,
  highlighted = false,
  delayMs = 0,
  stepMs = 34,
  ambientPulse = true,
  animateOnView = true,
}: SegmentedBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const filled = Math.round((clamped / 100) * segments);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [hasEntered, setHasEntered] = useState(!animateOnView);
  const [litCount, setLitCount] = useState(() => (!animateOnView ? 0 : 0));
  const [doneIntro, setDoneIntro] = useState(false);

  // Trigger sequential fill when the bar enters the viewport
  useEffect(() => {
    if (!animateOnView) {
      setHasEntered(true);
      return;
    }
    const el = rootRef.current;
    if (!el) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setHasEntered(true);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHasEntered(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [animateOnView]);

  // Step lit boxes up/down smoothly one by one whenever visible or when `percent` changes
  useEffect(() => {
    if (!hasEntered) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      setLitCount(filled);
      setDoneIntro(true);
      return;
    }

    setLitCount(0);
    setDoneIntro(false);

    if (filled <= 0) {
      setDoneIntro(true);
      return;
    }

    let current = 0;
    let intervalId: number | null = null;
    const startDelay = window.setTimeout(() => {
      current = 1;
      setLitCount(1);
      if (filled <= 1) {
        setDoneIntro(true);
        return;
      }
      intervalId = window.setInterval(() => {
        current += 1;
        setLitCount(current);
        if (current >= filled) {
          if (intervalId !== null) window.clearInterval(intervalId);
          setDoneIntro(true);
        }
      }, stepMs);
    }, delayMs);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [hasEntered, filled, delayMs, stepMs]);

  return (
    <div
      ref={rootRef}
      className="flex items-center gap-[3px] w-full"
      aria-label={`${clamped}%`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      data-testid="segmented-bar"
      data-lit-count={litCount}
      data-target-count={filled}
    >
      {Array.from({ length: segments }, (_, i) => {
        const isLit = i < litCount;
        const isTip = isLit && !doneIntro && i === litCount - 1;
        const baseOpacity = highlighted ? 1 : 0.72 + (i / Math.max(1, filled)) * 0.28;
        const showAmbient = isLit && doneIntro && ambientPulse;

        return (
          <span
            key={i}
            data-lit={isLit ? 'true' : 'false'}
            className={`h-[10px] flex-1 origin-bottom transition-[background-color,box-shadow,opacity] duration-150 ${
              isLit && !doneIntro ? 'os-seg-lit' : ''
            } ${showAmbient ? 'os-seg-live' : ''}`}
            style={{
              backgroundColor: isLit
                ? isTip || highlighted
                  ? 'var(--os-accent-bright)'
                  : 'var(--os-accent)'
                : 'var(--os-segment-off)',
              opacity: isLit ? baseOpacity : 1,
              boxShadow: isTip
                ? '0 0 10px rgba(var(--os-accent-rgb), 0.85)'
                : isLit && highlighted
                  ? '0 0 6px rgba(var(--os-accent-rgb), 0.35)'
                  : 'none',
              ['--seg-target-opacity' as string]: String(baseOpacity),
              animation:
                isLit && !doneIntro
                  ? 'os-seg-ignite 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards'
                  : showAmbient
                    ? `os-seg-shimmer ${highlighted ? '1.8s' : '3.6s'} ease-in-out ${i * (highlighted ? 65 : 110)}ms infinite`
                    : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
