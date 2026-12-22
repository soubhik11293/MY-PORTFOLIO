import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, ExternalLink, FileText, X } from 'lucide-react';
import type { AchievementData, PublicPortfolioPayload } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { SafeImage } from '../SafeImage';
import type { SceneMotionConfig } from '../OSSceneEngine';

interface AchievementsEnvironmentProps {
  data: PublicPortfolioPayload;
  motionConfig: SceneMotionConfig;
}

export function AchievementsEnvironment({ data, motionConfig }: AchievementsEnvironmentProps) {
  const [preview, setPreview] = useState<AchievementData | null>(null);

  return (
    <div className="space-y-4" data-testid="env-achievements">
      <OSWindow
        title="CREDENTIALS_ARCHIVE"
        code="007"
        badge={`${data.achievements.length} ${data.achievements.length === 1 ? 'ENTRY' : 'ENTRIES'}`}
        animateEnter={motionConfig.enabled}
      >
        {data.achievements.length === 0 ? (
          <div className="p-10 text-center font-mono text-xs space-y-2" style={{ color: 'var(--os-text-muted)' }}>
            <Award className="h-8 w-8 mx-auto opacity-50" style={{ color: 'var(--os-accent)' }} />
            <div>No verified credentials or certificates published yet.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {data.achievements.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={motionConfig.enabled ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                className={`p-6 flex flex-col justify-between gap-4 border-b ${
                  idx % 2 === 1 ? 'md:border-l' : ''
                } ${idx % 3 === 0 ? 'lg:border-l-0' : 'lg:border-l'}`}
                style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="flex items-center gap-1.5 uppercase" style={{ color: 'var(--os-accent)' }}>
                      <Award className="h-3.5 w-3.5" />
                      <span>{item.kind}</span>
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--os-text-dim)' }}>{item.dateLabel}</span>
                  </div>
                  <h2 className="font-mono text-base font-bold uppercase" style={{ color: 'var(--os-text)' }}>
                    {item.title}
                  </h2>
                  <div className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                    {item.issuer}
                  </div>
                  {item.description && (
                    <p className="text-sm leading-relaxed pt-1" style={{ color: 'var(--os-text-muted)' }}>
                      {item.description}
                    </p>
                  )}
                  {item.credentialId && (
                    <div className="font-mono text-[10px] uppercase" style={{ color: 'var(--os-text-dim)' }}>
                      ID: {item.credentialId}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 border-t pt-3 font-mono text-[11px]" style={{ borderColor: 'var(--os-border)' }}>
                  {item.documentUrl && (
                    <button
                      type="button"
                      onClick={() => setPreview(item)}
                      className="flex items-center gap-1 underline underline-offset-4 cursor-pointer"
                      style={{ color: 'var(--os-accent)' }}
                    >
                      <FileText className="h-3 w-3" />
                      <span>Preview Document</span>
                    </button>
                  )}
                  {item.verifyUrl && (
                    <a
                      href={item.verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 underline underline-offset-4"
                      style={{ color: 'var(--os-text-muted)' }}
                    >
                      <span>Verify</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </OSWindow>

      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
            onClick={() => setPreview(null)}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={motionConfig.enabled ? { scale: 0.96, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="os-panel-elevated flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b px-4 py-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border-strong)' }}>
                <span>{preview.title}</span>
                <button type="button" onClick={() => setPreview(null)} className="flex items-center gap-1 border px-2 py-1 cursor-pointer" style={{ borderColor: 'var(--os-border)' }}>
                  <X className="h-3.5 w-3.5" /> Close
                </button>
              </div>
              <div className="flex-1 overflow-auto p-4 bg-black">
                {preview.documentUrl.toLowerCase().includes('.pdf') ? (
                  <iframe src={preview.documentUrl} title={preview.title} className="h-[68vh] w-full" />
                ) : (
                  <SafeImage src={preview.documentUrl} alt={preview.title} className="max-h-[70vh] mx-auto w-auto object-contain" />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
