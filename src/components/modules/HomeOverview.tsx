import { ExternalLink, ArrowUpRight, GitBranch } from 'lucide-react';
import type { ModuleId, PublicPortfolioPayload, ThemeId } from '../../types/portfolio';
import { SafeImage } from '../SafeImage';
import { InteractiveTerminal } from '../InteractiveTerminal';
import { NeuralGlobeCanvas, type NeuralNode } from '../NeuralGlobeCanvas';

interface HomeOverviewProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  soundEnabled: boolean;
  onOpenModule: (mod: ModuleId) => void;
  onSelectProject: (projectId: number) => void;
  onSwitchTheme: (theme: ThemeId) => void;
  onMatrixPulse: () => void;
}

const MODULE_CARDS: Array<{ id: ModuleId; code: string; label: string; desc: string }> = [
  { id: 'profile', code: '01', label: 'PROFILE.SYS', desc: 'Identity & philosophy' },
  { id: 'about', code: '02', label: 'ABOUT.ME', desc: 'Biography & ambitions' },
  { id: 'skills', code: '03', label: 'SKILLS.DAT', desc: 'Matrix & 3D network' },
  { id: 'projects', code: '04', label: 'PROJECTS.EXE', desc: 'Engineering archive' },
  { id: 'research', code: '05', label: 'RESEARCH.LAB', desc: 'Topics & lab notes' },
  { id: 'journey', code: '06', label: 'JOURNEY.LOG', desc: 'Education & milestones' },
  { id: 'achievements', code: '07', label: 'ACHIEVEMENTS.DB', desc: 'Credentials & certs' },
  { id: 'contact', code: '08', label: 'CONTACT.SYS', desc: 'Channels & message' },
];

export function HomeOverview({
  data,
  theme,
  soundEnabled,
  onOpenModule,
  onSelectProject,
  onSwitchTheme,
  onMatrixPulse,
}: HomeOverviewProps) {
  const p = data.profile;
  const visible = data.settings.visibleSections ?? {};

  const globeNodes: NeuralNode[] = [
    ...data.skills.slice(0, 14).map((s) => ({
      id: `sk-${s.id}`,
      label: s.name,
      category: s.category,
      detail: s.description,
    })),
    ...data.research.slice(0, 6).map((r) => ({
      id: `rs-${r.id}`,
      label: r.category,
      category: 'Research',
      detail: r.summary,
    })),
  ];

  const activityCells = data.activityLog.slice(-84);

  const levelColor = (count: number) => {
    if (count <= 0) return 'var(--os-bg)';
    if (count === 1) return 'rgba(var(--os-accent-rgb), 0.28)';
    if (count === 2) return 'rgba(var(--os-accent-rgb), 0.56)';
    return 'var(--os-accent)';
  };

  return (
    <div className="space-y-6">
      {/* PRIMARY 3-PANEL OS GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch" aria-label="System identity and overview">
        {/* LEFT PANEL — PERSONAL IDENTITY */}
        <div className="lg:col-span-3 os-panel flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
              <span>Identity</span>
              <span style={{ color: 'var(--os-accent)' }}>PROFILE.SYS</span>
            </div>

            <div className="os-portrait-scan border mb-4 aspect-square w-full overflow-hidden" style={{ borderColor: 'var(--os-border-strong)' }}>
              <SafeImage
                src={p?.photoUrl}
                alt={p ? `Portrait of ${p.fullName}` : 'Profile portrait'}
                fallbackLabel={p?.fullName || 'SOUBHIK'}
              />
            </div>

            <h1 className="font-mono text-xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
              {p?.fullName ?? 'Soubhik'}
            </h1>
            <p className="mt-1 text-sm leading-snug" style={{ color: 'var(--os-accent)' }}>
              {p?.title ?? 'AI Research Engineer & Software Systems Builder'}
            </p>

            <div className="mt-4 space-y-1.5 border-t pt-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
              <div className="flex justify-between gap-2">
                <span>Location</span>
                <span style={{ color: 'var(--os-text)' }}>{p?.location ?? 'India'}</span>
              </div>
              <div className="flex flex-col gap-0.5 pt-1">
                <span>Status</span>
                <span className="text-[11px] leading-snug" style={{ color: 'var(--os-text)' }}>
                  {p?.availabilityStatus ?? 'Available'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
            {data.socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 border px-2.5 py-1 font-mono text-[11px] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] whitespace-nowrap"
                style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
              >
                <span>{link.label}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>

        {/* MIDDLE PANEL — PERSONAL INFORMATION */}
        <div className="lg:col-span-6 os-panel flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
              <span>Biography</span>
              <button
                type="button"
                onClick={() => onOpenModule('about')}
                className="transition-colors hover:text-[var(--os-accent)] cursor-pointer"
                style={{ color: 'var(--os-accent)' }}
              >
                Open ABOUT.ME →
              </button>
            </div>

            <h2 className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-balance" style={{ color: 'var(--os-text)' }}>
              {p?.handle ?? 'SOUBHIK'} personal operating environment
            </h2>

            <p className="mt-4 text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--os-text)' }}>
              {p?.shortIntro}
            </p>

            <div className="mt-4 space-y-3 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
              {(p?.biography ?? '').split('\n\n').slice(0, 2).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {p?.technicalInterests && p.technicalInterests.length > 0 && (
              <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                <div className="font-mono text-[11px] mb-2" style={{ color: 'var(--os-text-dim)' }}>
                  Primary focus areas
                </div>
                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--os-text)' }}>
                  {p.technicalInterests.join(' · ')}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
            <button
              type="button"
              onClick={() => onOpenModule('projects')}
              className="flex items-center gap-2 border px-4 py-2 font-mono text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--os-accent)',
                borderColor: 'var(--os-accent)',
                color: 'var(--os-bg)',
              }}
            >
              <span>Explore Projects</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('research')}
              className="border px-4 py-2 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              Research Lab
            </button>
            <button
              type="button"
              onClick={() => onOpenModule('contact')}
              className="border px-4 py-2 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              Contact
            </button>
          </div>
        </div>

        {/* RIGHT PANEL — SYSTEM STATISTICS (FROM DATABASE) */}
        <div className="lg:col-span-3 os-panel flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
              <span>System Statistics</span>
              <span className="tabular-nums">v{data.settings.systemVersion}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Projects', value: data.stats.totalProjects, mod: 'projects' as ModuleId },
                { label: 'Research', value: data.stats.totalResearch, mod: 'research' as ModuleId },
                { label: 'Skills', value: data.stats.totalSkills, mod: 'skills' as ModuleId },
                { label: 'Credentials', value: data.stats.totalCertifications, mod: 'achievements' as ModuleId },
              ].map((stat) => (
                <button
                  key={stat.label}
                  type="button"
                  onClick={() => onOpenModule(stat.mod)}
                  className="border p-3 text-left transition-colors hover:border-[var(--os-accent)] cursor-pointer"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
                >
                  <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--os-accent)' }}>
                    {String(stat.value).padStart(2, '0')}
                  </div>
                  <div className="mt-1 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                    {stat.label}
                  </div>
                </button>
              ))}
            </div>

            {p?.currentLearningAreas && p.currentLearningAreas.length > 0 && (
              <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                <div className="font-mono text-[11px] mb-2" style={{ color: 'var(--os-text-dim)' }}>
                  Current learning areas
                </div>
                <ul className="space-y-1.5 font-mono text-xs" style={{ color: 'var(--os-text)' }}>
                  {p.currentLearningAreas.map((area) => (
                    <li key={area} className="flex items-start gap-2">
                      <span style={{ color: 'var(--os-accent)' }}>-</span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-5 border-t pt-3 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-dim)' }}>
            <div className="flex justify-between gap-2">
              <span>Last update</span>
              <span className="tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
                {new Date(data.stats.lastUpdated).toLocaleDateString()}
              </span>
            </div>
            <div className="mt-1 text-[10px]">
              Counts reflect live published database records.
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE TERMINAL + 3D NEURAL GLOBE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <InteractiveTerminal
            data={data}
            soundEnabled={soundEnabled}
            onOpenModule={onOpenModule}
            onSelectProject={onSelectProject}
            onSwitchTheme={onSwitchTheme}
            onMatrixPulse={onMatrixPulse}
          />
        </div>
        <div className="lg:col-span-5">
          <NeuralGlobeCanvas
            nodes={globeNodes}
            theme={theme}
            heightClass="h-[360px] lg:h-full min-h-[340px]"
            title="Neural Interest Sphere"
            onSelectNode={(node) => {
              if (node.category === 'Research') onOpenModule('research');
              else onOpenModule('skills');
            }}
          />
        </div>
      </section>

      {/* NAVIGATION LAUNCHPAD */}
      <section className="os-panel p-5" aria-label="Portfolio modules">
        <div className="flex items-center justify-between border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
          <span>System Modules</span>
          <span>Ctrl+K for quick search</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MODULE_CARDS.filter((m) => visible[m.id] !== false).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onOpenModule(m.id)}
              className="group border p-3.5 text-left transition-colors hover:border-[var(--os-accent)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--os-accent)] cursor-pointer"
              style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span style={{ color: 'var(--os-text-dim)' }}>{m.code}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" style={{ color: 'var(--os-accent)' }} />
              </div>
              <div className="mt-2 font-mono text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--os-text)' }}>
                {m.label}
              </div>
              <div className="mt-0.5 text-xs truncate" style={{ color: 'var(--os-text-muted)' }}>
                {m.desc}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* FEATURED PROJECTS PREVIEW */}
      {data.projects.length > 0 && visible['projects'] !== false && (
        <section className="os-panel p-5" aria-label="Featured projects">
          <div className="flex items-center justify-between border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
            <span>Selected Archive Entries</span>
            <button
              type="button"
              onClick={() => onOpenModule('projects')}
              className="hover:underline cursor-pointer"
              style={{ color: 'var(--os-accent)' }}
            >
              View all ({data.projects.length}) →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.projects.slice(0, 3).map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => onSelectProject(proj.id)}
                className="group border text-left transition-colors hover:border-[var(--os-accent)] overflow-hidden flex flex-col cursor-pointer"
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b" style={{ borderColor: 'var(--os-border)' }}>
                  <SafeImage
                    src={proj.imageUrl}
                    alt={proj.name}
                    fallbackLabel={proj.code}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                    <span style={{ color: 'var(--os-accent)' }}>{proj.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{proj.category}</span>
                  </div>
                  <h3 className="mt-1.5 font-mono text-sm font-semibold" style={{ color: 'var(--os-text)' }}>
                    {proj.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--os-text-muted)' }}>
                    {proj.summary}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* GITHUB ACTIVITY HEATMAP + VISUAL SYSTEM DIAGNOSTICS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {visible['github'] !== false && (
          <div className="lg:col-span-7 os-panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
              <span className="flex items-center gap-2">
                <GitBranch className="h-3.5 w-3.5" style={{ color: 'var(--os-accent)' }} />
                <span>Contribution Heatmap</span>
              </span>
              <span className="text-[10px]">{data.githubLive.sourceLabel}</span>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="grid grid-flow-col grid-rows-7 gap-1 min-w-[340px]">
                {activityCells.map((entry) => (
                  <div
                    key={entry.id}
                    title={`${entry.activityDate}: ${entry.count} (${entry.source})`}
                    className="h-4 w-4 border"
                    style={{
                      backgroundColor: levelColor(entry.count),
                      borderColor: 'var(--os-border)',
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
              <span>{activityCells.length} days displayed (database-backed)</span>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                {[0, 1, 2, 3].map((v) => (
                  <span
                    key={v}
                    className="inline-block h-2.5 w-2.5 border"
                    style={{ backgroundColor: levelColor(v), borderColor: 'var(--os-border)' }}
                  />
                ))}
                <span>More</span>
              </div>
            </div>

            {data.githubLive.repos.length > 0 && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                {data.githubLive.repos.slice(0, 4).map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border p-2.5 transition-colors hover:border-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
                  >
                    <div className="font-mono text-xs font-medium truncate" style={{ color: 'var(--os-text)' }}>
                      {repo.name}
                    </div>
                    <div className="mt-0.5 text-[11px] truncate" style={{ color: 'var(--os-text-muted)' }}>
                      {repo.language || 'Repository'} · {repo.stars} stars
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {visible['diagnostics'] !== false && (
          <div className={`${visible['github'] !== false ? 'lg:col-span-5' : 'lg:col-span-12'} os-panel p-5`}>
            <div className="flex items-center justify-between border-b pb-2.5 mb-4 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
              <span>Interface Diagnostics</span>
              <span style={{ color: 'var(--os-accent)' }}>PUBLIC VIEW</span>
            </div>
            <div className="space-y-2.5 font-mono text-xs">
              {[
                { key: 'System version', val: `v${data.settings.systemVersion}` },
                { key: 'Active palette', val: theme },
                { key: 'Projects module', val: data.projects.length > 0 ? 'Loaded' : 'Empty' },
                { key: 'Skills module', val: data.skills.length > 0 ? 'Loaded' : 'Empty' },
                { key: 'Research module', val: data.research.length > 0 ? 'Loaded' : 'Empty' },
                { key: 'Credentials archive', val: data.achievements.length > 0 ? 'Loaded' : 'Empty' },
                { key: 'Last content update', val: new Date(data.stats.lastUpdated).toLocaleDateString() },
              ].map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between border-b pb-2 last:border-b-0"
                  style={{ borderColor: 'var(--os-border)' }}
                >
                  <span style={{ color: 'var(--os-text-muted)' }}>{row.key}</span>
                  <span className="tabular-nums" style={{ color: 'var(--os-text)' }}>
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
