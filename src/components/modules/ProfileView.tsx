import { ExternalLink } from 'lucide-react';
import type { PublicPortfolioPayload } from '../../types/portfolio';
import { SafeImage } from '../SafeImage';

interface ProfileViewProps {
  data: PublicPortfolioPayload;
  mode: 'profile' | 'about';
}

export function ProfileView({ data, mode }: ProfileViewProps) {
  const p = data.profile;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            {mode === 'profile' ? 'PROFILE.SYS' : 'ABOUT.ME'}
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            {mode === 'profile' ? 'Technical Personnel Profile' : 'Engineering Biography & Vision'}
          </h1>
        </div>
        <span className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          {p?.location ?? 'India'} · {p?.availabilityStatus ?? 'Available'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4 os-panel p-5 flex flex-col justify-between">
          <div>
            <div className="os-portrait-scan aspect-square w-full overflow-hidden border mb-5" style={{ borderColor: 'var(--os-border-strong)' }}>
              <SafeImage
                src={p?.photoUrl}
                alt={p ? `Portrait of ${p.fullName}` : 'Portrait'}
                fallbackLabel={p?.fullName || 'SOUBHIK'}
              />
            </div>
            <h2 className="font-mono text-xl font-bold" style={{ color: 'var(--os-text)' }}>
              {p?.fullName ?? 'Soubhik'}
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--os-accent)' }}>
              {p?.title}
            </p>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
              {p?.shortIntro}
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
            {data.socialLinks.map((s) => (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
              >
                <span>{s.label}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="os-panel p-6">
            <h3 className="font-mono text-sm font-semibold border-b pb-2.5 mb-4" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
              Biography
            </h3>
            <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--os-text)' }}>
              {(p?.biography ?? '').split('\n\n').map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="os-panel p-5">
              <h3 className="font-mono text-sm font-semibold border-b pb-2 mb-3" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
                Personal Philosophy
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {p?.philosophy || 'Add your personal philosophy inside the administrator Control Center.'}
              </p>
            </div>
            <div className="os-panel p-5">
              <h3 className="font-mono text-sm font-semibold border-b pb-2 mb-3" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
                Future Ambitions
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                {p?.futureAmbitions || 'Add your research and engineering ambitions inside the administrator Control Center.'}
              </p>
            </div>
          </div>

          <div className="os-panel p-5">
            <h3 className="font-mono text-sm font-semibold border-b pb-2 mb-4" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
              Education & Focus Areas
            </h3>
            <div className="space-y-4">
              {data.education.map((ed) => (
                <div key={ed.id} className="border-b pb-3 last:border-b-0 last:pb-0" style={{ borderColor: 'var(--os-border)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-semibold" style={{ color: 'var(--os-text)' }}>
                      {ed.degree}{ed.field ? ` — ${ed.field}` : ''}
                    </span>
                    <span style={{ color: 'var(--os-accent)' }}>{ed.period}</span>
                  </div>
                  <div className="mt-1 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                    {ed.institution}{ed.location ? ` · ${ed.location}` : ''}
                  </div>
                  {ed.description && (
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                      {ed.description}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {p?.technicalInterests && p.technicalInterests.length > 0 && (
              <div className="mt-5 border-t pt-4" style={{ borderColor: 'var(--os-border)' }}>
                <div className="font-mono text-[11px] mb-1.5" style={{ color: 'var(--os-text-dim)' }}>
                  Technical interests
                </div>
                <p className="text-sm" style={{ color: 'var(--os-text)' }}>
                  {p.technicalInterests.join(' · ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
