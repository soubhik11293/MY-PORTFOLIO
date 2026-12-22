import { useMemo, useState } from 'react';
import { Search, X, ExternalLink, Github } from 'lucide-react';
import type { ProjectData, PublicPortfolioPayload } from '../../types/portfolio';
import { SafeImage } from '../SafeImage';

interface ProjectsViewProps {
  data: PublicPortfolioPayload;
  selectedProjectId: number | null;
  onSelectProject: (id: number | null) => void;
}

const CATEGORIES = [
  'All',
  'Artificial Intelligence',
  'Machine Learning',
  'Web Development',
  'Electronics',
  'Research',
  'Software Engineering',
];

export function ProjectsView({ data, selectedProjectId, onSelectProject }: ProjectsViewProps) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.projects.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.techStack.some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [data.projects, category, query]);

  const activeProject: ProjectData | null = useMemo(
    () => data.projects.find((p) => p.id === selectedProjectId) ?? null,
    [data.projects, selectedProjectId],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            PROJECTS.EXE
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            Engineering Project Archive
          </h1>
        </div>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
          {filtered.length} of {data.projects.length} entries shown
        </span>
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Project category filter">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className="border px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                borderColor: category === cat ? 'var(--os-accent)' : 'var(--os-border)',
                backgroundColor: category === cat ? 'var(--os-accent-glow)' : 'var(--os-surface)',
                color: category === cat ? 'var(--os-accent)' : 'var(--os-text-muted)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--os-text-dim)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search archive..."
            aria-label="Search projects"
            className="w-full border py-2 pr-3 pl-9 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
            style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)', color: 'var(--os-text)' }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="os-panel p-10 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          No published projects match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => onSelectProject(proj.id)}
              className="group os-panel flex flex-col text-left overflow-hidden transition-colors hover:border-[var(--os-accent)] cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden border-b" style={{ borderColor: 'var(--os-border)' }}>
                <SafeImage
                  src={proj.imageUrl}
                  alt={proj.name}
                  fallbackLabel={proj.code}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex flex-col flex-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                  <span style={{ color: 'var(--os-accent)' }}>{proj.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{proj.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{proj.createdDate}</span>
                </div>
                <h2 className="mt-2 font-mono text-base font-semibold" style={{ color: 'var(--os-text)' }}>
                  {proj.name}
                </h2>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed line-clamp-3 flex-1" style={{ color: 'var(--os-text-muted)' }}>
                  {proj.summary}
                </p>
                <div className="mt-4 flex items-center justify-between border-t pt-3 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
                  <span style={{ color: 'var(--os-text-dim)' }}>{proj.status}</span>
                  <span style={{ color: 'var(--os-accent)' }}>Open file →</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* OS Window Detail Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => onSelectProject(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.name}
        >
          <div
            className="os-panel-elevated os-subtle-glow flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-3 font-mono text-xs"
              style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}
            >
              <div className="flex items-center gap-2">
                <span style={{ color: 'var(--os-accent)' }}>■</span>
                <span style={{ color: 'var(--os-text)' }}>{activeProject.code}</span>
                <span style={{ color: 'var(--os-text-dim)' }}>—</span>
                <span className="truncate" style={{ color: 'var(--os-text-muted)' }}>
                  {activeProject.category}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                aria-label="Close project window"
                className="flex items-center gap-1 border px-2 py-1 hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>

            <div className="os-scroll overflow-y-auto p-6 space-y-5">
              <div className="aspect-[16/10] w-full overflow-hidden border" style={{ borderColor: 'var(--os-border-strong)' }}>
                <SafeImage
                  src={activeProject.imageUrl}
                  alt={activeProject.name}
                  fallbackLabel={activeProject.name}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                  <span>{activeProject.status}</span>
                  <span aria-hidden="true">·</span>
                  <span>Created {activeProject.createdDate}</span>
                </div>
                <h2 className="mt-1.5 font-mono text-2xl font-bold" style={{ color: 'var(--os-text)' }}>
                  {activeProject.name}
                </h2>
              </div>

              <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {activeProject.description.split('\n\n').map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {activeProject.techStack.length > 0 && (
                <div className="border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                  <div className="font-mono text-[11px] mb-2" style={{ color: 'var(--os-text-dim)' }}>
                    Technology stack
                  </div>
                  <p className="font-mono text-xs" style={{ color: 'var(--os-text)' }}>
                    {activeProject.techStack.join(' · ')}
                  </p>
                </div>
              )}

              {activeProject.videoUrl && (
                <div className="border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                  <a
                    href={activeProject.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-mono text-xs underline underline-offset-4"
                    style={{ color: 'var(--os-accent)' }}
                  >
                    <span>Open video demonstration</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <div className="flex flex-wrap gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                {activeProject.repoUrl && (
                  <a
                    href={activeProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 border px-4 py-2 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub Repository</span>
                  </a>
                )}
                {activeProject.liveUrl && (
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 border px-4 py-2 font-mono text-xs transition-colors"
                    style={{
                      backgroundColor: 'var(--os-accent)',
                      borderColor: 'var(--os-accent)',
                      color: 'var(--os-bg)',
                    }}
                  >
                    <span>Live Demo</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
