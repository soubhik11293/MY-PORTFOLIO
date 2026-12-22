import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowUpRight, CheckCircle2, Send } from 'lucide-react';
import type { PublicPortfolioPayload, ThemeId } from '../../types/portfolio';
import { OSWindow } from '../OSWindow';
import { OSSceneEngine, type SceneMotionConfig } from '../OSSceneEngine';

interface ContactEnvironmentProps {
  data: PublicPortfolioPayload;
  theme: ThemeId;
  motionConfig: SceneMotionConfig;
}

export function ContactEnvironment({ data, theme, motionConfig }: ContactEnvironmentProps) {
  const p = data.profile;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          subject: subject || 'Portfolio Inquiry',
          message,
          website,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setFeedback({ kind: 'error', text: json.error || 'Could not transmit message.' });
      } else {
        setFeedback({ kind: 'success', text: json.message || 'Message received and stored securely.' });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Network error. Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" data-testid="env-contact">
      {/* Left: Channels + compact 3D beacon */}
      <OSWindow
        title="CHANNELS"
        code="008"
        className="lg:col-span-5 flex flex-col"
        animateEnter={motionConfig.enabled}
      >
        <div className="flex flex-col h-full justify-between" style={{ backgroundColor: 'var(--os-bg)' }}>
          <div className="p-6 space-y-3 text-sm leading-relaxed" style={{ color: 'var(--os-text-muted)' }}>
            <h1 className="font-mono text-2xl font-bold uppercase" style={{ color: 'var(--os-text)' }}>
              Communication Terminal
            </h1>
            <p>
              Reach out for research collaborations, software engineering projects, or technical inquiries. Messages are validated and stored securely in PostgreSQL.
            </p>
          </div>

          <div className="border-y" style={{ borderColor: 'var(--os-border)' }}>
            <OSSceneEngine
              mode="contact"
              nodes={[
                { id: 'c-1', label: 'Direct Mail', category: 'Contact' },
                { id: 'c-2', label: 'Collaboration', category: 'Research' },
              ]}
              theme={theme}
              motion={motionConfig}
              heightClass="h-44 w-full"
              title="Communication Signal Beacon"
            />
          </div>

          <div>
            {p?.contactEmail && (
              <a
                href={`mailto:${p.contactEmail}`}
                className="flex items-center justify-between gap-4 border-b px-6 py-3.5 font-mono text-xs hover:bg-[var(--os-surface-elevated)]"
                style={{ borderColor: 'var(--os-border)' }}
              >
                <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>Email</span>
                <span className="truncate" style={{ color: 'var(--os-accent)' }}>{p.contactEmail}</span>
              </a>
            )}
            {data.socialLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 border-b px-6 py-3.5 font-mono text-xs hover:bg-[var(--os-surface-elevated)]"
                style={{ borderColor: 'var(--os-border)' }}
              >
                <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>{link.label}</span>
                <span className="flex items-center gap-1 truncate" style={{ color: 'var(--os-text)' }}>
                  {link.url.replace(/^https?:\/\//, '')}
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </span>
              </a>
            ))}
            {p?.location && (
              <div className="flex items-center justify-between gap-4 px-6 py-3.5 font-mono text-xs">
                <span className="uppercase" style={{ color: 'var(--os-text-dim)' }}>Location</span>
                <span style={{ color: 'var(--os-text)' }}>{p.location}</span>
              </div>
            )}
          </div>
        </div>
      </OSWindow>

      {/* Right: Interactive Form Window */}
      <OSWindow
        title="NEW_MESSAGE.SYS"
        code="TRANSMIT"
        className="lg:col-span-7 flex flex-col"
        animateEnter={motionConfig.enabled}
        delay={0.08}
      >
        <form onSubmit={handleSubmit} className="flex flex-col h-full justify-between" style={{ backgroundColor: 'var(--os-bg)' }}>
          <div className="hidden" aria-hidden="true">
            <label htmlFor="os-contact-hp">Website</label>
            <input id="os-contact-hp" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div className="divide-y flex-1" style={{ borderColor: 'var(--os-border)' }}>
            <div className="grid grid-cols-1 sm:grid-cols-2">
              <label className="block border-b sm:border-b-0 sm:border-r p-5" style={{ borderColor: 'var(--os-border)' }}>
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] mb-2" style={{ color: 'var(--os-text-dim)' }}>Name *</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-transparent font-mono text-sm focus:outline-none"
                  style={{ color: 'var(--os-text)' }}
                />
              </label>
              <label className="block p-5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.1em] mb-2" style={{ color: 'var(--os-text-dim)' }}>Email *</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full bg-transparent font-mono text-sm focus:outline-none"
                  style={{ color: 'var(--os-text)' }}
                />
              </label>
            </div>

            <label className="block p-5" style={{ borderColor: 'var(--os-border)' }}>
              <span className="block font-mono text-[10px] uppercase tracking-[0.1em] mb-2" style={{ color: 'var(--os-text-dim)' }}>Subject / Organization *</span>
              <input
                type="text"
                required
                minLength={2}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Research collaboration, engineering inquiry..."
                className="w-full bg-transparent font-mono text-sm focus:outline-none"
                style={{ color: 'var(--os-text)' }}
              />
            </label>

            <label className="block p-5" style={{ borderColor: 'var(--os-border)' }}>
              <span className="block font-mono text-[10px] uppercase tracking-[0.1em] mb-2" style={{ color: 'var(--os-text-dim)' }}>Message *</span>
              <textarea
                required
                minLength={10}
                rows={7}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message (minimum 10 characters)..."
                className="w-full bg-transparent font-mono text-sm leading-relaxed focus:outline-none resize-none"
                style={{ color: 'var(--os-text)' }}
              />
            </label>
          </div>

          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className="flex items-center gap-2 border-t px-5 py-3 font-mono text-xs"
              style={{
                borderColor: 'var(--os-border)',
                backgroundColor: feedback.kind === 'success' ? 'var(--os-accent-glow)' : 'transparent',
                color: feedback.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
              }}
            >
              {feedback.kind === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              <span>{feedback.text}</span>
            </motion.div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 border-t py-4 font-mono text-xs font-bold uppercase tracking-[0.14em] transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-60"
            style={{
              borderColor: 'var(--os-accent)',
              backgroundColor: 'var(--os-accent)',
              color: '#040706',
            }}
          >
            <Send className="h-3.5 w-3.5" />
            <span>{busy ? 'TRANSMITTING...' : 'TRANSMIT MESSAGE'}</span>
          </button>
        </form>
      </OSWindow>
    </div>
  );
}
