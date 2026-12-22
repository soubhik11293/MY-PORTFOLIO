import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { ReducedMotionPolicy } from '../types/portfolio';
import { markBootSessionDone } from '../utils/bootMachine';
import { playBootTone } from '../utils/sound';

interface BootSequenceProps {
  title?: string;
  subtitle?: string;
  version: string;
  lines?: string[];
  durationMs: number;
  reducedMotionMode: ReducedMotionPolicy;
  soundEnabled: boolean;
  runId: number;
  onToggleSound?: () => void;
  onComplete: () => void;
}

interface ConsoleCheckDef {
  code: string;
  label: string;
  dialStatus: string;
  completeAt: number;
}

const CONSOLE_CHECKS: readonly ConsoleCheckDef[] = [
  { code: '01', label: 'ROM validation', dialStatus: 'VALIDATING ROM', completeAt: 0.14 },
  { code: '02', label: 'Core services', dialStatus: 'CORE SERVICES', completeAt: 0.3 },
  { code: '03', label: 'Memory map', dialStatus: 'MAPPING MEMORY', completeAt: 0.48 },
  { code: '04', label: 'I/O handshake', dialStatus: 'I/O HANDSHAKE', completeAt: 0.66 },
  { code: '05', label: 'Mount volumes', dialStatus: 'MOUNTING VOLUMES', completeAt: 0.85 },
  { code: '06', label: 'Launch runtime', dialStatus: 'LAUNCHING RUNTIME', completeAt: 1 },
];

const NUM_SEGMENTS = 48;
const ARC_START_DEG = 135;
const ARC_END_DEG = 405;
const ARC_SWEEP_DEG = ARC_END_DEG - ARC_START_DEG;
const GAUGE_W = 360;
const GAUGE_H = 350;
const GAUGE_CX = 180;
const GAUGE_CY = 184;
const SPARK_W = 420;
const SPARK_H = 76;
const SPARK_PAD_Y = 8;
const SPARK_SAMPLES = 96;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function formatElapsedClock(ms: number): string {
  const safe = Math.max(0, ms);
  const totalCentis = Math.floor(safe / 10);
  const centis = totalCentis % 100;
  const totalSec = Math.floor(totalCentis / 100);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function formatCheckTime(ms: number): string {
  return (Math.max(0, ms) / 1000).toFixed(2).padStart(5, '0');
}

function sampleIoThroughput(t: number): number {
  const baseline = 0.16 + 0.045 * Math.sin(t * 9.5) + 0.025 * Math.cos(t * 17.2);
  const spike1 = 0.56 * Math.exp(-Math.pow((t - 0.24) / 0.024, 2));
  const spike2 = 0.66 * Math.exp(-Math.pow((t - 0.48) / 0.026, 2));
  const spike3 = 0.44 * Math.exp(-Math.pow((t - 0.66) / 0.022, 2));
  const spike4 = 0.54 * Math.exp(-Math.pow((t - 0.84) / 0.032, 2));
  const micro = 0.06 * Math.sin(t * 42) + 0.045 * Math.cos(t * 67);
  return Math.max(0.06, Math.min(0.94, baseline + spike1 + spike2 + spike3 + spike4 + micro));
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

// Precompute static geometry once at module load
const INNER_ARC_PATH = describeArc(GAUGE_CX, GAUGE_CY, 108, ARC_START_DEG, ARC_END_DEG);
const OUTER_ARC_PATH = describeArc(GAUGE_CX, GAUGE_CY, 146, ARC_START_DEG, ARC_END_DEG);
const TOP_CAP_ARC = describeArc(GAUGE_CX, GAUGE_CY, 152, 248, 292);
const LEFT_CAP_ARC = describeArc(GAUGE_CX, GAUGE_CY, 152, 148, 178);
const ZERO_TICK = polarToCartesian(GAUGE_CX, GAUGE_CY, 152, ARC_START_DEG);
const HUNDRED_TICK = polarToCartesian(GAUGE_CX, GAUGE_CY, 152, ARC_END_DEG);

const OUTER_TICKS = Array.from({ length: 13 }).map((_, idx) => {
  const angle = ARC_START_DEG + (idx / 12) * ARC_SWEEP_DEG;
  const p1 = polarToCartesian(GAUGE_CX, GAUGE_CY, 140, angle);
  const p2 = polarToCartesian(GAUGE_CX, GAUGE_CY, 146, angle);
  return { x1: p1.x.toFixed(1), y1: p1.y.toFixed(1), x2: p2.x.toFixed(1), y2: p2.y.toFixed(1) };
});

interface SegmentGeom {
  pts: ReadonlyArray<{ x: number; y: number }>;
  svgPoints: string;
  baseColor: string;
}

const SEGMENTS: readonly SegmentGeom[] = Array.from({ length: NUM_SEGMENTS }).map((_, idx) => {
  const stepDeg = ARC_SWEEP_DEG / NUM_SEGMENTS;
  const a0 = ARC_START_DEG + idx * stepDeg + 0.9;
  const a1 = ARC_START_DEG + (idx + 1) * stepDeg - 0.9;
  const p0 = polarToCartesian(GAUGE_CX, GAUGE_CY, 114, a0);
  const p1 = polarToCartesian(GAUGE_CX, GAUGE_CY, 134, a0);
  const p2 = polarToCartesian(GAUGE_CX, GAUGE_CY, 134, a1);
  const p3 = polarToCartesian(GAUGE_CX, GAUGE_CY, 114, a1);
  return {
    pts: [p0, p1, p2, p3],
    svgPoints: `${p0.x.toFixed(1)},${p0.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${p3.x.toFixed(1)},${p3.y.toFixed(1)}`,
    baseColor: idx / (NUM_SEGMENTS - 1) < 0.45 ? '#17bd6f' : '#2fe59d',
  };
});

const SPARK_COORDS = Array.from({ length: SPARK_SAMPLES + 1 }).map((_, i) => {
  const frac = i / SPARK_SAMPLES;
  const x = frac * SPARK_W;
  const val = sampleIoThroughput(frac);
  const y = SPARK_H - SPARK_PAD_Y - val * (SPARK_H - SPARK_PAD_Y * 2);
  return { x, y, val };
});

// Static frame & background gauge SVG rendered once — zero per-frame React or Skia text cost
const StaticGaugeFrame = memo(function StaticGaugeFrame() {
  return (
    <svg
      viewBox={`0 0 ${GAUGE_W} ${GAUGE_H}`}
      className="h-full w-full block pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="boot-inner-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(26, 180, 120, 0.16)" />
          <stop offset="68%" stopColor="rgba(16, 110, 74, 0.08)" />
          <stop offset="100%" stopColor="rgba(5, 22, 16, 0)" />
        </radialGradient>
      </defs>

      <circle cx={GAUGE_CX} cy={GAUGE_CY} r="106" fill="url(#boot-inner-halo)" />
      <path d={INNER_ARC_PATH} fill="none" stroke="rgba(58, 220, 158, 0.22)" strokeWidth="1" />
      <path d={OUTER_ARC_PATH} fill="none" stroke="rgba(58, 220, 158, 0.22)" strokeWidth="1" />
      <path d={TOP_CAP_ARC} fill="none" stroke="rgba(78, 245, 180, 0.52)" strokeWidth="1.6" />
      <path d={LEFT_CAP_ARC} fill="none" stroke="rgba(52, 232, 158, 0.36)" strokeWidth="1.4" />

      {OUTER_TICKS.map((t, idx) => (
        <line
          key={idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke="rgba(70, 220, 160, 0.35)"
          strokeWidth="1"
        />
      ))}

      {SEGMENTS.map((seg, idx) => (
        <polygon key={idx} points={seg.svgPoints} fill="rgba(34, 86, 66, 0.28)" />
      ))}

      <text
        x={ZERO_TICK.x - 10}
        y={ZERO_TICK.y + 18}
        textAnchor="middle"
        className="font-mono"
        fontSize="10.5"
        fill="#84a396"
        letterSpacing="0.06em"
      >
        0%
      </text>
      <text
        x={HUNDRED_TICK.x + 12}
        y={HUNDRED_TICK.y + 18}
        textAnchor="middle"
        className="font-mono"
        fontSize="10.5"
        fill="#84a396"
        letterSpacing="0.06em"
      >
        100%
      </text>
    </svg>
  );
});

function drawGaugeCanvas(ctx: CanvasRenderingContext2D, progress: number) {
  ctx.clearRect(0, 0, GAUGE_W, GAUGE_H);
  const activeSegmentsFloat = progress * NUM_SEGMENTS;

  for (let idx = 0; idx < NUM_SEGMENTS; idx++) {
    const fillAmount = Math.max(0, Math.min(1, activeSegmentsFloat - idx));
    if (fillAmount <= 0) continue;
    const seg = SEGMENTS[idx];
    const isNearHead = idx >= activeSegmentsFloat - 3;

    ctx.beginPath();
    ctx.moveTo(seg.pts[0].x, seg.pts[0].y);
    ctx.lineTo(seg.pts[1].x, seg.pts[1].y);
    ctx.lineTo(seg.pts[2].x, seg.pts[2].y);
    ctx.lineTo(seg.pts[3].x, seg.pts[3].y);
    ctx.closePath();

    ctx.globalAlpha = fillAmount * (isNearHead ? 1 : 0.92);
    ctx.fillStyle = isNearHead ? '#68ffd6' : seg.baseColor;
    ctx.fill();

    if (isNearHead && fillAmount > 0.35) {
      ctx.globalAlpha = fillAmount * 0.24;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#58ffc8';
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  if (progress > 0 && progress < 1) {
    const currentAngle = ARC_START_DEG + progress * ARC_SWEEP_DEG;
    const tip = polarToCartesian(GAUGE_CX, GAUGE_CY, 134, currentAngle);
    const baseL = polarToCartesian(GAUGE_CX, GAUGE_CY, 146, currentAngle - 2.3);
    const baseR = polarToCartesian(GAUGE_CX, GAUGE_CY, 146, currentAngle + 2.3);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(baseL.x, baseL.y);
    ctx.lineTo(baseR.x, baseR.y);
    ctx.closePath();
    ctx.fillStyle = '#e0fff3';
    ctx.fill();
  }
}

function drawSparkCanvas(ctx: CanvasRenderingContext2D, progress: number) {
  ctx.clearRect(0, 0, SPARK_W, SPARK_H);

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(52, 232, 158, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const r of [0.25, 0.5, 0.75]) {
    const y = Math.round(SPARK_H * r) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(SPARK_W, y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(52, 232, 158, 0.06)';
  ctx.beginPath();
  for (const r of [0.2, 0.4, 0.6, 0.8]) {
    const x = Math.round(SPARK_W * r) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SPARK_H);
  }
  ctx.stroke();

  const maxX = Math.max(4, Math.min(SPARK_W, progress * SPARK_W));
  const headIdx = Math.min(SPARK_SAMPLES, Math.max(0, Math.round(progress * SPARK_SAMPLES)));
  const head = SPARK_COORDS[headIdx] ?? SPARK_COORDS[0];

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, maxX, SPARK_H);
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 0, 0, SPARK_H);
  grad.addColorStop(0, 'rgba(56, 234, 162, 0.28)');
  grad.addColorStop(1, 'rgba(56, 234, 162, 0)');

  ctx.beginPath();
  ctx.moveTo(SPARK_COORDS[0].x, SPARK_COORDS[0].y);
  for (let i = 1; i <= headIdx; i++) {
    ctx.lineTo(SPARK_COORDS[i].x, SPARK_COORDS[i].y);
  }
  ctx.lineTo(head.x, SPARK_H);
  ctx.lineTo(0, SPARK_H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(SPARK_COORDS[0].x, SPARK_COORDS[0].y);
  for (let i = 1; i <= headIdx; i++) {
    ctx.lineTo(SPARK_COORDS[i].x, SPARK_COORDS[i].y);
  }
  ctx.strokeStyle = '#3fe8a2';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Leading dot + soft halo
  ctx.beginPath();
  ctx.arc(head.x, head.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(74, 242, 176, 0.24)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(head.x, head.y, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#a6ffe0';
  ctx.fill();
}

/**
 * Locked 60fps Boot Sequence Console.
 * Uses a static memoized SVG bezel, DPR-scaled Canvas arc gauge & sparkline,
 * and direct DOM refs updated inside rAF so React only re-renders on stage changes (~7x total).
 */
export function BootSequence({
  version,
  durationMs,
  reducedMotionMode,
  soundEnabled,
  runId,
  onComplete,
}: BootSequenceProps) {
  const [exiting, setExiting] = useState(false);
  const [readyHold, setReadyHold] = useState(false);
  const [completedTimes, setCompletedTimes] = useState<Array<number | null>>(() =>
    CONSOLE_CHECKS.map(() => null),
  );

  // Direct DOM refs for 60fps updates with zero React reconciliation overhead
  const gaugeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const pctNumRef = useRef<HTMLSpanElement | null>(null);
  const elapsedRef = useRef<HTMLDivElement | null>(null);
  const throughputRef = useRef<HTMLSpanElement | null>(null);
  const statusLabelRef = useRef<HTMLDivElement | null>(null);
  const ariaBarRef = useRef<HTMLDivElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const recordedRef = useRef<Array<number | null>>(CONSOLE_CHECKS.map(() => null));
  const lastSoundStageRef = useRef(-1);
  const lastPctRef = useRef(-1);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const durationRef = useRef(durationMs);
  durationRef.current = durationMs;
  const reducedMotionRef = useRef(reducedMotionMode);
  reducedMotionRef.current = reducedMotionMode;

  const paintFrame = useCallback((smoothRatio: number, simElapsed: number, isReady: boolean) => {
    const clamped = Math.max(0, Math.min(1, smoothRatio));
    const pct = Math.round(clamped * 100);

    const gaugeCtx = gaugeCanvasRef.current?.getContext('2d');
    if (gaugeCtx) drawGaugeCanvas(gaugeCtx, clamped);

    const sparkCtx = sparkCanvasRef.current?.getContext('2d');
    if (sparkCtx) drawSparkCanvas(sparkCtx, clamped);

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.12, clamped).toFixed(4)})`;
    }
    if (elapsedRef.current) {
      elapsedRef.current.textContent = formatElapsedClock(simElapsed);
    }
    if (pct !== lastPctRef.current) {
      lastPctRef.current = pct;
      if (pctNumRef.current) pctNumRef.current.textContent = String(pct);
      if (ariaBarRef.current) ariaBarRef.current.setAttribute('aria-valuenow', String(pct));
    }
    if (throughputRef.current) {
      if (isReady) {
        throughputRef.current.textContent = '0 MB/s';
      } else {
        const idx = Math.min(SPARK_SAMPLES, Math.max(0, Math.round(clamped * SPARK_SAMPLES)));
        const mbs = Math.round(82 + (SPARK_COORDS[idx]?.val ?? 0.2) * 146);
        throughputRef.current.textContent = `${mbs} MB/s`;
      }
    }
    if (statusLabelRef.current) {
      if (isReady) {
        statusLabelRef.current.textContent = 'RUNTIME READY';
      } else {
        const doneCount = recordedRef.current.filter((t) => t !== null).length;
        const activeIdx = Math.min(CONSOLE_CHECKS.length - 1, doneCount);
        statusLabelRef.current.textContent = CONSOLE_CHECKS[activeIdx].dialStatus;
      }
    }
  }, []);

  const cancelAllTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (failsafeRef.current !== null) {
      window.clearTimeout(failsafeRef.current);
      failsafeRef.current = null;
    }
  }, []);

  const finishSequence = useCallback(
    (safeDuration: number) => {
      if (doneRef.current) return;
      doneRef.current = true;
      cancelAllTimers();

      const finalTimes = recordedRef.current.map((t, idx) => {
        const expected = Math.round(safeDuration * CONSOLE_CHECKS[idx].completeAt);
        if (t !== null && t > 0 && t <= expected + 250) return t;
        return expected;
      });
      recordedRef.current = finalTimes;
      paintFrame(1, safeDuration, true);
      setCompletedTimes(finalTimes);
      setReadyHold(true);

      markBootSessionDone(typeof window !== 'undefined' ? window.sessionStorage : null);

      timerRef.current = window.setTimeout(() => {
        setExiting(true);
        timerRef.current = window.setTimeout(() => {
          onCompleteRef.current();
        }, 420);
      }, 360);
    },
    [cancelAllTimers, paintFrame],
  );

  // Initialize crisp DPR-scaled canvases once
  useEffect(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const setupCanvas = (canvas: HTMLCanvasElement | null, w: number, h: number) => {
      if (!canvas) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    setupCanvas(gaugeCanvasRef.current, GAUGE_W, GAUGE_H);
    setupCanvas(sparkCanvasRef.current, SPARK_W, SPARK_H);
    paintFrame(0, 0, false);
  }, [paintFrame]);

  useEffect(() => {
    doneRef.current = false;
    recordedRef.current = CONSOLE_CHECKS.map(() => null);
    lastSoundStageRef.current = -1;
    lastPctRef.current = -1;
    setExiting(false);
    setReadyHold(false);
    setCompletedTimes(CONSOLE_CHECKS.map(() => null));
    paintFrame(0, 0, false);

    const safeDuration = Math.max(3200, Math.min(5400, Number(durationRef.current) || 4400));

    failsafeRef.current = window.setTimeout(() => {
      finishSequence(safeDuration);
    }, safeDuration + 2500);

    const browserPrefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const shouldReduce =
      reducedMotionRef.current === 'always' ||
      (reducedMotionRef.current === 'auto' && browserPrefersReduced);

    if (shouldReduce) {
      const totalSteps = CONSOLE_CHECKS.length;
      const stepMs = 360;
      let currentStep = 0;
      const advanceStep = () => {
        if (doneRef.current) return;
        currentStep += 1;
        const frac = Math.min(1, currentStep / totalSteps);
        for (let i = 0; i < currentStep && i < CONSOLE_CHECKS.length; i++) {
          if (recordedRef.current[i] === null) {
            recordedRef.current[i] = Math.round(safeDuration * CONSOLE_CHECKS[i].completeAt);
          }
        }
        setCompletedTimes([...recordedRef.current]);
        paintFrame(frac, Math.round(frac * safeDuration), frac >= 1);
        if (currentStep >= totalSteps) {
          finishSequence(safeDuration);
        } else {
          timerRef.current = window.setTimeout(advanceStep, stepMs);
        }
      };
      timerRef.current = window.setTimeout(advanceStep, stepMs);
      return cancelAllTimers;
    }

    // Wall-clock driven rAF loop: silky-smooth 60fps on fast displays AND stays perfectly on schedule everywhere
    const startNow = performance.now();

    const step = (now: number) => {
      if (doneRef.current) return;
      const simElapsed = Math.max(0, Math.min(safeDuration, now - startNow));
      const linearRatio = simElapsed / safeDuration;
      const smoothRatio = 0.72 * linearRatio + 0.28 * easeInOutSine(linearRatio);

      let updated = false;
      let completedThisFrame = 0;
      CONSOLE_CHECKS.forEach((chk, idx) => {
        if (recordedRef.current[idx] === null && smoothRatio >= chk.completeAt) {
          completedThisFrame += 1;
          const expected = Math.round(safeDuration * chk.completeAt);
          const prev = idx > 0 ? (recordedRef.current[idx - 1] ?? 0) : 0;
          const rawTs = completedThisFrame > 1 ? expected : Math.min(Math.round(simElapsed), expected + 120);
          recordedRef.current[idx] = Math.min(safeDuration, Math.max(prev + 40, rawTs));
          updated = true;
          if (idx > lastSoundStageRef.current) {
            lastSoundStageRef.current = idx;
            playBootTone(soundRef.current);
          }
        }
      });

      paintFrame(smoothRatio, simElapsed, false);
      if (updated) {
        setCompletedTimes([...recordedRef.current]);
      }

      if (simElapsed >= safeDuration) {
        rafRef.current = null;
        finishSequence(safeDuration);
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return cancelAllTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, cancelAllTimers, finishSequence, paintFrame]);

  const completedCount = readyHold
    ? CONSOLE_CHECKS.length
    : completedTimes.filter((t) => t !== null).length;

  const activeIndex = readyHold
    ? CONSOLE_CHECKS.length - 1
    : Math.min(CONSOLE_CHECKS.length - 1, completedCount);
  const stageNumber = String(activeIndex + 1).padStart(2, '0');
  const stageTotal = String(CONSOLE_CHECKS.length).padStart(2, '0');

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col overflow-y-auto overflow-x-hidden transition-opacity duration-500 ease-out select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundColor: '#030a08',
        backgroundImage: `
          radial-gradient(circle at 28% 52%, rgba(20, 150, 102, 0.14) 0%, rgba(4, 15, 11, 0.88) 44%, rgba(3, 9, 7, 1) 82%),
          linear-gradient(to right, rgba(48, 224, 158, 0.048) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(48, 224, 158, 0.048) 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 34px 34px, 34px 34px',
        color: '#edf8f3',
        willChange: 'opacity',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="SOUBHIK OS boot sequence"
      data-testid="boot-screen"
    >
      <div className="relative mx-auto lg:my-auto flex w-full max-w-[1380px] min-h-[100dvh] lg:min-h-0 lg:h-[min(100dvh,840px)] flex-col justify-between gap-6 lg:gap-0 px-5 sm:px-9 lg:px-12 py-5 sm:py-7 lg:py-8 shrink-0">
        {/* Crisp outer chamfered frame stroke matching reference */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1380 820"
          preserveAspectRatio="none"
          className="pointer-events-none hidden sm:block absolute inset-2 sm:inset-3 h-[calc(100%-16px)] sm:h-[calc(100%-24px)] w-[calc(100%-16px)] sm:w-[calc(100%-24px)]"
        >
          <polygon
            points="22,1 1358,1 1379,22 1379,798 1358,819 22,819 1,798 1,22"
            fill="none"
            stroke="rgba(52, 232, 158, 0.18)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="1,48 1,22 22,1 48,1"
            fill="none"
            stroke="rgba(68, 240, 172, 0.48)"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="1332,1 1358,1 1379,22 1379,48"
            fill="none"
            stroke="rgba(68, 240, 172, 0.48)"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="1,772 1,798 22,819 48,819"
            fill="none"
            stroke="rgba(68, 240, 172, 0.36)"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="1332,819 1358,819 1379,798 1379,772"
            fill="none"
            stroke="rgba(68, 240, 172, 0.36)"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* HEADER */}
        <header className="relative z-10 flex flex-col gap-4 pb-5 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center border"
                  style={{
                    borderColor: 'rgba(52, 232, 158, 0.72)',
                    backgroundColor: 'rgba(52, 232, 158, 0.1)',
                    clipPath: 'polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px)',
                  }}
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 5"
                      stroke="#4af2b0"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span
                  className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em]"
                  style={{ color: '#8ba89c' }}
                >
                  SYSTEM CONSOLE / STARTUP
                </span>
              </div>
              <h1
                className="text-[28px] sm:text-[38px] lg:text-[42px] font-bold leading-none tracking-[-0.025em]"
                style={{ color: '#f3fbf7' }}
              >
                Boot sequence
              </h1>
            </div>

            <div className="flex items-end gap-5 sm:gap-7 font-mono">
              <div className="text-right space-y-1">
                <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em]" style={{ color: '#6b857a' }}>
                  System state
                </div>
                <div
                  className="text-xs sm:text-sm lg:text-[15px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: readyHold ? '#7bffcd' : '#35e89f' }}
                  data-testid="boot-system-state"
                >
                  {readyHold ? 'READY' : 'INITIALIZING'}
                </div>
              </div>
              <div
                aria-hidden="true"
                className="h-8 w-px"
                style={{ backgroundColor: 'rgba(52, 232, 158, 0.22)' }}
              />
              <div className="text-right space-y-1">
                <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em]" style={{ color: '#6b857a' }}>
                  Elapsed time
                </div>
                <div
                  ref={elapsedRef}
                  className="text-sm sm:text-base lg:text-lg font-semibold tabular-nums tracking-[0.06em]"
                  style={{ color: '#edf8f3' }}
                  data-testid="boot-elapsed-time"
                >
                  00:00.00
                </div>
              </div>
            </div>
          </div>

          <div className="relative h-px w-full" style={{ backgroundColor: 'rgba(52, 232, 158, 0.16)' }}>
            <div
              ref={progressBarRef}
              className="absolute left-0 -top-[1px] h-[3px] w-[180px] max-w-full origin-left"
              style={{
                backgroundColor: '#3be8a2',
                boxShadow: '0 0 10px rgba(59, 232, 162, 0.6)',
                transform: 'scaleX(0.12)',
                willChange: 'transform',
              }}
            />
            <div
              className="absolute right-0 -top-[1px] h-[2px] w-7"
              style={{ backgroundColor: 'rgba(59, 232, 162, 0.75)' }}
            />
          </div>
        </header>

        {/* MAIN TWO-COLUMN CONSOLE */}
        <main className="relative z-10 grid lg:flex-1 lg:min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_44px_minmax(0,1.06fr)] gap-7 lg:gap-0 items-center py-1 sm:py-3 shrink-0">
          {/* LEFT PANEL: Radial Segmented Arc Gauge (Static SVG + 60fps Canvas + HTML Readout) */}
          <section className="relative flex flex-col items-center justify-between gap-4 sm:gap-5 px-2 sm:px-6 lg:px-8 lg:h-full">
            <div className="flex w-full items-center justify-between font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em]">
              <span style={{ color: '#8ba89c' }}>Boot progress</span>
              <span style={{ color: '#7b998d' }}>SYS-A</span>
            </div>

            <div className="relative flex w-full max-w-[390px] items-center justify-center">
              <div
                ref={ariaBarRef}
                role="progressbar"
                aria-valuenow={0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Boot sequence progress"
                className="relative w-full max-w-[270px] sm:max-w-[330px] lg:max-w-[390px] aspect-[360/350]"
              >
                <StaticGaugeFrame />
                <canvas
                  ref={gaugeCanvasRef}
                  className="pointer-events-none absolute inset-0 h-full w-full block"
                />

                {/* Crisp HTML center readout — avoids expensive SVG font shaping */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-[4%]">
                  <span
                    className="mb-2 h-2 w-2 rotate-45 block"
                    style={{ backgroundColor: '#52f5be' }}
                    aria-hidden="true"
                  />
                  <div
                    className="flex items-baseline leading-none font-bold tabular-nums tracking-[-0.03em]"
                    style={{ color: '#f3fcf8', fontFamily: 'var(--font-sans, system-ui, sans-serif)' }}
                    data-testid="boot-progress-pct"
                  >
                    <span ref={pctNumRef} className="text-[52px] sm:text-[66px] lg:text-[74px]">
                      0
                    </span>
                    <span
                      className="ml-0.5 text-[24px] sm:text-[30px] lg:text-[34px] font-semibold"
                      style={{ color: '#52f5be' }}
                    >
                      %
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="my-2.5 h-px w-[96px] sm:w-[108px]"
                    style={{ backgroundColor: 'rgba(78, 224, 168, 0.25)' }}
                  />
                  <div
                    ref={statusLabelRef}
                    className="font-mono text-[9px] sm:text-[10.5px] uppercase tracking-[0.16em]"
                    style={{ color: '#cce6da' }}
                  >
                    {CONSOLE_CHECKS[0].dialStatus}
                  </div>
                </div>
              </div>

              <span
                aria-hidden="true"
                className="pointer-events-none hidden sm:block absolute bottom-1 left-1 h-4 w-4 border-l border-b"
                style={{ borderColor: 'rgba(52, 232, 158, 0.24)' }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none hidden sm:block absolute bottom-1 right-1 h-4 w-4 border-r border-b"
                style={{ borderColor: 'rgba(52, 232, 158, 0.24)' }}
              />
            </div>

            <div
              className="inline-flex items-center px-5 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em]"
              style={{
                border: '1px solid rgba(52, 232, 158, 0.34)',
                backgroundColor: 'rgba(12, 42, 31, 0.56)',
                color: '#d4eee3',
                clipPath: 'polygon(10px 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0 50%)',
              }}
              data-testid="boot-stage-badge"
            >
              STAGE {stageNumber} / {stageTotal}
            </div>
          </section>

          {/* CENTER VERTICAL CIRCUIT-TRACE DIVIDER */}
          <div aria-hidden="true" className="hidden lg:flex h-full items-center justify-center">
            <svg viewBox="0 0 44 460" className="h-full max-h-[460px] w-11" fill="none">
              <path
                d="M 22 10 L 22 185 L 14 195 L 14 275 L 22 285 L 22 450"
                stroke="rgba(52, 232, 158, 0.26)"
                strokeWidth="1"
              />
              <path d="M 14 230 L 34 230" stroke="rgba(52, 232, 158, 0.32)" strokeWidth="1" />
              <circle cx="34" cy="230" r="3" fill="#42f2ae" />
              <circle cx="34" cy="230" r="6" fill="rgba(66, 242, 174, 0.2)" />
            </svg>
          </div>

          {/* RIGHT PANEL: Startup checks + Storage I/O waveform */}
          <section className="flex flex-col justify-between gap-5 sm:gap-6 px-1 sm:px-3 lg:px-6 lg:h-full">
            <div className="space-y-3 sm:space-y-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg sm:text-[22px] font-semibold tracking-[-0.015em]" style={{ color: '#f1faf6' }}>
                  Startup checks
                </h2>
                <span
                  className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] tabular-nums"
                  style={{ color: '#8ba89c' }}
                  data-testid="boot-checks-counter"
                >
                  {completedCount} OF {CONSOLE_CHECKS.length} COMPLETE
                </span>
              </div>

              <ul className="space-y-2.5" role="list">
                {CONSOLE_CHECKS.map((chk, idx) => {
                  const doneAt = completedTimes[idx];
                  const isDone = readyHold || doneAt !== null;
                  const isActive = !isDone && idx === activeIndex;

                  return (
                    <li
                      key={chk.code}
                      className="flex items-center justify-between gap-3 border px-3.5 sm:px-4 py-2.5 sm:py-3 transition-colors duration-200"
                      style={{
                        borderColor: isActive
                          ? 'rgba(58, 232, 162, 0.72)'
                          : isDone
                            ? 'rgba(52, 232, 158, 0.22)'
                            : 'rgba(52, 120, 92, 0.22)',
                        backgroundColor: isActive
                          ? 'rgba(20, 88, 61, 0.34)'
                          : isDone
                            ? 'rgba(8, 26, 20, 0.54)'
                            : 'rgba(6, 17, 13, 0.44)',
                        boxShadow: isActive ? 'inset 0 0 22px rgba(52, 232, 158, 0.08)' : 'none',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isDone ? (
                          <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
                            style={{ borderColor: '#3be8a2', color: '#4af2b0' }}
                          >
                            <svg className="h-2.5 w-2.5" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                              <path
                                d="M2.5 6.2L5 8.7L9.5 3.6"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </span>
                        ) : isActive ? (
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                            <span
                              className="h-3 w-3 rotate-45 block"
                              style={{
                                backgroundColor: '#4af2b0',
                                boxShadow: '0 0 12px rgba(74, 242, 176, 0.75)',
                              }}
                            />
                          </span>
                        ) : (
                          <span
                            className="inline-block h-5 w-5 shrink-0 rounded-full border border-dashed"
                            style={{ borderColor: 'rgba(130, 165, 150, 0.4)' }}
                          />
                        )}

                        <span
                          className="font-mono text-[10px] sm:text-[11px] tabular-nums shrink-0"
                          style={{ color: isActive ? '#9adbc0' : '#658074' }}
                        >
                          {chk.code}
                        </span>
                        <span
                          className="text-xs sm:text-[15px] font-medium truncate"
                          style={{ color: isDone || isActive ? '#eef8f3' : '#738b80' }}
                        >
                          {chk.label}
                        </span>
                      </div>

                      <div className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] tabular-nums shrink-0">
                        {isDone ? (
                          <span style={{ color: '#8aa79b' }}>
                            DONE{' '}
                            <span className="ml-1.5" style={{ color: '#bcd6cb' }}>
                              {formatCheckTime(doneAt ?? 0)}
                            </span>
                          </span>
                        ) : isActive ? (
                          <span style={{ color: '#42f2ae' }}>IN PROGRESS</span>
                        ) : (
                          <span style={{ color: '#647d72' }}>QUEUED</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* STORAGE I/O SPARKLINE (DPR-scaled Canvas = silky 60fps) */}
            <div
              className="border p-3.5 sm:p-4 space-y-2"
              style={{
                borderColor: 'rgba(52, 232, 158, 0.22)',
                backgroundColor: 'rgba(6, 18, 14, 0.56)',
              }}
            >
              <div className="flex items-center justify-between font-mono text-[10px] sm:text-[11px]">
                <span className="uppercase tracking-[0.2em]" style={{ color: '#83a195' }}>
                  Storage I/O
                </span>
                <span ref={throughputRef} className="tabular-nums font-medium" style={{ color: '#e6f5ee' }}>
                  116 MB/s
                </span>
              </div>

              <canvas
                ref={sparkCanvasRef}
                className="w-full h-[64px] sm:h-[74px] block"
                aria-hidden="true"
              />
            </div>
          </section>
        </main>

        {/* FOOTER METADATA STRIP */}
        <footer
          className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em]"
          style={{ borderTop: '1px solid rgba(52, 232, 158, 0.14)' }}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
            <span>
              <span style={{ color: '#617c71' }}>Mode</span>{' '}
              <span style={{ color: '#dcefe7' }}>Cold start</span>
            </span>
            <span>
              <span style={{ color: '#617c71' }}>Source</span>{' '}
              <span style={{ color: '#dcefe7' }}>NVME-0</span>
            </span>
            <span>
              <span style={{ color: '#617c71' }}>Image</span>{' '}
              <span style={{ color: '#dcefe7' }}>SYS-A</span>
            </span>
          </div>
          <div>
            <span style={{ color: '#617c71' }}>Firmware</span>{' '}
            <span className="tabular-nums" style={{ color: '#dcefe7' }}>
              {version}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
