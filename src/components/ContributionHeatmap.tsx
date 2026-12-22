import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActivityEntry } from '../types/portfolio';
import { buildHeatmapGrid, type HeatmapCell } from '../utils/heatmapLayout';
import { AnimatedNumber } from './AnimatedNumber';

interface ContributionHeatmapProps {
  entries: ActivityEntry[];
  sourceLabel: string;
  isLiveGithub?: boolean;
}

const CELL_PX = 8;
const GAP_PX = 3;
const RADIUS_PX = 2;
const COL_STEP_PX = CELL_PX + GAP_PX; // 11px per week column

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: '#101815',
  1: 'rgba(var(--os-accent-rgb), 0.24)',
  2: 'rgba(var(--os-accent-rgb), 0.46)',
  3: 'rgba(var(--os-accent-rgb), 0.72)',
  4: 'var(--os-accent)',
};

const WEEKDAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

export function ContributionHeatmap({
  entries,
  sourceLabel,
  isLiveGithub = false,
}: ContributionHeatmapProps) {
  const [hovered, setHovered] = useState<{ cell: HeatmapCell; x: number; y: number } | null>(null);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const grid = useMemo(() => buildHeatmapGrid(entries, 14), [entries]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (list) => {
        if (list.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [grid.weeks.length]);

  if (grid.weeks.length === 0) {
    return (
      <div className="py-4 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }} data-testid="heatmap-empty">
        No activity records logged yet.
      </div>
    );
  }

  return (
    <div ref={rootRef} className="space-y-3" data-testid="contribution-heatmap">
      <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span style={{ color: 'var(--os-text)' }} className="tabular-nums font-medium">
            {grid.totalCount} logged {grid.totalCount === 1 ? 'unit' : 'units'}
          </span>
          <span aria-hidden="true" style={{ color: 'var(--os-text-dim)' }}>·</span>
          <span style={{ color: 'var(--os-text-muted)' }} className="tabular-nums">
            {grid.activeDays} active {grid.activeDays === 1 ? 'day' : 'days'}
          </span>
        </div>
        <span className="text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
          {sourceLabel}
          {!isLiveGithub ? ' · not live GitHub commits' : ''}
        </span>
      </div>

      {/* Balanced layout: compact 8x8px calendar on the left, honest summary stats on the right */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <div className="relative overflow-x-auto pb-1 max-w-full os-scroll">
          <div className="inline-block min-w-max pr-2">
            {/* Month labels aligned to exact week column offsets */}
            <div
              className="relative mb-1.5 font-mono text-[9px] leading-none h-3"
              style={{
                marginLeft: '26px',
                width: `${grid.weeks.length * COL_STEP_PX - GAP_PX}px`,
                color: 'var(--os-text-dim)',
              }}
            >
              {grid.monthLabels.map((m) => (
                <span
                  key={`${m.label}-${m.weekIndex}`}
                  className="absolute top-0 whitespace-nowrap"
                  style={{ left: `${m.weekIndex * COL_STEP_PX}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            <div className="flex items-start" style={{ gap: '6px' }}>
              {/* Compact weekday guide */}
              <div
                className="flex flex-col font-mono text-[9px] leading-none select-none shrink-0"
                style={{ gap: `${GAP_PX}px`, width: '20px', color: 'var(--os-text-dim)' }}
                aria-hidden="true"
              >
                {WEEKDAY_LABELS.map((lbl, idx) => (
                  <span
                    key={idx}
                    className="flex items-center justify-end pr-0.5"
                    style={{ height: `${CELL_PX}px` }}
                  >
                    {lbl}
                  </span>
                ))}
              </div>

              {/* Exact 8x8px cell grid with 3px gap and 2px corner radius */}
              <div
                className="flex"
                style={{ gap: `${GAP_PX}px` }}
                role="grid"
                aria-label="Activity contribution calendar"
                onMouseLeave={() => setHovered(null)}
              >
                {grid.weeks.map((week, wIdx) => (
                  <div
                    key={wIdx}
                    className="flex flex-col"
                    style={{ gap: `${GAP_PX}px` }}
                    role="row"
                  >
                    {week.map((cell) => {
                      const isHovered = hovered?.cell.date === cell.date;
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          role="gridcell"
                          data-testid="heatmap-cell"
                          data-date={cell.date}
                          data-count={cell.count}
                          aria-label={`${cell.date}: ${cell.count} logged ${cell.count === 1 ? 'unit' : 'units'}${cell.note ? `, ${cell.note}` : ''}`}
                          onMouseEnter={(e) => {
                            const parentRect = e.currentTarget.closest('[data-testid="contribution-heatmap"]')?.getBoundingClientRect();
                            const rect = e.currentTarget.getBoundingClientRect();
                            if (parentRect) {
                              setHovered({
                                cell,
                                x: rect.left - parentRect.left + rect.width / 2,
                                y: rect.top - parentRect.top,
                              });
                            }
                          }}
                          onFocus={(e) => {
                            const parentRect = e.currentTarget.closest('[data-testid="contribution-heatmap"]')?.getBoundingClientRect();
                            const rect = e.currentTarget.getBoundingClientRect();
                            if (parentRect) {
                              setHovered({
                                cell,
                                x: rect.left - parentRect.left + rect.width / 2,
                                y: rect.top - parentRect.top,
                              });
                            }
                          }}
                          onBlur={() => setHovered(null)}
                          className="os-heatmap-cell-anim block p-0 border-0 shrink-0 transition-transform duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--os-accent)]"
                          style={{
                            width: `${CELL_PX}px`,
                            height: `${CELL_PX}px`,
                            borderRadius: `${RADIUS_PX}px`,
                            backgroundColor: LEVEL_COLORS[cell.level],
                            boxShadow: isHovered ? '0 0 0 1px var(--os-accent-bright)' : 'inset 0 0 0 1px rgba(255,255,255,0.03)',
                            transform: isHovered ? 'scale(1.22)' : 'scale(1)',
                            cursor: 'pointer',
                            opacity: inView ? undefined : 0,
                            animation: inView
                              ? `os-heatmap-in 260ms cubic-bezier(0.16, 1, 0.3, 1) ${wIdx * 32}ms both`
                              : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Compact right-side breakdown keeping the 8x8px grid crisp and balanced */}
        <div className="flex flex-wrap md:justify-end gap-x-8 gap-y-3 border-t md:border-t-0 pt-4 md:pt-0 font-mono" style={{ borderColor: 'var(--os-border)' }}>
          <div>
            <div className="text-lg font-semibold tabular-nums" style={{ color: 'var(--os-text)' }}>
              <AnimatedNumber value={grid.totalCount} delayMs={60} />
            </div>
            <div className="text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
              Logged units
            </div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums" style={{ color: 'var(--os-text)' }}>
              <AnimatedNumber value={grid.activeDays} delayMs={140} />
            </div>
            <div className="text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
              Active days
            </div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums" style={{ color: 'var(--os-accent)' }}>
              <AnimatedNumber value={grid.maxCount} delayMs={220} />
            </div>
            <div className="text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
              Peak day
            </div>
          </div>
        </div>
      </div>

      {/* Compact intensity legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
        <span className="tabular-nums">
          {grid.startDate} — {grid.endDate}
        </span>
        <div className="flex items-center gap-1.5" aria-label="Activity intensity legend">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lv) => (
            <span
              key={lv}
              aria-hidden="true"
              style={{
                width: `${CELL_PX}px`,
                height: `${CELL_PX}px`,
                borderRadius: `${RADIUS_PX}px`,
                backgroundColor: LEVEL_COLORS[lv],
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.05)',
                display: 'inline-block',
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      {/* Hover / Focus Date Tooltip */}
      {hovered && (
        <div
          role="tooltip"
          className="border px-3 py-1.5 font-mono text-[11px] flex flex-wrap items-center gap-x-2 gap-y-0.5 max-w-full"
          style={{
            borderColor: 'var(--os-border-strong)',
            backgroundColor: 'var(--os-surface-elevated)',
            color: 'var(--os-text)',
          }}
        >
          <span className="tabular-nums font-medium" style={{ color: 'var(--os-accent)' }}>
            {hovered.cell.date}
          </span>
          <span aria-hidden="true" style={{ color: 'var(--os-text-dim)' }}>·</span>
          <span className="tabular-nums">
            {hovered.cell.hasRecord
              ? `${hovered.cell.count} logged ${hovered.cell.count === 1 ? 'unit' : 'units'}`
              : 'No entry logged'}
          </span>
          {hovered.cell.note && (
            <>
              <span aria-hidden="true" style={{ color: 'var(--os-text-dim)' }}>·</span>
              <span style={{ color: 'var(--os-text-muted)' }}>{hovered.cell.note}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
