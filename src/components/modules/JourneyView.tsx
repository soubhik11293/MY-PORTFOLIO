import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { PublicPortfolioPayload } from '../../types/portfolio';

interface JourneyViewProps {
  data: PublicPortfolioPayload;
}

export function JourneyView({ data }: JourneyViewProps) {
  const [expandedId, setExpandedId] = useState<number | null>(data.timeline[0]?.id ?? null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            JOURNEY.LOG
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            Education & Milestone Event Log
          </h1>
        </div>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
          {data.education.length} education · {data.timeline.length} milestones
        </span>
      </div>

      {/* Academic Background */}
      <section className="os-panel p-5 sm:p-6">
        <h2 className="font-mono text-sm font-semibold border-b pb-2.5 mb-4" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
          Academic Background
        </h2>
        {data.education.length === 0 ? (
          <p className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
            No education entries published yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.education.map((ed) => (
              <div key={ed.id} className="border p-4" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span style={{ color: 'var(--os-accent)' }}>{ed.period}</span>
                  <span style={{ color: 'var(--os-text-dim)' }}>{ed.location}</span>
                </div>
                <h3 className="mt-1.5 font-mono text-sm font-semibold" style={{ color: 'var(--os-text)' }}>
                  {ed.degree}
                </h3>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--os-text-muted)' }}>
                  {ed.institution}{ed.field ? ` · ${ed.field}` : ''}
                </p>
                {ed.description && (
                  <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                    {ed.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chronological Event Log */}
      <section className="os-panel p-5 sm:p-6">
        <h2 className="font-mono text-sm font-semibold border-b pb-2.5 mb-5" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
          Chronological Timeline
        </h2>
        {data.timeline.length === 0 ? (
          <p className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
            No milestones published yet.
          </p>
        ) : (
          <ol className="relative space-y-4 border-l ml-2 pl-6" style={{ borderColor: 'var(--os-border-strong)' }}>
            {data.timeline.map((item) => {
              const isOpen = expandedId === item.id;
              return (
                <li key={item.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[30px] top-4 h-2.5 w-2.5 border"
                    style={{
                      backgroundColor: isOpen ? 'var(--os-accent)' : 'var(--os-bg)',
                      borderColor: 'var(--os-accent)',
                    }}
                  />
                  <div className="border" style={{ borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 p-4 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span className="tabular-nums font-semibold" style={{ color: 'var(--os-accent)' }}>
                            {item.dateLabel}
                          </span>
                          <span aria-hidden="true" style={{ color: 'var(--os-text-dim)' }}>·</span>
                          <span style={{ color: 'var(--os-text-muted)' }}>{item.kind}</span>
                        </div>
                        <h3 className="mt-1 font-mono text-sm font-semibold" style={{ color: 'var(--os-text)' }}>
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs" style={{ color: 'var(--os-text-muted)' }}>
                          {item.summary}
                        </p>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 shrink-0" style={{ color: 'var(--os-accent)' }} />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--os-text-dim)' }} />
                      )}
                    </button>
                    {isOpen && item.details && (
                      <div className="border-t px-4 py-3 text-xs leading-relaxed" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
                        {item.details}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
