import { useMemo, useState } from 'react';
import { FileText, ExternalLink, X } from 'lucide-react';
import type { PublicPortfolioPayload, ResearchData, ThemeId } from '../../types/portfolio';
import { NeuralGlobeCanvas } from '../NeuralGlobeCanvas';

interface ResearchViewProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
}

export function ResearchView({ data, theme }: ResearchViewProps) {
  const [selectedId, setSelectedId] = useState<number | null>(data.research[0]?.id ?? null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.research.map((r) => r.category)));
    return ['All', ...unique];
  }, [data.research]);

  const filtered = useMemo(
    () => data.research.filter((r) => category === 'All' || r.category === category),
    [data.research, category],
  );

  const activeEntry: ResearchData | null = useMemo(
    () => filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const scientificNodes = useMemo(
    () =>
      data.research.flatMap((r) => [
        { id: `r-${r.id}`, label: r.code, category: r.category, detail: r.title },
        ...r.keywords.map((kw, i) => ({
          id: `rk-${r.id}-${i}`,
          label: kw,
          category: r.category,
        })),
      ]),
    [data.research],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            RESEARCH.LAB
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            Scientific Research Environment
          </h1>
        </div>
        <span className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          Exploratory notes & literature archive (no fabricated publications)
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Research category filter">
        {categories.map((cat) => (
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="os-panel p-8 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              No research topics available in this category.
            </div>
          ) : (
            filtered.map((entry) => {
              const active = activeEntry?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className="w-full os-panel p-4 text-left transition-colors hover:border-[var(--os-accent)] cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--os-accent)' : 'var(--os-border)',
                    backgroundColor: active ? 'var(--os-surface-elevated)' : 'var(--os-surface)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span style={{ color: 'var(--os-accent)' }}>{entry.code}</span>
                    <span style={{ color: 'var(--os-text-muted)' }}>{entry.status}</span>
                  </div>
                  <h2 className="mt-1.5 font-mono text-sm font-semibold" style={{ color: 'var(--os-text)' }}>
                    {entry.title}
                  </h2>
                  <p className="mt-1 text-xs line-clamp-2" style={{ color: 'var(--os-text-muted)' }}>
                    {entry.summary}
                  </p>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between font-mono text-[10px] tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                      <span>Admin-tracked progress</span>
                      <span>{entry.progress}%</span>
                    </div>
                    <div className="h-1 w-full" style={{ backgroundColor: 'var(--os-bg)', border: '1px solid var(--os-border)' }}>
                      <div className="h-full" style={{ width: `${Math.max(0, Math.min(100, entry.progress))}%`, backgroundColor: 'var(--os-accent)' }} />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 space-y-5">
          {activeEntry && (
            <div className="os-panel p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 font-mono text-xs" style={{ borderColor: 'var(--os-border)' }}>
                <span style={{ color: 'var(--os-accent)' }}>
                  {activeEntry.code} · {activeEntry.category}
                </span>
                <span style={{ color: 'var(--os-text-muted)' }}>{activeEntry.status}</span>
              </div>

              <h2 className="font-mono text-xl font-bold" style={{ color: 'var(--os-text)' }}>
                {activeEntry.title}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text)' }}>
                {activeEntry.summary}
              </p>

              <div className="border p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text-muted)' }}>
                {activeEntry.technicalNotes || 'No technical notes added yet.'}
              </div>

              {activeEntry.keywords.length > 0 && (
                <div className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                  Keywords: <span style={{ color: 'var(--os-text-muted)' }}>{activeEntry.keywords.join(' · ')}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-3 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                {activeEntry.documentUrl && (
                  <button
                    type="button"
                    onClick={() => setViewerUrl(activeEntry.documentUrl)}
                    className="flex items-center gap-2 border px-4 py-2 font-mono text-xs cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Preview Document</span>
                  </button>
                )}
                {activeEntry.publicationUrl && (
                  <a
                    href={activeEntry.publicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 border px-4 py-2 font-mono text-xs hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-accent)' }}
                  >
                    <span>Publication Link</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          <NeuralGlobeCanvas
            nodes={scientificNodes}
            theme={theme}
            heightClass="h-72"
            title="3D Research Topic Graph"
          />
        </div>
      </div>

      {viewerUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setViewerUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Document preview"
        >
          <div className="os-panel-elevated flex h-[85vh] w-full max-w-4xl flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)' }}>
              <span>Research Document Viewer</span>
              <button
                type="button"
                onClick={() => setViewerUrl(null)}
                className="flex items-center gap-1 border px-2 py-1 hover:border-[var(--os-accent)] cursor-pointer"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>
            <iframe src={viewerUrl} title="Research PDF document" className="w-full flex-1 bg-black" />
          </div>
        </div>
      )}
    </div>
  );
}
