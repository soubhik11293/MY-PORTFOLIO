import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, ExternalLink, Github, X } from 'lucide-react';
import type { ProjectData, PublicPortfolioPayload } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { SafeImage } from '../SafeImage';
import type { SceneMotionConfig } from '../OSSceneEngine';

interface ProjectsEnvironmentProps {
  data: PublicPortfolioPayload;
  motionConfig: SceneMotionConfig;
  selectedProjectId: number | null;
  onSelectProject: (id: number | null) => void;
}

export function ProjectsEnvironment({
  data,
  motionConfig,
  selectedProjectId,
  onSelectProject,
}: ProjectsEnvironmentProps) {
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.projects.map((p) => p.category)))],
    [data.projects],
  );
  const [filter, setFilter] = useState('All');

  const filtered = useMemo(
    () => data.projects.filter((p) => filter === 'All' || p.category === filter),
    [data.projects, filter],
  );

  const activeProject: ProjectData | null = useMemo(
    () => data.projects.find((p) => p.id === selectedProjectId) ?? null,
    [data.projects, selectedProjectId],
  );

  return (
    <div className="space-y-4" data-testid="env-projects">
      <OSWindow
        title="PROJECT_ARCHIVE"
        code="004"
        badge={`${filtered.length} ${filtered.length === 1 ? 'RECORD' : 'RECORDS'}`}
        animateEnter={motionConfig.enabled}
      >
        <div className="border-b px-4 py-3 flex flex-wrap items-center gap-1.5" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className="border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors cursor-pointer"
              style={{
                borderColor: filter === cat ? 'var(--os-accent)' : 'var(--os-border)',
                backgroundColor: filter === cat ? 'var(--os-accent-soft)' : 'transparent',
                color: filter === cat ? 'var(--os-accent)' : 'var(--os-text-muted)',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
            No published projects found in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2">
            {filtered.map((proj, idx) => (
              <motion.article
                key={proj.id}
                initial={motionConfig.enabled ? { opacity: 0, y: 14 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.34, delay: idx * 0.06 }}
                className={`group flex flex-col border-b ${idx % 2 === 1 ? 'md:border-l' : ''}`}
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(proj.id)}
                  className="relative aspect-[16/10] w-full overflow-hidden border-b bg-[#050706] cursor-pointer text-left"
                  style={{ borderColor: 'var(--os-border)' }}
                  aria-label={`Open ${proj.name} case study`}
                >
                  <SafeImage
                    src={proj.imageUrl}
                    alt={proj.name}
                    fallbackLabel={proj.code}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute top-3 left-3 border px-2 py-0.5 font-mono text-[10px] uppercase"
                    style={{
                      backgroundColor: 'rgba(4, 7, 6, 0.88)',
                      borderColor: 'var(--os-border-strong)',
                      color: 'var(--os-accent)',
                    }}
                  >
                    {proj.code} · {proj.status}
                  </div>
                </button>

                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="font-mono text-lg sm:text-xl font-bold uppercase tracking-tight" style={{ color: 'var(--os-text)' }}>
                        {proj.name}
                      </h2>
                      <span className="font-mono text-[11px] tabular-nums shrink-0" style={{ color: 'var(--os-text-dim)' }}>
                        {proj.createdDate}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                      {proj.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {proj.techStack.slice(0, 5).map((t) => (
                        <span
                          key={t}
                          className="border px-2 py-0.5 font-mono text-[10px] uppercase"
                          style={{
                            borderColor: 'var(--os-border-strong)',
                            backgroundColor: 'var(--os-surface)',
                            color: 'var(--os-text-muted)',
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-4 border-t pt-4 font-mono text-[11px] uppercase tracking-[0.06em]" style={{ borderColor: 'var(--os-border)' }}>
                    <button
                      type="button"
                      onClick={() => onSelectProject(proj.id)}
                      className="flex items-center gap-1.5 border px-3 py-1.5 transition-colors cursor-pointer"
                      style={{
                        borderColor: 'var(--os-accent)',
                        backgroundColor: 'var(--os-accent-soft)',
                        color: 'var(--os-accent)',
                      }}
                    >
                      <span>Open Window</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    {proj.liveUrl && (
                      <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text-muted)' }}>
                        <span>Live</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {proj.repoUrl && (
                      <a href={proj.repoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text-muted)' }}>
                        <Github className="h-3 w-3" />
                        <span>Source</span>
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </OSWindow>

      {/* Animated Project Case-Study Modal Window */}
      <AnimatePresence>
        {activeProject && (
          <motion.div
            key="proj-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-[2px]"
            onClick={() => onSelectProject(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeProject.name}
          >
            <motion.div
              initial={motionConfig.enabled ? { opacity: 0, scale: 0.96, y: 12 } : false}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="os-panel-elevated os-subtle-glow flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b px-4 py-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)' }}>
                <span>
                  <span style={{ color: 'var(--os-accent)' }}>{activeProject.code}</span> — {activeProject.category}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectProject(null)}
                  className="flex items-center gap-1 border px-2 py-1 hover:border-[var(--os-accent)] cursor-pointer"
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
                      <span>Repository</span>
                    </a>
                  )}
                  {activeProject.liveUrl && (
                    <a href={activeProject.liveUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 font-mono text-xs font-bold" style={{ backgroundColor: 'var(--os-accent)', color: '#040706' }}>
                      <span>Live Deployment</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
