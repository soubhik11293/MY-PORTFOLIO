import { motion } from 'framer-motion';
import { BookOpen, Compass, Cpu, Sparkles } from 'lucide-react';
import type { PublicPortfolioPayload } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import type { SceneMotionConfig } from '../OSSceneEngine';

interface AboutEnvironmentProps {
  data: PublicPortfolioPayload;
  motionConfig: SceneMotionConfig;
}

export function AboutEnvironment({ data, motionConfig }: AboutEnvironmentProps) {
  const p = data.profile;
  const paragraphs = (p?.biography || '')
    .split('\n\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4" data-testid="env-about">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Editorial Biography */}
        <OSWindow
          title="BIOGRAPHY"
          code="002"
          badge="EDITORIAL"
          className="lg:col-span-8"
          animateEnter={motionConfig.enabled}
        >
          <div className="p-6 sm:p-8 space-y-6">
            <motion.h1
              initial={motionConfig.enabled ? { opacity: 0, y: 14 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono text-2xl sm:text-4xl font-bold uppercase tracking-tight leading-tight text-balance"
            >
              {p?.fullName || 'About'} — Engineering &amp; Research Profile
            </motion.h1>

            {paragraphs.length === 0 ? (
              <p className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                No biography text published yet.
              </p>
            ) : (
              <div className="space-y-4 max-w-3xl">
                {paragraphs.map((para, idx) => (
                  <motion.p
                    key={idx}
                    initial={motionConfig.enabled ? { opacity: 0, y: 10 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.08 + idx * 0.07 }}
                    className="text-sm sm:text-[15px] leading-relaxed"
                    style={{ color: 'var(--os-text-muted)' }}
                  >
                    {para}
                  </motion.p>
                ))}
              </div>
            )}

            {p?.philosophy && (
              <motion.blockquote
                initial={motionConfig.enabled ? { opacity: 0, x: -10 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.22 }}
                className="p-5 font-mono text-xs sm:text-sm leading-relaxed border-l-2"
                style={{
                  borderColor: 'var(--os-accent)',
                  backgroundColor: 'var(--os-accent-soft)',
                  color: 'var(--os-text)',
                }}
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em]" style={{ color: 'var(--os-accent)' }}>
                  <Sparkles className="h-3 w-3" /> Philosophy
                </div>
                {p.philosophy}
              </motion.blockquote>
            )}
          </div>
        </OSWindow>

        {/* Right Column: Ambitions + Interests */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <OSWindow
            title="FUTURE_AMBITIONS"
            code="DIR"
            animateEnter={motionConfig.enabled}
            delay={0.08}
          >
            <div className="p-6 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs uppercase" style={{ color: 'var(--os-accent)' }}>
                <Compass className="h-4 w-4" />
                <span>Research Direction</span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {p?.futureAmbitions || 'No future ambitions entry published yet.'}
              </p>
            </div>
          </OSWindow>

          <OSWindow
            title="INTEREST_MATRIX"
            code="TAGS"
            animateEnter={motionConfig.enabled}
            delay={0.14}
            className="flex-1"
          >
            <div className="p-6 space-y-5">
              <div>
                <div className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
                  <Cpu className="h-3 w-3" /> Technical Interests
                </div>
                {p && p.technicalInterests.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {p.technicalInterests.map((item) => (
                      <span
                        key={item}
                        className="border px-2.5 py-1 font-mono text-[11px]"
                        style={{
                          borderColor: 'var(--os-border-strong)',
                          backgroundColor: 'var(--os-bg)',
                          color: 'var(--os-text)',
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>None added yet.</p>
                )}
              </div>

              <div className="border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
                  Currently Exploring
                </div>
                {p && p.currentLearningAreas.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {p.currentLearningAreas.map((item) => (
                      <span
                        key={item}
                        className="border px-2.5 py-1 font-mono text-[11px]"
                        style={{
                          borderColor: 'var(--os-accent)',
                          backgroundColor: 'var(--os-accent-glow)',
                          color: 'var(--os-accent)',
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>None added yet.</p>
                )}
              </div>
            </div>
          </OSWindow>
        </div>
      </div>

      {/* Education Band */}
      <OSWindow
        title="ACADEMIC_BACKGROUND"
        code="EDU"
        animateEnter={motionConfig.enabled}
        delay={0.18}
      >
        {data.education.length === 0 ? (
          <div className="p-6 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
            No education entries published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2">
            {data.education.map((ed, idx) => (
              <motion.div
                key={ed.id}
                initial={motionConfig.enabled ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 + idx * 0.06 }}
                className={`p-6 space-y-2 border-b md:border-b-0 ${idx % 2 === 1 ? 'md:border-l' : ''}`}
                style={{ borderColor: 'var(--os-border)' }}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="flex items-center gap-1.5 uppercase" style={{ color: 'var(--os-accent)' }}>
                    <BookOpen className="h-3.5 w-3.5" />
                    {ed.period}
                  </span>
                  {ed.location && (
                    <span style={{ color: 'var(--os-text-dim)' }}>{ed.location}</span>
                  )}
                </div>
                <h2 className="font-mono text-base font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                  {ed.degree}{ed.field ? ` — ${ed.field}` : ''}
                </h2>
                <div className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                  {ed.institution}
                </div>
                {ed.description && (
                  <p className="text-sm leading-relaxed pt-1" style={{ color: 'var(--os-text-muted)' }}>
                    {ed.description}
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </OSWindow>
    </div>
  );
}
