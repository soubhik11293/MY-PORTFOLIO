import test from 'node:test';
import assert from 'node:assert/strict';
import { executeTerminalCommand, getAutocompleteSuggestions } from './terminalEngine';
import type { PublicPortfolioPayload } from '../types/portfolio';

const fixture: PublicPortfolioPayload = {
  profile: {
    id: 1,
    fullName: 'Soubhik',
    handle: 'SOUBHIK',
    title: 'AI Research Engineer',
    location: 'India',
    availabilityStatus: 'Available',
    shortIntro: 'Building intelligent systems.',
    biography: 'Researching medical imaging and software systems.',
    philosophy: 'Clarity first.',
    futureAmbitions: 'Applied research.',
    principles: ['Build with clarity'],
    technicalInterests: ['Deep Learning'],
    currentLearningAreas: ['Neuromorphic Computing'],
    photoUrl: '',
    portraitMode: 'chiaroscuro_depth',
    portraitEffectsEnabled: true,
    portraitParallaxStrength: 60,
    portraitLightIntensity: 70,
    portraitDesktopMode: 'interactive',
    portraitMobileMode: 'subtle',
    contactEmail: 'test@example.com',
    githubUsername: 'soubhik',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  socialLinks: [{ id: 1, label: 'GitHub', platform: 'github', url: 'https://github.com', sortOrder: 1, isPublished: true }],
  skills: [{ id: 1, name: 'Python', category: 'Programming', level: 85, levelLabel: 'Editable', description: '', sortOrder: 1, isPublished: true }],
  projects: [{
    id: 10,
    code: 'PRJ-001',
    name: 'Medical Image Segmentation',
    category: 'Artificial Intelligence',
    summary: 'MRI segmentation workflow.',
    description: 'Detailed notes.',
    techStack: ['Python'],
    imageUrl: '',
    videoUrl: '',
    repoUrl: '',
    liveUrl: '',
    status: 'Research Prototype',
    featured: true,
    isPublished: true,
    createdDate: '2026-02',
    sortOrder: 1,
    updatedAt: '2026-01-01T00:00:00Z',
  }],
  research: [{
    id: 1,
    code: 'RES-101',
    title: 'Brain Tumor Segmentation Study',
    category: 'Brain Tumor Segmentation',
    status: 'Literature Review',
    summary: 'Notes.',
    technicalNotes: 'Notes.',
    documentUrl: '',
    publicationUrl: '',
    progress: 35,
    keywords: ['MRI'],
    isPublished: true,
    updatedAt: '2026-01-01T00:00:00Z',
  }],
  education: [{ id: 1, institution: 'Test Institute', degree: 'B.Tech', field: 'CS', period: '2023-2027', location: 'India', description: '', sortOrder: 1, isPublished: true }],
  timeline: [{ id: 1, dateLabel: '2026', title: 'Launched OS', kind: 'Milestone', summary: 'Shipped.', details: '', sortOrder: 1, isPublished: true }],
  achievements: [{ id: 1, title: 'Cert', issuer: 'Issuer', kind: 'Certification', dateLabel: '2026', credentialId: 'C1', description: '', documentUrl: '', verifyUrl: '', isPublished: true, sortOrder: 1 }],
  activityLog: [{ id: 1, activityDate: '2026-01-01', count: 2, source: 'manual', note: '' }],
  settings: {
    id: 1,
    siteTitle: 'SOUBHIK OS',
    siteSubtitle: 'Personal OS',
    systemVersion: '2.0',
    defaultTheme: 'emerald',
    bootEnabled: true,
    bootDurationMs: 3200,
    bootTitle: 'SOUBHIK OS',
    bootSubtitle: 'PERSONAL OPERATING ENVIRONMENT',
    bootLines: ['Initializing...'],
    matrixBackground: true,
    enableAnimations: true,
    animationIntensity: 'balanced',
    particleDensity: 65,
    rotationSpeed: 100,
    neuralMovement: true,
    reducedMotionMode: 'auto',
    defaultSoundEnabled: false,
    visibleSections: {},
    updatedAt: '2026-01-01T00:00:00Z',
  },
  githubLive: { connected: false, username: 'soubhik', sourceLabel: 'Manually managed', repos: [] },
  stats: { totalProjects: 1, totalResearch: 1, totalSkills: 1, totalCertifications: 1, lastUpdated: '2026-01-01T00:00:00Z' },
};

test('help command never mentions admin route', () => {
  const res = executeTerminalCommand('help', fixture);
  const combined = res.lines.map((l) => l.text).join('\n');
  assert.match(combined, /projects/);
  assert.doesNotMatch(combined, /admin/i);
});

test('projects command lists database projects with inspect actions', () => {
  const res = executeTerminalCommand('projects', fixture);
  assert.ok(res.lines.some((l) => l.text.includes('Medical Image Segmentation') && l.action?.projectId === 10));
});

test('open command resolves modules and rejects unknown names', () => {
  assert.equal(executeTerminalCommand('open skills', fixture).openModule, 'skills');
  assert.equal(executeTerminalCommand('open RESEARCH.LAB', fixture).openModule, 'research');
  assert.equal(executeTerminalCommand('open admin', fixture).openModule, undefined);
});

test('theme command switches supported palettes only', () => {
  assert.equal(executeTerminalCommand('theme amber', fixture).switchTheme, 'amber');
  assert.equal(executeTerminalCommand('theme rainbow', fixture).switchTheme, undefined);
});

test('clear command sets clear flag', () => {
  assert.equal(executeTerminalCommand('clear', fixture).clear, true);
});

test('unknown command returns safe helpful error', () => {
  const res = executeTerminalCommand('rm -rf /', fixture);
  assert.equal(res.lines[0]?.kind, 'error');
  assert.match(res.lines[0]?.text ?? '', /not recognized/i);
});

test('autocomplete supports base commands and open targets', () => {
  assert.ok(getAutocompleteSuggestions('pro').includes('profile'));
  assert.ok(getAutocompleteSuggestions('pro').includes('projects'));
  assert.ok(getAutocompleteSuggestions('open res').includes('open research'));
});

test('system command opens system module and reboot command is disabled', () => {
  const sysRes = executeTerminalCommand('system', fixture);
  assert.equal(sysRes.openModule, 'system');
  const rebootRes = executeTerminalCommand('reboot', fixture);
  assert.equal(rebootRes.lines[0]?.kind, 'error');
  assert.equal(executeTerminalCommand('open system', fixture).openModule, 'system');
});

