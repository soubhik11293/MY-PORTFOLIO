import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSkillGraph,
  getRelatedSkillIds,
  inferResearchVizMode,
  normalizeSkillDomain,
} from './skillRelations';
import type { SkillData } from '../types/portfolio';

const sampleSkills: SkillData[] = [
  { id: 1, name: 'Python', category: 'Programming Languages', level: 92, levelLabel: 'Advanced', description: '', sortOrder: 1, isPublished: true },
  { id: 2, name: 'PyTorch', category: 'Deep Learning', level: 84, levelLabel: 'Proficient', description: '', sortOrder: 2, isPublished: true },
  { id: 3, name: 'React', category: 'Web Development', level: 88, levelLabel: 'Advanced', description: '', sortOrder: 3, isPublished: true },
  { id: 4, name: 'TypeScript', category: 'Programming Languages', level: 86, levelLabel: 'Advanced', description: '', sortOrder: 4, isPublished: true },
  { id: 5, name: 'OpenCV', category: 'Computer Vision', level: 78, levelLabel: 'Proficient', description: '', sortOrder: 5, isPublished: true },
];

test('buildSkillGraph creates meaningful cross-domain semantic links without duplicates', () => {
  const graph = buildSkillGraph(sampleSkills);
  const pyRelated = getRelatedSkillIds(graph, 1);
  assert.ok(pyRelated.has(2), 'Python should link to PyTorch');
  assert.ok(pyRelated.has(5), 'Python should link to OpenCV');

  const reactRelated = getRelatedSkillIds(graph, 3);
  assert.ok(reactRelated.has(4), 'React should link to TypeScript');

  // Verify no duplicate undirected edge pairs
  const seen = new Set<string>();
  for (const e of graph.edges) {
    const key = `${e.sourceId}-${e.targetId}`;
    assert.ok(!seen.has(key), `Duplicate edge ${key}`);
    seen.add(key);
  }
});

test('normalizeSkillDomain maps categories cleanly', () => {
  assert.equal(normalizeSkillDomain('Programming Languages'), 'Languages');
  assert.equal(normalizeSkillDomain('Deep Learning'), 'AI & Vision');
  assert.equal(normalizeSkillDomain('Web Development'), 'Web & Systems');
  assert.equal(normalizeSkillDomain('Tools'), 'Tools & Platforms');
  assert.equal(normalizeSkillDomain('Research Methodology'), 'Research');
});

test('inferResearchVizMode picks the matching scientific visualization mode', () => {
  assert.equal(inferResearchVizMode('Spiking Neural Networks', 'Neuromorphic', []), 'spiking');
  assert.equal(inferResearchVizMode('Brain Tumour MRI Analysis', 'Medical Imaging', []), 'segmentation');
  assert.equal(inferResearchVizMode('Skip-Connection Encoder Decoder', 'Architecture', ['CNN']), 'unet');
});
