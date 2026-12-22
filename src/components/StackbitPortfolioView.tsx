import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Plus,
  Minus,
  X,
  FileText,
  ExternalLink,
  Github,
  Star,
  GitFork,
  CheckCircle2,
  AlertCircle,
  CornerDownLeft,
  Award,
} from 'lucide-react';
import type {
  AchievementData,
  ModuleId,
  ProjectData,
  PublicPortfolioPayload,
  ResearchData,
  ThemeId,
} from '../types/portfolio';
import { SafeImage } from './SafeImage';
import { SegmentedBar } from './SegmentedBar';
import { NeuralGlobeCanvas, type NeuralNode } from './NeuralGlobeCanvas';
import {
  executeTerminalCommand,
  getAutocompleteSuggestions,
  type TerminalLine,
} from '../utils/terminalEngine';
import { playKeyTick } from '../utils/sound';

interface StackbitPortfolioViewProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  soundEnabled: boolean;
  onSwitchTheme: (theme: ThemeId) => void;
  onMatrixPulse: () => void;
  selectedProjectId: number | null;
  onSelectProject: (id: number | null) => void;
  onJumpSection: (sectionId: string) => void;
}

const PRINCIPLES = [
  { num: '01', text: 'Build with clarity' },
  { num: '02', text: 'Prioritize speed and usability' },
  { num: '03', text: 'Reduce unnecessary complexity' },
  { num: '04', text: 'Ship stable and maintainable systems' },
  { num: '05', text: 'Design reproducible experiments' },
  { num: '06', text: 'Think in systems, not isolated demos' },
];

const PROJECT_CATEGORIES = [
  'All',
  'Artificial Intelligence',
  'Machine Learning',
  'Web Development',
  'Electronics',
  'Research',
  'Software Engineering',
];

function SectionRail({ code, title, rightLabel }: { code: string; title: string; rightLabel?: string }) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 border-b px-4 sm:px-6 py-2.5 font-mono text-[11px] tracking-[0.08em] uppercase"
      style={{
        borderColor: 'var(--os-border)',
        backgroundColor: 'var(--os-bg)',
        color: 'var(--os-text-muted)',
      }}
    >
      <div className="flex items-center gap-1.5">
        <span style={{ color: 'var(--os-text-dim)' }}>[</span>
        <span style={{ color: 'var(--os-text)' }}>{title}</span>
        <span style={{ color: 'var(--os-text-dim)' }}>/</span>
        <span style={{ color: 'var(--os-accent)' }}>{code}</span>
        <span style={{ color: 'var(--os-text-dim)' }}>]</span>
      </div>
      {rightLabel && (
        <span className="text-[10px] tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
          {rightLabel}
        </span>
      )}
    </div>
  );
}

export function StackbitPortfolioView({
  data,
  theme,
  soundEnabled,
  onSwitchTheme,
  onMatrixPulse,
  selectedProjectId,
  onSelectProject,
  onJumpSection,
}: StackbitPortfolioViewProps) {
  const p = data.profile;
  const visible = data.settings.visibleSections ?? {};

  // Active states
  const [activePrinciple, setActivePrinciple] = useState('03');
  const [hoveredSkillId, setHoveredSkillId] = useState<number | null>(null);
  const [expandedSkillId, setExpandedSkillId] = useState<number | null>(null);
  const [expandedExpKey, setExpandedExpKey] = useState<string | null>(
    data.timeline[0] ? `tl-${data.timeline[0].id}` : null,
  );
  const [projectFilter, setProjectFilter] = useState('All');
  const [selectedResearchId, setSelectedResearchId] = useState<number | null>(data.research[0]?.id ?? null);
  const [docViewerUrl, setDocViewerUrl] = useState<string | null>(null);
  const [certPreview, setCertPreview] = useState<AchievementData | null>(null);

  // Interactive Terminal state
  const [termInput, setTermInput] = useState('');
  const [termHistory, setTermHistory] = useState<string[]>([]);
  const [termHistoryIdx, setTermHistoryIdx] = useState(-1);
  const [termLines, setTermLines] = useState<TerminalLine[]>([
    { id: 't0', kind: 'accent', text: `import { projects, skills, research } from "${data.settings.siteTitle.toLowerCase().replace(/\s+/g, '-')}/archive"` },
    { id: 't1', kind: 'muted', text: `// Type "help", "projects", "skills", "research", "contact", or "theme amber"` },
  ]);
  const termScrollRef = useRef<HTMLDivElement | null>(null);

  // Contact form state
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cSubject, setCSubject] = useState('');
  const [cMessage, setCMessage] = useState('');
  const [cWebsite, setCWebsite] = useState('');
  const [cBusy, setCBusy] = useState(false);
  const [cFeedback, setCFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Grouping skills cleanly into primary dual-columns + bottom tile strips
  const { primaryLeft, primaryRight, toolsSkills, researchSkills } = useMemo(() => {
    const progAndAi = data.skills.filter(
      (s) => s.category === 'Programming' || s.category === 'Artificial Intelligence',
    );
    const webAndOther = data.skills.filter(
      (s) =>
        s.category === 'Web Development' ||
        (s.category !== 'Programming' &&
          s.category !== 'Artificial Intelligence' &&
          s.category !== 'Tools' &&
          s.category !== 'Research and Technologies'),
    );
    const tools = data.skills.filter((s) => s.category === 'Tools');
    const res = data.skills.filter((s) => s.category === 'Research and Technologies');
    return {
      primaryLeft: progAndAi,
      primaryRight: webAndOther,
      toolsSkills: tools,
      researchSkills: res,
    };
  }, [data.skills]);

  const neuralNodes: NeuralNode[] = useMemo(
    () => [
      ...data.skills.slice(0, 12).map((s) => ({
        id: `sk-${s.id}`,
        label: s.name,
        category: s.category,
      })),
      ...data.research.slice(0, 5).map((r) => ({
        id: `rs-${r.id}`,
        label: r.code,
        category: r.category,
      })),
    ],
    [data.skills, data.research],
  );

  const experienceRows = useMemo(() => {
    const tl = data.timeline.map((t) => ({
      key: `tl-${t.id}`,
      period: t.dateLabel,
      title: t.title,
      subtitle: t.kind,
      summary: t.summary,
      details: t.details,
    }));
    const ed = data.education.map((e) => ({
      key: `ed-${e.id}`,
      period: e.period,
      title: `${e.degree}${e.field ? ` — ${e.field}` : ''}`,
      subtitle: e.institution,
      summary: e.description || e.location,
      details: e.location ? `Location: ${e.location}` : '',
    }));
    return [...tl, ...ed];
  }, [data.timeline, data.education]);

  const filteredProjects = useMemo(
    () => data.projects.filter((proj) => projectFilter === 'All' || proj.category === projectFilter),
    [data.projects, projectFilter],
  );

  const activeProject: ProjectData | null = useMemo(
    () => data.projects.find((proj) => proj.id === selectedProjectId) ?? null,
    [data.projects, selectedProjectId],
  );

  const activeResearch: ResearchData | null = useMemo(
    () => data.research.find((r) => r.id === selectedResearchId) ?? data.research[0] ?? null,
    [data.research, selectedResearchId],
  );

  const activityCells = data.activityLog.slice(-90);

  const heatmapColor = (count: number) => {
    if (count <= 0) return '#111614';
    if (count === 1) return 'rgba(var(--os-accent-rgb), 0.30)';
    if (count === 2) return 'rgba(var(--os-accent-rgb), 0.62)';
    return 'var(--os-accent)';
  };

  const mapModuleToSection = (mod: ModuleId) => {
    const map: Record<ModuleId, string> = {
      home: 'sec-001',
      profile: 'sec-001',
      about: 'sec-002',
      skills: 'sec-005',
      projects: 'sec-007',
      research: 'sec-008',
      journey: 'sec-006',
      achievements: 'sec-009',
      contact: 'sec-contact',
      system: 'sec-009',
    };
    onJumpSection(map[mod] || 'sec-001');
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
    if (typeof res.openProjectId === 'number') onSelectProject(res.openProjectId);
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

  const skillMonogram = (name: string) => name.replace(/[^a-zA-Z0-9+]/g, '').slice(0, 2).toUpperCase();

  return (
    <div
      className="mx-auto w-full max-w-[1440px] border-x"
      style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-surface)' }}
    >
      {/* ============================================================
          ROW 1: DEVELOPER_PROFILE / 001 + BIOGRAPHY / 002 + PRINCIPLES / 003 + METRICS / 004
         ============================================================ */}
      <section
        id="sec-001"
        className="grid grid-cols-1 lg:grid-cols-12 border-b scroll-mt-14"
        style={{ borderColor: 'var(--os-border)' }}
      >
        {/* LEFT COLUMN: FULL-HEIGHT PORTRAIT & IDENTITY */}
        <div
          className="lg:col-span-4 xl:col-span-3 flex flex-col justify-between border-b lg:border-b-0 lg:border-r os-cross-tl"
          style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
        >
          <SectionRail code="001" title="DEVELOPER_PROFILE" />

          <div className="os-portrait-wrap flex-1 relative overflow-hidden bg-[#050807] min-h-[340px]">
            <SafeImage
              src={p?.photoUrl}
              alt={p ? `Portrait of ${p.fullName}` : 'Portrait'}
              fallbackLabel={p?.fullName || 'SOUBHIK'}
              className="os-portrait-filter h-full w-full object-cover object-top"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
              style={{ background: 'linear-gradient(to top, #040706 10%, transparent)' }}
            />
          </div>

          <div className="p-5 sm:p-6 border-t space-y-4" style={{ borderColor: 'var(--os-border)' }}>
            <div>
              <h1 className="font-mono text-2xl sm:text-3xl font-bold uppercase tracking-tight leading-none" style={{ color: 'var(--os-text)' }}>
                {p?.fullName ?? 'SOUBHIK'}
              </h1>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.06em]" style={{ color: 'var(--os-text-muted)' }}>
                {p?.title ?? 'AI Research Engineer & Software Systems Builder'}
              </p>
            </div>

            <div className="space-y-1.5 border-t pt-3 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
              <div className="flex justify-between gap-2">
                <span style={{ color: 'var(--os-text-dim)' }}>LOCATION:</span>
                <span style={{ color: 'var(--os-text)' }}>{p?.location ?? 'India'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span style={{ color: 'var(--os-text-dim)' }}>FOCUS:</span>
                <span className="truncate text-right" style={{ color: 'var(--os-text)' }}>
                  AI &amp; Systems Engineering
                </span>
              </div>
              <div className="flex justify-between gap-2 items-center">
                <span style={{ color: 'var(--os-text-dim)' }}>STATUS:</span>
                <span className="flex items-center gap-1.5" style={{ color: 'var(--os-accent)' }}>
                  <span className="inline-block h-2 w-2" style={{ backgroundColor: 'var(--os-accent)' }} />
                  <span>Available</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: BIOGRAPHY / 002 + PRINCIPLES / 003 + SYSTEM_METRICS / 004 */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
          {/* BIOGRAPHY / 002 */}
          <div id="sec-002" className="border-b scroll-mt-14" style={{ borderColor: 'var(--os-border)' }}>
            <SectionRail code="002" title="BIOGRAPHY" />
            <div className="p-5 sm:p-6 space-y-3.5">
              <h2 className="font-mono text-xl sm:text-[26px] font-bold uppercase tracking-tight leading-tight text-balance" style={{ color: 'var(--os-text)' }}>
                Engineering intelligence through models, systems, and interfaces.
              </h2>

              <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {p?.shortIntro}
              </p>

              <p className="max-w-3xl text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {(p?.biography ?? '').split('\n\n')[0]}
              </p>

              {/* Signature highlighted statement band matching reference video */}
              <div
                className="inline-block max-w-3xl px-4 py-2 font-mono text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--os-accent-soft)',
                  borderLeft: '2px solid var(--os-accent)',
                  color: 'var(--os-text)',
                }}
              >
                {p?.philosophy ||
                  'My strongest work happens where research thinking, clean architecture, and visual precision meet.'}
              </div>
            </div>
          </div>

          {/* PRINCIPLES / 003 */}
          <div id="sec-003" className="border-b scroll-mt-14" style={{ borderColor: 'var(--os-border)' }}>
            <SectionRail code="003" title="PRINCIPLES" />
            <div className="grid grid-cols-1 sm:grid-cols-2">
              {PRINCIPLES.map((item, idx) => {
                const isActive = activePrinciple === item.num;
                const isRightCol = idx % 2 === 1;
                return (
                  <button
                    key={item.num}
                    type="button"
                    onMouseEnter={() => setActivePrinciple(item.num)}
                    onClick={() => setActivePrinciple(item.num)}
                    className={`flex items-center justify-between gap-4 px-5 py-3 text-left border-b transition-colors cursor-pointer ${
                      isRightCol ? 'sm:border-l' : ''
                    } ${idx >= 4 ? 'sm:border-b-0' : ''} last:border-b-0`}
                    style={{
                      borderColor: 'var(--os-border)',
                      backgroundColor: isActive ? 'var(--os-accent-glow)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.06em]">
                      <span
                        className="inline-block h-1 w-3 shrink-0 transition-opacity"
                        style={{
                          backgroundColor: 'var(--os-accent)',
                          opacity: isActive ? 1 : 0,
                        }}
                      />
                      <span style={{ color: isActive ? 'var(--os-text)' : 'var(--os-text-muted)' }}>
                        {item.text}
                      </span>
                    </div>
                    <span
                      className="font-mono text-[11px] tabular-nums shrink-0"
                      style={{ color: isActive ? 'var(--os-accent)' : 'var(--os-text-dim)' }}
                    >
                      {item.num}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SYSTEM_METRICS / 004 + 3D NEURAL SPHERE */}
          <div id="sec-004" className="grid grid-cols-1 md:grid-cols-12 flex-1 scroll-mt-14">
            <div className="md:col-span-7 flex flex-col border-b md:border-b-0 md:border-r" style={{ borderColor: 'var(--os-border)' }}>
              <SectionRail code="004" title="SYSTEM_METRICS" />
              <div className="grid grid-cols-2 flex-1">
                {[
                  { value: String(data.stats.totalProjects).padStart(2, '0'), label: 'Published projects' },
                  { value: String(data.stats.totalResearch).padStart(2, '0'), label: 'Research topics' },
                  { value: String(data.stats.totalSkills).padStart(2, '0'), label: 'Tracked technical skills' },
                  { value: String(data.stats.totalCertifications).padStart(2, '0'), label: 'Verified credentials' },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    className={`p-5 sm:p-6 flex flex-col justify-center ${
                      idx % 2 === 1 ? 'border-l' : ''
                    } ${idx < 2 ? 'border-b' : ''}`}
                    style={{ borderColor: 'var(--os-border)' }}
                  >
                    <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums leading-none" style={{ color: 'var(--os-text)' }}>
                      {stat.value}
                    </div>
                    <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.06em]" style={{ color: 'var(--os-text-dim)' }}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col justify-center items-center p-2" style={{ backgroundColor: 'var(--os-bg)' }}>
              <NeuralGlobeCanvas
                nodes={neuralNodes}
                theme={theme}
                heightClass="h-52 w-full"
                minimal
                title="Neural Knowledge Sphere"
                onSelectNode={(n) => {
                  if (n.category.toLowerCase().includes('research')) onJumpSection('sec-008');
                  else onJumpSection('sec-005');
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          ROW 2: TECH_STACK / 005 (SEGMENTED BAR MATRIX)
         ============================================================ */}
      {visible['skills'] !== false && (
        <section id="sec-005" className="border-b scroll-mt-14 os-cross-tl os-cross-tr" style={{ borderColor: 'var(--os-border)' }}>
          <SectionRail code="005" title="TECH_STACK" rightLabel="PROFICIENCY MATRIX" />

          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* LEFT SUB-GROUP: PROGRAMMING & AI */}
            <div className="lg:border-r border-b lg:border-b-0" style={{ borderColor: 'var(--os-border)' }}>
              <div
                className="flex items-center justify-between border-b px-6 py-3 font-mono text-xs uppercase tracking-[0.08em]"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <span>Programming &amp; AI</span>
                <span className="tabular-nums text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                  {primaryLeft.length} Items
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2">
                {primaryLeft.map((skill, idx) => {
                  const active = hoveredSkillId === skill.id || expandedSkillId === skill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onMouseEnter={() => setHoveredSkillId(skill.id)}
                      onMouseLeave={() => setHoveredSkillId(null)}
                      onClick={() => setExpandedSkillId(expandedSkillId === skill.id ? null : skill.id)}
                      className={`p-5 text-left border-b transition-colors cursor-pointer ${
                        idx % 2 === 1 ? 'sm:border-l' : ''
                      }`}
                      style={{
                        borderColor: 'var(--os-border)',
                        backgroundColor: active ? 'var(--os-surface-elevated)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-[11px] font-bold"
                          style={{
                            borderColor: active ? 'var(--os-accent)' : 'var(--os-border-strong)',
                            color: active ? 'var(--os-accent)' : 'var(--os-text-muted)',
                            backgroundColor: 'var(--os-bg)',
                          }}
                        >
                          {skillMonogram(skill.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="font-mono text-sm font-semibold truncate" style={{ color: 'var(--os-text)' }}>
                            {skill.name}
                          </div>
                          <div className="font-mono text-[10px] uppercase tracking-[0.05em] truncate" style={{ color: 'var(--os-text-dim)' }}>
                            {skill.category} · {skill.level}%
                          </div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <SegmentedBar percent={skill.level} segments={20} highlighted={active} />
                      </div>
                      {expandedSkillId === skill.id && skill.description && (
                        <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                          {skill.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT SUB-GROUP: WEB DEVELOPMENT */}
            <div>
              <div
                className="flex items-center justify-between border-b px-6 py-3 font-mono text-xs uppercase tracking-[0.08em]"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <span>Web &amp; Systems</span>
                <span className="tabular-nums text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                  {primaryRight.length} Items
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2">
                {primaryRight.map((skill, idx) => {
                  const active = hoveredSkillId === skill.id || expandedSkillId === skill.id;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onMouseEnter={() => setHoveredSkillId(skill.id)}
                      onMouseLeave={() => setHoveredSkillId(null)}
                      onClick={() => setExpandedSkillId(expandedSkillId === skill.id ? null : skill.id)}
                      className={`p-5 text-left border-b transition-colors cursor-pointer ${
                        idx % 2 === 1 ? 'sm:border-l' : ''
                      }`}
                      style={{
                        borderColor: 'var(--os-border)',
                        backgroundColor: active ? 'var(--os-surface-elevated)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-[11px] font-bold"
                          style={{
                            borderColor: active ? 'var(--os-accent)' : 'var(--os-border-strong)',
                            color: active ? 'var(--os-accent)' : 'var(--os-text-muted)',
                            backgroundColor: 'var(--os-bg)',
                          }}
                        >
                          {skillMonogram(skill.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="font-mono text-sm font-semibold truncate" style={{ color: 'var(--os-text)' }}>
                            {skill.name}
                          </div>
                          <div className="font-mono text-[10px] uppercase tracking-[0.05em] truncate" style={{ color: 'var(--os-text-dim)' }}>
                            {skill.category} · {skill.level}%
                          </div>
                        </div>
                      </div>
                      <div className="mt-4">
                        <SegmentedBar percent={skill.level} segments={20} highlighted={active} />
                      </div>
                      {expandedSkillId === skill.id && skill.description && (
                        <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                          {skill.description}
                        </p>
                      )}
                    </button>
                  );
                })}
                {primaryRight.length % 2 === 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden sm:block sm:border-l border-b"
                    style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM DUAL TILE STRIPS: TOOLS & RESEARCH TECHNOLOGIES */}
          {(toolsSkills.length > 0 || researchSkills.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 border-t" style={{ borderColor: 'var(--os-border)' }}>
              <div className="p-6 lg:border-r border-b lg:border-b-0" style={{ borderColor: 'var(--os-border)' }}>
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] mb-4" style={{ color: 'var(--os-text-muted)' }}>
                  Tools
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {toolsSkills.map((t) => (
                    <div
                      key={t.id}
                      title={t.description}
                      className="border px-3 py-2.5 text-center font-mono text-xs uppercase tracking-[0.05em] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                      style={{
                        borderColor: 'var(--os-border-strong)',
                        backgroundColor: 'var(--os-bg)',
                        color: 'var(--os-text)',
                      }}
                    >
                      {t.name}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6">
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] mb-4" style={{ color: 'var(--os-text-muted)' }}>
                  Research &amp; Engineering
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {researchSkills.map((r) => (
                    <div
                      key={r.id}
                      title={r.description}
                      className="border px-3 py-2.5 text-center font-mono text-xs uppercase tracking-[0.05em] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                      style={{
                        borderColor: 'var(--os-border-strong)',
                        backgroundColor: 'var(--os-bg)',
                        color: 'var(--os-text)',
                      }}
                    >
                      {r.name}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ============================================================
          ROW 3: EXPERIENCE_LOG / 006 (EXPANDABLE ACCORDION ROWS)
         ============================================================ */}
      {visible['journey'] !== false && (
        <section id="sec-006" className="border-b scroll-mt-14 os-cross-tl os-cross-tr" style={{ borderColor: 'var(--os-border)' }}>
          <SectionRail code="006" title="EXPERIENCE_LOG" rightLabel="EDUCATION, MILESTONES, AND RESEARCH." />

          <div>
            {experienceRows.length === 0 ? (
              <div className="p-8 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                No milestones or education entries published yet.
              </div>
            ) : (
              experienceRows.map((row) => {
                const isOpen = expandedExpKey === row.key;
                return (
                  <div
                    key={row.key}
                    className="border-b last:border-b-0 transition-colors"
                    style={{
                      borderColor: 'var(--os-border)',
                      backgroundColor: isOpen ? 'var(--os-surface-elevated)' : 'transparent',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedExpKey(isOpen ? null : row.key)}
                      aria-expanded={isOpen}
                      className="flex w-full items-start justify-between gap-6 px-6 py-5 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] uppercase tracking-[0.08em] tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                          {row.period}
                        </div>
                        <h3 className="mt-1.5 font-mono text-base sm:text-lg font-bold uppercase tracking-tight" style={{ color: 'var(--os-text)' }}>
                          {row.title} <span style={{ color: 'var(--os-accent)' }}>—</span>{' '}
                          <span style={{ color: 'var(--os-text-muted)' }}>{row.subtitle}</span>
                        </h3>
                        {isOpen && (
                          <div className="mt-3 max-w-3xl space-y-2 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                            <p>{row.summary}</p>
                            {row.details && <p className="text-xs font-mono" style={{ color: 'var(--os-text-dim)' }}>{row.details}</p>}
                          </div>
                        )}
                      </div>
                      <span
                        className="mt-2 shrink-0 flex h-7 w-7 items-center justify-center border"
                        style={{
                          borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border-strong)',
                          color: isOpen ? 'var(--os-accent)' : 'var(--os-text-muted)',
                        }}
                      >
                        {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* ============================================================
          ROW 4: PROJECT_ARCHIVE / 007 (DRAMATIC 2-COLUMN CARDS)
         ============================================================ */}
      {visible['projects'] !== false && (
        <section id="sec-007" className="border-b scroll-mt-14 os-cross-tl os-cross-tr" style={{ borderColor: 'var(--os-border)' }}>
          <SectionRail code="007" title="PROJECT_ARCHIVE" rightLabel="SELECTED PROJECTS, SYSTEMS, AND EXPERIMENTS." />

          <div className="flex flex-wrap items-center gap-1.5 border-b px-6 py-3" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
            {PROJECT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setProjectFilter(cat)}
                className="border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: projectFilter === cat ? 'var(--os-accent)' : 'var(--os-border)',
                  backgroundColor: projectFilter === cat ? 'var(--os-accent-soft)' : 'transparent',
                  color: projectFilter === cat ? 'var(--os-accent)' : 'var(--os-text-muted)',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {filteredProjects.map((proj, idx) => (
              <article
                key={proj.id}
                className={`group flex flex-col border-b ${
                  idx % 2 === 1 ? 'md:border-l' : ''
                } transition-colors`}
                style={{
                  borderColor: 'var(--os-border)',
                  backgroundColor: 'var(--os-bg)',
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(proj.id)}
                  className="aspect-[16/10] w-full overflow-hidden border-b bg-[#050706] cursor-pointer"
                  style={{ borderColor: 'var(--os-border)' }}
                  aria-label={`Inspect ${proj.name}`}
                >
                  <SafeImage
                    src={proj.imageUrl}
                    alt={proj.name}
                    fallbackLabel={proj.code}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </button>

                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-mono text-lg sm:text-xl font-bold uppercase tracking-tight" style={{ color: 'var(--os-text)' }}>
                        {proj.name}
                      </h3>
                      <span className="font-mono text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-text-dim)' }}>
                        {proj.createdDate}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                      {proj.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {proj.techStack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em]"
                          style={{
                            borderColor: 'var(--os-border-strong)',
                            backgroundColor: 'var(--os-surface)',
                            color: 'var(--os-text-muted)',
                          }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-4 border-t pt-4 font-mono text-xs uppercase tracking-[0.06em]" style={{ borderColor: 'var(--os-border)' }}>
                    <button
                      type="button"
                      onClick={() => onSelectProject(proj.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--os-accent-soft)',
                        color: 'var(--os-accent)',
                        border: '1px solid var(--os-accent)',
                      }}
                    >
                      <span>Case Study</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 hover:text-[var(--os-accent)] transition-colors"
                        style={{ color: 'var(--os-text-muted)' }}
                      >
                        <span>Live Preview</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 hover:text-[var(--os-accent)] transition-colors"
                        style={{ color: 'var(--os-text-muted)' }}
                      >
                        <span>GitHub</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================
          ROW 5: RESEARCH_LAB / 008
         ============================================================ */}
      {visible['research'] !== false && (
        <section id="sec-008" className="border-b scroll-mt-14 os-cross-tl os-cross-tr" style={{ borderColor: 'var(--os-border)' }}>
          <SectionRail code="008" title="RESEARCH_LAB" rightLabel="SCIENTIFIC NOTES & EXPLORATORY ARCHIVE." />

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 lg:border-r border-b lg:border-b-0" style={{ borderColor: 'var(--os-border)' }}>
              {data.research.map((entry) => {
                const active = activeResearch?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedResearchId(entry.id)}
                    className="w-full p-5 text-left border-b last:border-b-0 transition-colors cursor-pointer"
                    style={{
                      borderColor: 'var(--os-border)',
                      backgroundColor: active ? 'var(--os-surface-elevated)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span style={{ color: 'var(--os-accent)' }}>{entry.code}</span>
                      <span style={{ color: 'var(--os-text-dim)' }}>{entry.status}</span>
                    </div>
                    <h3 className="mt-1.5 font-mono text-sm font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                      {entry.title}
                    </h3>
                    <div className="mt-3">
                      <SegmentedBar percent={entry.progress} segments={18} highlighted={active} />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5" style={{ backgroundColor: 'var(--os-bg)' }}>
              {activeResearch ? (
                <>
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                      <span style={{ color: 'var(--os-accent)' }}>
                        {activeResearch.code} · {activeResearch.category}
                      </span>
                      <span style={{ color: 'var(--os-text-dim)' }}>
                        Progress: {activeResearch.progress}%
                      </span>
                    </div>
                    <h3 className="font-mono text-xl font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                      {activeResearch.title}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                      {activeResearch.summary}
                    </p>
                    <pre
                      className="border p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap"
                      style={{
                        borderColor: 'var(--os-border-strong)',
                        backgroundColor: 'var(--os-surface)',
                        color: 'var(--os-text)',
                      }}
                    >
                      {activeResearch.technicalNotes || 'No technical notes added yet.'}
                    </pre>
                  </div>

                  <div className="flex flex-wrap gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                    {activeResearch.documentUrl && (
                      <button
                        type="button"
                        onClick={() => setDocViewerUrl(activeResearch.documentUrl)}
                        className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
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
                        className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs hover:border-[var(--os-accent)]"
                        style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-accent)' }}
                      >
                        <span>Publication Link</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </>
              ) : (
                <p className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                  No research records published yet.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          ROW 6: OPEN_SOURCE / 009 (HEATMAP + REPOS + TERMINAL CODE BLOCK)
         ============================================================ */}
      {visible['github'] !== false && (
        <section id="sec-009" className="border-b scroll-mt-14 os-cross-tl os-cross-tr" style={{ borderColor: 'var(--os-border)' }}>
          <SectionRail code="009" title="OPEN_SOURCE" rightLabel={data.githubLive.sourceLabel.toUpperCase()} />

          {/* Big Top KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 border-b" style={{ borderColor: 'var(--os-border)' }}>
            {[
              { val: String(activityCells.reduce((s, a) => s + a.count, 0)), label: 'Logged activity units' },
              { val: String(data.githubLive.repos.length || data.projects.length), label: data.githubLive.connected ? 'Public GitHub repos' : 'Archived projects' },
              { val: String(data.stats.totalResearch), label: 'Research entries' },
              { val: String(data.stats.totalCertifications), label: 'Credentials logged' },
            ].map((stat, idx) => (
              <div
                key={stat.label}
                className={`p-6 ${idx % 2 === 1 ? 'border-l' : ''} ${idx === 2 ? 'md:border-l border-t md:border-t-0' : ''} ${idx === 3 ? 'border-t md:border-t-0' : ''}`}
                style={{ borderColor: 'var(--os-border)' }}
              >
                <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums" style={{ color: 'var(--os-text)' }}>
                  {stat.val}
                </div>
                <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Full-width Rectangular Emerald Heatmap */}
          <div className="border-b p-6" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] mb-4" style={{ color: 'var(--os-text-dim)' }}>
              [ CONTRIBUTION_MAP ]
            </div>
            <div className="overflow-x-auto pb-1">
              <div className="grid grid-flow-col grid-rows-5 gap-1.5 min-w-[600px]">
                {activityCells.map((entry) => (
                  <div
                    key={entry.id}
                    title={`${entry.activityDate}: ${entry.count} (${entry.source})`}
                    className="h-6 w-full min-w-[20px] transition-opacity hover:opacity-80"
                    style={{ backgroundColor: heatmapColor(entry.count) }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Repository Cards (Live GitHub if connected, else project archive shortcuts) */}
          <div className="grid grid-cols-1 md:grid-cols-2 border-b" style={{ borderColor: 'var(--os-border)' }}>
            {(data.githubLive.repos.length > 0
              ? data.githubLive.repos.slice(0, 4).map((r) => ({
                  name: r.name,
                  desc: r.description || 'Public GitHub repository.',
                  metaA: r.stars,
                  metaB: r.language || 'Repo',
                  url: r.url,
                }))
              : data.projects.slice(0, 4).map((proj) => ({
                  name: proj.name.toLowerCase().replace(/\s+/g, '-'),
                  desc: proj.summary,
                  metaA: proj.techStack.length,
                  metaB: proj.category,
                  url: proj.repoUrl || '',
                }))
            ).map((repo, idx) => (
              <div
                key={repo.name}
                className={`p-6 border-b md:border-b ${
                  idx % 2 === 1 ? 'md:border-l' : ''
                } ${idx >= 2 ? 'md:border-b-0' : ''} last:border-b-0 flex flex-col justify-between gap-4`}
                style={{ borderColor: 'var(--os-border)' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-mono text-sm font-bold truncate" style={{ color: 'var(--os-text)' }}>
                      {repo.name}
                    </h3>
                    <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-text-dim)' }}>
                      <span className="flex items-center gap-1"><Star className="h-3 w-3" />{repo.metaA}</span>
                      <span className="flex items-center gap-1"><GitFork className="h-3 w-3" />{repo.metaB}</span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                    {repo.desc}
                  </p>
                </div>
                {repo.url && (
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] pb-0.5 border-b transition-colors hover:text-[var(--os-accent)] hover:border-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    <span>View Repository</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>

          {/* Code-Editor-Styled Interactive Safe Terminal */}
          <div className="p-6" style={{ backgroundColor: 'var(--os-bg)' }} data-testid="interactive-terminal">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
                Interactive Portfolio Shell
              </span>
              <div className="flex flex-wrap gap-1.5">
                {['help', 'projects', 'skills', 'research', 'profile', 'clear'].map((cmd) => (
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

            <div
              ref={termScrollRef}
              className="os-scroll max-h-56 overflow-y-auto space-y-1 font-mono text-xs sm:text-[13px] leading-relaxed"
            >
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
                            if (typeof line.action?.projectId === 'number') onSelectProject(line.action.projectId);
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

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runTerminal(termInput);
              }}
              className="mt-3 flex items-center gap-2 border-t pt-3"
              style={{ borderColor: 'var(--os-border)' }}
            >
              <label htmlFor="sb-term-input" className="font-mono text-xs shrink-0" style={{ color: 'var(--os-accent)' }}>
                guest@soubhik-os:~$
              </label>
              <input
                id="sb-term-input"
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
                placeholder="Type a safe command (help, projects, theme amber)..."
                aria-label="Terminal command input"
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent font-mono text-xs focus:outline-none"
                style={{ color: 'var(--os-text)' }}
              />
              <button
                type="submit"
                aria-label="Execute command"
                className="border p-1.5 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <CornerDownLeft className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </section>
      )}

      {/* ============================================================
          CREDENTIALS ROW (ACHIEVEMENTS.DB)
         ============================================================ */}
      {visible['achievements'] !== false && data.achievements.length > 0 && (
        <section id="sec-achievements" className="border-b scroll-mt-14" style={{ borderColor: 'var(--os-border)' }}>
          <SectionRail code="DB" title="CREDENTIALS_ARCHIVE" rightLabel={`${data.achievements.length} ${data.achievements.length === 1 ? 'ENTRY' : 'ENTRIES'}`} />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {data.achievements.map((item, idx) => (
              <div
                key={item.id}
                className={`p-6 border-b ${idx % 2 === 1 ? 'md:border-l' : ''} ${idx % 3 === 0 ? 'lg:border-l-0' : 'lg:border-l'} flex flex-col justify-between gap-3`}
                style={{ borderColor: 'var(--os-border)' }}
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="flex items-center gap-1.5" style={{ color: 'var(--os-accent)' }}>
                      <Award className="h-3.5 w-3.5" />
                      <span>{item.kind}</span>
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--os-text-dim)' }}>{item.dateLabel}</span>
                  </div>
                  <h3 className="mt-2 font-mono text-sm font-bold" style={{ color: 'var(--os-text)' }}>
                    {item.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                    {item.issuer}
                  </p>
                </div>
                <div className="flex gap-3 font-mono text-[11px]">
                  {item.documentUrl && (
                    <button
                      type="button"
                      onClick={() => setCertPreview(item)}
                      className="underline underline-offset-4 cursor-pointer"
                      style={{ color: 'var(--os-accent)' }}
                    >
                      Preview Certificate
                    </button>
                  )}
                  {item.verifyUrl && (
                    <a href={item.verifyUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" style={{ color: 'var(--os-text-muted)' }}>
                      Verify
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================
          ROW 7: CONTACT_PROTOCOL + NEW_MESSAGE.SYS
         ============================================================ */}
      {visible['contact'] !== false && (
        <section id="sec-contact" className="scroll-mt-14 os-cross-tl os-cross-tr">
          <SectionRail code="SYS" title="CONTACT_PROTOCOL" rightLabel="LET'S BUILD SOMETHING USEFUL." />

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT CHANNELS */}
            <div className="lg:col-span-5 flex flex-col justify-between lg:border-r border-b lg:border-b-0" style={{ borderColor: 'var(--os-border)' }}>
              <div className="p-6 sm:p-8 text-sm leading-relaxed space-y-3" style={{ color: 'var(--os-text-muted)' }}>
                <p>
                  Have a research idea, engineering challenge, or collaboration opportunity? Send a message with your goals and timeline.
                </p>
                <p>
                  Available for software engineering projects, AI research collaborations, and technical consulting.
                </p>
              </div>

              <div className="border-t" style={{ borderColor: 'var(--os-border)' }}>
                {p?.contactEmail && (
                  <a
                    href={`mailto:${p.contactEmail}`}
                    className="flex items-center justify-between gap-4 border-b px-6 py-4 font-mono text-xs transition-colors hover:bg-[var(--os-surface-elevated)]"
                    style={{ borderColor: 'var(--os-border)' }}
                  >
                    <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>Email</span>
                    <span className="truncate" style={{ color: 'var(--os-text)' }}>{p.contactEmail}</span>
                  </a>
                )}
                {data.socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-4 border-b px-6 py-4 font-mono text-xs transition-colors hover:bg-[var(--os-surface-elevated)]"
                    style={{ borderColor: 'var(--os-border)' }}
                  >
                    <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>{link.label}</span>
                    <span className="truncate" style={{ color: 'var(--os-text)' }}>{link.url.replace(/^https?:\/\//, '')}</span>
                  </a>
                ))}
                <div className="flex items-center justify-between gap-4 px-6 py-4 font-mono text-xs">
                  <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>Location</span>
                  <span style={{ color: 'var(--os-text)' }}>{p?.location ?? 'India'}</span>
                </div>
              </div>
            </div>

            {/* RIGHT MESSAGE FORM */}
            <form onSubmit={handleContactSubmit} className="lg:col-span-7 flex flex-col justify-between" style={{ backgroundColor: 'var(--os-bg)' }}>
              <div className="border-b px-6 py-3 font-mono text-[11px] uppercase tracking-[0.08em] flex items-center gap-2" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
                <span className="inline-block h-2.5 w-2.5 border" style={{ borderColor: 'var(--os-accent)' }} />
                <span>NEW_MESSAGE.SYS</span>
              </div>

              <div className="hidden" aria-hidden="true">
                <label htmlFor="sb-contact-website">Leave blank</label>
                <input id="sb-contact-website" type="text" tabIndex={-1} autoComplete="off" value={cWebsite} onChange={(e) => setCWebsite(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 border-b" style={{ borderColor: 'var(--os-border)' }}>
                <label className="block border-b sm:border-b-0 sm:border-r p-4" style={{ borderColor: 'var(--os-border)' }}>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] mb-1.5" style={{ color: 'var(--os-text-dim)' }}>Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-transparent font-mono text-xs focus:outline-none"
                    style={{ color: 'var(--os-text)' }}
                  />
                </label>
                <label className="block p-4">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.08em] mb-1.5" style={{ color: 'var(--os-text-dim)' }}>Email *</span>
                  <input
                    type="email"
                    required
                    value={cEmail}
                    onChange={(e) => setCEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full bg-transparent font-mono text-xs focus:outline-none"
                    style={{ color: 'var(--os-text)' }}
                  />
                </label>
              </div>

              <label className="block border-b p-4" style={{ borderColor: 'var(--os-border)' }}>
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] mb-1.5" style={{ color: 'var(--os-text-dim)' }}>Subject / Team *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={cSubject}
                  onChange={(e) => setCSubject(e.target.value)}
                  placeholder="Research inquiry, collaboration, project..."
                  className="w-full bg-transparent font-mono text-xs focus:outline-none"
                  style={{ color: 'var(--os-text)' }}
                />
              </label>

              <label className="relative block flex-1 p-4 min-h-[170px]">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] mb-2" style={{ color: 'var(--os-text-dim)' }}>Message *</span>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={cMessage}
                  onChange={(e) => setCMessage(e.target.value)}
                  placeholder="Write your message (minimum 10 characters)..."
                  className="relative z-10 w-full bg-transparent font-mono text-xs leading-relaxed focus:outline-none resize-none"
                  style={{ color: 'var(--os-text)' }}
                />
              </label>

              {cFeedback && (
                <div
                  role="status"
                  className="flex items-center gap-2 border-t px-4 py-3 font-mono text-xs"
                  style={{
                    borderColor: 'var(--os-border)',
                    color: cFeedback.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
                  }}
                >
                  {cFeedback.kind === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  <span>{cFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={cBusy}
                className="w-full border-t py-4 font-mono text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-60"
                style={{
                  borderColor: 'var(--os-border-strong)',
                  backgroundColor: 'var(--os-accent-soft)',
                  color: 'var(--os-accent-bright)',
                }}
              >
                {cBusy ? 'TRANSMITTING...' : 'SUBMIT'}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* ============================================================
          MODALS: CASE STUDY / PDF PREVIEW / CERTIFICATE PREVIEW
         ============================================================ */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => onSelectProject(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.name}
        >
          <div className="os-panel-elevated os-subtle-glow flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-5 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}>
              <span>
                <span style={{ color: 'var(--os-accent)' }}>{activeProject.code}</span> — {activeProject.category}
              </span>
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className="flex items-center gap-1 border px-2.5 py-1 hover:border-[var(--os-accent)] cursor-pointer"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>
            <div className="os-scroll overflow-y-auto p-6 space-y-5">
              <div className="aspect-[16/10] w-full overflow-hidden border" style={{ borderColor: 'var(--os-border-strong)' }}>
                <SafeImage src={activeProject.imageUrl} alt={activeProject.name} fallbackLabel={activeProject.code} />
              </div>
              <div>
                <div className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                  {activeProject.status} · {activeProject.createdDate}
                </div>
                <h2 className="mt-1 font-mono text-2xl font-bold uppercase">{activeProject.name}</h2>
              </div>
              <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {activeProject.description.split('\n\n').map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeProject.techStack.map((t) => (
                  <span key={t} className="border px-2.5 py-1 font-mono text-[10px] uppercase" style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}>
                    {t}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                {activeProject.repoUrl && (
                  <a href={activeProject.repoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 border px-4 py-2 font-mono text-xs hover:border-[var(--os-accent)]" style={{ borderColor: 'var(--os-border-strong)' }}>
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub Repository</span>
                  </a>
                )}
                {activeProject.liveUrl && (
                  <a href={activeProject.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 font-mono text-xs font-semibold" style={{ backgroundColor: 'var(--os-accent)', color: 'var(--os-bg)' }}>
                    <span>Live Demo</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {docViewerUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={() => setDocViewerUrl(null)} role="dialog" aria-modal="true">
          <div className="os-panel-elevated flex h-[85vh] w-full max-w-4xl flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)' }}>
              <span>Document Viewer</span>
              <button type="button" onClick={() => setDocViewerUrl(null)} className="border px-2 py-1 cursor-pointer" style={{ borderColor: 'var(--os-border)' }}>Close</button>
            </div>
            <iframe src={docViewerUrl} title="Research PDF" className="w-full flex-1 bg-black" />
          </div>
        </div>
      )}

      {certPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={() => setCertPreview(null)} role="dialog" aria-modal="true">
          <div className="os-panel-elevated flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)' }}>
              <span>{certPreview.title}</span>
              <button type="button" onClick={() => setCertPreview(null)} className="border px-2 py-1 cursor-pointer" style={{ borderColor: 'var(--os-border)' }}>Close</button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-black">
              {certPreview.documentUrl.toLowerCase().includes('.pdf') ? (
                <iframe src={certPreview.documentUrl} title={certPreview.title} className="h-[68vh] w-full" />
              ) : (
                <SafeImage src={certPreview.documentUrl} alt={certPreview.title} className="max-h-[70vh] mx-auto w-auto object-contain" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
