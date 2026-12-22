import assert from 'node:assert/strict';
import test from 'node:test';
import { formatIstClock } from './LiveIstClock.tsx';

test('formatIstClock converts UTC timestamps accurately to Asia/Kolkata (+05:30)', () => {
  // 2026-12-21T00:00:00Z -> 05:30:00 IST
  const d1 = new Date('2026-12-21T00:00:00.000Z');
  assert.equal(formatIstClock(d1, true), '05:30:00');
  assert.equal(formatIstClock(d1, false), '05:30');

  // 2026-12-21T18:30:15Z -> 00:00:15 IST (next day midnight)
  const d2 = new Date('2026-12-21T18:30:15.000Z');
  assert.equal(formatIstClock(d2, true), '00:00:15');
  assert.equal(formatIstClock(d2, false), '00:00');

  // 2026-12-21T09:05:09Z -> 14:35:09 IST (24-hour format)
  const d3 = new Date('2026-12-21T09:05:09.000Z');
  assert.equal(formatIstClock(d3, true), '14:35:09');
});
