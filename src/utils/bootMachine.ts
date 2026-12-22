export type BootPhase = 'idle' | 'booting' | 'ready' | 'complete' | 'skipped';

export interface BootStage {
  index: number;
  code: string;
  label: string;
  targetProgress: number;
}

export interface BootState {
  phase: BootPhase;
  stageIndex: number;
  completedStages: number;
  progress: number;
  typedChars: number;
  runId: number;
}

export const DEFAULT_BOOT_STAGES: readonly string[] = [
  'Initialize kernel',
  'Verify interface components',
  'Load profile information',
  'Connect project archive',
  'Initialize 3D rendering engine',
  'Load research modules',
  'Initialize navigation environment',
  'Synchronize public content',
  'Enter SOUBHIK OS',
];

export const BOOT_SESSION_KEY = 'soubhik_os_boot_v6_console_seen';

export function buildBootStages(rawLines: readonly string[] | undefined): BootStage[] {
  const source = rawLines && rawLines.length > 0 ? rawLines : DEFAULT_BOOT_STAGES;
  const total = source.length;
  return source.map((label, idx) => ({
    index: idx,
    code: String(idx + 1).padStart(2, '0'),
    label: label.trim() || DEFAULT_BOOT_STAGES[idx % DEFAULT_BOOT_STAGES.length],
    targetProgress: Math.round(((idx + 1) / total) * 100),
  }));
}

export function createInitialBootState(runId = 1): BootState {
  return {
    phase: 'booting',
    stageIndex: 0,
    completedStages: 0,
    progress: 0,
    typedChars: 0,
    runId,
  };
}

export function computeStageTiming(totalDurationMs: number, stageCount: number): {
  stageDurationMs: number;
  charStepMs: number;
  autoEnterDelayMs: number;
} {
  const clampedTotal = Math.max(1200, Math.min(9000, Number.isFinite(totalDurationMs) ? totalDurationMs : 3200));
  const safeCount = Math.max(1, stageCount);
  const stageDurationMs = Math.max(160, Math.round(clampedTotal / safeCount));
  const charStepMs = Math.max(10, Math.min(28, Math.round(stageDurationMs / 24)));
  const autoEnterDelayMs = 420;
  return { stageDurationMs, charStepMs, autoEnterDelayMs };
}

export function advanceBootProgress(
  state: BootState,
  stages: readonly BootStage[],
  elapsedMs: number,
  totalDurationMs: number,
): BootState {
  if (state.phase === 'complete' || state.phase === 'skipped') {
    return state;
  }
  const safeTotal = Math.max(1, stages.length);
  const clampedDuration = Math.max(1200, Math.min(9000, totalDurationMs));
  const ratio = Math.max(0, Math.min(1, elapsedMs / clampedDuration));

  if (ratio >= 1) {
    const lastStage = stages[safeTotal - 1];
    return {
      ...state,
      phase: 'ready',
      stageIndex: safeTotal - 1,
      completedStages: safeTotal,
      progress: 100,
      typedChars: lastStage ? lastStage.label.length : 0,
    };
  }

  const exactStage = ratio * safeTotal;
  const stageIndex = Math.min(safeTotal - 1, Math.floor(exactStage));
  const stageFrac = exactStage - stageIndex;
  const activeStage = stages[stageIndex];
  const typedChars = activeStage ? Math.ceil(activeStage.label.length * Math.min(1, stageFrac * 1.35)) : 0;
  const progress = Math.max(state.progress, Math.min(99, Math.round(ratio * 100)));

  return {
    ...state,
    phase: 'booting',
    stageIndex,
    completedStages: stageIndex,
    progress,
    typedChars,
  };
}

export function skipBoot(state: BootState, stages: readonly BootStage[]): BootState {
  if (state.phase === 'complete' || state.phase === 'skipped') return state;
  const lastStage = stages[stages.length - 1];
  return {
    ...state,
    phase: 'skipped',
    stageIndex: Math.max(0, stages.length - 1),
    completedStages: stages.length,
    progress: 100,
    typedChars: lastStage ? lastStage.label.length : 0,
  };
}

export function completeBoot(state: BootState, stages: readonly BootStage[]): BootState {
  if (state.phase === 'complete' || state.phase === 'skipped') return state;
  const lastStage = stages[stages.length - 1];
  return {
    ...state,
    phase: 'complete',
    stageIndex: Math.max(0, stages.length - 1),
    completedStages: stages.length,
    progress: 100,
    typedChars: lastStage ? lastStage.label.length : 0,
  };
}

export function readBootSessionDone(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(BOOT_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markBootSessionDone(storage: Pick<Storage, 'setItem'> | null | undefined): void {
  if (!storage) return;
  try {
    storage.setItem(BOOT_SESSION_KEY, '1');
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
  }
}

export function clearBootSessionDone(storage: Pick<Storage, 'removeItem'> | null | undefined): void {
  if (!storage) return;
  try {
    storage.removeItem(BOOT_SESSION_KEY);
  } catch {
    // Ignore storage restriction errors
  }
}
