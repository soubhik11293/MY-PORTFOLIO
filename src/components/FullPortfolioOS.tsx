import { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Code2,
  CornerDownLeft,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileText,
  GitFork,
  Github,
  Globe,
  Layers,
  Mail,
  MapPin,
  Minus,
  Plus,
  Star,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AchievementData,
  ModuleId,
  ProjectData,
  PublicPortfolioPayload,
  ResearchData,
  SkillData,
  ThemeId,
} from '../types/portfolio';
import {
  isSectionVisible,
  resolveSectionOrder,
  type PortfolioSectionKey,
} from '../utils/sectionOrder';
import {
  buildSkillGraph,
  getRelatedSkillIds,
  inferResearchVizMode,
  normalizeSkillDomain,
  type ResearchVizMode,
} from '../utils/skillRelations';
import { IdentityPortrait } from './IdentityPortrait';
import { BarcodeMark } from './BarcodeMark';
import { ContributionHeatmap } from './ContributionHeatmap';
import { ProjectArchitecture } from './ProjectArchitecture';
import { SkillNetworkScene } from './three/SkillNetworkScene';
import { ResearchVizScene } from './three/ResearchVizScene';
import { HeroPointCloudScene } from './three/HeroPointCloudScene';
import { ContactGlobeScene } from './three/ContactGlobeScene';
import type { SceneMotionConfig } from './OSSceneEngine';
import { SafeImage } from './SafeImage';
import { SegmentedBar } from './SegmentedBar';
import { AnimatedNumber } from './AnimatedNumber';
import {
  executeTerminalCommand,
  getAutocompleteSuggestions,
  type TerminalLine,
} from '../utils/terminalEngine';
import { playKeyTick } from '../utils/sound';

interface FullPortfolioOSProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  soundEnabled: boolean;
  motionConfig: SceneMotionConfig;
  selectedProjectId: number | null;
  onSelectProject: (id: number | null) => void;
  onJumpSection: (sectionId: string) => void;
  onSwitchTheme: (theme: ThemeId) => void;
  onMatrixPulse: () => void;
  onDownloadCv: () => void;
}

export const SECTION_ID_BY_KEY: Record<PortfolioSectionKey | 'profile', string> = {
  profile: 'sec-profile',
  biography: 'sec-about',
  principles: 'sec-principles',
  metrics: 'sec-metrics',
  skills: 'sec-skills',
  journey: 'sec-journey',
  projects: 'sec-projects',
  research: 'sec-research',
  github: 'sec-activity',
  contact: 'sec-contact',
};

const PROJECT_CATEGORIES = [
  'All',
  'Artificial Intelligence',
  'Machine Learning',
  'Web Development',
  'Electronics',
  'Research',
  'Software Engineering',
];

function getSkillIcon(category: string) {
  const c = category.toLowerCase();
  if (c.includes('ai') || c.includes('machine') || c.includes('deep') || c.includes('neural') || c.includes('vision')) {
    return Cpu;
  }
  if (c.includes('data') || c.includes('sql') || c.includes('base') || c.includes('backend')) {
    return Database;
  }
  if (c.includes('web') || c.includes('front')) {
    return Globe;
  }
  if (c.includes('tool') || c.includes('dev')) {
    return Wrench;
  }
  if (c.includes('program') || c.includes('lang')) {
    return Code2;
  }
  return Terminal;
}

function EditorialHeading({
  kicker,
  title,
  summary,
  rightSlot,
}: {
  kicker: string;
  title: string;
  summary?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <div
          className="font-mono text-[11px] tracking-[0.12em] uppercase"
          style={{ color: 'var(--os-accent)' }}
        >
          {kicker}
        </div>
        <h2
          className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-balance"
          style={{ color: 'var(--os-text)' }}
        >
          {title}
        </h2>
        {summary && (
          <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
            {summary}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

/**
 * Scroll-linked vertical spine timeline for Education, Milestones & Credentials
 */
function JourneyTimeline({
  rows,
  expandedKey,
  onToggle,
  onOpenCert,
}: {
  rows: Array<{
    key: string;
    period: string;
    title: string;
    subtitle: string;
    summary: string;
    details: string;
    cert: AchievementData | null;
    featured?: boolean;
    docUrl?: string;
    externalUrl?: string;
  }>;
  expandedKey: string | null;
  onToggle: (key: string) => void;
  onOpenCert: (cert: AchievementData) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ['start 80%', 'end 60%'],
  });
  const spineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  if (rows.length === 0) {
    return (
      <div className="py-6 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
        No education, milestones, or achievements published yet.
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative mt-10 pl-7 sm:pl-10">
      {/* Background guide track */}
      <div
        aria-hidden="true"
        className="absolute left-2 sm:left-3 top-2 bottom-2 w-px"
        style={{ backgroundColor: 'var(--os-border-strong)' }}
      />
      {/* Scroll-progress emerald spine */}
      <motion.div
        aria-hidden="true"
        className="absolute left-2 sm:left-3 top-2 bottom-2 w-px origin-top"
        style={{ backgroundColor: 'var(--os-accent)', scaleY: spineScale }}
      />

      <div className="space-y-2">
        {rows.map((row) => {
          const isOpen = expandedKey === row.key;
          return (
            <div key={row.key} className="relative pb-6 last:pb-0">
              {/* Timeline node */}
              <span
                aria-hidden="true"
                className="absolute -left-[25px] sm:-left-[33px] top-3 h-2.5 w-2.5 rotate-45 border transition-colors"
                style={{
                  borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border-strong)',
                  backgroundColor: isOpen ? 'var(--os-accent)' : 'var(--os-bg)',
                }}
              />

              <button
                type="button"
                onClick={() => onToggle(row.key)}
                aria-expanded={isOpen}
                className="group w-full border-b pb-5 text-left transition-colors cursor-pointer"
                style={{ borderColor: 'var(--os-border)' }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div
                      className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums"
                      style={{ color: 'var(--os-text-dim)' }}
                    >
                      <span style={{ color: isOpen ? 'var(--os-accent)' : 'var(--os-text-dim)' }}>
                        {row.period}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{row.subtitle}</span>
                      {row.featured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span style={{ color: 'var(--os-accent)' }}>★ Featured</span>
                        </>
                      )}
                      {row.cert && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1" style={{ color: 'var(--os-accent)' }}>
                            <Award className="h-3 w-3" />
                            <span>Credential</span>
                          </span>
                        </>
                      )}
                    </div>

                    <h3
                      className="font-mono text-base sm:text-lg font-medium tracking-tight transition-colors group-hover:text-[var(--os-accent)]"
                      style={{ color: 'var(--os-text)' }}
                    >
                      {row.title}
                    </h3>
                  </div>

                  <span
                    className="mt-1 shrink-0 flex h-7 w-7 items-center justify-center border transition-colors"
                    style={{
                      borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border)',
                      color: isOpen ? 'var(--os-accent)' : 'var(--os-text-muted)',
                    }}
                  >
                    {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </span>
                </div>

                {isOpen && (
                  <div
                    className="mt-3 max-w-3xl space-y-2.5 text-sm leading-relaxed"
                    style={{ color: 'var(--os-text-muted)' }}
                  >
                    {row.summary && <p>{row.summary}</p>}
                    {row.details && (
                      <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                        {row.details}
                      </p>
                    )}
                    {row.cert && (row.cert.documentUrl || row.cert.verifyUrl) && (
                      <div className="flex flex-wrap gap-4 pt-1 font-mono text-xs">
                        {row.cert.documentUrl && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCert(row.cert!);
                            }}
                            className="underline underline-offset-4 cursor-pointer"
                            style={{ color: 'var(--os-accent)' }}
                          >
                            View certificate
                          </span>
                        )}
                        {row.cert.verifyUrl && (
                          <a
                            href={row.cert.verifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 underline underline-offset-4"
                            style={{ color: 'var(--os-text)' }}
                          >
                            Verify <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                    {!row.cert && (row.docUrl || row.externalUrl) && (
                      <div className="flex flex-wrap gap-4 pt-1 font-mono text-xs">
                        {row.docUrl && (
                          <a
                            href={row.docUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="underline underline-offset-4"
                            style={{ color: 'var(--os-accent)' }}
                          >
                            View document
                          </a>
                        )}
                        {row.externalUrl && (
                          <a
                            href={row.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 underline underline-offset-4"
                            style={{ color: 'var(--os-text)' }}
                          >
                            Organization <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FullPortfolioOS({
  data,
  theme,
  soundEnabled,
  motionConfig,
  selectedProjectId,
  onSelectProject,
  onJumpSection,
  onSwitchTheme,
  onMatrixPulse,
  onDownloadCv,
}: FullPortfolioOSProps) {
  const p = data.profile;
  const vis = data.settings.visibleSections;
  const order = useMemo(() => resolveSectionOrder(data.settings.sectionOrder), [data.settings.sectionOrder]);

  const browserReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const reducedMotion =
    !motionConfig.enabled ||
    motionConfig.reducedMotionMode === 'always' ||
    (motionConfig.reducedMotionMode === 'auto' && browserReduced);

  // Subtle hero portrait scroll parallax
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const portraitParallaxY = useTransform(heroScroll, [0, 1], [0, reducedMotion ? 0 : 42]);

  // Interactive states
  const [activePrincipleIdx, setActivePrincipleIdx] = useState(0);
  const [skillDomainFilter, setSkillDomainFilter] = useState('All');
  const [activeSkillId, setActiveSkillId] = useState<number | null>(data.skills[0]?.id ?? null);
  const [hoveredSkillId, setHoveredSkillId] = useState<number | null>(null);
  const [expandedExpKey, setExpandedExpKey] = useState<string | null>(
    data.timeline[0] ? `tl-${data.timeline[0].id}` : data.education[0] ? `ed-${data.education[0].id}` : null,
  );
  const [projectFilter, setProjectFilter] = useState('All');
  const [archViewIds, setArchViewIds] = useState<Record<number, boolean>>({});
  const [modalViewMode, setModalViewMode] = useState<'overview' | 'architecture'>('overview');
  const [selectedResearchId, setSelectedResearchId] = useState<number | null>(data.research[0]?.id ?? null);
  const [manualVizMode, setManualVizMode] = useState<ResearchVizMode | null>(null);
  const [sliceIndex, setSliceIndex] = useState(0.5);
  const [docViewerUrl, setDocViewerUrl] = useState<string | null>(null);
  const [certPreview, setCertPreview] = useState<AchievementData | null>(null);

  // Explorer shell
  const [termInput, setTermInput] = useState('');
  const [termHistory, setTermHistory] = useState<string[]>([]);
  const [termHistoryIdx, setTermHistoryIdx] = useState(-1);
  const [termLines, setTermLines] = useState<TerminalLine[]>([
    {
      id: 't0',
      kind: 'accent',
      text: `${data.settings.siteTitle} — Safe Explorer Shell`,
    },
    {
      id: 't1',
      kind: 'muted',
      text: 'Commands: help, profile, skills, projects, research, contact, theme amber',
    },
  ]);
  const termScrollRef = useRef<HTMLDivElement | null>(null);

  // Contact form
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cSubject, setCSubject] = useState('');
  const [cMessage, setCMessage] = useState('');
  const [cWebsite, setCWebsite] = useState('');
  const [cBusy, setCBusy] = useState(false);
  const [cFeedback, setCFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const principles = useMemo(() => {
    const raw = p?.principles;
    return Array.isArray(raw) ? raw.filter((item) => item && item.trim().length > 0) : [];
  }, [p?.principles]);

  // Skill graph for real bidirectional relationships
  const skillGraph = useMemo(() => buildSkillGraph(data.skills), [data.skills]);
  const focusedSkillId = hoveredSkillId ?? activeSkillId;
  const focusedSkill = useMemo(
    () => data.skills.find((s) => s.id === focusedSkillId) ?? data.skills[0] ?? null,
    [data.skills, focusedSkillId],
  );
  const relatedSkillIds = useMemo(
    () => getRelatedSkillIds(skillGraph, focusedSkill?.id ?? null),
    [skillGraph, focusedSkill],
  );
  const relatedSkills = useMemo(
    () => data.skills.filter((s) => relatedSkillIds.has(s.id)),
    [data.skills, relatedSkillIds],
  );
  const filteredSkills = useMemo(
    () =>
      data.skills.filter(
        (s) => skillDomainFilter === 'All' || normalizeSkillDomain(s.category) === skillDomainFilter,
      ),
    [data.skills, skillDomainFilter],
  );

  // Group skills by their clean normalized category for the 2-column reference matrix
  const groupedSkills = useMemo(() => {
    const map = new Map<string, SkillData[]>();
    for (const sk of filteredSkills) {
      const group = normalizeSkillDomain(sk.category);
      const list = map.get(group) ?? [];
      list.push(sk);
      map.set(group, list);
    }
    return Array.from(map.entries());
  }, [filteredSkills]);

  const activityStats = useMemo(() => {
    let total = 0;
    let activeDays = 0;
    let peak = 0;
    for (const entry of data.activityLog) {
      const count = Math.max(0, entry.count || 0);
      total += count;
      if (count > 0) activeDays += 1;
      if (count > peak) peak = count;
    }
    return { total, activeDays, peak };
  }, [data.activityLog]);

  const experienceRows = useMemo(() => {
    const exp = (data.experiences ?? []).map((item) => {
      const resp = (item.responsibilities ?? []).filter(Boolean);
      const tech = (item.technologies ?? []).filter(Boolean);
      const detailParts: string[] = [];
      if (resp.length > 0) detailParts.push(resp.join(' • '));
      if (tech.length > 0) detailParts.push(`Tech: ${tech.join(', ')}`);
      return {
        key: `exp-${item.id}`,
        period: `${item.startDate} — ${item.isCurrent ? 'Present' : item.endDate || 'Present'}`,
        title: item.role,
        subtitle: [item.organization, item.experienceCategory, item.experienceType, item.location].filter(Boolean).join(' · '),
        summary: item.description,
        details: detailParts.join(' · '),
        cert: null as AchievementData | null,
        docUrl: item.documentUrl || undefined,
        externalUrl: item.organizationUrl || undefined,
      };
    });
    const tl = data.timeline.map((t) => ({
      key: `tl-${t.id}`,
      period: t.dateLabel,
      title: t.title,
      subtitle: t.kind,
      summary: t.summary,
      details: t.details,
      cert: null as AchievementData | null,
    }));
    const ed = data.education.map((e) => ({
      key: `ed-${e.id}`,
      period: e.period,
      title: `${e.degree}${e.field ? ` — ${e.field}` : ''}`,
      subtitle: e.institution,
      summary: e.description || e.location,
      details: e.location ? `Location: ${e.location}` : '',
      cert: null as AchievementData | null,
    }));
    const ach = data.achievements.map((a) => ({
      key: `ach-${a.id}`,
      period: a.dateLabel,
      title: a.title,
      subtitle: `${a.issuer} · ${a.kind}`,
      summary: a.description || (a.credentialId ? `Credential ID: ${a.credentialId}` : ''),
      details: [a.credentialId ? `Credential ID: ${a.credentialId}` : '', a.additionalInfo || '']
        .filter(Boolean)
        .join(' · '),
      cert: a,
      featured: Boolean(a.featured),
    }));
    return [...exp, ...tl, ...ed, ...ach];
  }, [data.experiences, data.timeline, data.education, data.achievements]);

  const availableCategories = useMemo(() => {
    const present = new Set(data.projects.map((pr) => pr.category));
    return PROJECT_CATEGORIES.filter((c) => c === 'All' || present.has(c));
  }, [data.projects]);

  const filteredProjects = useMemo(
    () => data.projects.filter((pr) => projectFilter === 'All' || pr.category === projectFilter),
    [data.projects, projectFilter],
  );

  const activeProject: ProjectData | null = useMemo(
    () => data.projects.find((pr) => pr.id === selectedProjectId) ?? null,
    [data.projects, selectedProjectId],
  );

  const activeResearch: ResearchData | null = useMemo(
    () => data.research.find((r) => r.id === selectedResearchId) ?? data.research[0] ?? null,
    [data.research, selectedResearchId],
  );

  const activeResearchMode: ResearchVizMode = useMemo(() => {
    if (manualVizMode) return manualVizMode;
    if (!activeResearch) return 'unet';
    return inferResearchVizMode(activeResearch.title, activeResearch.category, activeResearch.keywords);
  }, [manualVizMode, activeResearch]);

  const revealMotion = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.08 as const },
        transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
      };

  const mapModuleToSection = (mod: ModuleId) => {
    const map: Record<ModuleId, string> = {
      home: 'sec-profile',
      profile: 'sec-profile',
      about: 'sec-about',
      skills: 'sec-skills',
      projects: 'sec-projects',
      research: 'sec-research',
      journey: 'sec-journey',
      achievements: 'sec-journey',
      contact: 'sec-contact',
      system: 'sec-activity',
    };
    onJumpSection(map[mod] || 'sec-profile');
  };

  const runTerminal = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    playKeyTick(soundEnabled);
    const res = executeTerminalCommand(cmd, data);
    setTermHistory((prev) => [cmd, ...prev.slice(0, 40)]);
    setTermHistoryIdx(-1);
    setTermInput('');

    if (res.clear) {
      setTermLines([]);
      return;
    }

    setTermLines((prev) => [
      ...prev.slice(-60),
      { id: `in-${Date.now()}`, kind: 'input', text: cmd },
      ...res.lines,
    ]);
    window.setTimeout(() => {
      if (termScrollRef.current) {
        termScrollRef.current.scrollTop = termScrollRef.current.scrollHeight;
      }
    }, 15);

    if (res.openModule) mapModuleToSection(res.openModule);
    if (typeof res.openProjectId === 'number') {
      setModalViewMode('overview');
      onSelectProject(res.openProjectId);
    }
    if (res.switchTheme) onSwitchTheme(res.switchTheme);
    if (res.triggerMatrixPulse) onMatrixPulse();
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCFeedback(null);
    setCBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cName,
          email: cEmail,
          subject: cSubject || 'Portfolio Inquiry',
          message: cMessage,
          website: cWebsite,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setCFeedback({ kind: 'error', text: json.error || 'Could not submit message.' });
      } else {
        setCFeedback({ kind: 'success', text: json.message || 'Message received and stored securely.' });
        setCName('');
        setCEmail('');
        setCSubject('');
        setCMessage('');
      }
    } catch {
      setCFeedback({ kind: 'error', text: 'Network error. Please try again.' });
    } finally {
      setCBusy(false);
    }
  };

  const renderSection = (key: PortfolioSectionKey) => {
    if (!isSectionVisible(vis, key)) return null;

    // Biography, Principles, and Metrics are composed directly inside the opening
    // two-column architectural spread matching the uploaded reference hero frame.
    if (key === 'biography' || key === 'principles' || key === 'metrics') {
      return null;
    }

    if (key === 'skills') {
      return (
        <motion.section
          key={key}
          id="sec-skills"
          className="border-b scroll-mt-16 os-crosshair-grid"
          style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
          {...revealMotion}
        >
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-8">
            <EditorialHeading
              kicker="Tech Stack"
              title="Capabilities & technology matrix"
              summary="Hover or select any technology to illuminate its proficiency segments and trace its connections in the 3D relationship graph below."
              rightSlot={
                <div className="flex flex-wrap items-center gap-1.5">
                  {['All', ...skillGraph.domains].map((dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setSkillDomainFilter(dom)}
                      className="px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap border"
                      style={{
                        borderColor: skillDomainFilter === dom ? 'var(--os-accent)' : 'var(--os-border)',
                        backgroundColor: skillDomainFilter === dom ? 'var(--os-accent-glow)' : 'rgba(7,11,9,0.85)',
                        color: skillDomainFilter === dom ? 'var(--os-accent)' : 'var(--os-text-muted)',
                      }}
                    >
                      {dom}
                    </button>
                  ))}
                </div>
              }
            />

            {data.skills.length === 0 ? (
              <div className="py-8 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                No technical skills published yet.
              </div>
            ) : (
              <div className="space-y-8">
                {/* Reference-matched 2-column segmented matrix grouped by domain */}
                <div className="os-frame-corners os-frame-corners-bottom border p-4 sm:p-6" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(4, 7, 6, 0.88)' }}>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {groupedSkills.map(([groupName, groupItems]) => (
                      <div key={groupName} className="space-y-3">
                        <div className="flex items-baseline justify-between gap-2 pb-2 border-b font-mono text-xs tracking-[0.08em]" style={{ borderColor: 'var(--os-border)' }}>
                          <span style={{ color: 'var(--os-accent)' }}>{groupName.toUpperCase()}</span>
                          <span className="tabular-nums text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                            {groupItems.length} {groupItems.length === 1 ? 'ITEM' : 'ITEMS'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {groupItems.map((sk, idx) => {
                            const Icon = getSkillIcon(sk.category);
                            const isSelected = focusedSkill?.id === sk.id;
                            const isHovered = hoveredSkillId === sk.id;
                            const isRelated = relatedSkillIds.has(sk.id);
                            const cardDelay = (idx % 6) * 65;
                            return (
                              <motion.button
                                key={sk.id}
                                type="button"
                                data-active={isSelected ? 'true' : 'false'}
                                initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.08 }}
                                transition={{ duration: 0.34, delay: Math.min(0.28, (idx % 6) * 0.045), ease: [0.16, 1, 0.3, 1] }}
                                onMouseEnter={() => setHoveredSkillId(sk.id)}
                                onMouseLeave={() => setHoveredSkillId(null)}
                                onFocus={() => setHoveredSkillId(sk.id)}
                                onClick={() => setActiveSkillId(sk.id)}
                                className="os-matrix-card p-3.5 text-left space-y-2.5 cursor-pointer"
                                style={{
                                  borderColor: isSelected || isHovered
                                    ? 'var(--os-accent)'
                                    : isRelated
                                      ? 'rgba(var(--os-accent-rgb), 0.36)'
                                      : 'var(--os-border)',
                                }}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex items-center gap-2 min-w-0 font-mono text-[12.5px] font-medium leading-tight">
                                    <Icon
                                      className="h-4 w-4 shrink-0"
                                      style={{ color: isSelected || isHovered ? 'var(--os-accent)' : 'var(--os-text-muted)' }}
                                    />
                                    <span
                                      className="min-w-0 break-words"
                                      style={{ color: isSelected || isHovered ? 'var(--os-accent)' : 'var(--os-text)' }}
                                    >
                                      {sk.name}
                                    </span>
                                  </span>
                                  <span className="font-mono text-[10px] tabular-nums shrink-0" style={{ color: isSelected || isHovered ? 'var(--os-accent)' : 'var(--os-text-dim)' }}>
                                    <AnimatedNumber value={sk.level} suffix="%" delayMs={cardDelay} durationMs={650} />
                                  </span>
                                </div>

                                <div className="font-mono text-[10px] uppercase tracking-[0.06em] truncate" style={{ color: 'var(--os-text-dim)' }}>
                                  {sk.levelLabel || sk.category}
                                </div>

                                <SegmentedBar
                                  percent={sk.level}
                                  segments={18}
                                  highlighted={isSelected || isHovered}
                                  delayMs={cardDelay}
                                  stepMs={32}
                                />
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live 3D Technology Relationship Network synced bidirectionally with cards */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div
                    className="lg:col-span-8 border"
                    style={{ borderColor: 'var(--os-border)', backgroundColor: '#040706' }}
                  >
                    <SkillNetworkScene
                      skills={data.skills}
                      theme={theme}
                      activeSkillId={activeSkillId}
                      activeDomain={skillDomainFilter}
                      reducedMotion={reducedMotion}
                      onHoverSkill={setHoveredSkillId}
                      onSelectSkill={(id) => {
                        setActiveSkillId(id);
                        setHoveredSkillId(null);
                      }}
                      className="h-[320px] sm:h-[360px] w-full"
                    />
                  </div>

                  <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                    {focusedSkill && (
                      <div
                        className="border p-5 space-y-3.5 h-full"
                        style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)' }}
                        data-testid="skill-inspector"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="font-mono text-lg font-semibold" style={{ color: 'var(--os-accent)' }}>
                            {focusedSkill.name}
                          </h3>
                          <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
                            <AnimatedNumber key={focusedSkill.id} value={focusedSkill.level} suffix="%" durationMs={520} />
                          </span>
                        </div>

                        <div className="font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                          {normalizeSkillDomain(focusedSkill.category)} · {focusedSkill.category}
                        </div>

                        <SegmentedBar
                          key={focusedSkill.id}
                          percent={focusedSkill.level}
                          segments={20}
                          highlighted
                          animateOnView={false}
                          stepMs={24}
                        />

                        {focusedSkill.description && (
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                            {focusedSkill.description}
                          </p>
                        )}

                        {relatedSkills.length > 0 && (
                          <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--os-border)' }}>
                            <div className="font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
                              Connected technologies ({relatedSkills.length})
                            </div>
                            <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                              {relatedSkills.map((rel) => (
                                <button
                                  key={rel.id}
                                  type="button"
                                  onClick={() => setActiveSkillId(rel.id)}
                                  onMouseEnter={() => setHoveredSkillId(rel.id)}
                                  onMouseLeave={() => setHoveredSkillId(null)}
                                  className="font-mono text-[11px] underline decoration-dotted underline-offset-4 cursor-pointer hover:text-[var(--os-accent)]"
                                  style={{ color: 'var(--os-text)' }}
                                >
                                  {rel.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Compact reference-style Interests & Learning Strips (echoing Tools/Engineering grid) */}
                {p && (p.technicalInterests.length > 0 || p.currentLearningAreas.length > 0) && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {p.technicalInterests.length > 0 && (
                      <div className="border p-4 sm:p-5 space-y-3" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.85)' }}>
                        <div className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
                          Core focus areas
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {p.technicalInterests.map((item) => (
                            <div
                              key={item}
                              className="border px-2.5 py-2 text-center font-mono text-[11px] truncate"
                              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
                              title={item}
                            >
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {p.currentLearningAreas.length > 0 && (
                      <div className="border p-4 sm:p-5 space-y-3" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.85)' }}>
                        <div className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
                          Currently exploring
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {p.currentLearningAreas.map((item) => (
                            <div
                              key={item}
                              className="border px-2.5 py-2 text-center font-mono text-[11px] truncate"
                              style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
                              title={item}
                            >
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.section>
      );
    }

    if (key === 'projects') {
      return (
        <motion.section
          key={key}
          id="sec-projects"
          className="border-b scroll-mt-16 os-crosshair-grid"
          style={{ borderColor: 'var(--os-border)' }}
          {...revealMotion}
        >
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-8">
            <EditorialHeading
              kicker="Project Archive"
              title="Selected systems, models & digital builds"
              summary="Toggle any card between its visual showcase and an interactive breakdown of its technical architecture. Open any project for the full case study."
              rightSlot={
                data.projects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {availableCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setProjectFilter(cat)}
                        className="px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer whitespace-nowrap border"
                        style={{
                          borderColor: projectFilter === cat ? 'var(--os-accent)' : 'var(--os-border)',
                          backgroundColor: projectFilter === cat ? 'var(--os-accent-glow)' : 'rgba(7,11,9,0.85)',
                          color: projectFilter === cat ? 'var(--os-accent)' : 'var(--os-text-muted)',
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )
              }
            />

            {filteredProjects.length === 0 ? (
              <div className="py-8 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                No projects published yet.
              </div>
            ) : (
              /* Reference-matched 2x2 sculptural project grid with emerald hover border */
              <div className="os-frame-corners os-frame-corners-bottom border p-4 sm:p-6" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(4,7,6,0.85)' }}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredProjects.map((proj, idx) => (
                    <article
                      key={proj.id}
                      className="os-matrix-card flex flex-col justify-between p-5 gap-5"
                    >
                      <div className="space-y-4">
                        <div className="aspect-[16/9] w-full overflow-hidden border bg-[#040605]" style={{ borderColor: 'var(--os-border)' }}>
                          {archViewIds[proj.id] ? (
                            <ProjectArchitecture project={proj} compact />
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setModalViewMode('overview');
                                onSelectProject(proj.id);
                              }}
                              className="block h-full w-full cursor-pointer group"
                              aria-label={`Inspect ${proj.name}`}
                            >
                              <SafeImage
                                src={proj.imageUrl}
                                alt={proj.name}
                                fallbackLabel={proj.code}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            </button>
                          )}
                        </div>

                        <div className="space-y-2.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <h3 className="font-mono text-lg font-semibold uppercase tracking-tight" style={{ color: 'var(--os-text)' }}>
                              {proj.name}
                            </h3>
                            <span className="font-mono text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-accent)' }}>
                              {String(idx + 1).padStart(2, '0')} / {proj.createdDate || '2026'}
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                            {proj.summary}
                          </p>
                          {proj.techStack.length > 0 && (
                            <div className="pt-1 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                              {proj.techStack.slice(0, 6).join(' · ')}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t font-mono text-[11px] uppercase tracking-[0.06em]" style={{ borderColor: 'var(--os-border)' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setModalViewMode('overview');
                            onSelectProject(proj.id);
                          }}
                          className="inline-flex items-center gap-1 cursor-pointer hover:text-[var(--os-accent)]"
                          style={{ color: 'var(--os-text)' }}
                        >
                          <span>Case study</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        {proj.liveUrl && (
                          <a
                            href={proj.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-[var(--os-accent)]"
                            style={{ color: 'var(--os-text-muted)' }}
                          >
                            <span>Live preview</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {(proj.repoUrl ||
                          (data.githubProjectLinks ?? []).find((lk) => lk.isPublic && lk.projectId === proj.id)?.repoUrl) && (
                          <a
                            href={
                              proj.repoUrl ||
                              (data.githubProjectLinks ?? []).find((lk) => lk.isPublic && lk.projectId === proj.id)?.repoUrl
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-[var(--os-accent)]"
                            style={{ color: 'var(--os-text-muted)' }}
                          >
                            <span>GitHub</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setArchViewIds((prev) => ({ ...prev, [proj.id]: !prev[proj.id] }))
                          }
                          className="ml-auto inline-flex items-center gap-1 cursor-pointer hover:text-[var(--os-accent)]"
                          style={{ color: archViewIds[proj.id] ? 'var(--os-accent)' : 'var(--os-text-dim)' }}
                        >
                          <Layers className="h-3 w-3" />
                          <span>{archViewIds[proj.id] ? 'Image' : 'Architecture'}</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.section>
      );
    }

    if (key === 'research') {
      return (
        <motion.section
          key={key}
          id="sec-research"
          className="border-b scroll-mt-16"
          style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
          {...revealMotion}
        >
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24 space-y-10">
            <EditorialHeading
              kicker="Research lab"
              title="Scientific & neural visualizations"
              summary="Switch between U-Net encoder-decoder skip connections, volumetric segmentation slices, and a clickable neuromorphic spiking lattice."
              rightSlot={
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    { id: 'unet', label: 'U-Net / CNN' },
                    { id: 'segmentation', label: 'MRI slices' },
                    { id: 'spiking', label: 'Spiking lattice' },
                  ] as Array<{ id: ResearchVizMode; label: string }>).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setManualVizMode(m.id)}
                      className="px-3 py-1.5 font-mono text-[11px] border transition-colors cursor-pointer whitespace-nowrap"
                      style={{
                        borderColor: activeResearchMode === m.id ? 'var(--os-accent)' : 'var(--os-border)',
                        backgroundColor: activeResearchMode === m.id ? 'var(--os-accent-glow)' : 'transparent',
                        color: activeResearchMode === m.id ? 'var(--os-accent)' : 'var(--os-text-muted)',
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              }
            />

            <div className="border" style={{ borderColor: 'var(--os-border)', backgroundColor: '#040706' }}>
              <ResearchVizScene
                mode={activeResearchMode}
                theme={theme}
                reducedMotion={reducedMotion}
                sliceIndex={sliceIndex}
                className="h-[340px] sm:h-[400px] w-full"
              />
              {activeResearchMode === 'segmentation' && (
                <div
                  className="flex flex-wrap items-center gap-4 border-t px-5 py-3 font-mono text-xs"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-surface)' }}
                >
                  <label htmlFor="mri-slice-scrubber" style={{ color: 'var(--os-text-muted)' }}>
                    Axial slice plane
                  </label>
                  <input
                    id="mri-slice-scrubber"
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={sliceIndex}
                    onChange={(e) => setSliceIndex(Number(e.target.value))}
                    className="flex-1 min-w-[160px] accent-[var(--os-accent)]"
                  />
                  <span className="tabular-nums" style={{ color: 'var(--os-accent)' }}>
                    {Math.round(sliceIndex * 13) + 1} / 14
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 divide-y border-y" style={{ borderColor: 'var(--os-border)' }}>
                {data.research.length === 0 ? (
                  <div className="py-6 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                    No research entries published yet.
                  </div>
                ) : (
                  data.research.map((entry, idx) => {
                    const active = activeResearch?.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          setSelectedResearchId(entry.id);
                          setManualVizMode(null);
                        }}
                        className="w-full py-5 text-left transition-colors cursor-pointer space-y-2"
                        style={{ borderColor: 'var(--os-border)' }}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                          <span style={{ color: active ? 'var(--os-accent)' : 'var(--os-text-dim)' }}>
                            {entry.category}
                          </span>
                          <span>{entry.status}</span>
                        </div>
                        <h3
                          className="font-mono text-sm sm:text-base font-medium transition-colors"
                          style={{ color: active ? 'var(--os-text)' : 'var(--os-text-muted)' }}
                        >
                          {entry.title}
                        </h3>
                        <SegmentedBar
                          percent={entry.progress}
                          segments={18}
                          highlighted={active}
                          delayMs={idx * 90}
                          stepMs={30}
                        />
                      </button>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-7 space-y-5">
                {activeResearch ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                      <span style={{ color: 'var(--os-accent)' }}>
                        {activeResearch.code} · {activeResearch.category}
                      </span>
                      <span className="tabular-nums">
                        Progress <AnimatedNumber key={activeResearch.id} value={activeResearch.progress} suffix="%" durationMs={560} />
                      </span>
                    </div>
                    <h3 className="font-mono text-xl sm:text-2xl font-semibold" style={{ color: 'var(--os-text)' }}>
                      {activeResearch.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                      {activeResearch.summary}
                    </p>
                    {activeResearch.keywords.length > 0 && (
                      <div className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                        {activeResearch.keywords.join(' · ')}
                      </div>
                    )}
                    <pre
                      className="border p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap"
                      style={{
                        borderColor: 'var(--os-border-strong)',
                        backgroundColor: 'var(--os-surface)',
                        color: 'var(--os-text)',
                      }}
                    >
                      {activeResearch.technicalNotes || 'No technical notes added yet.'}
                    </pre>

                    {(activeResearch.documentUrl || activeResearch.publicationUrl) && (
                      <div className="flex flex-wrap gap-3 pt-2">
                        {activeResearch.documentUrl && (
                          <button
                            type="button"
                            onClick={() => setDocViewerUrl(activeResearch.documentUrl)}
                            className="inline-flex items-center gap-1.5 border px-4 py-2 font-mono text-xs hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Preview PDF</span>
                          </button>
                        )}
                        {activeResearch.publicationUrl && (
                          <a
                            href={activeResearch.publicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 border px-4 py-2 font-mono text-xs hover:border-[var(--os-accent)]"
                            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-accent)' }}
                          >
                            <span>Publication</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                    No research records published yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </motion.section>
      );
    }

    if (key === 'journey') {
      return (
        <motion.section
          key={key}
          id="sec-journey"
          className="border-b scroll-mt-16"
          style={{ borderColor: 'var(--os-border)' }}
          {...revealMotion}
        >
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
            <EditorialHeading
              kicker="Journey & credentials"
              title="Education, milestones, and recognition"
              summary="A continuous chronological log of academic foundations, research milestones, and verified credentials."
            />

            <JourneyTimeline
              rows={experienceRows}
              expandedKey={expandedExpKey}
              onToggle={(rowKey) => setExpandedExpKey(expandedExpKey === rowKey ? null : rowKey)}
              onOpenCert={(cert) => setCertPreview(cert)}
            />
          </div>
        </motion.section>
      );
    }

    if (key === 'github') {
      return (
        <motion.section
          key={key}
          id="sec-activity"
          className="border-b scroll-mt-16 os-crosshair-grid"
          style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
          {...revealMotion}
        >
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-6">
            <EditorialHeading
              kicker="Open Source & Activity"
              title="Contribution log & code snapshot"
              summary="Compact activity calendar backed by database records, live GitHub repositories when connected, and an interactive explorer shell."
            />

            {/* Reference-matched 4-column summary stat strip */}
            <div className="os-frame-corners border grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.9)' }}>
              {[
                { value: activityStats.total, label: 'LOGGED ACTIVITY UNITS' },
                { value: activityStats.activeDays, label: 'ACTIVE DAYS RECORDED' },
                { value: activityStats.peak, label: 'PEAK SINGLE DAY' },
                {
                  value: data.githubLive.connected ? data.githubLive.repos.length : data.stats.totalProjects,
                  label: data.githubLive.connected ? 'LIVE REPOSITORIES' : 'PUBLISHED PROJECTS',
                },
              ].map((stat, idx) => (
                <div key={stat.label} className="p-5 sm:p-6 space-y-1.5" style={{ borderColor: 'var(--os-border)' }}>
                  <div className="font-mono text-3xl font-semibold tabular-nums" style={{ color: 'var(--os-accent)' }}>
                    <AnimatedNumber value={stat.value} delayMs={idx * 80} durationMs={760} />
                  </div>
                  <div className="font-mono text-[10px] tracking-[0.08em]" style={{ color: 'var(--os-text-muted)' }}>
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Exact 8x8px compact GitHub-style calendar heatmap */}
            <div className="os-frame-corners-bottom border p-5 sm:p-6" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.9)' }}>
              <ContributionHeatmap
                entries={data.activityLog}
                sourceLabel={data.githubLive.sourceLabel}
                isLiveGithub={data.githubLive.connected}
              />
            </div>

            {data.githubLive.connected && data.githubLive.repos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.githubLive.repos.slice(0, 4).map((repo) => (
                  <div
                    key={repo.name}
                    className="os-matrix-card p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-sm font-medium">
                        <span className="flex items-center gap-2" style={{ color: 'var(--os-accent)' }}>
                          <Github className="h-3.5 w-3.5" />
                          <span>{repo.name}</span>
                        </span>
                        <span className="flex items-center gap-2.5 text-[11px] tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                          <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" /> {repo.stars}</span>
                          <span className="inline-flex items-center gap-1"><GitFork className="h-3 w-3" /> {repo.language || 'Repo'}</span>
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                        {repo.description || 'Public GitHub repository.'}
                      </p>
                    </div>
                    {repo.url && (
                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1 font-mono text-xs underline underline-offset-4 hover:text-[var(--os-accent)]"
                        style={{ color: 'var(--os-text)' }}
                      >
                        View repository <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Reference-matched JSX Portfolio Code Card + Safe Explorer Terminal */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border" style={{ borderColor: 'var(--os-border)' }}>
              <div
                className="lg:col-span-5 p-5 sm:p-6 lg:border-r border-b lg:border-b-0 font-mono text-[11px] sm:text-xs leading-[1.8] overflow-x-auto"
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.94)' }}
              >
                <div className="flex gap-4">
                  <div className="select-none text-right tabular-nums opacity-40" aria-hidden="true">
                    {Array.from({ length: 14 }, (_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <pre className="m-0" style={{ color: 'var(--os-text-muted)' }}>
                    <span style={{ color: 'var(--os-accent)' }}>import</span> {'{ projects }'} <span style={{ color: 'var(--os-accent)' }}>from</span> <span style={{ color: '#e5e7eb' }}>"./data"</span>
                    {'\n\n'}
                    <span style={{ color: 'var(--os-accent)' }}>export default function</span> <span style={{ color: 'var(--os-text)' }}>Portfolio</span>() {'{'}
                    {'\n  '}<span style={{ color: 'var(--os-accent)' }}>const</span> stack = [{data.skills.slice(0, 3).map((s) => `"${s.name}"`).join(', ') || '"Python"'}]
                    {'\n  '}<span style={{ color: 'var(--os-accent)' }}>const</span> status = <span style={{ color: '#e5e7eb' }}>"{p?.availabilityStatus || 'Open'}"</span>
                    {'\n\n  '}<span style={{ color: 'var(--os-accent)' }}>return</span> (
                    {'\n    '}&lt;<span style={{ color: 'var(--os-text)' }}>main</span> className=<span style={{ color: '#e5e7eb' }}>"soubhik-os"</span>&gt;
                    {'\n      '}&lt;<span style={{ color: 'var(--os-text)' }}>Hero</span> name=<span style={{ color: '#e5e7eb' }}>"{p?.fullName || 'Soubhik Das'}"</span> /&gt;
                    {'\n      '}&lt;<span style={{ color: 'var(--os-text)' }}>Skills</span> items={'{stack}'} /&gt;
                    {'\n      '}&lt;<span style={{ color: 'var(--os-text)' }}>Projects</span> count={'{'}{data.stats.totalProjects}{'}'} /&gt;
                    {'\n      '}&lt;<span style={{ color: 'var(--os-text)' }}>Contact</span> email=<span style={{ color: '#e5e7eb' }}>"{p?.contactEmail || 'contact'}"</span> /&gt;
                    {'\n    '}&lt;/<span style={{ color: 'var(--os-text)' }}>main</span>&gt;
                    {'\n  )'}
                    {'\n}'}{<span className="os-cursor ml-1 align-middle" aria-hidden="true" />}
                  </pre>
                </div>
              </div>

              <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between" style={{ backgroundColor: '#040706' }} data-testid="interactive-terminal">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap gap-1.5">
                      {['help', 'skills', 'projects', 'research', 'contact', 'clear'].map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          onClick={() => runTerminal(cmd)}
                          className="border px-2 py-0.5 font-mono text-[10px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                          style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
                        >
                          {cmd}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div ref={termScrollRef} className="os-scroll max-h-36 overflow-y-auto space-y-1 font-mono text-xs leading-relaxed">
                    {termLines.map((line) => (
                      <div key={line.id} className="whitespace-pre-wrap break-words flex flex-wrap items-center gap-2">
                        {line.kind === 'input' ? (
                          <>
                            <span style={{ color: 'var(--os-accent)' }}>guest@soubhik-os:~$</span>
                            <span style={{ color: 'var(--os-text)' }}>{line.text}</span>
                          </>
                        ) : (
                          <>
                            <span
                              style={{
                                color:
                                  line.kind === 'error'
                                    ? 'var(--os-danger)'
                                    : line.kind === 'accent'
                                      ? 'var(--os-accent)'
                                      : line.kind === 'muted'
                                        ? 'var(--os-text-dim)'
                                        : 'var(--os-text)',
                              }}
                            >
                              {line.text}
                            </span>
                            {line.action && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (line.action?.module) mapModuleToSection(line.action.module);
                                  if (typeof line.action?.projectId === 'number') {
                                    setModalViewMode('overview');
                                    onSelectProject(line.action.projectId);
                                  }
                                  if (line.action?.url) window.open(line.action.url, '_blank', 'noopener,noreferrer');
                                }}
                                className="underline decoration-dotted underline-offset-4 cursor-pointer"
                                style={{ color: 'var(--os-accent)' }}
                              >
                                {line.action.label}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runTerminal(termInput);
                  }}
                  className="mt-3 flex items-center gap-2 border-t pt-3"
                  style={{ borderColor: 'var(--os-border)' }}
                >
                  <label htmlFor="os-term-input" className="font-mono text-xs shrink-0" style={{ color: 'var(--os-accent)' }}>
                    guest@soubhik-os:~$
                  </label>
                  <input
                    id="os-term-input"
                    type="text"
                    value={termInput}
                    onChange={(e) => setTermInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' && termHistory.length > 0) {
                        e.preventDefault();
                        const next = Math.min(termHistory.length - 1, termHistoryIdx + 1);
                        setTermHistoryIdx(next);
                        setTermInput(termHistory[next] ?? '');
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        if (termHistoryIdx <= 0) {
                          setTermHistoryIdx(-1);
                          setTermInput('');
                        } else {
                          const next = termHistoryIdx - 1;
                          setTermHistoryIdx(next);
                          setTermInput(termHistory[next] ?? '');
                        }
                      } else if (e.key === 'Tab') {
                        e.preventDefault();
                        const matches = getAutocompleteSuggestions(termInput);
                        if (matches.length === 1) setTermInput(matches[0]);
                      }
                    }}
                    placeholder="Enter command..."
                    autoComplete="off"
                    spellCheck={false}
                    className="min-w-0 flex-1 bg-transparent font-mono text-xs focus:outline-none"
                    style={{ color: 'var(--os-text)' }}
                  />
                  <button
                    type="submit"
                    aria-label="Run command"
                    className="border p-1.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                    style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
                  >
                    <CornerDownLeft className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </motion.section>
      );
    }

    if (key === 'contact') {
      return (
        <motion.section
          key={key}
          id="sec-contact"
          className="scroll-mt-16 os-crosshair-grid"
          {...revealMotion}
        >
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-14 sm:py-20 space-y-8">
            <EditorialHeading
              kicker="Contact"
              title="Let's build something meaningful"
              summary="Open to research collaborations, systems engineering discussions, and thoughtful technical projects."
            />

            {/* Reference-matched split panel with 3D spinning emerald wireframe Earth globe */}
            <div className="os-frame-corners os-frame-corners-bottom grid grid-cols-1 lg:grid-cols-12 border" style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.92)' }}>
              {/* Left: Direct channels */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--os-border)' }}>
                <div className="space-y-4">
                  <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--os-text)' }}>
                    Have a research problem, engineering challenge, or technical collaboration in mind? Send a message with context and timeline.
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                    {p?.availabilityStatus || 'Available for engineering projects and research collaborations.'}
                  </p>
                </div>

                <div className="divide-y font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
                  {p?.contactEmail && (
                    <div className="flex items-center justify-between gap-3 py-3" style={{ borderColor: 'var(--os-border)' }}>
                      <span style={{ color: 'var(--os-accent)' }}>EMAIL</span>
                      <a href={`mailto:${p.contactEmail}`} className="truncate hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text)' }}>
                        {p.contactEmail}
                      </a>
                    </div>
                  )}
                  {data.socialLinks.map((link) => (
                    <div key={link.id} className="flex items-center justify-between gap-3 py-3" style={{ borderColor: 'var(--os-border)' }}>
                      <span style={{ color: 'var(--os-accent)' }}>{link.label.toUpperCase()}</span>
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 truncate hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text)' }}>
                        <span className="truncate max-w-[200px]">{link.url.replace(/^https?:\/\//, '')}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  ))}
                  {p?.location && (
                    <div className="flex items-center justify-between gap-3 py-3" style={{ borderColor: 'var(--os-border)' }}>
                      <span style={{ color: 'var(--os-accent)' }}>LOCATION</span>
                      <span style={{ color: 'var(--os-text)' }}>{p.location}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: New Message form paired with spinning 3D wireframe globe */}
              <div className="lg:col-span-7 p-6 sm:p-8" style={{ backgroundColor: 'rgba(4,7,6,0.9)' }}>
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 font-mono text-xs tracking-[0.06em]" style={{ color: 'var(--os-accent)' }}>
                    <Code2 className="h-4 w-4" />
                    <span>New message</span>
                  </div>

                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={cWebsite}
                    onChange={(e) => setCWebsite(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="block space-y-1 font-mono text-[11px]">
                      <span className="sr-only">Name</span>
                      <input
                        type="text"
                        required
                        value={cName}
                        onChange={(e) => setCName(e.target.value)}
                        placeholder="Name"
                        className="w-full border px-3.5 py-2.5 text-xs focus:border-[var(--os-accent)] focus:outline-none"
                        style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)', color: 'var(--os-text)' }}
                      />
                    </label>
                    <label className="block space-y-1 font-mono text-[11px]">
                      <span className="sr-only">Email</span>
                      <input
                        type="email"
                        required
                        value={cEmail}
                        onChange={(e) => setCEmail(e.target.value)}
                        placeholder="Email"
                        className="w-full border px-3.5 py-2.5 text-xs focus:border-[var(--os-accent)] focus:outline-none"
                        style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)', color: 'var(--os-text)' }}
                      />
                    </label>
                  </div>

                  <label className="block space-y-1 font-mono text-[11px]">
                    <span className="sr-only">Subject</span>
                    <input
                      type="text"
                      required
                      value={cSubject}
                      onChange={(e) => setCSubject(e.target.value)}
                      placeholder="Organization / Subject"
                      className="w-full border px-3.5 py-2.5 text-xs focus:border-[var(--os-accent)] focus:outline-none"
                      style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)', color: 'var(--os-text)' }}
                    />
                  </label>

                  {/* Message textarea beside the spinning 3D wireframe Earth globe */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <label className="block sm:col-span-8 font-mono text-[11px]">
                      <span className="sr-only">Message</span>
                      <textarea
                        required
                        rows={6}
                        value={cMessage}
                        onChange={(e) => setCMessage(e.target.value)}
                        placeholder="Write your message..."
                        className="w-full border px-3.5 py-2.5 text-xs focus:border-[var(--os-accent)] focus:outline-none resize-y"
                        style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)', color: 'var(--os-text)' }}
                      />
                    </label>
                    <div className="hidden sm:flex sm:col-span-4 items-center justify-center">
                      <ContactGlobeScene
                        theme={theme}
                        reducedMotion={reducedMotion}
                        rotationSpeed={motionConfig.rotationSpeed}
                        className="h-40 w-40"
                      />
                    </div>
                  </div>

                  {cFeedback && (
                    <div
                      role="status"
                      className="flex items-center gap-2 border px-3 py-2 font-mono text-xs"
                      style={{
                        borderColor: cFeedback.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
                        color: cFeedback.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
                        backgroundColor: 'var(--os-surface)',
                      }}
                    >
                      {cFeedback.kind === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                      <span>{cFeedback.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={cBusy}
                    className="w-full py-3 font-mono text-xs font-semibold uppercase tracking-[0.08em] transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    style={{ backgroundColor: 'var(--os-accent)', color: '#040706' }}
                  >
                    {cBusy ? 'Sending message...' : 'Submit'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </motion.section>
      );
    }

    return null;
  };

  return (
    <div className="w-full" style={{ backgroundColor: 'var(--os-bg)' }}>
      {/* OPENING ARCHITECTURAL SPREAD — Reference-matched 2-column composition */}
      <section
        ref={heroRef}
        id="sec-profile"
        className="border-b scroll-mt-16 os-crosshair-grid"
        style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-8 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT COLUMN: Developer Profile + Chiaroscuro Portrait + Barcode + Metadata */}
            <motion.div
              className="lg:col-span-5 lg:sticky lg:top-20 lg:self-start os-frame-corners os-frame-corners-bottom border flex flex-col p-5 sm:p-6 gap-5"
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
                  <span>Developer profile</span>
                  <span style={{ color: 'var(--os-text-dim)' }}>{p?.handle || 'SOUBHIK'}</span>
                </div>

                {/* Real User Portrait with WebGL depth shader + subtle horizontal raster sheen */}
                <div
                  className="relative w-full overflow-hidden border bg-[#040605]"
                  style={{ borderColor: 'var(--os-border-strong)' }}
                >
                  {p?.photoUrl ? (
                    <>
                      <IdentityPortrait
                        src={p.photoUrl}
                        alt={`Interactive portrait of ${p.fullName}`}
                        fallbackLabel={p.fullName}
                        mode={p.portraitMode ?? 'chiaroscuro_depth'}
                        effectsEnabled={p.portraitEffectsEnabled ?? true}
                        parallaxStrength={p.portraitParallaxStrength ?? 60}
                        lightIntensity={p.portraitLightIntensity ?? 70}
                        desktopMode={p.portraitDesktopMode ?? 'interactive'}
                        mobileMode={p.portraitMobileMode ?? 'subtle'}
                        theme={theme}
                        className="h-[320px] sm:h-[380px] w-full"
                      />
                      <div aria-hidden="true" className="os-portrait-raster absolute inset-0 opacity-45" />
                    </>
                  ) : (
                    <div className="flex h-[320px] sm:h-[380px] items-center justify-center p-6 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                      No portrait uploaded yet.
                    </div>
                  )}
                </div>

                {/* Bold name paired with deterministic monochrome BarcodeMark */}
                <div className="flex items-end justify-between gap-4 pt-1">
                  <h1
                    className="font-mono text-2xl sm:text-3xl font-semibold uppercase tracking-tight leading-none"
                    style={{ color: 'var(--os-text)' }}
                  >
                    {p?.fullName ?? 'Soubhik Das'}
                  </h1>
                  <div className="shrink-0" style={{ color: 'var(--os-text)' }}>
                    <BarcodeMark value={p?.fullName || p?.handle || 'SOUBHIK'} className="h-6 w-24 sm:w-32" />
                  </div>
                </div>

                <p className="font-mono text-xs sm:text-[13px] leading-snug" style={{ color: 'var(--os-accent)' }}>
                  {p?.title ?? 'AI Research Engineer & Software Systems Builder'}
                </p>
              </div>

              {/* Clean Metadata Rows + Primary Actions */}
              <div className="space-y-4">
                <div className="border-t pt-3 space-y-2 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
                  {p?.location && (
                    <div className="flex items-center justify-between gap-3">
                      <span style={{ color: 'var(--os-text-dim)' }}>Location</span>
                      <span className="inline-flex items-center gap-1" style={{ color: 'var(--os-text)' }}>
                        <MapPin className="h-3 w-3" style={{ color: 'var(--os-accent)' }} />
                        {p.location}
                      </span>
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0" style={{ color: 'var(--os-text-dim)' }}>Focus</span>
                    <span className="text-right leading-snug" style={{ color: 'var(--os-text)' }}>
                      {(p?.technicalInterests ?? []).slice(0, 2).join(', ') || 'AI & Systems'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0" style={{ color: 'var(--os-text-dim)' }}>Availability</span>
                    <span className="text-right leading-snug" style={{ color: 'var(--os-accent)' }}>
                      {p?.availabilityStatus || 'Open to collaboration'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onJumpSection('sec-projects')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 font-mono text-xs font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
                    style={{ backgroundColor: 'var(--os-accent)', color: '#040706' }}
                  >
                    <span>Explore work</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onDownloadCv}
                    className="inline-flex items-center justify-center gap-1.5 border px-4 py-2.5 font-mono text-xs cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] whitespace-nowrap"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>CV</span>
                  </button>
                  {p?.contactEmail && (
                    <a
                      href={`mailto:${p.contactEmail}`}
                      aria-label="Send email"
                      className="inline-flex items-center justify-center border p-2.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                    >
                      <Mail className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {data.socialLinks.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
                    {data.socialLinks.map((link) => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[var(--os-accent)]"
                        style={{ color: 'var(--os-text-muted)' }}
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            {/* RIGHT COLUMN: Stacked Biography + Principles + Metrics with Morphing 3D Point Cloud */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {/* BIOGRAPHY */}
              {isSectionVisible(vis, 'biography') && (
                <div
                  id="sec-about"
                  className="os-frame-corners os-frame-corners-bottom border p-5 sm:p-5.5 space-y-3 scroll-mt-16"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.88)' }}
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
                    Biography
                  </div>
                  <h2
                    className="font-mono text-lg font-semibold uppercase tracking-tight leading-snug text-balance"
                    style={{ color: 'var(--os-text)' }}
                  >
                    Engineering clarity through code, intelligent models, and systems.
                  </h2>
                  {p?.shortIntro && (
                    <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--os-text)' }}>
                      {p.shortIntro}
                    </p>
                  )}
                  {p?.biography && (
                    <div className="space-y-2 text-[13px] leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                      {p.biography.split('\n\n').filter(Boolean).map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  )}
                  {p?.philosophy && (
                    <blockquote
                      className="border px-3.5 py-2.5 font-mono text-xs leading-relaxed"
                      style={{
                        borderColor: 'rgba(var(--os-accent-rgb), 0.35)',
                        backgroundColor: 'rgba(var(--os-accent-rgb), 0.05)',
                        color: 'var(--os-accent)',
                      }}
                    >
                      {p.philosophy}
                    </blockquote>
                  )}
                </div>
              )}

              {/* PRINCIPLES */}
              {isSectionVisible(vis, 'principles') && principles.length > 0 && (
                <div
                  id="sec-principles"
                  className="os-frame-corners os-frame-corners-bottom border p-4 sm:p-5 space-y-2.5 scroll-mt-16"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.88)' }}
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
                    Principles
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1">
                    {principles.slice(0, 6).map((text, idx) => {
                      const isActive = activePrincipleIdx === idx;
                      return (
                        <motion.button
                          key={`${idx}-${text}`}
                          type="button"
                          initial={reducedMotion ? undefined : { opacity: 0, x: -8 }}
                          whileInView={reducedMotion ? undefined : { opacity: 1, x: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{ duration: 0.3, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                          onMouseEnter={() => setActivePrincipleIdx(idx)}
                          onFocus={() => setActivePrincipleIdx(idx)}
                          onClick={() => setActivePrincipleIdx(idx)}
                          className="flex items-center justify-between gap-3 py-2.5 border-b text-left font-mono text-xs transition-colors cursor-pointer"
                          style={{ borderColor: isActive ? 'rgba(var(--os-accent-rgb), 0.5)' : 'var(--os-border)' }}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-1.5 w-1.5 shrink-0 transition-colors"
                              style={{ backgroundColor: isActive ? 'var(--os-accent)' : 'var(--os-border-strong)' }}
                              aria-hidden="true"
                            />
                            <span className="truncate uppercase" style={{ color: isActive ? 'var(--os-text)' : 'var(--os-text-muted)' }}>
                              {text}
                            </span>
                          </span>
                          <span className="tabular-nums text-[10px] shrink-0" style={{ color: 'var(--os-accent)' }}>
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PERFORMANCE DATA & MORPHING 3D EMERALD POINT-CLOUD SCULPTURE */}
              {isSectionVisible(vis, 'metrics') && (
                <div
                  id="sec-metrics"
                  className="os-frame-corners os-frame-corners-bottom border p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 scroll-mt-16"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'rgba(7,11,9,0.88)' }}
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-accent)' }}>
                    System metrics
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center flex-1">
                    <div className="sm:col-span-7 grid grid-cols-2 gap-x-6 gap-y-5">
                      {[
                        { value: data.stats.totalProjects, label: 'PUBLISHED PROJECTS', target: 'sec-projects' },
                        { value: data.stats.totalResearch, label: 'RESEARCH TOPICS', target: 'sec-research' },
                        { value: data.stats.totalSkills, label: 'TRACKED TECHNOLOGIES', target: 'sec-skills' },
                        { value: data.stats.totalCertifications, label: 'CREDENTIALS LOGGED', target: 'sec-journey' },
                        { value: activityStats.activeDays, label: 'ACTIVE DAYS LOGGED', target: 'sec-activity' },
                        { value: activityStats.total, label: 'ACTIVITY UNITS', target: 'sec-activity' },
                      ].map((stat, idx) => (
                        <button
                          key={stat.label}
                          type="button"
                          onClick={() => onJumpSection(stat.target)}
                          className="group text-left space-y-1 cursor-pointer"
                        >
                          <div
                            className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums transition-colors group-hover:text-[var(--os-accent)]"
                            style={{ color: 'var(--os-text)' }}
                          >
                            <AnimatedNumber value={stat.value} delayMs={idx * 85} durationMs={760} />
                          </div>
                          <div className="font-mono text-[10px] tracking-[0.06em]" style={{ color: 'var(--os-text-muted)' }}>
                            {stat.label}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="sm:col-span-5 flex items-center justify-center">
                      <HeroPointCloudScene
                        theme={theme}
                        reducedMotion={reducedMotion}
                        intensity={motionConfig.intensity}
                        particleDensity={motionConfig.particleDensity}
                        rotationSpeed={motionConfig.rotationSpeed}
                        className="h-44 sm:h-52 w-full"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Remaining sections in configured continuous-scrolling order */}
      {order.map((k) => renderSection(k))}

      {/* Case Study Modal with Overview / Architecture Toggle */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => onSelectProject(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Project details for ${activeProject.name}`}
        >
          <div
            className="os-panel w-full max-w-3xl max-h-[90vh] overflow-y-auto os-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3" style={{ borderColor: 'var(--os-border)' }}>
              <div className="flex items-center gap-3 font-mono text-xs">
                <span style={{ color: 'var(--os-accent)' }}>{activeProject.category}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setModalViewMode('overview')}
                    className="px-2.5 py-1 border text-[11px] cursor-pointer"
                    style={{
                      borderColor: modalViewMode === 'overview' ? 'var(--os-accent)' : 'var(--os-border)',
                      color: modalViewMode === 'overview' ? 'var(--os-accent)' : 'var(--os-text-muted)',
                    }}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalViewMode('architecture')}
                    className="px-2.5 py-1 border text-[11px] cursor-pointer"
                    style={{
                      borderColor: modalViewMode === 'architecture' ? 'var(--os-accent)' : 'var(--os-border)',
                      color: modalViewMode === 'architecture' ? 'var(--os-accent)' : 'var(--os-text-muted)',
                    }}
                  >
                    Architecture
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                aria-label="Close project details"
                className="p-1 cursor-pointer hover:text-[var(--os-accent)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalViewMode === 'architecture' ? (
              <div className="border-b" style={{ borderColor: 'var(--os-border)' }}>
                <ProjectArchitecture project={activeProject} />
              </div>
            ) : (
              activeProject.imageUrl && (
                <div className="aspect-[16/9] w-full overflow-hidden border-b bg-[#050807]" style={{ borderColor: 'var(--os-border)' }}>
                  <SafeImage src={activeProject.imageUrl} alt={activeProject.name} fallbackLabel={activeProject.code} className="h-full w-full object-cover" />
                </div>
              )
            )}

            <div className="p-6 space-y-4">
              <div>
                <h2 className="font-mono text-2xl font-semibold">{activeProject.name}</h2>
                <div className="mt-1 font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                  {activeProject.status} · {activeProject.createdDate}
                </div>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--os-text-muted)' }}>
                {activeProject.description || activeProject.summary}
              </p>
              {activeProject.techStack.length > 0 && (
                <div className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
                  {activeProject.techStack.join(' · ')}
                </div>
              )}
              <div className="flex flex-wrap gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                {activeProject.repoUrl && (
                  <a
                    href={activeProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border px-4 py-2 font-mono text-xs hover:border-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)' }}
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub repository</span>
                  </a>
                )}
                {activeProject.liveUrl && (
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-semibold"
                    style={{ backgroundColor: 'var(--os-accent)', color: '#040706' }}
                  >
                    <span>Live preview</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Document / Certificate Preview Modal */}
      {(docViewerUrl || certPreview) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => {
            setDocViewerUrl(null);
            setCertPreview(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Document preview"
        >
          <div className="os-panel w-full max-w-3xl max-h-[88vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-5 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
              <span style={{ color: 'var(--os-accent)' }}>{certPreview ? certPreview.title : 'Document preview'}</span>
              <button
                type="button"
                onClick={() => {
                  setDocViewerUrl(null);
                  setCertPreview(null);
                }}
                aria-label="Close document preview"
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto">
              <iframe
                src={docViewerUrl || certPreview?.documentUrl || ''}
                title="Document Viewer"
                className="w-full h-[65vh] border-0 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
