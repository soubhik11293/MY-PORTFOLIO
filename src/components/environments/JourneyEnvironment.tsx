import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, Milestone, Minus, Plus } from 'lucide-react';
import type { PublicPortfolioPayload } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import type { SceneMotionConfig } from '../OSSceneEngine';

interface JourneyEnvironmentProps {
  data: PublicPortfolioPayload;
  motionConfig: SceneMotionConfig;
}

export function JourneyEnvironment({ data, motionConfig }: JourneyEnvironmentProps) {
  const rows = useMemo(() => {
    const tl = data.timeline.map((t) => ({
      key: `tl-${t.id}`,
      type: 'milestone' as const,
      period: t.dateLabel,
      title: t.title,
      subtitle: t.kind,
      summary: t.summary,
      details: t.details,
    }));
    const ed = data.education.map((e) => ({
      key: `ed-${e.id}`,
      type: 'education' as const,
      period: e.period,
      title: `${e.degree}${e.field ? ` — ${e.field}` : ''}`,
      subtitle: e.institution,
      summary: e.description || e.location,
      details: e.location ? `Location: ${e.location}` : '',
    }));
    return [...tl, ...ed];
  }, [data.timeline, data.education]);

  const [openKey, setOpenKey] = useState<string | null>(rows[0]?.key ?? null);

  return (
    <div className="space-y-4" data-testid="env-journey">
      <OSWindow
        title="JOURNEY_LOG"
        code="006"
        badge={`${rows.length} ${rows.length === 1 ? 'ENTRY' : 'ENTRIES'}`}
        animateEnter={motionConfig.enabled}
      >
        {rows.length === 0 ? (
          <div className="p-8 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
            No education or timeline records published yet.
          </div>
        ) : (
          <div className="relative p-5 sm:p-8">
            {/* Vertical timeline spine */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute left-10 top-8 bottom-8 w-px"
              style={{ backgroundColor: 'var(--os-border-strong)' }}
            />

            <div className="space-y-4">
              {rows.map((row, idx) => {
                const isOpen = openKey === row.key;
                return (
                  <motion.div
                    key={row.key}
                    initial={motionConfig.enabled ? { opacity: 0, x: -12 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                    className="relative sm:pl-12"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden sm:flex absolute left-[22px] top-5 h-4 w-4 items-center justify-center border"
                      style={{
                        borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border-strong)',
                        backgroundColor: isOpen ? 'var(--os-accent)' : 'var(--os-bg)',
                      }}
                    />

                    <div
                      className="border transition-colors"
                      style={{
                        borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border)',
                        backgroundColor: isOpen ? 'var(--os-surface-elevated)' : 'var(--os-bg)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenKey(isOpen ? null : row.key)}
                        aria-expanded={isOpen}
                        className="flex w-full items-start justify-between gap-4 p-5 text-left cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase">
                            <span className="flex items-center gap-1" style={{ color: 'var(--os-accent)' }}>
                              {row.type === 'education' ? <GraduationCap className="h-3.5 w-3.5" /> : <Milestone className="h-3.5 w-3.5" />}
                              <span>{row.period}</span>
                            </span>
                            <span style={{ color: 'var(--os-text-dim)' }}>· {row.subtitle}</span>
                          </div>
                          <h2 className="font-mono text-base sm:text-lg font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                            {row.title}
                          </h2>
                        </div>
                        <span
                          className="shrink-0 flex h-7 w-7 items-center justify-center border"
                          style={{
                            borderColor: isOpen ? 'var(--os-accent)' : 'var(--os-border-strong)',
                            color: isOpen ? 'var(--os-accent)' : 'var(--os-text-muted)',
                          }}
                        >
                          {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden border-t"
                            style={{ borderColor: 'var(--os-border)' }}
                          >
                            <div className="p-5 space-y-2 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                              <p>{row.summary}</p>
                              {row.details && (
                                <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                                  {row.details}
                                </p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </OSWindow>
    </div>
  );
}
