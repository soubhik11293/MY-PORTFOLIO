import assert from 'node:assert/strict';
import test from 'node:test';
import { computeGithubOverview } from './githubService.ts';
import type { GithubRepoSummary } from '../types/portfolio.ts';

test('computeGithubOverview accurately totals real repo records without fabricating stats', () => {
  const repos: GithubRepoSummary[] = [
    {
      id: 1,
      name: 'mri-seg',
      fullName: 'soubhik/mri-seg',
      owner: 'soubhik',
      description: 'Medical segmentation',
      isPrivate: false,
      primaryLanguage: 'Python',
      stars: 12,
      forks: 3,
      openIssues: 1,
      defaultBranch: 'main',
      url: 'https://github.com/soubhik/mri-seg',
      updatedAt: '2026-12-01T10:00:00Z',
      pushedAt: '2026-12-01T10:00:00Z',
      archived: false,
      topics: ['ai'],
    },
    {
      id: 2,
      name: 'os-ui',
      fullName: 'soubhik/os-ui',
      owner: 'soubhik',
      description: 'Portfolio OS',
      isPrivate: false,
      primaryLanguage: 'TypeScript',
      stars: 8,
      forks: 2,
      openIssues: 0,
      defaultBranch: 'main',
      url: 'https://github.com/soubhik/os-ui',
      updatedAt: '2026-12-10T10:00:00Z',
      pushedAt: '2026-12-10T10:00:00Z',
      archived: false,
      topics: [],
    },
    {
      id: 3,
      name: 'private-lab',
      fullName: 'soubhik/private-lab',
      owner: 'soubhik',
      description: '',
      isPrivate: true,
      primaryLanguage: 'Python',
      stars: 0,
      forks: 0,
      openIssues: 4,
      defaultBranch: 'main',
      url: 'https://github.com/soubhik/private-lab',
      updatedAt: '2026-12-05T10:00:00Z',
      pushedAt: '2026-12-05T10:00:00Z',
      archived: false,
      topics: [],
    },
  ];

  const stats = computeGithubOverview(repos);
  assert.equal(stats.totalRepos, 3);
  assert.equal(stats.publicRepos, 2);
  assert.equal(stats.privateRepos, 1);
  assert.equal(stats.totalStars, 20);
  assert.equal(stats.totalForks, 5);
  assert.equal(stats.totalOpenIssues, 5);
  assert.equal(stats.languages[0].language, 'Python');
  assert.equal(stats.languages[0].count, 2);
  assert.equal(stats.languages[0].percentage, 67);
  assert.equal(stats.recentlyUpdated[0].name, 'os-ui');
});

test('computeGithubOverview handles empty repo arrays cleanly', () => {
  const stats = computeGithubOverview([]);
  assert.equal(stats.totalRepos, 0);
  assert.equal(stats.totalStars, 0);
  assert.deepEqual(stats.languages, []);
  assert.deepEqual(stats.recentlyUpdated, []);
});
