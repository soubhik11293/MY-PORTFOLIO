import { useEffect, useState } from 'react';

const IST_FORMATTER_FULL = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour12: false,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const IST_FORMATTER_COMPACT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour12: false,
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Pure helper formatting any Date in Asia/Kolkata 24-hour time (HH:MM:SS or HH:MM).
 * Uses Intl.DateTimeFormat so output is independent of the visitor's local timezone.
 */
export function formatIstClock(date: Date, includeSeconds = true): string {
  const formatter = includeSeconds ? IST_FORMATTER_FULL : IST_FORMATTER_COMPACT;
  const formatted = formatter.format(date);
  // Normalize midnight edge-case where some runtimes emit "24:00:00"
  return formatted.startsWith('24:') ? `00:${formatted.slice(3)}` : formatted;
}

/**
 * Isolated real-time Asia/Kolkata digital clock.
 * Keeps its own 1-second state so ticking never rerenders the rest of the page or 3D canvases.
 */
export function LiveIstClock({ className = '' }: { className?: string }) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  const fullTime = formatIstClock(now, true);
  const compactTime = formatIstClock(now, false);

  return (
    <div
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.04em] whitespace-nowrap shrink-0 tabular-nums select-none ${className}`}
      aria-label={`Current time in Asia/Kolkata: ${fullTime} IST`}
      data-testid="live-ist-clock"
      title="Local time (Asia/Kolkata)"
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: 'var(--os-accent)', opacity: 0.85 }}
        aria-hidden="true"
      />
      <span className="hidden sm:inline" style={{ color: 'var(--os-accent)' }}>
        {fullTime}
      </span>
      <span className="sm:hidden" style={{ color: 'var(--os-accent)' }}>
        {compactTime}
      </span>
      <span className="text-[10px] tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
        IST
      </span>
    </div>
  );
}
