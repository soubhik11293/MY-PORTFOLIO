import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, FileText, FlaskConical, X } from 'lucide-react';
import type { PublicPortfolioPayload, ResearchData, ThemeId } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { SegmentedBar } from '../SegmentedBar';
import { OSSceneEngine, type SceneMotionConfig, type SceneNode } from '../OSSceneEngine';

interface ResearchEnvironmentProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  motionConfig: SceneMotionConfig;
}

export function ResearchEnvironment({ data, theme, motionConfig }: ResearchEnvironmentProps) {
  const [selectedId, setSelectedId] = useState<number | null>(data.research[0]?.id ?? null);
  const [docUrl, setDocUrl] = useState<string | null>(null);

  const active: ResearchData | null = useMemo(
    () => data.research.find((r) => r.id === selectedId) ?? data.research[0] ?? null,
    [data.research, selectedId],
  );

  const labNodes: SceneNode[] = useMemo(
    () =>
      data.research.map((r) => ({
        id: `rs-${r.id}`,
        label: r.code,
        category: r.category,
        level: r.progress,
      })),
    [data.research],
  );

  return (
    <div className="space-y-4" data-testid="env-research">
      {/* Live 3D Computational Lattice Header Window */}
      <OSWindow
        title="COMPUTATIONAL_LATTICE"
        code="005"
        badge="SCIENTIFIC 3D"
        animateEnter={motionConfig.enabled}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12" style={{ backgroundColor: 'var(--os-bg)' }}>
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--os-border)' }}>
            <OSSceneEngine
              mode="research"
              nodes={labNodes}
              theme={theme}
              motion={motionConfig}
              selectedNodeId={active ? `rs-${active.id}` : null}
              heightClass="h-64 sm:h-80 w-full"
              title="Interactive 3D Research Computational Lattice"
              showHint
              onSelectNode={(n) => {
                const id = Number(n.id.replace('rs-', ''));
                if (Number.isFinite(id)) setSelectedId(id);
              }}
            />
          </div>

          <div className="lg:col-span-5 p-6 flex flex-col justify-center space-y-4">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em]" style={{ color: 'var(--os-accent)' }}>
              <FlaskConical className="h-4 w-4" />
              <span>Research Laboratory</span>
            </div>
            <h1 className="font-mono text-2xl font-bold uppercase tracking-tight">
              Investigations &amp; Technical Notes
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
              Structured records of ongoing research inquiries, literature observations, and experimental engineering notes stored in PostgreSQL.
            </p>
            <div className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
              Published Topics: <span style={{ color: 'var(--os-accent)' }}>{data.research.length}</span>
            </div>
          </div>
        </div>
      </OSWindow>

      {/* Topics List + Notes Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <OSWindow
          title="TOPIC_INDEX"
          code="LAB"
          className="lg:col-span-5"
          animateEnter={motionConfig.enabled}
          delay={0.08}
        >
          {data.research.length === 0 ? (
            <div className="p-6 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              No research entries published yet.
            </div>
          ) : (
            <div>
              {data.research.map((entry) => {
                const isSelected = active?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className="w-full p-5 text-left border-b last:border-b-0 transition-colors cursor-pointer"
                    style={{
                      borderColor: 'var(--os-border)',
                      backgroundColor: isSelected ? 'var(--os-accent-glow)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span style={{ color: 'var(--os-accent)' }}>{entry.code}</span>
                      <span style={{ color: 'var(--os-text-dim)' }}>{entry.status}</span>
                    </div>
                    <h2 className="mt-1.5 font-mono text-sm font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                      {entry.title}
                    </h2>
                    <div className="mt-3">
                      <SegmentedBar percent={entry.progress} segments={20} highlighted={isSelected} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </OSWindow>

        <OSWindow
          title={active ? active.code : 'TECHNICAL_NOTES'}
          code="NOTES"
          className="lg:col-span-7"
          animateEnter={motionConfig.enabled}
          delay={0.14}
        >
          {active ? (
            <motion.div
              key={active.id}
              initial={motionConfig.enabled ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span style={{ color: 'var(--os-accent)' }}>
                  {active.category} · {active.status}
                </span>
                <span className="tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                  Progress: {active.progress}%
                </span>
              </div>

              <h2 className="font-mono text-xl font-bold uppercase">{active.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {active.summary}
              </p>

              <pre
                className="border p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap"
                style={{
                  borderColor: 'var(--os-border-strong)',
                  backgroundColor: 'var(--os-bg)',
                  color: 'var(--os-text)',
                }}
              >
                {active.technicalNotes || 'No technical notes entered yet.'}
              </pre>

              {active.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {active.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="border px-2 py-0.5 font-mono text-[10px] uppercase"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {(active.documentUrl || active.publicationUrl) && (
                <div className="flex flex-wrap gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                  {active.documentUrl && (
                    <button
                      type="button"
                      onClick={() => setDocUrl(active.documentUrl)}
                      className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                      style={{ borderColor: 'var(--os-border-strong)' }}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Preview PDF</span>
                    </button>
                  )}
                  {active.publicationUrl && (
                    <a
                      href={active.publicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs hover:border-[var(--os-accent)]"
                      style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-accent)' }}
                    >
                      <span>Publication</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="p-6 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              Select a research entry to read technical notes.
            </div>
          )}
        </OSWindow>
      </div>

      {docUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setDocUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="os-panel-elevated flex h-[85vh] w-full max-w-4xl flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)' }}>
              <span>Research Document Preview</span>
              <button type="button" onClick={() => setDocUrl(null)} className="flex items-center gap-1 border px-2 py-1 cursor-pointer" style={{ borderColor: 'var(--os-border)' }}>
                <X className="h-3.5 w-3.5" /> Close
              </button>
            </div>
            <iframe src={docUrl} title="Research Document" className="w-full flex-1 bg-black" />
          </div>
        </div>
      )}
    </div>
  );
}
