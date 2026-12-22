import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { AchievementData, ExperienceData } from '../../../types/portfolio';
import { isSafeUrl, sanitizeCsvLine } from '../../../utils/validation';
import { AssetUploadButton } from '../AssetUploadButton';
import {
  AdminSectionHeader,
  ConfirmDialog,
  EmptyState,
  StatusBadge,
  adminInputCls,
  adminInputStyle,
} from '../AdminPrimitives';

interface AchievementsExperienceModuleProps {
  achievements: AchievementData[];
  experiences: ExperienceData[];
  notify: (kind: 'success' | 'error', text: string) => void;
  onChanged: () => void;
}

const ACHIEVEMENT_CATEGORIES = [
  'Academic Achievement',
  'Technical Achievement',
  'Research Achievement',
  'Certification',
  'Hackathon',
  'Competition',
  'Award',
  'Other',
];

const EXPERIENCE_CATEGORIES = [
  'Professional Experience',
  'Internship',
  'Research Experience',
  'Academic Experience',
  'Project Experience',
  'Volunteering',
  'Other',
];

const EXPERIENCE_TYPES = [
  'Full-time',
  'Internship',
  'Research',
  'Freelance',
  'Contract',
  'Open Source',
  'Volunteer',
];

function emptyAchievement(nextOrder: number): AchievementData {
  return {
    id: 0,
    title: '',
    issuer: '',
    kind: 'Certification',
    dateLabel: '',
    credentialId: '',
    description: '',
    documentUrl: '',
    verifyUrl: '',
    additionalInfo: '',
    featured: false,
    isPublished: true,
    sortOrder: nextOrder,
  };
}

function emptyExperience(nextOrder: number): ExperienceData {
  return {
    id: 0,
    role: '',
    organization: '',
    experienceType: 'Internship',
    experienceCategory: 'Professional Experience',
    location: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    description: '',
    responsibilities: [],
    technologies: [],
    documentUrl: '',
    organizationUrl: '',
    sortOrder: nextOrder,
    isPublished: true,
  };
}

export function AchievementsExperienceModule({
  achievements,
  experiences,
  notify,
  onChanged,
}: AchievementsExperienceModuleProps) {
  const [subTab, setSubTab] = useState<'achievements' | 'experiences'>('achievements');
  const [busy, setBusy] = useState(false);

  const [achDraft, setAchDraft] = useState<AchievementData>(() => emptyAchievement(achievements.length + 1));
  const [expDraft, setExpDraft] = useState<ExperienceData>(() => emptyExperience(experiences.length + 1));
  const [expRespText, setExpRespText] = useState('');
  const [expTechCsv, setExpTechCsv] = useState('');

  // Filters for Achievements & Experiences lists
  const [achSearch, setAchSearch] = useState('');
  const [achCategoryFilter, setAchCategoryFilter] = useState('ALL');
  const [achStatusFilter, setAchStatusFilter] = useState<'ALL' | 'published' | 'unpublished'>('ALL');
  const [expSearch, setExpSearch] = useState('');
  const [expCategoryFilter, setExpCategoryFilter] = useState('ALL');
  const [expStatusFilter, setExpStatusFilter] = useState<'ALL' | 'published' | 'unpublished'>('ALL');

  const [assetMimeMap, setAssetMimeMap] = useState<Record<string, string>>({});
  const [previewUrl, setPreviewUrl] = useState<{ title: string; url: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'achievement'; item: AchievementData }
    | { kind: 'experience'; item: ExperienceData }
    | null
  >(null);

  useEffect(() => {
    let active = true;
    authFetch('/api/admin/media')
      .then(async (res) => {
        if (!res.ok) return;
        const rows = (await res.json()) as Array<{ id: string; mimeType: string }>;
        if (!active || !Array.isArray(rows)) return;
        const next: Record<string, string> = {};
        for (const r of rows) {
          next[`/api/assets/${r.id}`] = r.mimeType;
        }
        setAssetMimeMap((prev) => ({ ...next, ...prev }));
      })
      .catch(() => {
        // Non-fatal fallback to URL inspection
      });
    return () => {
      active = false;
    };
  }, [achievements.length, experiences.length]);

  const metrics = useMemo(() => {
    const publishedAch = achievements.filter((a) => a.isPublished).length;
    const draftAch = achievements.length - publishedAch;
    const publishedExp = experiences.filter((e) => e.isPublished).length;
    const draftExp = experiences.length - publishedExp;
    const activeRoles = experiences.filter((e) => e.isCurrent).length;
    const docsCount =
      achievements.filter((a) => Boolean(a.documentUrl)).length +
      experiences.filter((e) => Boolean(e.documentUrl)).length;
    return {
      totalAch: achievements.length,
      published: publishedAch + publishedExp,
      drafts: draftAch + draftExp,
      totalExp: experiences.length,
      activeRoles,
      docsCount,
    };
  }, [achievements, experiences]);

  const sortedAchievements = useMemo(
    () => [...achievements].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
    [achievements],
  );

  const achFiltersActive =
    achSearch.trim().length > 0 || achCategoryFilter !== 'ALL' || achStatusFilter !== 'ALL';

  const filteredAchievements = useMemo(() => {
    const q = achSearch.trim().toLowerCase();
    return sortedAchievements.filter((item) => {
      if (achCategoryFilter !== 'ALL' && item.kind !== achCategoryFilter) return false;
      if (achStatusFilter === 'published' && !item.isPublished) return false;
      if (achStatusFilter === 'unpublished' && item.isPublished) return false;
      if (!q) return true;
      return [
        item.title,
        item.issuer,
        item.kind,
        item.credentialId,
        item.dateLabel,
        item.description,
        item.additionalInfo ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [sortedAchievements, achSearch, achCategoryFilter, achStatusFilter]);

  const sortedExperiences = useMemo(
    () =>
      [...experiences].sort((a, b) => {
        if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
        return a.sortOrder - b.sortOrder || b.startDate.localeCompare(a.startDate);
      }),
    [experiences],
  );

  const expFiltersActive =
    expSearch.trim().length > 0 || expCategoryFilter !== 'ALL' || expStatusFilter !== 'ALL';

  const filteredExperiences = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return sortedExperiences.filter((item) => {
      const cat = item.experienceCategory || 'Professional Experience';
      if (expCategoryFilter !== 'ALL' && cat !== expCategoryFilter) return false;
      if (expStatusFilter === 'published' && !item.isPublished) return false;
      if (expStatusFilter === 'unpublished' && item.isPublished) return false;
      if (!q) return true;
      return [
        item.role,
        item.organization,
        cat,
        item.experienceType,
        item.location,
        item.description,
        ...(item.technologies ?? []),
        ...(item.responsibilities ?? []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [sortedExperiences, expSearch, expCategoryFilter, expStatusFilter]);

  const saveAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const url = achDraft.id ? `/api/admin/achievements/${achDraft.id}` : '/api/admin/achievements';
      const res = await authFetch(url, {
        method: achDraft.id ? 'PUT' : 'POST',
        body: JSON.stringify({
          title: achDraft.title,
          issuer: achDraft.issuer,
          kind: achDraft.kind,
          dateLabel: achDraft.dateLabel,
          credentialId: achDraft.credentialId,
          description: achDraft.description,
          documentUrl: achDraft.documentUrl,
          verifyUrl: achDraft.verifyUrl,
          additionalInfo: achDraft.additionalInfo ?? '',
          featured: Boolean(achDraft.featured),
          isPublished: achDraft.isPublished,
          sortOrder: Number(achDraft.sortOrder),
        }),
      });
      if (res.ok) {
        notify('success', achDraft.id ? 'Achievement updated.' : 'Achievement created.');
        setAchDraft(emptyAchievement(achievements.length + 2));
        onChanged();
      } else {
        const err = (await res.json()) as { error?: string };
        notify('error', err.error || 'Could not save achievement.');
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleAchPublish = async (item: AchievementData) => {
    const res = await authFetch(`/api/admin/achievements/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...item, isPublished: !item.isPublished }),
    });
    if (res.ok) {
      notify('success', !item.isPublished ? 'Achievement published.' : 'Achievement moved to draft.');
      onChanged();
    } else {
      notify('error', 'Failed to update publish state.');
    }
  };

  const moveAchievement = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sortedAchievements.length) return;
    const current = sortedAchievements[index];
    const swap = sortedAchievements[targetIdx];
    await Promise.all([
      authFetch(`/api/admin/achievements/${current.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...current, sortOrder: swap.sortOrder === current.sortOrder ? targetIdx + 1 : swap.sortOrder }),
      }),
      authFetch(`/api/admin/achievements/${swap.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...swap, sortOrder: swap.sortOrder === current.sortOrder ? index + 1 : current.sortOrder }),
      }),
    ]);
    onChanged();
  };

  const saveExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const url = expDraft.id ? `/api/admin/experiences/${expDraft.id}` : '/api/admin/experiences';
      const res = await authFetch(url, {
        method: expDraft.id ? 'PUT' : 'POST',
        body: JSON.stringify({
          role: expDraft.role,
          organization: expDraft.organization,
          experienceType: expDraft.experienceType,
          experienceCategory: expDraft.experienceCategory || 'Professional Experience',
          location: expDraft.location,
          startDate: expDraft.startDate,
          endDate: expDraft.isCurrent ? '' : expDraft.endDate,
          isCurrent: expDraft.isCurrent,
          description: expDraft.description,
          responsibilities: expRespText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          technologies: sanitizeCsvLine(expTechCsv),
          documentUrl: expDraft.documentUrl,
          organizationUrl: expDraft.organizationUrl,
          sortOrder: Number(expDraft.sortOrder),
          isPublished: expDraft.isPublished,
        }),
      });
      if (res.ok) {
        notify('success', expDraft.id ? 'Experience updated.' : 'Experience created.');
        setExpDraft(emptyExperience(experiences.length + 2));
        setExpRespText('');
        setExpTechCsv('');
        onChanged();
      } else {
        const err = (await res.json()) as { error?: string };
        notify('error', err.error || 'Could not save experience.');
      }
    } finally {
      setBusy(false);
    }
  };

  const editExperience = (item: ExperienceData) => {
    setSubTab('experiences');
    setExpDraft({ ...item, experienceCategory: item.experienceCategory || 'Professional Experience' });
    setExpRespText((item.responsibilities ?? []).join('\n'));
    setExpTechCsv((item.technologies ?? []).join(', '));
  };

  const toggleExpPublish = async (item: ExperienceData) => {
    const res = await authFetch(`/api/admin/experiences/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...item, isPublished: !item.isPublished }),
    });
    if (res.ok) {
      notify('success', !item.isPublished ? 'Experience published.' : 'Experience moved to draft.');
      onChanged();
    } else {
      notify('error', 'Failed to update publish state.');
    }
  };

  const moveExperience = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sortedExperiences.length) return;
    const current = sortedExperiences[index];
    const swap = sortedExperiences[targetIdx];
    await Promise.all([
      authFetch(`/api/admin/experiences/${current.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...current, sortOrder: swap.sortOrder === current.sortOrder ? targetIdx + 1 : swap.sortOrder }),
      }),
      authFetch(`/api/admin/experiences/${swap.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...swap, sortOrder: swap.sortOrder === current.sortOrder ? index + 1 : current.sortOrder }),
      }),
    ]);
    onChanged();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const endpoint =
        deleteTarget.kind === 'achievement'
          ? `/api/admin/achievements/${deleteTarget.item.id}`
          : `/api/admin/experiences/${deleteTarget.item.id}`;
      const res = await authFetch(endpoint, { method: 'DELETE' });
      if (res.ok) {
        notify('success', deleteTarget.kind === 'achievement' ? 'Achievement deleted.' : 'Experience deleted.');
        setDeleteTarget(null);
        onChanged();
      } else {
        notify('error', 'Delete operation failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const isPdfUrl = (url: string) => {
    const knownMime = assetMimeMap[url];
    if (knownMime) return knownMime === 'application/pdf';
    return url.toLowerCase().includes('.pdf') || url.toLowerCase().includes('application/pdf');
  };

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Achievements & Experience"
        description="Manage credentials, hackathons, awards, and work/research experience independently. Published records sync live into the public Journey timeline."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setSubTab('achievements');
                setAchDraft(emptyAchievement(achievements.length + 1));
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Achievement</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('experiences');
                setExpDraft(emptyExperience(experiences.length + 1));
                setExpRespText('');
                setExpTechCsv('');
              }}
              className="inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Experience</span>
            </button>
          </>
        }
      />

      {/* Overview Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Achievements', value: metrics.totalAch },
          { label: 'Experiences', value: metrics.totalExp },
          { label: 'Active Roles', value: metrics.activeRoles },
          { label: 'Published', value: metrics.published },
          { label: 'Drafts', value: metrics.drafts },
          { label: 'Uploaded Docs', value: metrics.docsCount },
        ].map((stat) => (
          <div key={stat.label} className="os-panel p-3.5">
            <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>
              {stat.value}
            </div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.05em]" style={{ color: 'var(--os-text-muted)' }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Internal Section Tabs */}
      <div className="flex items-center gap-2 border-b" style={{ borderColor: 'var(--os-border)' }}>
        <button
          type="button"
          onClick={() => setSubTab('achievements')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-xs border-b-2 cursor-pointer"
          style={{
            borderColor: subTab === 'achievements' ? 'var(--os-accent)' : 'transparent',
            color: subTab === 'achievements' ? 'var(--os-accent)' : 'var(--os-text-muted)',
          }}
        >
          <Award className="h-3.5 w-3.5" />
          <span>Achievements &amp; Certifications ({achievements.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('experiences')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 font-mono text-xs border-b-2 cursor-pointer"
          style={{
            borderColor: subTab === 'experiences' ? 'var(--os-accent)' : 'transparent',
            color: subTab === 'experiences' ? 'var(--os-accent)' : 'var(--os-text-muted)',
          }}
        >
          <Briefcase className="h-3.5 w-3.5" />
          <span>Professional &amp; Research Experience ({experiences.length})</span>
        </button>
      </div>

      {/* ACHIEVEMENTS TAB */}
      {subTab === 'achievements' && (
        <div className="space-y-6">
          <form onSubmit={saveAchievement} className="os-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-sm font-semibold">
                {achDraft.id ? `Edit Achievement: ${achDraft.title}` : 'Create Achievement'}
              </h2>
              {achDraft.id > 0 && (
                <button
                  type="button"
                  onClick={() => setAchDraft(emptyAchievement(achievements.length + 1))}
                  className="font-mono text-xs underline cursor-pointer"
                  style={{ color: 'var(--os-text-muted)' }}
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="space-y-1 font-mono text-xs sm:col-span-2">
                <span style={{ color: 'var(--os-text-muted)' }}>Title</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. Winner — National AI Hackathon"
                  required
                  value={achDraft.title}
                  onChange={(e) => setAchDraft({ ...achDraft, title: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Category</span>
                <select
                  className={adminInputCls}
                  style={adminInputStyle}
                  value={achDraft.kind}
                  onChange={(e) => setAchDraft({ ...achDraft, kind: e.target.value })}
                >
                  {ACHIEVEMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {!ACHIEVEMENT_CATEGORIES.includes(achDraft.kind) && achDraft.kind && (
                    <option value={achDraft.kind}>{achDraft.kind}</option>
                  )}
                </select>
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Issuing Organization</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. IEEE / Coursera"
                  required
                  value={achDraft.issuer}
                  onChange={(e) => setAchDraft({ ...achDraft, issuer: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Date Label</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. May 2026"
                  value={achDraft.dateLabel}
                  onChange={(e) => setAchDraft({ ...achDraft, dateLabel: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Credential ID</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="Optional ID"
                  value={achDraft.credentialId}
                  onChange={(e) => setAchDraft({ ...achDraft, credentialId: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs sm:col-span-2">
                <span style={{ color: 'var(--os-text-muted)' }}>Verification URL</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="https://..."
                  value={achDraft.verifyUrl}
                  onChange={(e) => setAchDraft({ ...achDraft, verifyUrl: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Display Order</span>
                <input
                  type="number"
                  min={0}
                  className={adminInputCls}
                  style={adminInputStyle}
                  value={achDraft.sortOrder}
                  onChange={(e) => setAchDraft({ ...achDraft, sortOrder: Number(e.target.value) })}
                />
              </label>
            </div>

            <label className="block space-y-1 font-mono text-xs">
              <span style={{ color: 'var(--os-text-muted)' }}>Description</span>
              <textarea
                rows={2}
                className={adminInputCls}
                style={adminInputStyle}
                value={achDraft.description}
                onChange={(e) => setAchDraft({ ...achDraft, description: e.target.value })}
              />
            </label>

            <label className="block space-y-1 font-mono text-xs">
              <span style={{ color: 'var(--os-text-muted)' }}>Additional Information (ranking, team, notes)</span>
              <input
                className={adminInputCls}
                style={adminInputStyle}
                value={achDraft.additionalInfo ?? ''}
                onChange={(e) => setAchDraft({ ...achDraft, additionalInfo: e.target.value })}
              />
            </label>

            <div className="border p-3 space-y-2" style={{ borderColor: 'var(--os-border)' }}>
              <div className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                Certificate / Supporting Document (PNG, JPEG, WebP, or PDF — max 4 MB)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AssetUploadButton
                  label={achDraft.documentUrl ? 'Replace File' : 'Upload Certificate'}
                  category="certificate"
                  onUploaded={(url, mimeType) => {
                    if (mimeType) setAssetMimeMap((prev) => ({ ...prev, [url]: mimeType }));
                    setAchDraft((prev) => ({ ...prev, documentUrl: url }));
                  }}
                />
                <input
                  className={`${adminInputCls} flex-1 min-w-[180px]`}
                  style={adminInputStyle}
                  placeholder="/api/assets/... or https://..."
                  value={achDraft.documentUrl}
                  onChange={(e) => setAchDraft({ ...achDraft, documentUrl: e.target.value })}
                />
                {achDraft.documentUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewUrl({ title: achDraft.title || 'Certificate Preview', url: achDraft.documentUrl })}
                      className="inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-accent)]"
                      style={{ borderColor: 'var(--os-border-strong)' }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <a
                      href={achDraft.documentUrl}
                      download
                      className="inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-xs hover:border-[var(--os-accent)]"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setAchDraft({ ...achDraft, documentUrl: '' })}
                      className="border px-2.5 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-danger)]"
                      style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={achDraft.isPublished}
                    onChange={(e) => setAchDraft({ ...achDraft, isPublished: e.target.checked })}
                  />
                  <span>Published on public portfolio</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(achDraft.featured)}
                    onChange={(e) => setAchDraft({ ...achDraft, featured: e.target.checked })}
                  />
                  <span>Featured achievement</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
              >
                <Save className="h-3.5 w-3.5" />
                <span>{achDraft.id ? 'Update Achievement' : 'Create Achievement'}</span>
              </button>
            </div>
          </form>

          {sortedAchievements.length > 0 && (
            <div className="os-panel p-3 flex flex-wrap items-center gap-2.5 font-mono text-xs">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'var(--os-text-dim)' }} />
                <input
                  type="search"
                  className={`${adminInputCls} pl-8`}
                  style={adminInputStyle}
                  placeholder="Search title, issuer, credential ID..."
                  value={achSearch}
                  onChange={(e) => setAchSearch(e.target.value)}
                  data-testid="achievements-search-input"
                />
              </div>
              <select
                className={`${adminInputCls} w-auto min-w-[170px]`}
                style={adminInputStyle}
                value={achCategoryFilter}
                onChange={(e) => setAchCategoryFilter(e.target.value)}
                aria-label="Filter achievements by category"
                data-testid="achievements-category-filter"
              >
                <option value="ALL">All categories</option>
                {ACHIEVEMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                className={`${adminInputCls} w-auto min-w-[140px]`}
                style={adminInputStyle}
                value={achStatusFilter}
                onChange={(e) => setAchStatusFilter(e.target.value as 'ALL' | 'published' | 'unpublished')}
                aria-label="Filter achievements by status"
                data-testid="achievements-status-filter"
              >
                <option value="ALL">All status</option>
                <option value="published">Published</option>
                <option value="unpublished">Unpublished</option>
              </select>
              {achFiltersActive && (
                <button
                  type="button"
                  onClick={() => {
                    setAchSearch('');
                    setAchCategoryFilter('ALL');
                    setAchStatusFilter('ALL');
                  }}
                  className="border px-2.5 py-1.5 cursor-pointer hover:border-[var(--os-accent)]"
                  style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                >
                  Clear
                </button>
              )}
              <span className="ml-auto text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                Showing {filteredAchievements.length} of {sortedAchievements.length}
              </span>
            </div>
          )}

          {sortedAchievements.length === 0 ? (
            <EmptyState
              title="No achievements yet"
              message="Add your first award, hackathon, research milestone, or certification above."
            />
          ) : filteredAchievements.length === 0 ? (
            <EmptyState
              title="No achievements match your filters"
              message="Try clearing the search query or choosing a different category or status filter."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAchievements.map((item, idx) => {
                const safeDocUrl = item.documentUrl && isSafeUrl(item.documentUrl) ? item.documentUrl : '';
                const safeVerifyUrl = item.verifyUrl && isSafeUrl(item.verifyUrl) ? item.verifyUrl : '';
                const isPdf = safeDocUrl ? isPdfUrl(safeDocUrl) : false;
                return (
                  <article
                    key={item.id}
                    data-testid={`achievement-card-${item.id}`}
                    className="os-panel p-4 flex flex-col justify-between gap-4 font-mono text-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone="active">{item.kind}</StatusBadge>
                            {item.featured && (
                              <StatusBadge tone="active">
                                <Star className="h-2.5 w-2.5 mr-1" /> Featured
                              </StatusBadge>
                            )}
                            <StatusBadge tone={item.isPublished ? 'active' : 'muted'}>
                              {item.isPublished ? 'Published' : 'Draft'}
                            </StatusBadge>
                          </div>
                          <h3 className="text-sm font-semibold leading-snug break-words" style={{ color: 'var(--os-text)' }}>
                            {item.title}
                          </h3>
                          <div className="text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                            {item.issuer}
                            {item.dateLabel ? ` · ${item.dateLabel}` : ''}
                            {item.credentialId ? ` · ID: ${item.credentialId}` : ''}
                          </div>
                        </div>

                        {safeDocUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewUrl({ title: item.title, url: safeDocUrl })}
                            className="shrink-0 w-16 h-12 border overflow-hidden flex items-center justify-center cursor-pointer hover:border-[var(--os-accent)]"
                            style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}
                            title="Preview certificate"
                          >
                            {isPdf ? (
                              <FileText className="h-5 w-5" style={{ color: 'var(--os-accent)' }} />
                            ) : (
                              <img
                                src={safeDocUrl}
                                alt={`${item.title} certificate`}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </button>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-[11px] leading-relaxed font-sans line-clamp-3" style={{ color: 'var(--os-text-muted)' }}>
                          {item.description}
                        </p>
                      )}

                      {item.additionalInfo && (
                        <div className="text-[11px] border-l-2 pl-2.5" style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-dim)' }}>
                          {item.additionalInfo}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--os-border)' }}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {safeVerifyUrl && (
                          <a
                            href={safeVerifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 border px-2 py-1 text-[11px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                            title="Open verification link"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Verify</span>
                          </a>
                        )}
                        {safeDocUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() => setPreviewUrl({ title: item.title, url: safeDocUrl })}
                              className="inline-flex items-center gap-1 border px-2 py-1 text-[11px] cursor-pointer hover:border-[var(--os-accent)]"
                              style={{ borderColor: 'var(--os-border-strong)' }}
                              title="Preview certificate"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Preview</span>
                            </button>
                            <a
                              href={safeDocUrl}
                              download
                              className="border p-1.5 hover:border-[var(--os-accent)]"
                              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                              title="Download certificate"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          disabled={achFiltersActive || idx === 0}
                          onClick={() => void moveAchievement(idx, -1)}
                          className="border p-1.5 cursor-pointer disabled:opacity-30"
                          style={{ borderColor: 'var(--os-border-strong)' }}
                          aria-label={`Move ${item.title} up`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={achFiltersActive || idx === sortedAchievements.length - 1}
                          onClick={() => void moveAchievement(idx, 1)}
                          className="border p-1.5 cursor-pointer disabled:opacity-30"
                          style={{ borderColor: 'var(--os-border-strong)' }}
                          aria-label={`Move ${item.title} down`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleAchPublish(item)}
                          className="border px-2 py-1 text-[11px] cursor-pointer hover:border-[var(--os-accent)]"
                          style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                        >
                          {item.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAchDraft({ ...item, additionalInfo: item.additionalInfo ?? '', featured: Boolean(item.featured) })}
                          className="border px-2.5 py-1 text-[11px] cursor-pointer hover:border-[var(--os-accent)]"
                          style={{ borderColor: 'var(--os-border-strong)' }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'achievement', item })}
                          className="border p-1.5 cursor-pointer hover:border-[var(--os-danger)]"
                          style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* EXPERIENCES TAB */}
      {subTab === 'experiences' && (
        <div className="space-y-6">
          <form onSubmit={saveExperience} className="os-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-sm font-semibold">
                {expDraft.id ? `Edit Experience: ${expDraft.role}` : 'Create Experience'}
              </h2>
              {expDraft.id > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExpDraft(emptyExperience(experiences.length + 1));
                    setExpRespText('');
                    setExpTechCsv('');
                  }}
                  className="font-mono text-xs underline cursor-pointer"
                  style={{ color: 'var(--os-text-muted)' }}
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Role / Title</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. Research Intern"
                  required
                  value={expDraft.role}
                  onChange={(e) => setExpDraft({ ...expDraft, role: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Organization / Company</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. AI Research Lab"
                  required
                  value={expDraft.organization}
                  onChange={(e) => setExpDraft({ ...expDraft, organization: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Experience Category</span>
                <select
                  className={adminInputCls}
                  style={adminInputStyle}
                  value={expDraft.experienceCategory || 'Professional Experience'}
                  onChange={(e) => setExpDraft({ ...expDraft, experienceCategory: e.target.value })}
                >
                  {EXPERIENCE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {expDraft.experienceCategory && !EXPERIENCE_CATEGORIES.includes(expDraft.experienceCategory) && (
                    <option value={expDraft.experienceCategory}>{expDraft.experienceCategory}</option>
                  )}
                </select>
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Employment Type</span>
                <select
                  className={adminInputCls}
                  style={adminInputStyle}
                  value={expDraft.experienceType}
                  onChange={(e) => setExpDraft({ ...expDraft, experienceType: e.target.value })}
                >
                  {EXPERIENCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Location / Remote</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. Kolkata / Remote"
                  value={expDraft.location}
                  onChange={(e) => setExpDraft({ ...expDraft, location: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Start Date</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="e.g. Jan 2026"
                  required
                  value={expDraft.startDate}
                  onChange={(e) => setExpDraft({ ...expDraft, startDate: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>End Date</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder={expDraft.isCurrent ? 'Present' : 'e.g. Jun 2026'}
                  disabled={expDraft.isCurrent}
                  value={expDraft.isCurrent ? '' : expDraft.endDate}
                  onChange={(e) => setExpDraft({ ...expDraft, endDate: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs sm:col-span-2">
                <span style={{ color: 'var(--os-text-muted)' }}>Organization URL</span>
                <input
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="https://..."
                  value={expDraft.organizationUrl}
                  onChange={(e) => setExpDraft({ ...expDraft, organizationUrl: e.target.value })}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Sort Order</span>
                <input
                  type="number"
                  min={0}
                  className={adminInputCls}
                  style={adminInputStyle}
                  value={expDraft.sortOrder}
                  onChange={(e) => setExpDraft({ ...expDraft, sortOrder: Number(e.target.value) })}
                />
              </label>
            </div>

            <label className="block space-y-1 font-mono text-xs">
              <span style={{ color: 'var(--os-text-muted)' }}>Summary Description</span>
              <textarea
                rows={2}
                className={adminInputCls}
                style={adminInputStyle}
                value={expDraft.description}
                onChange={(e) => setExpDraft({ ...expDraft, description: e.target.value })}
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Responsibilities (one per line)</span>
                <textarea
                  rows={4}
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder={'Built inference pipeline...\nPublished benchmark evaluation...'}
                  value={expRespText}
                  onChange={(e) => setExpRespText(e.target.value)}
                />
              </label>
              <label className="space-y-1 font-mono text-xs">
                <span style={{ color: 'var(--os-text-muted)' }}>Technologies Used (comma-separated)</span>
                <textarea
                  rows={4}
                  className={adminInputCls}
                  style={adminInputStyle}
                  placeholder="Python, PyTorch, TypeScript, PostgreSQL"
                  value={expTechCsv}
                  onChange={(e) => setExpTechCsv(e.target.value)}
                />
              </label>
            </div>

            <div className="border p-3 space-y-2" style={{ borderColor: 'var(--os-border)' }}>
              <div className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                Supporting Document / Offer Letter / Certificate (optional)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AssetUploadButton
                  label={expDraft.documentUrl ? 'Replace File' : 'Upload Document'}
                  category="certificate"
                  onUploaded={(url, mimeType) => {
                    if (mimeType) setAssetMimeMap((prev) => ({ ...prev, [url]: mimeType }));
                    setExpDraft((prev) => ({ ...prev, documentUrl: url }));
                  }}
                />
                <input
                  className={`${adminInputCls} flex-1 min-w-[180px]`}
                  style={adminInputStyle}
                  placeholder="/api/assets/... or https://..."
                  value={expDraft.documentUrl}
                  onChange={(e) => setExpDraft({ ...expDraft, documentUrl: e.target.value })}
                />
                {expDraft.documentUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewUrl({ title: expDraft.role || 'Document Preview', url: expDraft.documentUrl })}
                      className="inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-xs cursor-pointer"
                      style={{ borderColor: 'var(--os-border-strong)' }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <a
                      href={expDraft.documentUrl}
                      download
                      className="inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono text-xs"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setExpDraft({ ...expDraft, documentUrl: '' })}
                      className="border px-2.5 py-1.5 font-mono text-xs cursor-pointer"
                      style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={expDraft.isCurrent}
                    onChange={(e) => setExpDraft({ ...expDraft, isCurrent: e.target.checked })}
                  />
                  <span>Currently working here</span>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={expDraft.isPublished}
                    onChange={(e) => setExpDraft({ ...expDraft, isPublished: e.target.checked })}
                  />
                  <span>Published on public portfolio</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}
              >
                <Save className="h-3.5 w-3.5" />
                <span>{expDraft.id ? 'Update Experience' : 'Create Experience'}</span>
              </button>
            </div>
          </form>

          {sortedExperiences.length > 0 && (
            <div className="os-panel p-3 flex flex-wrap items-center gap-2.5 font-mono text-xs">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: 'var(--os-text-dim)' }} />
                <input
                  type="search"
                  className={`${adminInputCls} pl-8`}
                  style={adminInputStyle}
                  placeholder="Search role, organization, technology..."
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  data-testid="experiences-search-input"
                />
              </div>
              <select
                className={`${adminInputCls} w-auto min-w-[180px]`}
                style={adminInputStyle}
                value={expCategoryFilter}
                onChange={(e) => setExpCategoryFilter(e.target.value)}
                aria-label="Filter experiences by category"
                data-testid="experiences-category-filter"
              >
                <option value="ALL">All categories</option>
                {EXPERIENCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                className={`${adminInputCls} w-auto min-w-[140px]`}
                style={adminInputStyle}
                value={expStatusFilter}
                onChange={(e) => setExpStatusFilter(e.target.value as 'ALL' | 'published' | 'unpublished')}
                aria-label="Filter experiences by status"
                data-testid="experiences-status-filter"
              >
                <option value="ALL">All status</option>
                <option value="published">Published</option>
                <option value="unpublished">Unpublished</option>
              </select>
              {expFiltersActive && (
                <button
                  type="button"
                  onClick={() => {
                    setExpSearch('');
                    setExpCategoryFilter('ALL');
                    setExpStatusFilter('ALL');
                  }}
                  className="border px-2.5 py-1.5 cursor-pointer hover:border-[var(--os-accent)]"
                  style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                >
                  Clear
                </button>
              )}
              <span className="ml-auto text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                Showing {filteredExperiences.length} of {sortedExperiences.length}
              </span>
            </div>
          )}

          {sortedExperiences.length === 0 ? (
            <EmptyState
              title="No experience entries yet"
              message="Add internships, research roles, freelance work, or open-source positions above."
            />
          ) : filteredExperiences.length === 0 ? (
            <EmptyState
              title="No experience entries match your filters"
              message="Try clearing the search query or choosing a different category or status filter."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredExperiences.map((item, idx) => {
                const safeOrgUrl = item.organizationUrl && isSafeUrl(item.organizationUrl) ? item.organizationUrl : '';
                const safeDocUrl = item.documentUrl && isSafeUrl(item.documentUrl) ? item.documentUrl : '';
                const isPdf = safeDocUrl ? isPdfUrl(safeDocUrl) : false;
                return (
                  <article
                    key={item.id}
                    data-testid={`experience-card-${item.id}`}
                    className="os-panel p-4 flex flex-col justify-between gap-4 font-mono text-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone="active">{item.experienceCategory || 'Professional Experience'}</StatusBadge>
                            <StatusBadge tone="muted">{item.experienceType}</StatusBadge>
                            {item.isCurrent && <StatusBadge tone="active">Current</StatusBadge>}
                            <StatusBadge tone={item.isPublished ? 'active' : 'muted'}>
                              {item.isPublished ? 'Published' : 'Draft'}
                            </StatusBadge>
                          </div>
                          <h3 className="text-sm font-semibold leading-snug break-words" style={{ color: 'var(--os-text)' }}>
                            {item.role}
                          </h3>
                          <div className="text-[11px]" style={{ color: 'var(--os-accent)' }}>
                            {item.organization}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                            {item.startDate} — {item.isCurrent ? 'Present' : item.endDate || '—'}
                            {item.location ? ` · ${item.location}` : ''}
                          </div>
                        </div>

                        {safeDocUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewUrl({ title: item.role, url: safeDocUrl })}
                            className="shrink-0 w-16 h-12 border overflow-hidden flex items-center justify-center cursor-pointer hover:border-[var(--os-accent)]"
                            style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}
                            title="Preview document"
                          >
                            {isPdf ? (
                              <FileText className="h-5 w-5" style={{ color: 'var(--os-accent)' }} />
                            ) : (
                              <img
                                src={safeDocUrl}
                                alt={`${item.role} supporting document`}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </button>
                        )}
                      </div>

                      {item.description && (
                        <p className="text-[11px] leading-relaxed font-sans line-clamp-3" style={{ color: 'var(--os-text-muted)' }}>
                          {item.description}
                        </p>
                      )}

                      {(item.responsibilities ?? []).length > 0 && (
                        <ul className="space-y-1 text-[11px] font-sans list-disc list-inside" style={{ color: 'var(--os-text-dim)' }}>
                          {(item.responsibilities ?? []).slice(0, 3).map((resp, rIdx) => (
                            <li key={rIdx} className="truncate">{resp}</li>
                          ))}
                        </ul>
                      )}

                      {(item.technologies ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {(item.technologies ?? []).slice(0, 6).map((tech) => (
                            <span
                              key={tech}
                              className="border px-1.5 py-0.5 text-[10px]"
                              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--os-border)' }}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {safeOrgUrl && (
                          <a
                            href={safeOrgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 border px-2 py-1 text-[11px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                            title="Open organization link"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Link</span>
                          </a>
                        )}
                        {safeDocUrl && (
                          <>
                            <button
                              type="button"
                              onClick={() => setPreviewUrl({ title: item.role, url: safeDocUrl })}
                              className="inline-flex items-center gap-1 border px-2 py-1 text-[11px] cursor-pointer hover:border-[var(--os-accent)]"
                              style={{ borderColor: 'var(--os-border-strong)' }}
                              title="Preview document"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Preview</span>
                            </button>
                            <a
                              href={safeDocUrl}
                              download
                              className="border p-1.5 hover:border-[var(--os-accent)]"
                              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                              title="Download document"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          disabled={expFiltersActive || idx === 0}
                          onClick={() => void moveExperience(idx, -1)}
                          className="border p-1.5 cursor-pointer disabled:opacity-30"
                          style={{ borderColor: 'var(--os-border-strong)' }}
                          aria-label={`Move ${item.role} up`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={expFiltersActive || idx === sortedExperiences.length - 1}
                          onClick={() => void moveExperience(idx, 1)}
                          className="border p-1.5 cursor-pointer disabled:opacity-30"
                          style={{ borderColor: 'var(--os-border-strong)' }}
                          aria-label={`Move ${item.role} down`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleExpPublish(item)}
                          className="border px-2 py-1 text-[11px] cursor-pointer hover:border-[var(--os-accent)]"
                          style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                        >
                          {item.isPublished ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => editExperience(item)}
                          className="border px-2.5 py-1 text-[11px] cursor-pointer hover:border-[var(--os-accent)]"
                          style={{ borderColor: 'var(--os-border-strong)' }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'experience', item })}
                          className="border p-1.5 cursor-pointer hover:border-[var(--os-danger)]"
                          style={{ borderColor: 'var(--os-border)', color: 'var(--os-danger)' }}
                          aria-label={`Delete ${item.role}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Document Preview Modal */}
      {previewUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewUrl.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(4,7,6,0.86)' }}
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="w-full max-w-3xl border max-h-[88vh] flex flex-col"
            style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface-elevated)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-4 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
              <span style={{ color: 'var(--os-accent)' }}>{previewUrl.title}</span>
              <div className="flex items-center gap-2">
                <a
                  href={previewUrl.url}
                  download
                  className="inline-flex items-center gap-1 border px-2.5 py-1 text-[11px]"
                  style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                >
                  <Download className="h-3 w-3" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewUrl(null)}
                  className="p-1 cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center">
              {isPdfUrl(previewUrl.url) ? (
                <iframe
                  src={previewUrl.url}
                  title={previewUrl.title}
                  className="w-full h-[65vh] border-0 bg-white"
                />
              ) : (
                <img
                  src={previewUrl.url}
                  alt={previewUrl.title}
                  className="max-h-[65vh] max-w-full object-contain border"
                  style={{ borderColor: 'var(--os-border)' }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'achievement' ? 'Delete Achievement' : 'Delete Experience'}
        description={
          deleteTarget
            ? `Permanently delete "${
                deleteTarget.kind === 'achievement' ? deleteTarget.item.title : deleteTarget.item.role
              }"?`
            : ''
        }
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
