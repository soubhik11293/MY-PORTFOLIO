import type {
  GithubOverviewStats,
  GithubProfileInfo,
  GithubRepoDetail,
  GithubRepoSummary,
} from '../types/portfolio';

const GITHUB_API_BASE = 'https://api.github.com';
const MAX_REPO_PAGES = 3; // Up to 300 repos to respect API rate limits

export interface RateLimitSnapshot {
  remaining: number | null;
  resetAt: string | null;
}

let lastRateLimit: RateLimitSnapshot = { remaining: null, resetAt: null };

export function getLastRateLimit(): RateLimitSnapshot {
  return lastRateLimit;
}

export function hasGithubServerToken(): boolean {
  return Boolean((process.env['GITHUB_TOKEN'] || '').trim());
}

export function hasGithubOAuthConfig(): boolean {
  return Boolean(
    (process.env['GITHUB_CLIENT_ID'] || '').trim() &&
      (process.env['GITHUB_CLIENT_SECRET'] || '').trim(),
  );
}

function getGithubHeaders(tokenOverride?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SOUBHIK-OS-Portfolio-Admin',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = (tokenOverride || process.env['GITHUB_TOKEN'] || '').trim();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

function captureRateLimit(res: Response): void {
  const rem = res.headers.get('x-ratelimit-remaining');
  const rst = res.headers.get('x-ratelimit-reset');
  lastRateLimit = {
    remaining: rem !== null ? Number(rem) : lastRateLimit.remaining,
    resetAt: rst !== null && Number(rst) > 0 ? new Date(Number(rst) * 1000).toISOString() : lastRateLimit.resetAt,
  };
}

function mapRepo(raw: Record<string, unknown>): GithubRepoSummary {
  const ownerObj = (raw['owner'] ?? {}) as Record<string, unknown>;
  const htmlUrl = String(raw['html_url'] ?? '');
  return {
    id: Number(raw['id'] ?? 0),
    name: String(raw['name'] ?? ''),
    fullName: String(raw['full_name'] ?? ''),
    owner: String(ownerObj['login'] ?? ''),
    description: String(raw['description'] ?? ''),
    isPrivate: Boolean(raw['private']),
    primaryLanguage: String(raw['language'] ?? ''),
    stars: Number(raw['stargazers_count'] ?? 0),
    forks: Number(raw['forks_count'] ?? 0),
    openIssues: Number(raw['open_issues_count'] ?? 0),
    defaultBranch: String(raw['default_branch'] ?? 'main'),
    url: htmlUrl.startsWith('https://github.com/') ? htmlUrl : '',
    updatedAt: String(raw['updated_at'] ?? ''),
    pushedAt: String(raw['pushed_at'] ?? ''),
    archived: Boolean(raw['archived']),
    topics: Array.isArray(raw['topics']) ? raw['topics'].map((t) => String(t)).slice(0, 12) : [],
  };
}

/**
 * Pure aggregator computing real GitHub overview stats from live API repository records.
 * Never invents counts or percentages.
 */
export function computeGithubOverview(repos: readonly GithubRepoSummary[]): GithubOverviewStats {
  const langCounts = new Map<string, number>();
  let publicRepos = 0;
  let privateRepos = 0;
  let totalStars = 0;
  let totalForks = 0;
  let totalOpenIssues = 0;

  for (const r of repos) {
    if (r.isPrivate) privateRepos += 1;
    else publicRepos += 1;
    totalStars += r.stars;
    totalForks += r.forks;
    totalOpenIssues += r.openIssues;
    if (r.primaryLanguage) {
      langCounts.set(r.primaryLanguage, (langCounts.get(r.primaryLanguage) ?? 0) + 1);
    }
  }

  const totalWithLang = Array.from(langCounts.values()).reduce((sum, n) => sum + n, 0) || 1;
  const languages = Array.from(langCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([language, count]) => ({
      language,
      count,
      percentage: Math.round((count / totalWithLang) * 100),
    }));

  const recentlyUpdated = [...repos]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  return {
    totalRepos: repos.length,
    publicRepos,
    privateRepos,
    totalStars,
    totalForks,
    totalOpenIssues,
    languages,
    recentlyUpdated,
  };
}

async function safeGithubFetch(
  url: string,
  tokenOverride?: string,
): Promise<{ ok: boolean; status: number; data: unknown; error: string }> {
  try {
    const res = await fetch(url, {
      headers: getGithubHeaders(tokenOverride),
      signal: AbortSignal.timeout(8000),
    });
    captureRateLimit(res);
    if (!res.ok) {
      if (res.status === 401) {
        return { ok: false, status: 401, data: null, error: 'GitHub token is invalid or expired.' };
      }
      if (res.status === 403 && lastRateLimit.remaining === 0) {
        return { ok: false, status: 403, data: null, error: 'GitHub API rate limit reached. Try again later or configure a server GITHUB_TOKEN.' };
      }
      if (res.status === 404) {
        return { ok: false, status: 404, data: null, error: 'GitHub user or repository was not found.' };
      }
      return { ok: false, status: res.status, data: null, error: `GitHub API returned HTTP ${res.status}.` };
    }
    return { ok: true, status: res.status, data: await res.json(), error: '' };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: err instanceof Error ? err.message : 'Network error reaching GitHub API.',
    };
  }
}

export async function syncGithubAccount(
  username: string,
  tokenOverride?: string,
): Promise<{
  ok: boolean;
  profile: GithubProfileInfo | null;
  repos: GithubRepoSummary[];
  error: string;
}> {
  const cleanUser = username.trim();
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(cleanUser)) {
    return { ok: false, profile: null, repos: [], error: 'Invalid GitHub username format.' };
  }

  const tokenPresent = Boolean((tokenOverride || '').trim()) || hasGithubServerToken();
  const profileUrl = `${GITHUB_API_BASE}/users/${encodeURIComponent(cleanUser)}`;
  const profileRes = await safeGithubFetch(profileUrl, tokenOverride);
  if (!profileRes.ok || !profileRes.data || typeof profileRes.data !== 'object') {
    return { ok: false, profile: null, repos: [], error: profileRes.error || 'Failed to fetch GitHub profile.' };
  }

  const p = profileRes.data as Record<string, unknown>;
  const profile: GithubProfileInfo = {
    login: String(p['login'] ?? cleanUser),
    name: String(p['name'] ?? p['login'] ?? cleanUser),
    avatarUrl: String(p['avatar_url'] ?? ''),
    bio: String(p['bio'] ?? ''),
    publicRepos: Number(p['public_repos'] ?? 0),
    followers: Number(p['followers'] ?? 0),
    following: Number(p['following'] ?? 0),
    htmlUrl: String(p['html_url'] ?? ''),
  };

  // When an OAuth session token or server token matches the connected account, use /user/repos to include authorized private repos
  let useAuthEndpoint = false;
  if (tokenPresent) {
    const meRes = await safeGithubFetch(`${GITHUB_API_BASE}/user`, tokenOverride);
    if (meRes.ok && meRes.data && typeof meRes.data === 'object') {
      const meLogin = String((meRes.data as Record<string, unknown>)['login'] ?? '').toLowerCase();
      if (meLogin === profile.login.toLowerCase()) {
        useAuthEndpoint = true;
      }
    }
  }

  const allRepos: GithubRepoSummary[] = [];
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const url = useAuthEndpoint
      ? `${GITHUB_API_BASE}/user/repos?affiliation=owner,collaborator&sort=updated&per_page=100&page=${page}`
      : `${GITHUB_API_BASE}/users/${encodeURIComponent(cleanUser)}/repos?type=owner&sort=updated&per_page=100&page=${page}`;
    const res = await safeGithubFetch(url, tokenOverride);
    if (!res.ok) {
      if (page === 1) {
        return { ok: false, profile, repos: [], error: res.error };
      }
      break;
    }
    if (!Array.isArray(res.data) || res.data.length === 0) break;
    for (const item of res.data) {
      if (item && typeof item === 'object') {
        allRepos.push(mapRepo(item as Record<string, unknown>));
      }
    }
    if (res.data.length < 100) break;
  }

  return { ok: true, profile, repos: allRepos, error: '' };
}

export async function fetchGithubRepoDetail(
  owner: string,
  repo: string,
  tokenOverride?: string,
): Promise<{
  ok: boolean;
  detail: GithubRepoDetail | null;
  error: string;
}> {
  if (!/^[a-zA-Z0-9_.-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repo)) {
    return { ok: false, detail: null, error: 'Invalid owner or repository name.' };
  }
  const base = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const errors: string[] = [];

  const repoRes = await safeGithubFetch(base, tokenOverride);
  if (!repoRes.ok || !repoRes.data || typeof repoRes.data !== 'object') {
    return { ok: false, detail: null, error: repoRes.error || 'Repository not found.' };
  }
  const mappedRepo = mapRepo(repoRes.data as Record<string, unknown>);

  const [readmeRes, langRes, branchRes, commitRes, issueRes, releaseRes] = await Promise.all([
    safeGithubFetch(`${base}/readme`, tokenOverride),
    safeGithubFetch(`${base}/languages`, tokenOverride),
    safeGithubFetch(`${base}/branches?per_page=20`, tokenOverride),
    safeGithubFetch(`${base}/commits?per_page=15`, tokenOverride),
    safeGithubFetch(`${base}/issues?state=all&per_page=15`, tokenOverride),
    safeGithubFetch(`${base}/releases?per_page=10`, tokenOverride),
  ]);

  let readme: string | null = null;
  if (readmeRes.ok && readmeRes.data && typeof readmeRes.data === 'object') {
    const content = (readmeRes.data as Record<string, unknown>)['content'];
    if (typeof content === 'string') {
      try {
        readme = Buffer.from(content.replace(/\n/g, ''), 'base64').toString('utf-8').slice(0, 12000);
      } catch {
        readme = null;
      }
    }
  } else if (readmeRes.status !== 404) {
    errors.push(`README: ${readmeRes.error}`);
  }

  let languages: GithubRepoDetail['languages'] = [];
  if (langRes.ok && langRes.data && typeof langRes.data === 'object') {
    const entries = Object.entries(langRes.data as Record<string, unknown>)
      .map(([language, val]) => ({ language, bytes: Number(val ?? 0) }))
      .filter((e) => e.bytes > 0)
      .sort((a, b) => b.bytes - a.bytes);
    const totalBytes = entries.reduce((sum, e) => sum + e.bytes, 0) || 1;
    languages = entries.map((e) => ({
      ...e,
      percentage: Math.round((e.bytes / totalBytes) * 100),
    }));
  } else if (langRes.status !== 404) {
    errors.push(`Languages: ${langRes.error}`);
  }

  const branches: GithubRepoDetail['branches'] = Array.isArray(branchRes.data)
    ? branchRes.data.slice(0, 20).map((b) => {
        const obj = b as Record<string, unknown>;
        return { name: String(obj['name'] ?? ''), protected: Boolean(obj['protected']) };
      })
    : [];

  const commits: GithubRepoDetail['commits'] = Array.isArray(commitRes.data)
    ? commitRes.data.slice(0, 15).map((c) => {
        const obj = c as Record<string, unknown>;
        const commitObj = (obj['commit'] ?? {}) as Record<string, unknown>;
        const authorObj = (commitObj['author'] ?? {}) as Record<string, unknown>;
        return {
          sha: String(obj['sha'] ?? '').slice(0, 7),
          message: String(commitObj['message'] ?? '').split('\n')[0],
          author: String(authorObj['name'] ?? 'Unknown'),
          date: String(authorObj['date'] ?? ''),
          url: String(obj['html_url'] ?? ''),
        };
      })
    : [];

  const issuesAndPrs: GithubRepoDetail['issuesAndPrs'] = Array.isArray(issueRes.data)
    ? issueRes.data.slice(0, 15).map((it) => {
        const obj = it as Record<string, unknown>;
        const userObj = (obj['user'] ?? {}) as Record<string, unknown>;
        return {
          number: Number(obj['number'] ?? 0),
          title: String(obj['title'] ?? ''),
          state: String(obj['state'] ?? ''),
          isPullRequest: Boolean(obj['pull_request']),
          author: String(userObj['login'] ?? ''),
          createdAt: String(obj['created_at'] ?? ''),
          url: String(obj['html_url'] ?? ''),
        };
      })
    : [];

  const releases: GithubRepoDetail['releases'] = Array.isArray(releaseRes.data)
    ? releaseRes.data.slice(0, 10).map((rel) => {
        const obj = rel as Record<string, unknown>;
        return {
          tagName: String(obj['tag_name'] ?? ''),
          name: String(obj['name'] ?? obj['tag_name'] ?? ''),
          publishedAt: String(obj['published_at'] ?? ''),
          url: String(obj['html_url'] ?? ''),
          draft: Boolean(obj['draft']),
          prerelease: Boolean(obj['prerelease']),
        };
      })
    : [];

  return {
    ok: true,
    detail: {
      repo: mappedRepo,
      readme,
      languages,
      branches,
      commits,
      issuesAndPrs,
      releases,
      errors,
    },
    error: '',
  };
}
