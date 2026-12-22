import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHeatmapGrid, computeActivityLevel } from './heatmapLayout';
import type { ActivityEntry } from '../types/portfolio';

test('buildHeatmapGrid returns empty structure when no entries exist', () => {
  const grid = buildHeatmapGrid([]);
  assert.equal(grid.weeks.length, 0);
  assert.equal(grid.totalCount, 0);
  assert.equal(grid.activeDays, 0);
});

test('buildHeatmapGrid packs records into uniform 7-row weekly columns without fabricating activity', () => {
  const entries: ActivityEntry[] = [
    { id: 1, activityDate: '2026-10-05', count: 2, source: 'manual', note: 'Research notes' },
    { id: 2, activityDate: '2026-11-12', count: 0, source: 'manual', note: '' },
    { id: 3, activityDate: '2026-12-18', count: 3, source: 'manual', note: 'Model training' },
  ];

  const grid = buildHeatmapGrid(entries, 13);
  assert.ok(grid.weeks.length >= 13);
  for (const week of grid.weeks) {
    assert.equal(week.length, 7);
  }
  assert.equal(grid.totalCount, 5);
  assert.equal(grid.activeDays, 2);
  assert.equal(grid.maxCount, 3);
  assert.ok(grid.monthLabels.length >= 2);

  // Every cell without an explicit record must have count 0 and hasRecord false
  const flat = grid.weeks.flat();
  const fabricated = flat.filter((c) => !c.hasRecord && c.count !== 0);
  assert.equal(fabricated.length, 0);

  const dec18 = flat.find((c) => c.date === '2026-12-18');
  assert.ok(dec18);
  assert.equal(dec18.count, 3);
  assert.equal(dec18.level, 4);
  assert.equal(dec18.note, 'Model training');
});

test('computeActivityLevel scales cleanly for low and high maxima', () => {
  assert.equal(computeActivityLevel(0, 10), 0);
  assert.equal(computeActivityLevel(1, 3), 1);
  assert.equal(computeActivityLevel(3, 3), 4);
  assert.equal(computeActivityLevel(2, 10), 1);
  assert.equal(computeActivityLevel(5, 10), 2);
  assert.equal(computeActivityLevel(7, 10), 3);
  assert.equal(computeActivityLevel(10, 10), 4);
});
