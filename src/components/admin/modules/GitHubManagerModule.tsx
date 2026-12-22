import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  ExternalLink,
  GitBranch,
  GitCommit,
  GitFork,
  Github,
  Link2,
  Lock,
  RefreshCw,
  Search,
  Star,
  Tag,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import { isTrustedOAuthOrigin } from '../../../lib/oauthOrigin';
import type {
  GithubConnectionStatus,
  GithubProjectLinkData,
  GithubRepoDetail,
  GithubRepoSummary,
  ProjectData,
} from '../../../types/portfolio';
import {
  AdminSectionHeader,
  ConfirmDialog,
  EmptyState,
  StatusBadge,
  adminInputCls,
  adminInputStyle,
} from '../AdminPrimitives';

interface GitHubManagerModuleProps {
  projects: ProjectData[];
  notify: (kind: 'success' | 'error', text: string) => void;
  onChanged: () => void;
}

const SYNC_INTERVAL_OPTIONS = [
  { value: 5, label: 'Every 5 minutes' },
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
  { value: 60, label: 'Every 60 minutes' },
];

export function GitHubManagerModule({
  projects,
  notify,
  onChanged,
}: GitHubManagerModuleProps) {
  const [status, setStatus] = useState<GithubConnectionStatus | null>(null);
  const [repos, setRepos] = useState<GithubRepoSummary[]>([]);
  const [links, setLinks] = useState<GithubProjectLinkData[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [usernameInput, setUsernameInput] = useState('');
  const [autoSyncMinutes, setAutoSyncMinutes] = useState(15);

  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'private'>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'stars' | 'name'>('updated');

  const [selectedRepo, setSelectedRepo] = useState<GithubRepoSummary | null>(null);
  const [repoDetail, setRepoDetail] = useState<GithubRepoDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'readme' | 'commits' | 'branches' | 'issues' | 'releases'>('readme');

  const [linkRepoName, setLinkRepoName] = useState('');
  const [linkProjectId, setLinkProjectId] = useState<number>(projects[0]?.id ?? 0);
  const [linkIsPublic, setLinkIsPublic] = useState(true);
  const [linkShowStats, setLinkShowStats] = useState(true);
  const [linkShowDesc, setLinkShowDesc] = useState(true);
  const [linkShowLang, setLinkShowLang] = useState(true);

  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState<GithubProjectLinkData | null>(null);
  const [oauthConnecting, setOauthConnecting] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopOAuthPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, reposRes, linksRes] = await Promise.all([
        authFetch('/api/admin/github/status', { credentials: 'include' }),
        authFetch('/api/admin/github/repos', { credentials: 'include' }),
        authFetch('/api/admin/github/links', { credentials: 'include' }),
      ]);
      if (statusRes.ok) {
        const s = (await statusRes.json()) as GithubConnectionStatus;
        setStatus(s);
        setUsernameInput((prev) => prev || s.username || '');
        setAutoSyncMinutes(s.autoSyncMinutes || 15);
      }
      if (reposRes.ok) {
        const r = (await reposRes.json()) as { repos?: GithubRepoSummary[] };
        const nextRepos = Array.isArray(r.repos) ? r.repos : [];
        setRepos(nextRepos);
        setLinkRepoName((prev) => prev || nextRepos[0]?.fullName || '');
      }
      if (linksRes.ok) {
        const l = (await linksRes.json()) as GithubProjectLinkData[];
        setLinks(Array.isArray(l) ? l : []);
      }
    } catch {
      notify('error', 'Failed to load GitHub dashboard state.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopOAuthPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        notify('success', 'GitHub OAuth connected and repositories synchronized.');
        void loadData();
        onChanged();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopOAuthPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        notify('error', String(event.data?.error || 'GitHub OAuth authentication failed.'));
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      stopOAuthPolling();
    };
  }, [loadData, notify, onChanged, stopOAuthPolling]);

  const handleOAuthConnect = async () => {
    setOauthConnecting(true);
    try {
      const res = await authFetch('/api/auth/github/url', { credentials: 'include' });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setOauthConnecting(false);
        notify('error', json.error || 'GitHub OAuth is not configured on the server yet.');
        return;
      }
      const popup = window.open(json.url, 'github_oauth_popup', 'width=600,height=700');
      if (!popup) {
        setOauthConnecting(false);
        notify('error', 'Please allow popups for this site to connect GitHub via OAuth.');
        return;
      }
      popupRef.current = popup;
      stopOAuthPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopOAuthPolling();
        popupRef.current = null;
        setOauthConnecting(false);
        try {
          const check = await authFetch('/api/auth/github/status', { credentials: 'include' });
          if (check.ok) {
            const st = (await check.json()) as { connected?: boolean };
            if (st.connected) {
              notify('success', 'GitHub OAuth connected.');
              void loadData();
              onChanged();
            }
          }
        } catch {
          // Ignore transient status check errors on manual close
        }
      }, 500);
    } catch {
      setOauthConnecting(false);
      notify('error', 'Could not start GitHub OAuth flow.');
    }
  };

  const handleOAuthDisconnect = async () => {
    setBusy(true);
    try {
      const res = await authFetch('/api/auth/github/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        notify('success', 'GitHub OAuth session cleared.');
        await loadData();
        onChanged();
      } else {
        notify('error', 'Could not clear GitHub OAuth session.');
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!linkProjectId && projects[0]?.id) {
      setLinkProjectId(projects[0].id);
    }
  }, [projects, linkProjectId]);

  const handleSync = useCallback(
    async (silent = false) => {
      if (!status?.username) return;
      setBusy(true);
      try {
        const res = await authFetch('/api/admin/github/sync', { method: 'POST' });
        const json = (await res.json()) as { error?: string; repoCount?: number };
        if (!res.ok) {
          if (!silent) notify('error', json.error || 'GitHub sync failed.');
        } else {
          if (!silent) notify('success', `Synced ${json.repoCount ?? 0} repositories from GitHub.`);
          await loadData();
          onChanged();
        }
      } catch {
        if (!silent) notify('error', 'Network error during GitHub sync.');
      } finally {
        setBusy(false);
      }
    },
    [status?.username, notify, loadData, onChanged],
  );

  // Automatic periodic synchronization while dashboard is open and connected
  useEffect(() => {
    if (!status?.connected || !status.autoSyncMinutes || status.autoSyncMinutes < 1) return;
    const ms = status.autoSyncMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      void handleSync(true);
    }, ms);
    return () => window.clearInterval(timer);
  }, [status?.connected, status?.autoSyncMinutes, handleSync]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = usernameInput.trim();
    if (!clean) return;
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/github/connect', {
        method: 'POST',
        body: JSON.stringify({ username: clean, autoSyncMinutes }),
      });
      const json = (await res.json()) as { error?: string; username?: string; repoCount?: number };
      if (!res.ok) {
        notify('error', json.error || 'Failed to connect GitHub account.');
      } else {
        notify('success', `Connected @${json.username} (${json.repoCount ?? 0} repositories synced).`);
        await loadData();
        onChanged();
      }
    } catch {
      notify('error', 'Network error connecting GitHub account.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/github/disconnect', { method: 'POST' });
      if (res.ok) {
        notify('success', 'GitHub account disconnected and cache cleared.');
        setSelectedRepo(null);
        setRepoDetail(null);
        setConfirmDisconnect(false);
        await loadData();
        onChanged();
      } else {
        notify('error', 'Failed to disconnect GitHub account.');
      }
    } finally {
      setBusy(false);
    }
  };

  const openRepoDetail = async (repo: GithubRepoSummary) => {
    setSelectedRepo(repo);
    setRepoDetail(null);
    setDetailTab('readme');
    setDetailLoading(true);
    try {
      const res = await authFetch(
        `/api/admin/github/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}/details`,
      );
      if (res.ok) {
        const detail = (await res.json()) as GithubRepoDetail;
        setRepoDetail(detail);
      } else {
        const err = (await res.json()) as { error?: string };
        notify('error', err.error || 'Unable to load repository details.');
      }
    } catch {
      notify('error', 'Network error loading repository details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const repo = repos.find((r) => r.fullName === linkRepoName);
    if (!repo || !linkProjectId) {
      notify('error', 'Select both a repository and a portfolio project.');
      return;
    }
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/github/links', {
        method: 'POST',
        body: JSON.stringify({
          repoFullName: repo.fullName,
          repoName: repo.name,
          repoUrl: repo.url,
          projectId: Number(linkProjectId),
          isPublic: linkIsPublic,
          showStats: linkShowStats,
          showDescription: linkShowDesc,
          showLanguage: linkShowLang,
        }),
      });
      if (res.ok) {
        notify('success', `Linked ${repo.fullName} to portfolio project.`);
        await loadData();
        onChanged();
      } else {
        const err = (await res.json()) as { error?: string };
        notify('error', err.error || 'Failed to save repository link.');
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleLinkFlag = async (
    link: GithubProjectLinkData,
    field: 'isPublic' | 'showStats' | 'showDescription' | 'showLanguage',
  ) => {
    const res = await authFetch(`/api/admin/github/links/${link.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ [field]: !link[field] }),
    });
    if (res.ok) {
      setLinks((prev) =>
        prev.map((item) => (item.id === link.id ? { ...item, [field]: !link[field] } : item)),
      );
      onChanged();
    } else {
      notify('error', 'Could not update link visibility.');
    }
  };

  const handleDeleteLink = async () => {
    if (!confirmUnlink) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/admin/github/links/${confirmUnlink.id}`, { method: 'DELETE' });
      if (res.ok) {
        notify('success', `Unlinked ${confirmUnlink.repoFullName}.`);
        setConfirmUnlink(null);
        await loadData();
        onChanged();
      } else {
        notify('error', 'Failed to remove repository link.');
      }
    } finally {
      setBusy(false);
    }
  };

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      if (r.primaryLanguage) set.add(r.primaryLanguage);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [repos]);

  const filteredRepos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return repos
      .filter((r) => {
        if (visibilityFilter === 'public' && r.isPrivate) return false;
        if (visibilityFilter === 'private' && !r.isPrivate) return false;
        if (languageFilter !== 'all' && r.primaryLanguage !== languageFilter) return false;
        if (q && !`${r.name} ${r.fullName} ${r.description} ${r.primaryLanguage}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'stars') return b.stars - a.stars || a.name.localeCompare(b.name);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [repos, searchQuery, visibilityFilter, languageFilter, sortBy]);

  const projectMap = useMemo(() => {
    const map = new Map<number, ProjectData>();
    for (const p of projects) map.set(p.id, p);
    return map;
  }, [projects]);

  const stats = status?.stats;
  const authTone =
    status?.authMode === 'oauth' || status?.authMode === 'token'
      ? 'active'
      : status?.authMode === 'public'
        ? 'planned'
        : 'muted';
  const authLabel =
    status?.authMode === 'oauth'
      ? `OAuth Connected${status.oauthLogin ? ` (@${status.oauthLogin})` : ''}`
      : status?.authMode === 'token'
        ? 'Token Connected'
        : status?.authMode === 'public'
          ? 'Public API Only'
          : 'Disconnected';

  if (loading && !status) {
    return (
      <div className="os-panel p-8 font-mono text-xs text-center" style={{ color: 'var(--os-text-muted)' }}>
        Loading GitHub Repository Manager...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="GitHub Repository Manager"
        description="Server-side GitHub API sync, repository inspector, and manual linking to portfolio projects. Tokens stay strictly in server environment variables and are never sent to the browser."
        actions={
          <>
            <StatusBadge tone={authTone}>{authLabel}</StatusBadge>
            {status?.connected && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSync(false)}
                className="inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] disabled:opacity-50"
                style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                <span>Sync Now</span>
              </button>
            )}
          </>
        }
      />

      {/* Server Environment Configuration Note (non-secret) */}
      {!status?.hasServerToken && !status?.oauthConnected && (
        <div
          className="border p-4 flex items-start gap-3 font-mono text-[11px] leading-relaxed"
          style={{
            borderColor: 'var(--os-border-strong)',
            backgroundColor: 'var(--os-surface)',
            color: 'var(--os-text-muted)',
          }}
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--os-accent)' }} />
          <div className="space-y-1.5">
            <div style={{ color: 'var(--os-text)' }}>
              Public API Mode — No server <span style={{ color: 'var(--os-accent)' }}>GITHUB_TOKEN</span> or OAuth session active.
            </div>
            <p>
              You can connect any GitHub username right now to inspect public repositories (60 req/hr unauthenticated limit). For authorized private repositories and higher limits, configure in <span style={{ color: 'var(--os-text)' }}>Settings &gt; Secrets</span>:{' '}
              <span style={{ color: 'var(--os-accent)' }}>GITHUB_CLIENT_ID</span> &amp;{' '}
              <span style={{ color: 'var(--os-accent)' }}>GITHUB_CLIENT_SECRET</span> (for OAuth popup sign-in), or{' '}
              <span style={{ color: 'var(--os-accent)' }}>GITHUB_TOKEN</span> +{' '}
              <span style={{ color: 'var(--os-accent)' }}>GITHUB_USERNAME</span>.
            </p>
            <p style={{ color: 'var(--os-text-dim)' }}>
              OAuth Callback URL: <span style={{ color: 'var(--os-accent)' }}>{typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback'}</span>
            </p>
          </div>
        </div>
      )}

      {/* GitHub OAuth Action Bar */}
      <div className="os-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 font-mono text-xs">
          <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--os-text)' }}>
            <Github className="h-4 w-4" style={{ color: 'var(--os-accent)' }} />
            <span>GitHub OAuth 2.0 Connection</span>
          </div>
          <div className="text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
            {status?.oauthConnected
              ? `Signed in via GitHub OAuth as @${status.oauthLogin || status.username}. Authorized private repositories enabled.`
              : status?.oauthConfigured
                ? 'OAuth app credentials detected. Click Connect with GitHub to authorize private repositories.'
                : 'Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Settings > Secrets to enable one-click OAuth.'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status?.oauthConnected ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleOAuthDisconnect()}
              className="border px-3 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-danger)] hover:text-[var(--os-danger)]"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              Disconnect OAuth
            </button>
          ) : (
            <button
              type="button"
              disabled={oauthConnecting}
              onClick={() => void handleOAuthConnect()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 font-mono text-xs font-semibold cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: status?.oauthConfigured ? 'var(--os-accent)' : 'var(--os-surface-elevated)',
                color: status?.oauthConfigured ? 'var(--os-bg)' : 'var(--os-text-muted)',
                border: status?.oauthConfigured ? 'none' : '1px solid var(--os-border-strong)',
              }}
            >
              <Github className="h-3.5 w-3.5" />
              <span>{oauthConnecting ? 'Waiting for GitHub...' : 'Connect with GitHub OAuth'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Account Connection Panel */}
      <form onSubmit={handleConnect} className="os-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-mono text-sm font-semibold">Account Connection</h2>
            <p className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
              {status?.lastSyncedAt
                ? `Last synced ${new Date(status.lastSyncedAt).toLocaleString()}`
                : 'Not yet synchronized with GitHub.'}
              {status?.rateLimitRemaining !== null && status?.rateLimitRemaining !== undefined
                ? ` · API quota remaining: ${status.rateLimitRemaining}`
                : ''}
            </p>
          </div>
          {status?.profile && (
            <div className="flex items-center gap-3 border px-3 py-2" style={{ borderColor: 'var(--os-border)' }}>
              {status.profile.avatarUrl && (
                <img
                  src={status.profile.avatarUrl}
                  alt={status.profile.login}
                  className="h-9 w-9 rounded-sm border object-cover"
                  style={{ borderColor: 'var(--os-border-strong)' }}
                />
              )}
              <div className="font-mono text-[11px]">
                <div className="font-semibold" style={{ color: 'var(--os-text)' }}>
                  {status.profile.name} <span style={{ color: 'var(--os-accent)' }}>@{status.profile.login}</span>
                </div>
                <div style={{ color: 'var(--os-text-dim)' }}>
                  {status.profile.publicRepos} public · {status.profile.followers} followers
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <label className="sm:col-span-5 space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>GitHub Username</span>
            <input
              className={adminInputCls}
              style={adminInputStyle}
              placeholder="e.g. octocat"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              required
            />
          </label>
          <label className="sm:col-span-4 space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Auto-Sync Interval</span>
            <select
              className={adminInputCls}
              style={adminInputStyle}
              value={autoSyncMinutes}
              onChange={(e) => setAutoSyncMinutes(Number(e.target.value))}
            >
              {SYNC_INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 px-4 py-2 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
            >
              {status?.connected ? 'Reconnect' : 'Connect'}
            </button>
            {status?.connected && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDisconnect(true)}
                className="border px-3 py-2 font-mono text-xs cursor-pointer hover:border-[var(--os-danger)] hover:text-[var(--os-danger)]"
                style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                title="Disconnect"
                aria-label="Disconnect GitHub"
              >
                <Unlink className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {status?.lastSyncError && (
          <div
            className="border px-3 py-2 font-mono text-[11px]"
            style={{ borderColor: 'var(--os-danger)', color: 'var(--os-danger)', backgroundColor: 'rgba(248,113,113,0.06)' }}
          >
            Last sync error: {status.lastSyncError}
          </div>
        )}
      </form>

      {/* Real Overview Statistics */}
      {stats && status?.connected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Total Repos', value: stats.totalRepos },
              { label: 'Public Repos', value: stats.publicRepos },
              { label: 'Private Repos', value: stats.privateRepos },
              { label: 'Total Stars', value: stats.totalStars },
              { label: 'Total Forks', value: stats.totalForks },
              { label: 'Open Issues', value: stats.totalOpenIssues },
            ].map((item) => (
              <div key={item.label} className="os-panel p-4">
                <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>
                  {item.value}
                </div>
                <div className="mt-1 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 os-panel p-4 space-y-3">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--os-text)' }}>
              Language Distribution
            </h3>
            {stats.languages.length === 0 ? (
              <p className="font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                No primary languages detected across synced repositories.
              </p>
            ) : (
              <div className="space-y-2">
                {stats.languages.slice(0, 6).map((lang) => (
                  <div key={lang.language} className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span style={{ color: 'var(--os-text)' }}>{lang.language}</span>
                      <span className="tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
                        {lang.count} ({lang.percentage}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full" style={{ backgroundColor: 'var(--os-border)' }}>
                      <div
                        className="h-full"
                        style={{ width: `${Math.max(4, lang.percentage)}%`, backgroundColor: 'var(--os-accent)' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Searchable & Filterable Repository Table */}
      <div className="os-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-sm font-semibold">
            Repositories ({filteredRepos.length} / {repos.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--os-text-dim)' }} />
              <input
                className="border pl-8 pr-3 py-1.5 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none w-48"
                style={adminInputStyle}
                placeholder="Search repos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select
              className="border px-2.5 py-1.5 font-mono text-xs"
              style={adminInputStyle}
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'public' | 'private')}
            >
              <option value="all">All Visibility</option>
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
            <select
              className="border px-2.5 py-1.5 font-mono text-xs"
              style={adminInputStyle}
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
            >
              <option value="all">All Languages</option>
              {availableLanguages.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              className="border px-2.5 py-1.5 font-mono text-xs"
              style={adminInputStyle}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'updated' | 'stars' | 'name')}
            >
              <option value="updated">Sort: Recently Updated</option>
              <option value="stars">Sort: Stars</option>
              <option value="name">Sort: Name</option>
            </select>
          </div>
        </div>

        {repos.length === 0 ? (
          <EmptyState
            title="No repositories synced yet"
            message="Connect a GitHub username above to fetch live repositories, language statistics, commits, and README previews."
          />
        ) : filteredRepos.length === 0 ? (
          <EmptyState
            title="No matching repositories"
            message="Adjust your search query or language/visibility filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b text-[10px] uppercase tracking-[0.06em]" style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-dim)' }}>
                  <th className="py-2 pr-4">Repository</th>
                  <th className="py-2 px-3">Visibility</th>
                  <th className="py-2 px-3">Language</th>
                  <th className="py-2 px-3 text-right">Stars</th>
                  <th className="py-2 px-3 text-right">Forks</th>
                  <th className="py-2 px-3 text-right">Issues</th>
                  <th className="py-2 pl-3 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--os-border)' }}>
                {filteredRepos.map((r) => {
                  const isSelected = selectedRepo?.fullName === r.fullName;
                  return (
                    <tr
                      key={r.id || r.fullName}
                      onClick={() => void openRepoDetail(r)}
                      className="cursor-pointer transition-colors hover:bg-[var(--os-surface-elevated)]"
                      style={{
                        backgroundColor: isSelected ? 'var(--os-accent-glow)' : undefined,
                        borderColor: 'var(--os-border)',
                      }}
                    >
                      <td className="py-2.5 pr-4 max-w-xs">
                        <div className="font-semibold flex items-center gap-1.5" style={{ color: isSelected ? 'var(--os-accent)' : 'var(--os-text)' }}>
                          {r.isPrivate && <Lock className="h-3 w-3 shrink-0" />}
                          <span className="truncate">{r.name}</span>
                        </div>
                        {r.description && (
                          <div className="text-[11px] truncate" style={{ color: 'var(--os-text-muted)' }}>
                            {r.description}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge tone={r.isPrivate ? 'planned' : 'active'}>
                          {r.isPrivate ? 'Private' : 'Public'}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 px-3" style={{ color: 'var(--os-text-muted)' }}>
                        {r.primaryLanguage || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{r.stars}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{r.forks}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{r.openIssues}</td>
                      <td className="py-2.5 pl-3 text-right tabular-nums whitespace-nowrap" style={{ color: 'var(--os-text-dim)' }}>
                        {r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Repository Detail Inspector Drawer */}
      {selectedRepo && (
        <div className="os-panel p-5 space-y-4" style={{ borderColor: 'var(--os-accent)' }}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--os-border)' }}>
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-mono text-base font-bold" style={{ color: 'var(--os-accent)' }}>
                <span>{selectedRepo.fullName}</span>
                {selectedRepo.url && (
                  <a
                    href={selectedRepo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-[var(--os-text-muted)] hover:text-[var(--os-accent)]"
                    aria-label="Open on GitHub"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <p className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                {selectedRepo.description || 'No description provided.'}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" /> {selectedRepo.stars}</span>
                <span className="inline-flex items-center gap-1"><GitFork className="h-3 w-3" /> {selectedRepo.forks}</span>
                <span className="inline-flex items-center gap-1"><GitBranch className="h-3 w-3" /> {selectedRepo.defaultBranch}</span>
                <span>Issues/PRs: {selectedRepo.openIssues}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedRepo(null);
                setRepoDetail(null);
              }}
              aria-label="Close repository details"
              className="border p-1.5 cursor-pointer hover:border-[var(--os-accent)]"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {detailLoading ? (
            <p className="font-mono text-xs py-6 text-center" style={{ color: 'var(--os-text-muted)' }}>
              Fetching README, languages, branches, commits, issues, and releases from GitHub...
            </p>
          ) : repoDetail ? (
            <div className="space-y-4">
              {repoDetail.languages.length > 0 && (
                <div className="flex flex-wrap gap-3 font-mono text-[11px]">
                  {repoDetail.languages.map((l) => (
                    <span key={l.language} className="border px-2 py-0.5" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
                      {l.language}: <span style={{ color: 'var(--os-accent)' }}>{l.percentage}%</span>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-1 border-b" style={{ borderColor: 'var(--os-border)' }}>
                {([
                  { id: 'readme', label: 'README' },
                  { id: 'commits', label: `Commits (${repoDetail.commits.length})` },
                  { id: 'branches', label: `Branches (${repoDetail.branches.length})` },
                  { id: 'issues', label: `Issues & PRs (${repoDetail.issuesAndPrs.length})` },
                  { id: 'releases', label: `Releases (${repoDetail.releases.length})` },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDetailTab(t.id)}
                    className="px-3 py-2 font-mono text-xs cursor-pointer border-b-2 transition-colors"
                    style={{
                      borderColor: detailTab === t.id ? 'var(--os-accent)' : 'transparent',
                      color: detailTab === t.id ? 'var(--os-accent)' : 'var(--os-text-muted)',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {detailTab === 'readme' && (
                <pre
                  className="max-h-96 overflow-auto border p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
                >
                  {repoDetail.readme || 'No README found in this repository.'}
                </pre>
              )}

              {detailTab === 'commits' && (
                <ul className="divide-y font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
                  {repoDetail.commits.length === 0 ? (
                    <li className="py-4" style={{ color: 'var(--os-text-dim)' }}>No commits returned.</li>
                  ) : (
                    repoDetail.commits.map((c) => (
                      <li key={c.sha} className="py-2.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <GitCommit className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--os-accent)' }} />
                            <span className="truncate" style={{ color: 'var(--os-text)' }}>{c.message}</span>
                          </div>
                          <div className="text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                            {c.sha} · {c.author} · {c.date ? new Date(c.date).toLocaleDateString() : ''}
                          </div>
                        </div>
                        {c.url && (
                          <a href={c.url} target="_blank" rel="noopener noreferrer" className="shrink-0 hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text-muted)' }}>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              )}

              {detailTab === 'branches' && (
                <div className="flex flex-wrap gap-2">
                  {repoDetail.branches.map((b) => (
                    <span
                      key={b.name}
                      className="inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-xs"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                    >
                      <GitBranch className="h-3 w-3" style={{ color: 'var(--os-accent)' }} />
                      <span>{b.name}</span>
                      {b.protected && <StatusBadge tone="active">Protected</StatusBadge>}
                    </span>
                  ))}
                </div>
              )}

              {detailTab === 'issues' && (
                <ul className="divide-y font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
                  {repoDetail.issuesAndPrs.length === 0 ? (
                    <li className="py-4" style={{ color: 'var(--os-text-dim)' }}>No issues or pull requests found.</li>
                  ) : (
                    repoDetail.issuesAndPrs.map((it) => (
                      <li key={`${it.isPullRequest ? 'pr' : 'iss'}-${it.number}`} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex items-center gap-2">
                          <StatusBadge tone={it.state === 'open' ? 'active' : 'muted'}>
                            {it.isPullRequest ? 'PR' : 'Issue'} · {it.state}
                          </StatusBadge>
                          <span className="truncate" style={{ color: 'var(--os-text)' }}>
                            #{it.number} {it.title}
                          </span>
                        </div>
                        {it.url && (
                          <a href={it.url} target="_blank" rel="noopener noreferrer" className="shrink-0 hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text-muted)' }}>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              )}

              {detailTab === 'releases' && (
                <ul className="divide-y font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
                  {repoDetail.releases.length === 0 ? (
                    <li className="py-4" style={{ color: 'var(--os-text-dim)' }}>No releases published yet.</li>
                  ) : (
                    repoDetail.releases.map((rel) => (
                      <li key={rel.tagName} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Tag className="h-3.5 w-3.5" style={{ color: 'var(--os-accent)' }} />
                          <span className="font-semibold">{rel.tagName}</span>
                          <span style={{ color: 'var(--os-text-muted)' }}>{rel.name}</span>
                        </div>
                        {rel.url && (
                          <a href={rel.url} target="_blank" rel="noopener noreferrer" className="shrink-0 hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text-muted)' }}>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              )}

              {repoDetail.errors.length > 0 && (
                <div className="font-mono text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                  Partial fetch notes: {repoDetail.errors.join(' | ')}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Link Repository to Portfolio Project */}
      <div className="os-panel p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4" style={{ color: 'var(--os-accent)' }} />
          <h2 className="font-mono text-sm font-semibold">Portfolio Project Linking</h2>
        </div>

        <form onSubmit={handleCreateLink} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end border p-4" style={{ borderColor: 'var(--os-border)' }}>
          <label className="md:col-span-5 space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>GitHub Repository</span>
            <select
              className={adminInputCls}
              style={adminInputStyle}
              value={linkRepoName}
              onChange={(e) => setLinkRepoName(e.target.value)}
              disabled={repos.length === 0}
            >
              {repos.length === 0 ? (
                <option value="">Sync repositories first</option>
              ) : (
                repos.map((r) => (
                  <option key={r.fullName} value={r.fullName}>
                    {r.fullName} {r.isPrivate ? '(private)' : ''}
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="md:col-span-5 space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Portfolio Project</span>
            <select
              className={adminInputCls}
              style={adminInputStyle}
              value={linkProjectId}
              onChange={(e) => setLinkProjectId(Number(e.target.value))}
              disabled={projects.length === 0}
            >
              {projects.length === 0 ? (
                <option value={0}>Create a project first</option>
              ) : (
                projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))
              )}
            </select>
          </label>
          <button
            type="submit"
            disabled={busy || repos.length === 0 || projects.length === 0}
            className="md:col-span-2 px-3 py-2 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
          >
            Link Repo
          </button>

          <div className="md:col-span-12 flex flex-wrap gap-4 pt-1 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={linkIsPublic} onChange={(e) => setLinkIsPublic(e.target.checked)} />
              <span>Visible on public portfolio</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={linkShowStats} onChange={(e) => setLinkShowStats(e.target.checked)} />
              <span>Show stats</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={linkShowDesc} onChange={(e) => setLinkShowDesc(e.target.checked)} />
              <span>Show description</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={linkShowLang} onChange={(e) => setLinkShowLang(e.target.checked)} />
              <span>Show language</span>
            </label>
          </div>
        </form>

        {links.length === 0 ? (
          <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
            No repositories are linked to portfolio projects yet.
          </p>
        ) : (
          <div className="space-y-2">
            {links.map((lk) => {
              const proj = projectMap.get(lk.projectId);
              return (
                <div
                  key={lk.id}
                  className="flex flex-wrap items-center justify-between gap-3 border p-3 font-mono text-xs"
                  style={{ borderColor: 'var(--os-border)' }}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold" style={{ color: 'var(--os-accent)' }}>{lk.repoFullName}</span>
                      <span style={{ color: 'var(--os-text-dim)' }}>→</span>
                      <span>{proj ? `${proj.code} — ${proj.name}` : `Project #${lk.projectId}`}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {([
                      { key: 'isPublic', label: 'Public' },
                      { key: 'showStats', label: 'Stats' },
                      { key: 'showDescription', label: 'Desc' },
                      { key: 'showLanguage', label: 'Lang' },
                    ] as const).map((toggle) => (
                      <label key={toggle.key} className="inline-flex items-center gap-1 text-[11px] cursor-pointer" style={{ color: 'var(--os-text-muted)' }}>
                        <input
                          type="checkbox"
                          checked={lk[toggle.key]}
                          onChange={() => void toggleLinkFlag(lk, toggle.key)}
                        />
                        <span>{toggle.label}</span>
                      </label>
                    ))}
                    <button
                      type="button"
                      onClick={() => setConfirmUnlink(lk)}
                      className="border p-1.5 cursor-pointer hover:border-[var(--os-danger)]"
                      style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                      aria-label={`Unlink ${lk.repoFullName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDisconnect}
        title="Disconnect GitHub Account"
        description="This clears the cached repository list and profile metadata from the database. Linked project records are preserved until you remove them."
        confirmLabel="Disconnect"
        busy={busy}
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={() => void handleDisconnect()}
      />

      <ConfirmDialog
        open={Boolean(confirmUnlink)}
        title="Remove Repository Link"
        description={`Unlink "${confirmUnlink?.repoFullName ?? ''}" from its portfolio project? The GitHub repository itself will not be affected.`}
        confirmLabel="Remove Link"
        busy={busy}
        onCancel={() => setConfirmUnlink(null)}
        onConfirm={() => void handleDeleteLink()}
      />
    </div>
  );
}
