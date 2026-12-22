import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BOOT_STAGES,
  advanceBootProgress,
  buildBootStages,
  completeBoot,
  createInitialBootState,
  markBootSessionDone,
  readBootSessionDone,
  skipBoot,
} from './bootMachine.ts';

test('buildBootStages uses 9 sequential stages by default ending at 100%', () => {
  const stages = buildBootStages(undefined);
  assert.equal(stages.length, 9);
  assert.equal(stages[0].label, DEFAULT_BOOT_STAGES[0]);
  assert.equal(stages[8].label, 'Enter SOUBHIK OS');
  assert.equal(stages[8].targetProgress, 100);
});

test('advanceBootProgress increases monotonically with zero regressions or loops', () => {
  const stages = buildBootStages(undefined);
  let state = createInitialBootState(1);
  let prevProgress = -1;
  let prevStage = -1;

  for (let ms = 0; ms <= 3600; ms += 200) {
    state = advanceBootProgress(state, stages, ms, 3200);
    assert.ok(state.progress >= prevProgress, `progress regressed at ${ms}ms`);
    assert.ok(state.stageIndex >= prevStage, `stage regressed at ${ms}ms`);
    prevProgress = state.progress;
    prevStage = state.stageIndex;
  }

  assert.equal(state.phase, 'ready');
  assert.equal(state.progress, 100);
  assert.equal(state.completedStages, 9);
});

test('skipBoot immediately reaches 100% and blocks subsequent updates', () => {
  const stages = buildBootStages(undefined);
  const initial = createInitialBootState(2);
  const skipped = skipBoot(initial, stages);
  assert.equal(skipped.phase, 'skipped');
  assert.equal(skipped.progress, 100);
  const after = advanceBootProgress(skipped, stages, 500, 3200);
  assert.equal(after.phase, 'skipped');
  assert.equal(after.progress, 100);
});

test('completeBoot is idempotent and cannot regress to booting', () => {
  const stages = buildBootStages(undefined);
  const ready = advanceBootProgress(createInitialBootState(3), stages, 3200, 3200);
  const done = completeBoot(ready, stages);
  assert.equal(done.phase, 'complete');
  const repeated = advanceBootProgress(done, stages, 100, 3200);
  assert.equal(repeated.phase, 'complete');
});

test('boot completion storage distinguishes first visit from returning visit', () => {
  const store = new Map<string, string>();
  const fakeStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  assert.equal(readBootSessionDone(fakeStorage), false);
  markBootSessionDone(fakeStorage);
  assert.equal(readBootSessionDone(fakeStorage), true);
});
