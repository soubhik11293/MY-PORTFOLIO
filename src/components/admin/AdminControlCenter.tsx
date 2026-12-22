import { useCallback, useEffect, useState } from 'react';
import {
  LogOut,
  Plus,
  Trash2,
  Save,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Mail,
  Archive,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Sparkles,
} from 'lucide-react';
import { authFetch, logOut } from '../../lib/firebase';
import type {
  AchievementData,
  ActivityEntry,
  AdminActivityLogData,
  AnimationIntensity,
  ContactMessageData,
  EducationData,
  ExperienceData,
  PortraitMode,
  PortraitPresentation,
  ProfileData,
  ProjectData,
  ReducedMotionPolicy,
  ResearchData,
  SkillData,
  SocialLinkData,
  ThemeId,
  TimelineData,
  WebsiteSettingsData,
} from '../../types/portfolio';
import { isSafeUrl, sanitizeCsvLine } from '../../utils/validation';
import {
  moveSectionOrder,
  resolveSectionOrder,
  SECTION_LABELS,
} from '../../utils/sectionOrder';
import { IdentityPortrait } from '../IdentityPortrait';
import { AssetUploadButton } from './AssetUploadButton';
import {
  getModulesByGroup,
  type ImplementedAdminTab,
} from './registry';
import { MediaLibraryModule } from './modules/MediaLibraryModule';
import { NavigationManagerModule } from './modules/NavigationManagerModule';
import { SeoSettingsModule } from './modules/SeoSettingsModule';
import { ActivitySecurityModule } from './modules/ActivitySecurityModule';
import { ExtensionsModule } from './modules/ExtensionsModule';
import { GitHubManagerModule } from './modules/GitHubManagerModule';
import { AchievementsExperienceModule } from './modules/AchievementsExperienceModule';

type AdminTab = ImplementedAdminTab;

interface AdminOverviewData {
  counts: {
    projects: number;
    skills: number;
    research: number;
    achievements: number;
    experiences?: number;
    messages: number;
    unreadMessages: number;
    mediaAssets?: number;
    navigationItems?: number;
  };
  profile: ProfileData;
  socialLinks: SocialLinkData[];
  skills: SkillData[];
  projects: ProjectData[];
  research: ResearchData[];
  education: EducationData[];
  timeline: TimelineData[];
  achievements: AchievementData[];
  experiences?: ExperienceData[];
  messages: ContactMessageData[];
  activityLog: ActivityEntry[];
  recentActivity?: AdminActivityLogData[];
  settings: WebsiteSettingsData;
}

interface AdminControlCenterProps {
  adminEmail: string;
  onSignedOut: () => void;
}

export function AdminControlCenter({ adminEmail, onSignedOut }: AdminControlCenterProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const notify = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/overview');
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Failed to load admin overview.');
      }
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSignOut = async () => {
    await logOut();
    onSignedOut();
  };

  const groupedNav = getModulesByGroup('implemented');

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}>
      <header
        className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b px-5 py-3"
        style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)' }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-sm font-bold whitespace-nowrap" style={{ color: 'var(--os-accent)' }}>
            SOUBHIK OS / ADMIN
          </span>
          <span className="hidden sm:inline font-mono text-xs truncate" style={{ color: 'var(--os-text-muted)' }}>
            {adminEmail}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] whitespace-nowrap"
            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
          >
            <span>Preview Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => void loadAll()}
            aria-label="Refresh admin data"
            className="border p-1.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs hover:border-[var(--os-danger)] hover:text-[var(--os-danger)] cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <nav
          aria-label="Administrator modules"
          className="flex lg:flex-col gap-3 overflow-x-auto border-b lg:border-b-0 lg:border-r p-3 lg:w-56 shrink-0"
          style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-surface)' }}
        >
          {groupedNav.map((group) => (
            <div key={group.group} className="flex lg:flex-col gap-1 shrink-0">
              <div
                className="hidden lg:block px-3 pt-1 pb-0.5 font-mono text-[10px] uppercase tracking-[0.1em]"
                style={{ color: 'var(--os-text-dim)' }}
              >
                {group.label}
              </div>
              {group.items.map((mod) => {
                const modId = mod.id as AdminTab;
                const displayLabel =
                  modId === 'messages' && data && data.counts.unreadMessages > 0
                    ? `Inbox (${data.counts.unreadMessages})`
                    : mod.label;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => setTab(modId)}
                    className="px-3 py-2 text-left font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer border"
                    style={{
                      borderColor: tab === modId ? 'var(--os-accent)' : 'transparent',
                      backgroundColor: tab === modId ? 'var(--os-accent-glow)' : 'transparent',
                      color: tab === modId ? 'var(--os-accent)' : 'var(--os-text-muted)',
                    }}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {toast && (
            <div
              role="status"
              className="flex items-center gap-2 border px-4 py-2.5 font-mono text-xs"
              style={{
                borderColor: toast.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
                color: toast.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
                backgroundColor: 'var(--os-surface)',
              }}
            >
              {toast.kind === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
              <span>{toast.text}</span>
            </div>
          )}

          {loading || !data ? (
            <div className="os-panel p-10 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              Loading database records...
            </div>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="font-mono text-xl font-bold">Dashboard Overview</h1>
                    <button
                      type="button"
                      onClick={() => setTab('extensions')}
                      className="border px-3 py-1 font-mono text-[11px] cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                    >
                      Extensions Registry
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
                    {[
                      { label: 'Projects', val: data.counts.projects },
                      { label: 'Skills', val: data.counts.skills },
                      { label: 'Research', val: data.counts.research },
                      { label: 'Messages', val: data.counts.messages },
                      { label: 'Unread', val: data.counts.unreadMessages },
                      { label: 'Media Assets', val: data.counts.mediaAssets ?? 0 },
                      { label: 'Nav Links', val: data.counts.navigationItems ?? 0 },
                    ].map((c) => (
                      <div key={c.label} className="os-panel p-4">
                        <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>
                          {c.val}
                        </div>
                        <div className="mt-1 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                          {c.label}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-mono text-xs uppercase tracking-[0.14em]" style={{ color: 'var(--os-text-muted)' }}>
                        Achievements &amp; Experience Summary
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab('achievements_experience')}
                        className="font-mono text-[11px] cursor-pointer hover:underline"
                        style={{ color: 'var(--os-accent)' }}
                      >
                        Manage records
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                      {(() => {
                        const achList = data.achievements ?? [];
                        const expList = data.experiences ?? [];
                        const publishedAch = achList.filter((a) => a.isPublished).length;
                        const unpublishedAch = achList.length - publishedAch;
                        const certifications = achList.filter(
                          (a) => a.kind.toLowerCase() === 'certification',
                        ).length;
                        const publishedExp = expList.filter((e) => e.isPublished).length;
                        const unpublishedExp = expList.length - publishedExp;
                        return [
                          { label: 'Total Achievements', val: achList.length },
                          { label: 'Published Ach.', val: publishedAch },
                          { label: 'Unpublished Ach.', val: unpublishedAch },
                          { label: 'Certifications', val: certifications },
                          { label: 'Total Experience', val: expList.length },
                          { label: 'Published Exp.', val: publishedExp },
                          { label: 'Unpublished Exp.', val: unpublishedExp },
                        ].map((c) => (
                          <div key={c.label} className="os-panel p-3.5" data-testid={`overview-stat-${c.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
                            <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>
                              {c.val}
                            </div>
                            <div className="mt-1 font-mono text-[10px] leading-snug" style={{ color: 'var(--os-text-muted)' }}>
                              {c.label}
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="os-panel p-5 space-y-2 text-sm" style={{ color: 'var(--os-text-muted)' }}>
                      <h2 className="font-mono text-sm font-semibold" style={{ color: 'var(--os-text)' }}>
                        Live PostgreSQL Publishing
                      </h2>
                      <p>
                        Every change saved here writes directly to PostgreSQL. Published items appear immediately on the public portfolio without redeploying code.
                      </p>
                    </div>
                    <div className="os-panel p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-mono text-sm font-semibold">Recent Admin Activity</h2>
                        <button
                          type="button"
                          onClick={() => setTab('security')}
                          className="font-mono text-[11px] cursor-pointer hover:underline"
                          style={{ color: 'var(--os-accent)' }}
                        >
                          View log
                        </button>
                      </div>
                      {(data.recentActivity ?? []).length === 0 ? (
                        <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                          No recorded edits yet. Changes to profile, media, navigation, and settings appear here.
                        </p>
                      ) : (
                        <ul className="space-y-1.5 font-mono text-[11px]">
                          {(data.recentActivity ?? []).slice(0, 5).map((entry) => (
                            <li key={entry.id} className="flex items-center justify-between gap-2 border-b pb-1.5" style={{ borderColor: 'var(--os-border)' }}>
                              <span className="truncate" style={{ color: 'var(--os-text)' }}>
                                <span style={{ color: 'var(--os-accent)' }}>[{entry.module}]</span> {entry.summary}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'identity' && (
                <PersonalIdentityStudio
                  profile={data.profile}
                  theme={data.settings.defaultTheme || 'emerald'}
                  onSaved={() => void loadAll()}
                  notify={notify}
                />
              )}

              {tab === 'profile' && (
                <ProfileEditor
                  profile={data.profile}
                  socialLinks={data.socialLinks}
                  onSaved={() => void loadAll()}
                  notify={notify}
                />
              )}

              {tab === 'skills' && (
                <SkillsManager items={data.skills} onSaved={() => void loadAll()} notify={notify} />
              )}

              {tab === 'projects' && (
                <ProjectsManager items={data.projects} onSaved={() => void loadAll()} notify={notify} />
              )}

              {tab === 'research' && (
                <ResearchManager items={data.research} onSaved={() => void loadAll()} notify={notify} />
              )}

              {tab === 'journey' && (
                <JourneyManager
                  education={data.education}
                  timeline={data.timeline}
                  onSaved={() => void loadAll()}
                  notify={notify}
                />
              )}

              {tab === 'achievements' && (
                <AchievementsManager items={data.achievements} onSaved={() => void loadAll()} notify={notify} />
              )}

              {tab === 'achievements_experience' && (
                <AchievementsExperienceModule
                  achievements={data.achievements}
                  experiences={data.experiences ?? []}
                  notify={notify}
                  onChanged={() => void loadAll()}
                />
              )}

              {tab === 'github' && (
                <GitHubManagerModule
                  projects={data.projects}
                  notify={notify}
                  onChanged={() => void loadAll()}
                />
              )}

              {tab === 'messages' && (
                <InboxManager items={data.messages} onSaved={() => void loadAll()} notify={notify} />
              )}

              {tab === 'animations' && (
                <AnimationControlCenter settings={data.settings} onSaved={() => void loadAll()} notify={notify} />
              )}

              {tab === 'appearance' && (
                <AppearanceManager
                  settings={data.settings}
                  activityLog={data.activityLog ?? []}
                  onSaved={() => void loadAll()}
                  notify={notify}
                />
              )}

              {tab === 'media' && (
                <MediaLibraryModule notify={notify} onChanged={() => void loadAll()} />
              )}

              {tab === 'navigation' && (
                <NavigationManagerModule notify={notify} onChanged={() => void loadAll()} />
              )}

              {tab === 'seo' && (
                <SeoSettingsModule
                  settings={data.settings}
                  onSaved={() => void loadAll()}
                  notify={notify}
                />
              )}

              {tab === 'security' && (
                <ActivitySecurityModule
                  adminEmail={adminEmail}
                  onSignOut={() => void handleSignOut()}
                  notify={notify}
                />
              )}

              {tab === 'extensions' && (
                <ExtensionsModule onOpenModule={(next) => setTab(next)} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

const inputCls = 'w-full border px-3 py-2 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none';
const inputStyle = { borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' };

function buildProfilePayload(profile: ProfileData) {
  return {
    fullName: profile.fullName,
    handle: profile.handle,
    title: profile.title,
    location: profile.location,
    availabilityStatus: profile.availabilityStatus,
    shortIntro: profile.shortIntro,
    biography: profile.biography,
    philosophy: profile.philosophy,
    futureAmbitions: profile.futureAmbitions,
    principles: Array.isArray(profile.principles) ? profile.principles : [],
    technicalInterests: Array.isArray(profile.technicalInterests) ? profile.technicalInterests : [],
    currentLearningAreas: Array.isArray(profile.currentLearningAreas) ? profile.currentLearningAreas : [],
    photoUrl: profile.photoUrl || '',
    resumeUrl: profile.resumeUrl || '',
    portraitMode: profile.portraitMode || 'chiaroscuro_depth',
    portraitEffectsEnabled: profile.portraitEffectsEnabled ?? true,
    portraitParallaxStrength: Number(profile.portraitParallaxStrength ?? 60),
    portraitLightIntensity: Number(profile.portraitLightIntensity ?? 70),
    portraitDesktopMode: profile.portraitDesktopMode || 'interactive',
    portraitMobileMode: profile.portraitMobileMode || 'subtle',
    contactEmail: profile.contactEmail || '',
    githubUsername: profile.githubUsername || '',
  };
}

function PersonalIdentityStudio({
  profile,
  theme,
  onSaved,
  notify,
}: {
  profile: ProfileData;
  theme: ThemeId;
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [form, setForm] = useState<ProfileData>({ ...profile });
  const [saving, setSaving] = useState(false);

  const modes: Array<{ id: PortraitMode; title: string; desc: string }> = [
    {
      id: 'chiaroscuro_depth',
      title: 'Chiaroscuro Depth',
      desc: 'High-contrast monochrome portrait with luminance depth parallax and subtle emerald contour lighting.',
    },
    {
      id: 'holographic_matrix',
      title: 'Holographic Matrix',
      desc: 'Emerald duotone scanline rendering with interactive directional light beam.',
    },
    {
      id: 'neural_relief',
      title: 'Neural Relief',
      desc: 'Sculptural monochrome base with pointer-reactive Sobel contour highlights.',
    },
    {
      id: 'minimal_monochrome',
      title: 'Minimal Monochrome',
      desc: 'Clean editorial high-contrast monochrome portrait fading seamlessly into black.',
    },
  ];

  const saveStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authFetch('/api/admin/profile', {
        method: 'PUT',
        body: JSON.stringify(buildProfilePayload(form)),
      });
      if (res.ok) {
        notify('success', 'Personal Identity Studio settings published.');
        onSaved();
      } else {
        const err = (await res.json()) as { error?: string };
        notify('error', err.error || 'Failed to save portrait settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={saveStudio} className="space-y-6">
      <div className="os-panel p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--os-border)' }}>
          <div>
            <h1 className="flex items-center gap-2 font-mono text-lg font-bold">
              <Sparkles className="h-4 w-4" style={{ color: 'var(--os-accent)' }} />
              <span>Personal Identity Studio</span>
            </h1>
            <p className="font-mono text-[11px] mt-1" style={{ color: 'var(--os-text-muted)' }}>
              Upload, preview, and configure the interactive WebGL portrait displayed in section 001.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Publishing...' : 'Save & Publish'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Live Interactive Preview */}
          <div className="lg:col-span-5 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
              Live Interactive Preview — Move Cursor Over Portrait
            </div>
            <div className="border overflow-hidden aspect-[4/4.6] bg-[#040706]" style={{ borderColor: 'var(--os-border-strong)' }}>
              {form.photoUrl ? (
                <IdentityPortrait
                  src={form.photoUrl}
                  alt={`Preview portrait of ${form.fullName}`}
                  fallbackLabel={form.fullName}
                  mode={form.portraitMode || 'chiaroscuro_depth'}
                  effectsEnabled={form.portraitEffectsEnabled ?? true}
                  parallaxStrength={form.portraitParallaxStrength ?? 60}
                  lightIntensity={form.portraitLightIntensity ?? 70}
                  desktopMode={form.portraitDesktopMode || 'interactive'}
                  mobileMode={form.portraitMobileMode || 'subtle'}
                  theme={theme}
                  className="h-full w-full"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-6 font-mono text-xs text-center" style={{ color: 'var(--os-text-dim)' }}>
                  Upload a portrait photo to preview the WebGL shader transformation.
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 items-center pt-1">
              <AssetUploadButton
                label="Upload / Replace Photo"
                accept="image/png,image/jpeg,image/webp"
                onUploaded={(url) => setForm((prev) => ({ ...prev, photoUrl: url }))}
              />
              <input
                className={`${inputCls} flex-1 min-w-[160px]`}
                style={inputStyle}
                placeholder="Or paste safe image URL"
                value={form.photoUrl}
                onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
              />
            </div>

            {/* CV / Resume PDF Upload for public Download CV button */}
            <div className="border p-3.5 space-y-2.5 mt-3" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.1em]">
                <span style={{ color: 'var(--os-accent)' }}>CV / Resume (Download CV Button)</span>
                {form.resumeUrl && (
                  <span style={{ color: 'var(--os-text-muted)' }}>File linked</span>
                )}
              </div>
              <p className="font-mono text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                Upload your PDF resume (max 4 MB) or paste an external HTTPS link, then click Save &amp; Publish above.
              </p>
              <div className="flex flex-wrap gap-2 items-center">
                <AssetUploadButton
                  label={form.resumeUrl ? 'Replace CV (PDF)' : 'Upload CV (PDF)'}
                  accept="application/pdf"
                  category="general"
                  onUploaded={(url) => setForm((prev) => ({ ...prev, resumeUrl: url }))}
                />
                <input
                  className={`${inputCls} flex-1 min-w-[150px]`}
                  style={inputStyle}
                  placeholder="/api/assets/... or https://..."
                  value={form.resumeUrl || ''}
                  onChange={(e) => setForm({ ...form, resumeUrl: e.target.value })}
                  data-testid="admin-resume-url-input"
                />
              </div>
              {form.resumeUrl && isSafeUrl(form.resumeUrl) && (
                <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
                  <a
                    href={form.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border px-2.5 py-1 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    Preview CV ↗
                  </a>
                  <a
                    href={form.resumeUrl}
                    download
                    className="border px-2.5 py-1 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    Download Test
                  </a>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, resumeUrl: '' }))}
                    className="border px-2.5 py-1 cursor-pointer hover:border-[var(--os-danger)]"
                    style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                  >
                    Remove CV
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="font-mono text-xs uppercase mb-2.5" style={{ color: 'var(--os-accent)' }}>
                Presentation Mode
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {modes.map((m) => {
                  const active = (form.portraitMode || 'chiaroscuro_depth') === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setForm({ ...form, portraitMode: m.id })}
                      className="border p-3 text-left transition-colors cursor-pointer"
                      style={{
                        borderColor: active ? 'var(--os-accent)' : 'var(--os-border-strong)',
                        backgroundColor: active ? 'var(--os-accent-glow)' : 'var(--os-bg)',
                      }}
                    >
                      <div className="font-mono text-xs font-bold" style={{ color: active ? 'var(--os-accent)' : 'var(--os-text)' }}>
                        {m.title}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--os-text-muted)' }}>
                        {m.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border p-4 space-y-4" style={{ borderColor: 'var(--os-border)' }}>
              <label className="flex items-center gap-2 font-mono text-xs">
                <input
                  type="checkbox"
                  checked={form.portraitEffectsEnabled ?? true}
                  onChange={(e) => setForm({ ...form, portraitEffectsEnabled: e.target.checked })}
                />
                <span>Enable interactive shader effects (parallax &amp; dynamic lighting)</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--os-text-muted)' }}>Depth Parallax Strength</span>
                    <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{form.portraitParallaxStrength ?? 60}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={form.portraitParallaxStrength ?? 60}
                    onChange={(e) => setForm({ ...form, portraitParallaxStrength: Number(e.target.value) })}
                    className="w-full accent-[var(--os-accent)]"
                  />
                </label>

                <label className="block space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--os-text-muted)' }}>Dynamic Light Response</span>
                    <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{form.portraitLightIntensity ?? 70}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={form.portraitLightIntensity ?? 70}
                    onChange={(e) => setForm({ ...form, portraitLightIntensity: Number(e.target.value) })}
                    className="w-full accent-[var(--os-accent)]"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Desktop Presentation</span>
                <select
                  className={inputCls}
                  style={inputStyle}
                  value={form.portraitDesktopMode || 'interactive'}
                  onChange={(e) => setForm({ ...form, portraitDesktopMode: e.target.value as PortraitPresentation })}
                >
                  <option value="interactive">Full Interactive Depth</option>
                  <option value="subtle">Subtle Depth Tilt</option>
                  <option value="static">Static Editorial Grade</option>
                </select>
              </label>

              <label className="block space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Mobile Presentation</span>
                <select
                  className={inputCls}
                  style={inputStyle}
                  value={form.portraitMobileMode || 'subtle'}
                  onChange={(e) => setForm({ ...form, portraitMobileMode: e.target.value as PortraitPresentation })}
                >
                  <option value="interactive">Full Interactive Depth</option>
                  <option value="subtle">Subtle (Battery Friendly)</option>
                  <option value="static">Static Editorial Grade</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function ProfileEditor({
  profile,
  socialLinks,
  onSaved,
  notify,
}: {
  profile: ProfileData;
  socialLinks: SocialLinkData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [form, setForm] = useState({
    ...profile,
    interestsCsv: (profile.technicalInterests ?? []).join(', '),
    learningCsv: (profile.currentLearningAreas ?? []).join(', '),
    principlesText: (profile.principles ?? []).join('\n'),
  });
  const [newSocial, setNewSocial] = useState({ label: '', platform: 'github', url: '' });

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/profile', {
      method: 'PUT',
      body: JSON.stringify(
        buildProfilePayload({
          ...form,
          technicalInterests: sanitizeCsvLine(form.interestsCsv),
          currentLearningAreas: sanitizeCsvLine(form.learningCsv),
          principles: form.principlesText.split('\n').map((s) => s.trim()).filter(Boolean),
        }),
      ),
    });
    if (res.ok) {
      notify('success', 'Profile saved and published.');
      onSaved();
    } else {
      const err = (await res.json()) as { error?: string };
      notify('error', err.error || 'Failed to save profile.');
    }
  };

  const addSocial = async () => {
    if (!newSocial.label || !newSocial.url) return;
    const res = await authFetch('/api/admin/social-links', {
      method: 'POST',
      body: JSON.stringify({ ...newSocial, sortOrder: socialLinks.length + 1, isPublished: true }),
    });
    if (res.ok) {
      setNewSocial({ label: '', platform: 'github', url: '' });
      notify('success', 'Social link added.');
      onSaved();
    } else {
      notify('error', 'Could not add social link.');
    }
  };

  const deleteSocial = async (id: number) => {
    if (!window.confirm('Delete this social link?')) return;
    const res = await authFetch(`/api/admin/social-links/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Social link removed.');
      onSaved();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveProfile} className="os-panel p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h1 className="font-mono text-lg font-bold">Profile Editor</h1>
          <button type="submit" className="flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
            <Save className="h-3.5 w-3.5" />
            <span>Save & Publish</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Full Name</span>
            <input className={inputCls} style={inputStyle} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </label>
          <label className="space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Handle</span>
            <input className={inputCls} style={inputStyle} value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value })} required />
          </label>
          <label className="space-y-1 font-mono text-xs sm:col-span-2">
            <span style={{ color: 'var(--os-text-muted)' }}>Professional Title</span>
            <input className={inputCls} style={inputStyle} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </label>
          <label className="space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Location</span>
            <input className={inputCls} style={inputStyle} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
          </label>
          <label className="space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Availability Status</span>
            <input className={inputCls} style={inputStyle} value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })} required />
          </label>
          <label className="space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Contact Email</span>
            <input className={inputCls} style={inputStyle} value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
          </label>
          <label className="space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>GitHub Username (optional live fetch)</span>
            <input className={inputCls} style={inputStyle} value={form.githubUsername} onChange={(e) => setForm({ ...form, githubUsername: e.target.value })} />
          </label>
        </div>

        <div className="space-y-2">
          <span className="font-mono text-xs block" style={{ color: 'var(--os-text-muted)' }}>Portrait Photo URL or Upload</span>
          <div className="flex flex-wrap gap-2 items-center">
            <input className={`${inputCls} flex-1 min-w-[200px]`} style={inputStyle} value={form.photoUrl} onChange={(e) => setForm({ ...form, photoUrl: e.target.value })} />
            <AssetUploadButton label="Upload Photo" accept="image/png,image/jpeg,image/webp" onUploaded={(url) => setForm({ ...form, photoUrl: url })} />
          </div>
        </div>

        <label className="block space-y-1 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Short Intro</span>
          <textarea className={inputCls} style={inputStyle} rows={2} value={form.shortIntro} onChange={(e) => setForm({ ...form, shortIntro: e.target.value })} required />
        </label>
        <label className="block space-y-1 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Biography</span>
          <textarea className={inputCls} style={inputStyle} rows={5} value={form.biography} onChange={(e) => setForm({ ...form, biography: e.target.value })} required />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Personal Philosophy</span>
            <textarea className={inputCls} style={inputStyle} rows={3} value={form.philosophy} onChange={(e) => setForm({ ...form, philosophy: e.target.value })} />
          </label>
          <label className="block space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Future Ambitions</span>
            <textarea className={inputCls} style={inputStyle} rows={3} value={form.futureAmbitions} onChange={(e) => setForm({ ...form, futureAmbitions: e.target.value })} />
          </label>
        </div>
        <label className="block space-y-1 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Technical Interests (comma-separated)</span>
          <input className={inputCls} style={inputStyle} value={form.interestsCsv} onChange={(e) => setForm({ ...form, interestsCsv: e.target.value })} />
        </label>
        <label className="block space-y-1 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Current Learning Areas (comma-separated)</span>
          <input className={inputCls} style={inputStyle} value={form.learningCsv} onChange={(e) => setForm({ ...form, learningCsv: e.target.value })} />
        </label>
        <label className="block space-y-1 font-mono text-xs">
          <span style={{ color: 'var(--os-text-muted)' }}>Engineering Principles (one per line — powers section 003)</span>
          <textarea className={inputCls} style={inputStyle} rows={5} value={form.principlesText} onChange={(e) => setForm({ ...form, principlesText: e.target.value })} />
        </label>
      </form>

      <div className="os-panel p-6 space-y-4">
        <h2 className="font-mono text-sm font-bold">Social Links</h2>
        <div className="space-y-2">
          {socialLinks.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 border p-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
              <div className="min-w-0">
                <span className="font-semibold">{s.label}</span>
                <span className="ml-2 truncate" style={{ color: 'var(--os-text-muted)' }}>{s.url}</span>
              </div>
              <button type="button" onClick={() => void deleteSocial(s.id)} className="text-[var(--os-danger)] cursor-pointer p-1" aria-label={`Delete ${s.label}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
          <input className={inputCls} style={inputStyle} placeholder="Label (e.g. GitHub)" value={newSocial.label} onChange={(e) => setNewSocial({ ...newSocial, label: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Platform" value={newSocial.platform} onChange={(e) => setNewSocial({ ...newSocial, platform: e.target.value })} />
          <input className={`${inputCls} sm:col-span-1`} style={inputStyle} placeholder="https://..." value={newSocial.url} onChange={(e) => setNewSocial({ ...newSocial, url: e.target.value })} />
          <button type="button" onClick={() => void addSocial()} className="flex items-center justify-center gap-1 border px-3 py-2 font-mono text-xs cursor-pointer" style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)' }}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function SkillsManager({
  items,
  onSaved,
  notify,
}: {
  items: SkillData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [draft, setDraft] = useState({
    id: 0,
    name: '',
    category: 'Programming',
    level: 70,
    levelLabel: 'Administrator-defined',
    description: '',
    sortOrder: items.length + 1,
    isPublished: true,
  });

  const saveSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = draft.id ? `/api/admin/skills/${draft.id}` : '/api/admin/skills';
    const method = draft.id ? 'PUT' : 'POST';
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        name: draft.name,
        category: draft.category,
        level: Number(draft.level),
        levelLabel: draft.levelLabel,
        description: draft.description,
        sortOrder: Number(draft.sortOrder),
        isPublished: draft.isPublished,
      }),
    });
    if (res.ok) {
      notify('success', draft.id ? 'Skill updated.' : 'Skill created.');
      setDraft({ id: 0, name: '', category: 'Programming', level: 70, levelLabel: 'Administrator-defined', description: '', sortOrder: items.length + 2, isPublished: true });
      onSaved();
    } else {
      notify('error', 'Could not save skill.');
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this skill entry?')) return;
    const res = await authFetch(`/api/admin/skills/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Skill deleted.');
      onSaved();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={saveSkill} className="os-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-mono text-lg font-bold">{draft.id ? 'Edit Skill' : 'Add Skill'}</h1>
          {draft.id > 0 && (
            <button type="button" onClick={() => setDraft({ ...draft, id: 0, name: '', description: '' })} className="font-mono text-xs underline cursor-pointer" style={{ color: 'var(--os-text-muted)' }}>
              Cancel edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Skill name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Category" required value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
          <input className={inputCls} style={inputStyle} type="number" min={0} max={100} value={draft.level} onChange={(e) => setDraft({ ...draft, level: Number(e.target.value) })} />
          <input className={inputCls} style={inputStyle} type="number" min={0} placeholder="Order" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })} />
        </div>
        <input className={inputCls} style={inputStyle} placeholder="Description / technical notes" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 font-mono text-xs">
            <input type="checkbox" checked={draft.isPublished} onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })} />
            <span>Published on public site</span>
          </label>
          <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
            {draft.id ? 'Update Skill' : 'Create Skill'}
          </button>
        </div>
      </form>

      <div className="os-panel p-5 space-y-2">
        {items.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border p-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
            <div className="min-w-0">
              <span className="font-semibold">{s.name}</span>
              <span className="ml-2" style={{ color: 'var(--os-text-muted)' }}>
                {s.category} · {s.level}% · {s.isPublished ? 'Published' : 'Draft'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDraft({ ...s })} className="border px-2.5 py-1 hover:border-[var(--os-accent)] cursor-pointer" style={{ borderColor: 'var(--os-border-strong)' }}>
                Edit
              </button>
              <button type="button" onClick={() => void remove(s.id)} className="border px-2 py-1 text-[var(--os-danger)] cursor-pointer" style={{ borderColor: 'var(--os-border)' }} aria-label={`Delete ${s.name}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectsManager({
  items,
  onSaved,
  notify,
}: {
  items: ProjectData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const empty = {
    id: 0,
    code: `PRJ-${String(items.length + 1).padStart(3, '0')}`,
    name: '',
    category: 'Artificial Intelligence',
    summary: '',
    description: '',
    techCsv: '',
    imageUrl: '',
    videoUrl: '',
    repoUrl: '',
    liveUrl: '',
    status: 'In Development',
    featured: false,
    isPublished: true,
    createdDate: new Date().toISOString().slice(0, 7),
    sortOrder: items.length + 1,
  };
  const [draft, setDraft] = useState(empty);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = draft.id ? `/api/admin/projects/${draft.id}` : '/api/admin/projects';
    const res = await authFetch(url, {
      method: draft.id ? 'PUT' : 'POST',
      body: JSON.stringify({
        code: draft.code,
        name: draft.name,
        category: draft.category,
        summary: draft.summary,
        description: draft.description,
        techStack: sanitizeCsvLine(draft.techCsv),
        imageUrl: draft.imageUrl,
        videoUrl: draft.videoUrl,
        repoUrl: draft.repoUrl,
        liveUrl: draft.liveUrl,
        status: draft.status,
        featured: draft.featured,
        isPublished: draft.isPublished,
        createdDate: draft.createdDate,
        sortOrder: Number(draft.sortOrder),
      }),
    });
    if (res.ok) {
      notify('success', draft.id ? 'Project updated.' : 'Project saved.');
      setDraft(empty);
      onSaved();
    } else {
      const err = (await res.json()) as { error?: string };
      notify('error', err.error || 'Could not save project.');
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Permanently delete this project?')) return;
    const res = await authFetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Project deleted.');
      onSaved();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="os-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-mono text-lg font-bold">{draft.id ? `Edit ${draft.code}` : 'Create Project'}</h1>
          {draft.id > 0 && (
            <button type="button" onClick={() => setDraft(empty)} className="font-mono text-xs underline cursor-pointer" style={{ color: 'var(--os-text-muted)' }}>
              Cancel edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Project ID (PRJ-005)" required value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
          <input className={`${inputCls} sm:col-span-2`} style={inputStyle} placeholder="Project name" required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <select className={inputCls} style={inputStyle} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
            {['Artificial Intelligence', 'Machine Learning', 'Web Development', 'Electronics', 'Research', 'Software Engineering'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input className={inputCls} style={inputStyle} placeholder="Status" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Date (YYYY-MM)" value={draft.createdDate} onChange={(e) => setDraft({ ...draft, createdDate: e.target.value })} />
        </div>
        <input className={inputCls} style={inputStyle} placeholder="Short summary" required value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
        <textarea className={inputCls} style={inputStyle} rows={4} placeholder="Full description" required value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        <input className={inputCls} style={inputStyle} placeholder="Tech stack (comma-separated)" value={draft.techCsv} onChange={(e) => setDraft({ ...draft, techCsv: e.target.value })} />
        <div className="flex flex-wrap gap-2 items-center">
          <input className={`${inputCls} flex-1 min-w-[200px]`} style={inputStyle} placeholder="Image URL or upload" value={draft.imageUrl} onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })} />
          <AssetUploadButton label="Upload Image" accept="image/png,image/jpeg,image/webp" onUploaded={(url) => setDraft({ ...draft, imageUrl: url })} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Video URL (optional)" value={draft.videoUrl} onChange={(e) => setDraft({ ...draft, videoUrl: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="GitHub Repo URL" value={draft.repoUrl} onChange={(e) => setDraft({ ...draft, repoUrl: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Live Demo URL" value={draft.liveUrl} onChange={(e) => setDraft({ ...draft, liveUrl: e.target.value })} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 font-mono text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} />
              <span>Featured</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={draft.isPublished} onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })} />
              <span>Published</span>
            </label>
          </div>
          <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
            {draft.id ? 'Update Project' : 'Save Project'}
          </button>
        </div>
      </form>

      <div className="os-panel p-5 space-y-2">
        {items.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border p-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
            <div>
              <span style={{ color: 'var(--os-accent)' }}>{p.code}</span>
              <span className="ml-2 font-semibold">{p.name}</span>
              <span className="ml-2" style={{ color: 'var(--os-text-muted)' }}>
                {p.category} · {p.isPublished ? 'Published' : 'Draft'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDraft({ ...p, techCsv: p.techStack.join(', ') })} className="border px-2.5 py-1 cursor-pointer" style={{ borderColor: 'var(--os-border-strong)' }}>
                Edit
              </button>
              <button type="button" onClick={() => void remove(p.id)} className="border px-2 py-1 text-[var(--os-danger)] cursor-pointer" style={{ borderColor: 'var(--os-border)' }} aria-label={`Delete ${p.name}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResearchManager({
  items,
  onSaved,
  notify,
}: {
  items: ResearchData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const empty = {
    id: 0,
    code: `RES-${100 + items.length + 1}`,
    title: '',
    category: 'Medical Image Analysis',
    status: 'Active Investigation',
    summary: '',
    technicalNotes: '',
    documentUrl: '',
    publicationUrl: '',
    progress: 20,
    keywordsCsv: '',
    isPublished: true,
  };
  const [draft, setDraft] = useState(empty);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch(draft.id ? `/api/admin/research/${draft.id}` : '/api/admin/research', {
      method: draft.id ? 'PUT' : 'POST',
      body: JSON.stringify({
        code: draft.code,
        title: draft.title,
        category: draft.category,
        status: draft.status,
        summary: draft.summary,
        technicalNotes: draft.technicalNotes,
        documentUrl: draft.documentUrl,
        publicationUrl: draft.publicationUrl,
        progress: Number(draft.progress),
        keywords: sanitizeCsvLine(draft.keywordsCsv),
        isPublished: draft.isPublished,
      }),
    });
    if (res.ok) {
      notify('success', 'Research entry saved.');
      setDraft(empty);
      onSaved();
    } else {
      notify('error', 'Failed to save research entry.');
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this research entry?')) return;
    const res = await authFetch(`/api/admin/research/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Research entry deleted.');
      onSaved();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="os-panel p-6 space-y-4">
        <h1 className="font-mono text-lg font-bold">{draft.id ? `Edit ${draft.code}` : 'Add Research Topic'}</h1>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Code (RES-104)" required value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
          <input className={`${inputCls} sm:col-span-2`} style={inputStyle} placeholder="Title" required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Category" required value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Status" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} />
          <input className={inputCls} style={inputStyle} type="number" min={0} max={100} value={draft.progress} onChange={(e) => setDraft({ ...draft, progress: Number(e.target.value) })} />
        </div>
        <input className={inputCls} style={inputStyle} placeholder="Summary" required value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
        <textarea className={inputCls} style={inputStyle} rows={4} placeholder="Technical notes" value={draft.technicalNotes} onChange={(e) => setDraft({ ...draft, technicalNotes: e.target.value })} />
        <div className="flex flex-wrap gap-2 items-center">
          <input className={`${inputCls} flex-1 min-w-[200px]`} style={inputStyle} placeholder="PDF Document URL or upload" value={draft.documentUrl} onChange={(e) => setDraft({ ...draft, documentUrl: e.target.value })} />
          <AssetUploadButton label="Upload PDF" accept="application/pdf" onUploaded={(url) => setDraft({ ...draft, documentUrl: url })} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Publication URL (optional)" value={draft.publicationUrl} onChange={(e) => setDraft({ ...draft, publicationUrl: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Keywords (comma-separated)" value={draft.keywordsCsv} onChange={(e) => setDraft({ ...draft, keywordsCsv: e.target.value })} />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 font-mono text-xs">
            <input type="checkbox" checked={draft.isPublished} onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })} />
            <span>Published</span>
          </label>
          <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
            Save Research
          </button>
        </div>
      </form>
      <div className="os-panel p-5 space-y-2">
        {items.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border p-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
            <div>
              <span style={{ color: 'var(--os-accent)' }}>{r.code}</span>
              <span className="ml-2 font-semibold">{r.title}</span>
              <span className="ml-2" style={{ color: 'var(--os-text-muted)' }}>({r.progress}%)</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDraft({ ...r, keywordsCsv: r.keywords.join(', ') })} className="border px-2.5 py-1 cursor-pointer" style={{ borderColor: 'var(--os-border-strong)' }}>Edit</button>
              <button type="button" onClick={() => void remove(r.id)} className="border px-2 py-1 text-[var(--os-danger)] cursor-pointer" style={{ borderColor: 'var(--os-border)' }} aria-label={`Delete ${r.title}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function JourneyManager({
  education,
  timeline,
  onSaved,
  notify,
}: {
  education: EducationData[];
  timeline: TimelineData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [edu, setEdu] = useState({ institution: '', degree: '', field: '', period: '', location: '', description: '' });
  const [ms, setMs] = useState({ dateLabel: '', title: '', kind: 'Milestone', summary: '', details: '' });

  const addEdu = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/education', {
      method: 'POST',
      body: JSON.stringify({ ...edu, sortOrder: education.length + 1, isPublished: true }),
    });
    if (res.ok) {
      setEdu({ institution: '', degree: '', field: '', period: '', location: '', description: '' });
      notify('success', 'Education entry added.');
      onSaved();
    }
  };

  const addMs = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/timeline', {
      method: 'POST',
      body: JSON.stringify({ ...ms, sortOrder: timeline.length + 1, isPublished: true }),
    });
    if (res.ok) {
      setMs({ dateLabel: '', title: '', kind: 'Milestone', summary: '', details: '' });
      notify('success', 'Milestone added.');
      onSaved();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addEdu} className="os-panel p-6 space-y-3">
        <h2 className="font-mono text-base font-bold">Add Education</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Institution" required value={edu.institution} onChange={(e) => setEdu({ ...edu, institution: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Degree" required value={edu.degree} onChange={(e) => setEdu({ ...edu, degree: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Field" value={edu.field} onChange={(e) => setEdu({ ...edu, field: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Period (e.g. 2023–2027)" required value={edu.period} onChange={(e) => setEdu({ ...edu, period: e.target.value })} />
        </div>
        <textarea className={inputCls} style={inputStyle} rows={2} placeholder="Description" value={edu.description} onChange={(e) => setEdu({ ...edu, description: e.target.value })} />
        <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>Add Education</button>
        <div className="pt-3 space-y-2">
          {education.map((ed) => (
            <div key={ed.id} className="flex justify-between items-center border p-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
              <span>{ed.period} · {ed.degree} — {ed.institution}</span>
              <button type="button" onClick={async () => { if (window.confirm('Delete entry?')) { await authFetch(`/api/admin/education/${ed.id}`, { method: 'DELETE' }); onSaved(); } }} className="text-[var(--os-danger)] cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      </form>

      <form onSubmit={addMs} className="os-panel p-6 space-y-3">
        <h2 className="font-mono text-base font-bold">Add Timeline Milestone</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Year / Date" required value={ms.dateLabel} onChange={(e) => setMs({ ...ms, dateLabel: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Milestone title" required value={ms.title} onChange={(e) => setMs({ ...ms, title: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Kind" value={ms.kind} onChange={(e) => setMs({ ...ms, kind: e.target.value })} />
        </div>
        <input className={inputCls} style={inputStyle} placeholder="Summary" required value={ms.summary} onChange={(e) => setMs({ ...ms, summary: e.target.value })} />
        <textarea className={inputCls} style={inputStyle} rows={2} placeholder="Details" value={ms.details} onChange={(e) => setMs({ ...ms, details: e.target.value })} />
        <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>Add Milestone</button>
        <div className="pt-3 space-y-2">
          {timeline.map((t) => (
            <div key={t.id} className="flex justify-between items-center border p-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
              <span>{t.dateLabel} · {t.title}</span>
              <button type="button" onClick={async () => { if (window.confirm('Delete milestone?')) { await authFetch(`/api/admin/timeline/${t.id}`, { method: 'DELETE' }); onSaved(); } }} className="text-[var(--os-danger)] cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      </form>
    </div>
  );
}

function AchievementsManager({
  items,
  onSaved,
  notify,
}: {
  items: AchievementData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [draft, setDraft] = useState({
    title: '',
    issuer: '',
    kind: 'Certification',
    dateLabel: '2026',
    credentialId: '',
    description: '',
    documentUrl: '',
    verifyUrl: '',
  });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/achievements', {
      method: 'POST',
      body: JSON.stringify({ ...draft, sortOrder: items.length + 1, isPublished: true }),
    });
    if (res.ok) {
      setDraft({ title: '', issuer: '', kind: 'Certification', dateLabel: '2026', credentialId: '', description: '', documentUrl: '', verifyUrl: '' });
      notify('success', 'Achievement saved.');
      onSaved();
    } else {
      notify('error', 'Failed to save achievement.');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="os-panel p-6 space-y-3">
        <h1 className="font-mono text-lg font-bold">Add Credential / Achievement</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Title" required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Issuer" required value={draft.issuer} onChange={(e) => setDraft({ ...draft, issuer: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Kind (Certification / Award)" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Date" required value={draft.dateLabel} onChange={(e) => setDraft({ ...draft, dateLabel: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <input className={`${inputCls} flex-1 min-w-[200px]`} style={inputStyle} placeholder="Certificate Image/PDF URL" value={draft.documentUrl} onChange={(e) => setDraft({ ...draft, documentUrl: e.target.value })} />
          <AssetUploadButton label="Upload Certificate" onUploaded={(url) => setDraft({ ...draft, documentUrl: url })} />
        </div>
        <input className={inputCls} style={inputStyle} placeholder="Verification URL (optional)" value={draft.verifyUrl} onChange={(e) => setDraft({ ...draft, verifyUrl: e.target.value })} />
        <textarea className={inputCls} style={inputStyle} rows={2} placeholder="Description" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
          Save Achievement
        </button>
      </form>
      <div className="os-panel p-5 space-y-2">
        {items.map((a) => (
          <div key={a.id} className="flex justify-between items-center border p-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
            <span>{a.dateLabel} · {a.title} — {a.issuer}</span>
            <button type="button" onClick={async () => { if (window.confirm('Delete credential?')) { await authFetch(`/api/admin/achievements/${a.id}`, { method: 'DELETE' }); onSaved(); } }} className="text-[var(--os-danger)] cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function InboxManager({
  items,
  onSaved,
  notify,
}: {
  items: ContactMessageData[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const updateStatus = async (id: number, status: 'read' | 'archived') => {
    const res = await authFetch(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify('success', `Marked as ${status}.`);
      onSaved();
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this message permanently?')) return;
    const res = await authFetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Message deleted.');
      onSaved();
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="font-mono text-lg font-bold">Contact Inbox ({items.length})</h1>
      {items.length === 0 ? (
        <div className="os-panel p-8 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          No messages received yet.
        </div>
      ) : (
        items.map((m) => (
          <div key={m.id} className="os-panel p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div>
                <span className="font-semibold" style={{ color: m.status === 'unread' ? 'var(--os-accent)' : 'var(--os-text)' }}>
                  {m.subject}
                </span>
                <span className="ml-2" style={{ color: 'var(--os-text-muted)' }}>
                  ({m.status})
                </span>
              </div>
              <span className="tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                {new Date(m.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              From: {m.name} &lt;{m.email}&gt;
            </div>
            <p className="text-sm leading-relaxed pt-1 whitespace-pre-wrap">{m.message}</p>
            <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--os-border)' }}>
              {m.status === 'unread' && (
                <button type="button" onClick={() => void updateStatus(m.id, 'read')} className="flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] cursor-pointer" style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)' }}>
                  <Mail className="h-3 w-3" />
                  <span>Mark read</span>
                </button>
              )}
              {m.status !== 'archived' && (
                <button type="button" onClick={() => void updateStatus(m.id, 'archived')} className="flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] cursor-pointer" style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}>
                  <Archive className="h-3 w-3" />
                  <span>Archive</span>
                </button>
              )}
              <button type="button" onClick={() => void remove(m.id)} className="flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] text-[var(--os-danger)] cursor-pointer" style={{ borderColor: 'var(--os-border)' }}>
                <Trash2 className="h-3 w-3" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function buildSettingsPayload(
  form: WebsiteSettingsData & { bootLinesText: string },
) {
  return {
    siteTitle: form.siteTitle,
    siteSubtitle: form.siteSubtitle,
    systemVersion: form.systemVersion,
    defaultTheme: form.defaultTheme,
    bootEnabled: form.bootEnabled,
    bootDurationMs: Number(form.bootDurationMs) || 3200,
    bootTitle: form.bootTitle,
    bootSubtitle: form.bootSubtitle,
    bootLines: form.bootLinesText.split('\n').map((s) => s.trim()).filter(Boolean),
    matrixBackground: form.matrixBackground,
    enableAnimations: form.enableAnimations,
    animationIntensity: form.animationIntensity || 'balanced',
    particleDensity: Number(form.particleDensity ?? 65),
    rotationSpeed: Number(form.rotationSpeed ?? 100),
    neuralMovement: form.neuralMovement ?? true,
    reducedMotionMode: form.reducedMotionMode || 'auto',
    defaultSoundEnabled: Boolean(form.defaultSoundEnabled),
    visibleSections: form.visibleSections,
    sectionOrder: resolveSectionOrder(form.sectionOrder),
    metaDescription: form.metaDescription,
    ogImageUrl: form.ogImageUrl,
    faviconUrl: form.faviconUrl,
    canonicalUrl: form.canonicalUrl,
    fontPreset: form.fontPreset,
    customAccentHex: form.customAccentHex,
  };
}

function AnimationControlCenter({
  settings,
  onSaved,
  notify,
}: {
  settings: WebsiteSettingsData;
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [form, setForm] = useState({
    ...settings,
    bootLinesText: settings.bootLines.join('\n'),
  });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(buildSettingsPayload(form)),
    });
    if (res.ok) {
      notify('success', 'Animation Control Center settings published.');
      onSaved();
    } else {
      notify('error', 'Failed to save animation settings.');
    }
  };

  return (
    <form onSubmit={save} className="os-panel p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--os-border)' }}>
        <div>
          <h1 className="font-mono text-lg font-bold">Animation Control Center</h1>
          <p className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
            Configure boot timing, real-time 3D motion, particle density, and accessibility policy.
          </p>
        </div>
        <button type="submit" className="flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
          <Save className="h-3.5 w-3.5" />
          <span>Publish Controls</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="border p-4 space-y-4" style={{ borderColor: 'var(--os-border)' }}>
          <div className="font-mono text-xs uppercase" style={{ color: 'var(--os-accent)' }}>Boot Sequence</div>
          <label className="flex items-center gap-2 font-mono text-xs">
            <input type="checkbox" checked={form.bootEnabled} onChange={(e) => setForm({ ...form, bootEnabled: e.target.checked })} />
            <span>Enable startup boot sequence</span>
          </label>
          <label className="block space-y-1.5 font-mono text-xs">
            <div className="flex justify-between">
              <span style={{ color: 'var(--os-text-muted)' }}>Boot Duration</span>
              <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{(form.bootDurationMs / 1000).toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min={1200}
              max={9000}
              step={200}
              value={form.bootDurationMs}
              onChange={(e) => setForm({ ...form, bootDurationMs: Number(e.target.value) })}
              className="w-full accent-[var(--os-accent)]"
            />
          </label>
          <label className="flex items-center gap-2 font-mono text-xs">
            <input type="checkbox" checked={form.defaultSoundEnabled} onChange={(e) => setForm({ ...form, defaultSoundEnabled: e.target.checked })} />
            <span>Enable startup audio by default (recommended off)</span>
          </label>
        </div>

        <div className="border p-4 space-y-4" style={{ borderColor: 'var(--os-border)' }}>
          <div className="font-mono text-xs uppercase" style={{ color: 'var(--os-accent)' }}>Motion &amp; Accessibility</div>
          <label className="block space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Animation Intensity</span>
            <select
              className={inputCls}
              style={inputStyle}
              value={form.animationIntensity}
              onChange={(e) => setForm({ ...form, animationIntensity: e.target.value as AnimationIntensity })}
            >
              <option value="minimal">Minimal</option>
              <option value="balanced">Balanced</option>
              <option value="cinematic">Cinematic</option>
            </select>
          </label>
          <label className="block space-y-1 font-mono text-xs">
            <span style={{ color: 'var(--os-text-muted)' }}>Reduced Motion Behavior</span>
            <select
              className={inputCls}
              style={inputStyle}
              value={form.reducedMotionMode}
              onChange={(e) => setForm({ ...form, reducedMotionMode: e.target.value as ReducedMotionPolicy })}
            >
              <option value="auto">Auto (Respect Browser Setting)</option>
              <option value="always">Always Reduced</option>
              <option value="off">Full Motion</option>
            </select>
          </label>
        </div>
      </div>

      <div className="border p-4 space-y-4" style={{ borderColor: 'var(--os-border)' }}>
        <div className="font-mono text-xs uppercase" style={{ color: 'var(--os-accent)' }}>3D Engine &amp; Background Particles</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <label className="block space-y-1.5 font-mono text-xs">
            <div className="flex justify-between">
              <span style={{ color: 'var(--os-text-muted)' }}>Particle Density</span>
              <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{form.particleDensity}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={form.particleDensity}
              onChange={(e) => setForm({ ...form, particleDensity: Number(e.target.value) })}
              className="w-full accent-[var(--os-accent)]"
            />
          </label>

          <label className="block space-y-1.5 font-mono text-xs">
            <div className="flex justify-between">
              <span style={{ color: 'var(--os-text-muted)' }}>3D Rotation Speed</span>
              <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{form.rotationSpeed}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={200}
              step={10}
              value={form.rotationSpeed}
              onChange={(e) => setForm({ ...form, rotationSpeed: Number(e.target.value) })}
              className="w-full accent-[var(--os-accent)]"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6 font-mono text-xs pt-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.enableAnimations} onChange={(e) => setForm({ ...form, enableAnimations: e.target.checked })} />
            <span>Global animations enabled</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.neuralMovement} onChange={(e) => setForm({ ...form, neuralMovement: e.target.checked })} />
            <span>Neural-network &amp; 3D movement</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.matrixBackground} onChange={(e) => setForm({ ...form, matrixBackground: e.target.checked })} />
            <span>Background particle grid</span>
          </label>
        </div>
      </div>
    </form>
  );
}

function AppearanceManager({
  settings,
  activityLog,
  onSaved,
  notify,
}: {
  settings: WebsiteSettingsData;
  activityLog: ActivityEntry[];
  onSaved: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [form, setForm] = useState({
    ...settings,
    bootLinesText: settings.bootLines.join('\n'),
    sectionOrder: resolveSectionOrder(settings.sectionOrder),
  });
  const [newAct, setNewAct] = useState({
    activityDate: new Date().toISOString().slice(0, 10),
    count: 1,
    note: '',
  });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(buildSettingsPayload(form)),
    });
    if (res.ok) {
      notify('success', 'Appearance and section order published.');
      onSaved();
    } else {
      notify('error', 'Failed to save appearance settings.');
    }
  };

  const addActivity = async () => {
    const res = await authFetch('/api/admin/activity', {
      method: 'POST',
      body: JSON.stringify({
        activityDate: newAct.activityDate,
        count: Number(newAct.count),
        source: 'manual',
        note: newAct.note,
      }),
    });
    if (res.ok) {
      setNewAct({ ...newAct, note: '' });
      notify('success', 'Activity entry saved.');
      onSaved();
    } else {
      notify('error', 'Invalid activity entry.');
    }
  };

  const deleteActivity = async (id: number) => {
    const res = await authFetch(`/api/admin/activity/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('success', 'Activity entry removed.');
      onSaved();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={save} className="os-panel p-6 space-y-5">
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--os-border)' }}>
          <h1 className="font-mono text-lg font-bold">Website Appearance &amp; Section Order</h1>
          <button type="submit" className="px-4 py-2 font-mono text-xs font-semibold cursor-pointer" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
            Publish Settings
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={inputCls} style={inputStyle} value={form.siteTitle} onChange={(e) => setForm({ ...form, siteTitle: e.target.value })} />
          <input className={inputCls} style={inputStyle} value={form.systemVersion} onChange={(e) => setForm({ ...form, systemVersion: e.target.value })} />
          <select className={inputCls} style={inputStyle} value={form.defaultTheme} onChange={(e) => setForm({ ...form, defaultTheme: e.target.value as ThemeId })}>
            <option value="emerald">Emerald Terminal</option>
            <option value="amber">Amber Research</option>
            <option value="monochrome">Monochrome Command</option>
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={inputCls} style={inputStyle} placeholder="Boot title" value={form.bootTitle} onChange={(e) => setForm({ ...form, bootTitle: e.target.value })} />
          <input className={inputCls} style={inputStyle} placeholder="Boot subtitle" value={form.bootSubtitle} onChange={(e) => setForm({ ...form, bootSubtitle: e.target.value })} />
        </div>
        <div className="space-y-1">
          <div className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>Sequential Boot Stages (one per line)</div>
          <textarea className={inputCls} style={inputStyle} rows={6} value={form.bootLinesText} onChange={(e) => setForm({ ...form, bootLinesText: e.target.value })} />
        </div>

        {/* Section Order & Visibility */}
        <div className="border-t pt-4 space-y-3" style={{ borderColor: 'var(--os-border)' }}>
          <div className="font-mono text-xs uppercase" style={{ color: 'var(--os-accent)' }}>
            Homepage Section Order &amp; Visibility (001 Developer Profile stays pinned first)
          </div>
          <div className="space-y-1.5">
            {form.sectionOrder.map((key, idx) => {
              const visible = form.visibleSections[key] !== false;
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 border px-3 py-2 font-mono text-xs"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
                >
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          visibleSections: { ...form.visibleSections, [key]: e.target.checked },
                        })
                      }
                    />
                    <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>
                      {String(idx + 2).padStart(3, '0')}
                    </span>
                    <span style={{ color: visible ? 'var(--os-text)' : 'var(--os-text-dim)' }}>
                      {SECTION_LABELS[key] || key}
                    </span>
                  </label>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setForm({ ...form, sectionOrder: moveSectionOrder(form.sectionOrder, idx, -1) })}
                      aria-label={`Move ${SECTION_LABELS[key]} up`}
                      className="border p-1 disabled:opacity-30 cursor-pointer"
                      style={{ borderColor: 'var(--os-border-strong)' }}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.sectionOrder.length - 1}
                      onClick={() => setForm({ ...form, sectionOrder: moveSectionOrder(form.sectionOrder, idx, 1) })}
                      aria-label={`Move ${SECTION_LABELS[key]} down`}
                      className="border p-1 disabled:opacity-30 cursor-pointer"
                      style={{ borderColor: 'var(--os-border-strong)' }}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </form>

      {/* Contribution / Activity Log Manager */}
      <div className="os-panel p-6 space-y-4">
        <div className="font-mono text-sm font-bold">Contribution Map / Activity Log ({activityLog.length} entries)</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="date"
            className={inputCls}
            style={inputStyle}
            value={newAct.activityDate}
            onChange={(e) => setNewAct({ ...newAct, activityDate: e.target.value })}
          />
          <input
            type="number"
            min={0}
            max={100}
            className={inputCls}
            style={inputStyle}
            value={newAct.count}
            onChange={(e) => setNewAct({ ...newAct, count: Number(e.target.value) })}
          />
          <input
            className={inputCls}
            style={inputStyle}
            placeholder="Optional note"
            value={newAct.note}
            onChange={(e) => setNewAct({ ...newAct, note: e.target.value })}
          />
          <button
            type="button"
            onClick={() => void addActivity()}
            className="flex items-center justify-center gap-1 border px-3 py-2 font-mono text-xs cursor-pointer"
            style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save Entry</span>
          </button>
        </div>

        <div className="max-h-56 overflow-y-auto os-scroll space-y-1">
          {activityLog.slice(0, 30).map((entry) => (
            <div key={entry.id} className="flex items-center justify-between gap-2 border px-3 py-1.5 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
              <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>{entry.activityDate}</span>
              <span className="tabular-nums">count: {entry.count}</span>
              <span className="truncate flex-1 text-right" style={{ color: 'var(--os-text-muted)' }}>{entry.note || entry.source}</span>
              <button type="button" onClick={() => void deleteActivity(entry.id)} className="text-[var(--os-danger)] cursor-pointer p-1" aria-label={`Delete ${entry.activityDate}`}>
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
