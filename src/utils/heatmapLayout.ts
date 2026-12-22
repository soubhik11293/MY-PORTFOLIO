import type { ActivityEntry } from '../types/portfolio';

export interface HeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  source: string;
  note: string;
  hasRecord: boolean;
  weekday: number; // 0 = Sun .. 6 = Sat
  weekIndex: number;
}

export interface HeatmapMonthLabel {
  label: string;
  weekIndex: number;
}

export interface HeatmapGrid {
  weeks: HeatmapCell[][];
  monthLabels: HeatmapMonthLabel[];
  totalCount: number;
  activeDays: number;
  maxCount: number;
  startDate: string;
  endDate: string;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseUtcDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatUtcDate(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeActivityLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (maxCount <= 3) {
    if (count === 1) return 1;
    if (count === 2) return 3;
    return 4;
  }
  const ratio = count / maxCount;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/**
 * Builds a compact 7-row (Sun..Sat) weekly calendar grid from real ActivityEntry records.
 * Never fabricates non-zero counts: any date without a record renders strictly as level 0 (no record).
 */
export function buildHeatmapGrid(entries: readonly ActivityEntry[], minWeeks = 13): HeatmapGrid {
  const sortedValid = entries
    .map((e) => ({ entry: e, dt: parseUtcDate(e.activityDate) }))
    .filter((x): x is { entry: ActivityEntry; dt: Date } => x.dt !== null)
    .sort((a, b) => a.dt.getTime() - b.dt.getTime());

  if (sortedValid.length === 0) {
    return {
      weeks: [],
      monthLabels: [],
      totalCount: 0,
      activeDays: 0,
      maxCount: 0,
      startDate: '',
      endDate: '',
    };
  }

  const byDate = new Map<string, ActivityEntry>();
  let totalCount = 0;
  let activeDays = 0;
  let maxCount = 0;

  for (const { entry } of sortedValid) {
    const safeCount = Math.max(0, Math.round(entry.count));
    const existing = byDate.get(entry.activityDate);
    if (existing) {
      byDate.set(entry.activityDate, {
        ...existing,
        count: existing.count + safeCount,
        note: entry.note || existing.note,
      });
    } else {
      byDate.set(entry.activityDate, { ...entry, count: safeCount });
    }
  }

  for (const item of byDate.values()) {
    totalCount += item.count;
    if (item.count > 0) activeDays += 1;
    if (item.count > maxCount) maxCount = item.count;
  }

  const lastDt = sortedValid[sortedValid.length - 1].dt;
  const firstDt = sortedValid[0].dt;

  // Span at least minWeeks ending on Saturday of lastDt's week
  const endDt = new Date(lastDt.getTime());
  endDt.setUTCDate(endDt.getUTCDate() + (6 - endDt.getUTCDay()));

  const earliestSpanStart = new Date(endDt.getTime());
  earliestSpanStart.setUTCDate(earliestSpanStart.getUTCDate() - (minWeeks * 7 - 1));

  const rawStart = firstDt.getTime() < earliestSpanStart.getTime() ? new Date(firstDt.getTime()) : earliestSpanStart;
  rawStart.setUTCDate(rawStart.getUTCDate() - rawStart.getUTCDay()); // align to Sunday

  const weeks: HeatmapCell[][] = [];
  const monthLabels: HeatmapMonthLabel[] = [];
  let currentMonth = -1;
  let cursor = new Date(rawStart.getTime());
  let weekIndex = 0;

  while (cursor.getTime() <= endDt.getTime()) {
    const column: HeatmapCell[] = [];
    for (let day = 0; day < 7; day++) {
      const iso = formatUtcDate(cursor);
      const record = byDate.get(iso);
      const count = record ? record.count : 0;

      // Record month header when the first day of a month or first column begins
      const month = cursor.getUTCMonth();
      if (month !== currentMonth && (cursor.getUTCDate() <= 7 || weekIndex === 0)) {
        const lastLabel = monthLabels[monthLabels.length - 1];
        if (!lastLabel || weekIndex - lastLabel.weekIndex >= 2) {
          monthLabels.push({ label: MONTH_SHORT[month], weekIndex });
          currentMonth = month;
        }
      }

      column.push({
        date: iso,
        count,
        level: computeActivityLevel(count, maxCount),
        source: record?.source || '',
        note: record?.note || '',
        hasRecord: Boolean(record),
        weekday: day,
        weekIndex,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(column);
    weekIndex += 1;
  }

  return {
    weeks,
    monthLabels,
    totalCount,
    activeDays,
    maxCount,
    startDate: formatUtcDate(rawStart),
    endDate: formatUtcDate(endDt),
  };
}
