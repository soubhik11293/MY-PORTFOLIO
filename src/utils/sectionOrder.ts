export type PortfolioSectionKey =
  | 'biography'
  | 'principles'
  | 'metrics'
  | 'skills'
  | 'journey'
  | 'projects'
  | 'research'
  | 'github'
  | 'contact';

export const DEFAULT_SECTION_ORDER: PortfolioSectionKey[] = [
  'biography',
  'principles',
  'metrics',
  'skills',
  'journey',
  'projects',
  'research',
  'github',
  'contact',
];

export const SECTION_LABELS: Record<PortfolioSectionKey, string> = {
  biography: 'Biography',
  principles: 'Principles',
  metrics: 'System Metrics',
  skills: 'Tech Stack',
  journey: 'Experience Log',
  projects: 'Project Archive',
  research: 'Research Lab',
  github: 'Open Source',
  contact: 'Contact & Connect',
};

/**
 * Returns a complete, deduplicated section order array starting from any
 * persisted administrator ordering and filling in missing defaults.
 */
export function resolveSectionOrder(raw?: string[] | null): PortfolioSectionKey[] {
  const validSet = new Set<string>(DEFAULT_SECTION_ORDER);
  const result: PortfolioSectionKey[] = [];
  if (Array.isArray(raw)) {
    for (const key of raw) {
      if (validSet.has(key) && !result.includes(key as PortfolioSectionKey)) {
        result.push(key as PortfolioSectionKey);
      }
    }
  }
  for (const fallback of DEFAULT_SECTION_ORDER) {
    if (!result.includes(fallback)) {
      result.push(fallback);
    }
  }
  return result;
}

/**
 * Moves a section one slot up (-1) or down (+1) without mutating the input array.
 */
export function moveSectionOrder(
  order: PortfolioSectionKey[],
  index: number,
  direction: -1 | 1,
): PortfolioSectionKey[] {
  const target = index + direction;
  if (index < 0 || index >= order.length || target < 0 || target >= order.length) {
    return order.slice();
  }
  const next = order.slice();
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export function isSectionVisible(
  visibleSections: Record<string, boolean> | undefined,
  key: string,
): boolean {
  if (!visibleSections) return true;
  return visibleSections[key] !== false;
}
