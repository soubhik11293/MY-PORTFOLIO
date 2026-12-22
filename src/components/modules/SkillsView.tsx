import { useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';
import type { PublicPortfolioPayload, ThemeId } from '../../types/portfolio';
import { NeuralGlobeCanvas } from '../NeuralGlobeCanvas';

interface SkillsViewProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
}

export function SkillsView({ data, theme }: SkillsViewProps) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.skills.map((s) => s.category)));
    return ['All', ...unique];
  }, [data.skills]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.skills.filter((s) => {
      const catOk = category === 'All' || s.category === category;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [data.skills, category, query]);

  const neuralNodes = useMemo(
    () =>
      filtered.map((s) => ({
        id: `skill-${s.id}`,
        label: s.name,
        category: s.category,
        detail: s.description,
      })),
    [filtered],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            SKILLS.DAT
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            Technical Skill Matrix
          </h1>
        </div>
        <p className="font-mono text-xs max-w-md text-right" style={{ color: 'var(--os-text-muted)' }}>
          Values reflect entries manually configured by the administrator.
        </p>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Skill category filter">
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

        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--os-text-dim)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter skills..."
            aria-label="Filter skills"
            className="w-full border bg-transparent py-2 pr-3 pl-9 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
            style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-surface)', color: 'var(--os-text)' }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="os-panel p-8 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              No matching skills found.
            </div>
          ) : (
            filtered.map((skill) => {
              const isOpen = expandedId === skill.id;
              return (
                <div key={skill.id} className="os-panel">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : skill.id)}
                    aria-expanded={isOpen}
                    className="w-full p-4 text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 font-mono">
                          <span className="text-sm font-semibold" style={{ color: 'var(--os-text)' }}>
                            {skill.name}
                          </span>
                          <span className="text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
                            {skill.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                        <span style={{ color: 'var(--os-accent)' }}>{skill.level}%</span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" style={{ color: 'var(--os-text-muted)' }} />
                        ) : (
                          <ChevronDown className="h-4 w-4" style={{ color: 'var(--os-text-muted)' }} />
                        )}
                      </div>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden" style={{ backgroundColor: 'var(--os-bg)', border: '1px solid var(--os-border)' }}>
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${Math.max(0, Math.min(100, skill.level))}%`, backgroundColor: 'var(--os-accent)' }}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t px-4 py-3 text-xs leading-relaxed" style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}>
                      <p>{skill.description || 'No additional notes provided.'}</p>
                      <p className="mt-1.5 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                        Source note: {skill.levelLabel}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <NeuralGlobeCanvas
            nodes={neuralNodes}
            theme={theme}
            heightClass="h-[380px]"
            title="3D Neural Skill Network"
            onSelectNode={(node) => {
              const found = data.skills.find((s) => `skill-${s.id}` === node.id);
              if (found) setExpandedId(found.id);
            }}
          />
        </div>
      </div>
    </div>
  );
}
