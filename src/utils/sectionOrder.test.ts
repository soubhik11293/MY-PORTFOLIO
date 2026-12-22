import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SECTION_ORDER,
  isSectionVisible,
  moveSectionOrder,
  resolveSectionOrder,
} from './sectionOrder';

test('resolveSectionOrder preserves custom order, deduplicates, and fills missing defaults', () => {
  const resolved = resolveSectionOrder(['projects', 'skills', 'projects', 'unknown']);
  assert.equal(resolved[0], 'projects');
  assert.equal(resolved[1], 'skills');
  assert.equal(resolved.length, DEFAULT_SECTION_ORDER.length);
  assert.ok(resolved.includes('contact'));
});

test('moveSectionOrder swaps adjacent elements immutably and guards bounds', () => {
  const base = resolveSectionOrder(null);
  const moved = moveSectionOrder(base, 0, 1);
  assert.equal(moved[0], 'principles');
  assert.equal(moved[1], 'biography');
  assert.equal(base[0], 'biography');
  assert.deepEqual(moveSectionOrder(base, 0, -1), base);
  assert.deepEqual(moveSectionOrder(base, base.length - 1, 1), base);
});

test('isSectionVisible defaults to true unless explicitly false', () => {
  assert.equal(isSectionVisible({}, 'skills'), true);
  assert.equal(isSectionVisible({ skills: false }, 'skills'), false);
  assert.equal(isSectionVisible({ skills: true }, 'skills'), true);
});
