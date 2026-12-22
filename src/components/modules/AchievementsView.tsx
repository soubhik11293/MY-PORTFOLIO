import { useState } from 'react';
import { Award, ExternalLink, FileText, X } from 'lucide-react';
import type { AchievementData, PublicPortfolioPayload } from '../../types/portfolio';
import { SafeImage } from '../SafeImage';

interface AchievementsViewProps {
  data: PublicPortfolioPayload;
}

export function AchievementsView({ data }: AchievementsViewProps) {
  const [preview, setPreview] = useState<AchievementData | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            ACHIEVEMENTS.DB
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            Digital Credentials Archive
          </h1>
        </div>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
          {data.achievements.length} records
        </span>
      </div>

      {data.achievements.length === 0 ? (
        <div className="os-panel p-10 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          No credentials published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.achievements.map((item) => (
            <article key={item.id} className="os-panel p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="flex items-center gap-1.5" style={{ color: 'var(--os-accent)' }}>
                    <Award className="h-3.5 w-3.5" />
                    <span>{item.kind}</span>
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--os-text-muted)' }}>
                    {item.dateLabel}
                  </span>
                </div>
                <h2 className="mt-2.5 font-mono text-sm font-semibold leading-snug" style={{ color: 'var(--os-text)' }}>
                  {item.title}
                </h2>
                <p className="mt-1 font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                  {item.issuer}
                </p>
                {item.credentialId && (
                  <p className="mt-2 font-mono text-[11px]" style={{ color: 'var(--os-text-dim)' }}>
                    ID: {item.credentialId}
                  </p>
                )}
                {item.description && (
                  <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
                    {item.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t pt-3" style={{ borderColor: 'var(--os-border)' }}>
                {item.documentUrl && (
                  <button
                    type="button"
                    onClick={() => setPreview(item)}
                    className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] cursor-pointer"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
                  >
                    <FileText className="h-3 w-3" />
                    <span>Preview</span>
                  </button>
                )}
                {item.verifyUrl && (
                  <a
                    href={item.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[11px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                    style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-accent)' }}
                  >
                    <span>Verify</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreview(null)}
          role="dialog"
          aria-modal="true"
          aria-label={preview.title}
        >
          <div className="os-panel-elevated flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b px-4 py-3 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)' }}>
              <span className="truncate">{preview.title}</span>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="flex items-center gap-1 border px-2 py-1 hover:border-[var(--os-accent)] cursor-pointer shrink-0"
                style={{ borderColor: 'var(--os-border)', color: 'var(--os-text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-black">
              {preview.documentUrl.toLowerCase().includes('.pdf') ? (
                <iframe src={preview.documentUrl} title={preview.title} className="h-[68vh] w-full" />
              ) : (
                <div className="flex justify-center">
                  <SafeImage
                    src={preview.documentUrl}
                    alt={preview.title}
                    className="max-h-[70vh] w-auto object-contain"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
