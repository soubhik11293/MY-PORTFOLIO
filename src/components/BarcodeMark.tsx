import { useMemo } from 'react';

interface BarcodeMarkProps {
  value: string;
  className?: string;
}

/**
 * Deterministic architectural monochrome barcode graphic derived from the profile handle,
 * echoing the identity panel motif in the uploaded reference composition.
 */
export function BarcodeMark({ value, className = 'h-7 w-28 sm:w-36' }: BarcodeMarkProps) {
  const bars = useMemo(() => {
    const clean = (value || 'SOUBHIK').toUpperCase();
    let seed = 2166136261;
    for (let i = 0; i < clean.length; i++) {
      seed ^= clean.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    const result: Array<{ x: number; w: number; opacity: number }> = [];
    let cursor = 0;
    let idx = 0;
    while (cursor < 140) {
      const n = Math.abs(Math.imul(seed ^ (idx * 2654435761), 1597334677));
      const w = (n % 3) + (idx % 7 === 0 ? 2.5 : 1);
      const gap = ((n >>> 4) % 2) + 1.2;
      if (cursor + w > 140) break;
      result.push({
        x: cursor,
        w,
        opacity: idx % 11 === 0 ? 0.52 : 0.88,
      });
      cursor += w + gap;
      idx += 1;
    }
    return result;
  }, [value]);

  return (
    <svg
      viewBox="0 0 140 28"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      {bars.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={0}
          width={b.w}
          height={28}
          fill="currentColor"
          opacity={b.opacity}
        />
      ))}
    </svg>
  );
}
