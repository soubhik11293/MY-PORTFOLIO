import type { SkillData } from '../types/portfolio';

export interface SkillEdge {
  sourceId: number;
  targetId: number;
  reason: 'domain' | 'semantic';
  strength: number; // 0.3..1
}

export interface SkillGraph {
  skills: SkillData[];
  edges: SkillEdge[];
  domains: string[];
  adjacency: Map<number, number[]>;
}

const SEMANTIC_LINKS: ReadonlyArray<[RegExp, RegExp]> = [
  [/python/i, /pytorch|tensorflow|scikit|opencv|numpy|pandas|jupyter|fastapi|machine|deep|neural|vision/i],
  [/pytorch|tensorflow/i, /deep learning|neural|computer vision|opencv|u-net|segmentation|cuda/i],
  [/opencv/i, /computer vision|python|image|segmentation|c\+\+/i],
  [/javascript|typescript/i, /react|next\.js|node\.js|express|tailwind|vite|html|css/i],
  [/react/i, /typescript|javascript|next\.js|tailwind|three\.js|vite|framer/i],
  [/node\.js|express/i, /typescript|javascript|postgres|sql|docker|api/i],
  [/postgres|sql|database/i, /node\.js|express|python|docker|drizzle/i],
  [/docker|linux|git/i, /python|node\.js|postgres|pytorch|ci|deploy/i],
  [/c\+\+|c\b/i, /opencv|arduino|embedded|neuromorphic|systems/i],
  [/neuromorphic|spiking/i, /neural|python|research|electronics|signal/i],
  [/segmentation|u-net|medical/i, /pytorch|computer vision|opencv|deep learning|research/i],
];

export function normalizeSkillDomain(category: string): string {
  const c = category.toLowerCase();
  if (/programming|language|c\+\+|python/.test(c)) return 'Languages';
  if (/artificial|machine|deep|neural|vision|ai|segmentation/.test(c)) return 'AI & Vision';
  if (/web|frontend|backend|full|software|system/.test(c)) return 'Web & Systems';
  if (/research|science|neuromorphic|math/.test(c)) return 'Research';
  return 'Tools & Platforms';
}

function areSemanticallyLinked(a: SkillData, b: SkillData): boolean {
  const textA = `${a.name} ${a.category}`;
  const textB = `${b.name} ${b.category}`;
  for (const [patA, patB] of SEMANTIC_LINKS) {
    if ((patA.test(textA) && patB.test(textB)) || (patA.test(textB) && patB.test(textA))) {
      return true;
    }
  }
  return false;
}

/**
 * Computes real domain & semantic relationships between published skills
 * for bidirectional 3D network highlighting and inspector navigation.
 */
export function buildSkillGraph(skills: readonly SkillData[]): SkillGraph {
  const edges: SkillEdge[] = [];
  const edgeKeys = new Set<string>();
  const adjacency = new Map<number, number[]>();
  const domainSet = new Set<string>();

  for (const s of skills) {
    adjacency.set(s.id, []);
    domainSet.add(normalizeSkillDomain(s.category));
  }

  const addEdge = (a: SkillData, b: SkillData, reason: 'domain' | 'semantic', strength: number) => {
    const low = Math.min(a.id, b.id);
    const high = Math.max(a.id, b.id);
    const key = `${low}-${high}`;
    if (edgeKeys.has(key) || low === high) return;
    edgeKeys.add(key);
    edges.push({ sourceId: low, targetId: high, reason, strength });
    adjacency.get(low)?.push(high);
    adjacency.get(high)?.push(low);
  };

  // First connect genuine cross-domain semantic links
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      if (areSemanticallyLinked(skills[i], skills[j])) {
        addEdge(skills[i], skills[j], 'semantic', 0.9);
      }
    }
  }

  // Ensure items inside each domain stay connected cleanly in a chain
  const byDomain = new Map<string, SkillData[]>();
  for (const s of skills) {
    const d = normalizeSkillDomain(s.category);
    const arr = byDomain.get(d) ?? [];
    arr.push(s);
    byDomain.set(d, arr);
  }
  for (const group of byDomain.values()) {
    for (let i = 0; i < group.length - 1; i++) {
      addEdge(group[i], group[i + 1], 'domain', 0.5);
    }
  }

  return {
    skills: [...skills],
    edges,
    domains: Array.from(domainSet),
    adjacency,
  };
}

export function getRelatedSkillIds(graph: SkillGraph, skillId: number | null): Set<number> {
  if (skillId === null) return new Set();
  return new Set(graph.adjacency.get(skillId) ?? []);
}

export type ResearchVizMode = 'unet' | 'segmentation' | 'spiking';

export function inferResearchVizMode(title: string, category: string, keywords: readonly string[]): ResearchVizMode {
  const haystack = `${title} ${category} ${keywords.join(' ')}`.toLowerCase();
  if (/neuromorphic|spiking|snn|synap|bio/.test(haystack)) return 'spiking';
  if (/mri|tumor|tumour|brain|medical|slice|segment/.test(haystack)) return 'segmentation';
  return 'unet';
}
