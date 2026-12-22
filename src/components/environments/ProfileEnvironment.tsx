import { motion } from 'framer-motion';
import { ArrowUpRight, Mail, MapPin } from 'lucide-react';
import type { ModuleId, PublicPortfolioPayload, ThemeId } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { SafeImage } from '../SafeImage';
import { OSSceneEngine, type SceneMotionConfig, type SceneNode } from '../OSSceneEngine';

interface ProfileEnvironmentProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  motionConfig: SceneMotionConfig;
  onNavigate: (mod: ModuleId) => void;
}

export function ProfileEnvironment({
  data,
  theme,
  motionConfig,
  onNavigate,
}: ProfileEnvironmentProps) {
  const p = data.profile;
  const sphereNodes: SceneNode[] = [
    ...data.skills.slice(0, 12).map((s) => ({
      id: `sk-${s.id}`,
      label: s.name,
      category: s.category,
      level: s.level,
    })),
    ...data.research.slice(0, 6).map((r) => ({
      id: `rs-${r.id}`,
      label: r.code,
      category: 'Research',
    })),
  ];

  const stats = [
    { label: 'Published Projects', value: data.stats.totalProjects, target: 'projects' as ModuleId },
    { label: 'Research Topics', value: data.stats.totalResearch, target: 'research' as ModuleId },
    { label: 'Tracked Skills', value: data.stats.totalSkills, target: 'skills' as ModuleId },
    { label: 'Credentials', value: data.stats.totalCertifications, target: 'achievements' as ModuleId },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" data-testid="env-profile">
      {/* Left: Portrait with scanning line & identity window */}
      <OSWindow
        title="IDENTITY"
        code="001"
        badge="LIVE DB"
        className="lg:col-span-4 xl:col-span-3"
        animateEnter={motionConfig.enabled}
      >
        <div className="flex flex-col h-full justify-between" style={{ backgroundColor: 'var(--os-bg)' }}>
          <div className="os-portrait-wrap relative aspect-[4/4.4] sm:aspect-[4/4.2] lg:aspect-auto lg:min-h-[340px] flex-1 overflow-hidden border-b" style={{ borderColor: 'var(--os-border)' }}>
            {p?.photoUrl ? (
              <motion.div
                initial={motionConfig.enabled ? { scale: 1.06, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full"
              >
                <SafeImage
                  src={p.photoUrl}
                  alt={`Portrait of ${p.fullName}`}
                  fallbackLabel={p.fullName}
                  className="os-portrait-filter h-full w-full object-cover object-top"
                />
              </motion.div>
            ) : (
              <div className="flex h-full w-full items-center justify-center p-6 text-center font-mono text-xs" style={{ color: 'var(--os-text-dim)' }}>
                No portrait uploaded yet.
              </div>
            )}

            {/* Animated technical corner brackets + scanning line */}
            {motionConfig.enabled && motionConfig.neuralMovement && (
              <div className="os-scanline" aria-hidden="true" />
            )}
            <div aria-hidden="true" className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t border-l" style={{ borderColor: 'var(--os-accent)' }} />
            <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t border-r" style={{ borderColor: 'var(--os-accent)' }} />
            <div aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b border-l" style={{ borderColor: 'var(--os-accent)' }} />
            <div aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b border-r" style={{ borderColor: 'var(--os-accent)' }} />

            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
              style={{ background: 'linear-gradient(to top, #040706 10%, transparent)' }}
            />
          </div>

          <div className="p-5 space-y-4">
            <div>
              <h1 className="font-mono text-2xl sm:text-3xl font-bold uppercase tracking-tight leading-none" style={{ color: 'var(--os-text)' }}>
                {p?.fullName || 'Unconfigured Profile'}
              </h1>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.06em]" style={{ color: 'var(--os-text-muted)' }}>
                {p?.title || 'Configure title in database'}
              </p>
            </div>

            <div className="space-y-2 border-t pt-3 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
              {p?.location && (
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--os-text-dim)' }}>
                    <MapPin className="h-3 w-3" /> LOCATION
                  </span>
                  <span style={{ color: 'var(--os-text)' }}>{p.location}</span>
                </div>
              )}
              {p?.availabilityStatus && (
                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 pt-0.5" style={{ color: 'var(--os-text-dim)' }}>STATUS</span>
                  <span className="flex items-start gap-1.5 text-right leading-snug" style={{ color: 'var(--os-accent)' }}>
                    <span className="inline-block h-1.5 w-1.5 shrink-0 mt-1.5" style={{ backgroundColor: 'var(--os-accent)' }} />
                    <span>{p.availabilityStatus}</span>
                  </span>
                </div>
              )}
              {p?.contactEmail && (
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--os-text-dim)' }}>
                    <Mail className="h-3 w-3" /> MAIL
                  </span>
                  <a href={`mailto:${p.contactEmail}`} className="truncate hover:text-[var(--os-accent)]" style={{ color: 'var(--os-text)' }}>
                    {p.contactEmail}
                  </a>
                </div>
              )}
            </div>

            {data.socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t pt-3" style={{ borderColor: 'var(--os-border)' }}>
                {data.socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-2.5 w-2.5" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </OSWindow>

      {/* Right: Summary + Real-time Neural Sphere + Live Database Metrics */}
      <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
        <OSWindow
          title="OVERVIEW"
          code="PROFILE.SYS"
          badge="INTERACTIVE"
          animateEnter={motionConfig.enabled}
          delay={0.05}
        >
          <div className="p-5 sm:p-7 space-y-5">
            <motion.h2
              initial={motionConfig.enabled ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="font-mono text-2xl sm:text-3xl font-bold uppercase tracking-tight leading-tight text-balance"
              style={{ color: 'var(--os-text)' }}
            >
              {p?.title || 'Personal Digital Operating Environment'}
            </motion.h2>

            {p?.shortIntro && (
              <p className="max-w-3xl text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {p.shortIntro}
              </p>
            )}

            {p?.philosophy && (
              <div
                className="max-w-3xl px-4 py-2.5 font-mono text-xs sm:text-sm leading-relaxed"
                style={{
                  backgroundColor: 'var(--os-accent-soft)',
                  borderLeft: '2px solid var(--os-accent)',
                  color: 'var(--os-text)',
                }}
              >
                {p.philosophy}
              </div>
            )}

            {/* Quick Launch Module Actions */}
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: 'Explore Projects', mod: 'projects' as ModuleId },
                { label: '3D Skill Ecosystem', mod: 'skills' as ModuleId },
                { label: 'Research Lab', mod: 'research' as ModuleId },
                { label: 'Send Message', mod: 'contact' as ModuleId },
              ].map((btn, i) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => onNavigate(btn.mod)}
                  className="flex items-center gap-1.5 border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                  style={
                    i === 0
                      ? { backgroundColor: 'var(--os-accent)', color: '#040706', borderColor: 'var(--os-accent)', fontWeight: 700 }
                      : { borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }
                  }
                >
                  <span>{btn.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          </div>
        </OSWindow>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1">
          {/* Live DB Metrics + Interests */}
          <OSWindow
            title="ARCHIVE_INDEX"
            code="DATABASE"
            className="md:col-span-6 flex flex-col"
            animateEnter={motionConfig.enabled}
            delay={0.1}
          >
            <div className="flex flex-col h-full justify-between">
              <div className="grid grid-cols-2 border-b" style={{ borderColor: 'var(--os-border)' }}>
                {stats.map((st, idx) => (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => onNavigate(st.target)}
                    className={`p-5 text-left transition-colors hover:bg-[var(--os-surface-elevated)] cursor-pointer ${
                      idx % 2 === 1 ? 'border-l' : ''
                    } ${idx < 2 ? 'border-b' : ''}`}
                    style={{ borderColor: 'var(--os-border)' }}
                  >
                    <div className="font-mono text-3xl sm:text-4xl font-bold tabular-nums leading-none" style={{ color: 'var(--os-text)' }}>
                      {String(st.value).padStart(2, '0')}
                    </div>
                    <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.08em]" style={{ color: 'var(--os-text-dim)' }}>
                      {st.label}
                    </div>
                  </button>
                ))}
              </div>

              {p && (p.technicalInterests.length > 0 || p.currentLearningAreas.length > 0) && (
                <div className="p-5 space-y-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: 'var(--os-text-dim)' }}>
                    Active Focus Areas
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[...p.technicalInterests, ...p.currentLearningAreas].slice(0, 8).map((tag) => (
                      <span
                        key={tag}
                        className="border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em]"
                        style={{
                          borderColor: 'var(--os-border-strong)',
                          backgroundColor: 'var(--os-bg)',
                          color: 'var(--os-text-muted)',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </OSWindow>

          {/* Real-Time Rotating 3D Neural Sphere */}
          <OSWindow
            title="NEURAL_SPHERE"
            code="WEBGL"
            badge="3D LIVE"
            className="md:col-span-6 flex flex-col"
            animateEnter={motionConfig.enabled}
            delay={0.14}
          >
            <div className="flex flex-col h-full justify-center" style={{ backgroundColor: 'var(--os-bg)' }}>
              <OSSceneEngine
                mode="profile"
                nodes={sphereNodes}
                theme={theme}
                motion={motionConfig}
                heightClass="h-64 sm:h-72 w-full"
                title="Interactive 3D Profile Neural Sphere"
                showHint
                onSelectNode={(n) => {
                  if (n.category === 'Research') onNavigate('research');
                  else onNavigate('skills');
                }}
              />
            </div>
          </OSWindow>
        </div>
      </div>
    </div>
  );
}
