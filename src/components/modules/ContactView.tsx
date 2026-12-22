import { useState } from 'react';
import { ExternalLink, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PublicPortfolioPayload } from '../../types/portfolio';

interface ContactViewProps {
  data: PublicPortfolioPayload;
}

export function ContactView({ data }: ContactViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot spam trap
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setFeedback({ kind: 'error', text: json.error || 'Could not submit your message.' });
      } else {
        setFeedback({
          kind: 'success',
          text: json.message || 'Message received and stored securely.',
        });
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setFeedback({ kind: 'error', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--os-border-strong)' }}>
        <div>
          <p className="font-mono text-xs" style={{ color: 'var(--os-accent)' }}>
            CONTACT.SYS
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
            Communication Channel
          </h1>
        </div>
        <span className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
          Validated · Stored securely in database
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="os-panel p-5 space-y-3">
            <h2 className="font-mono text-sm font-semibold border-b pb-2" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
              Direct Channels
            </h2>
            {data.profile?.contactEmail && (
              <div className="font-mono text-xs">
                <div style={{ color: 'var(--os-text-dim)' }}>Email</div>
                <a
                  href={`mailto:${data.profile.contactEmail}`}
                  className="mt-0.5 inline-block hover:underline break-all"
                  style={{ color: 'var(--os-text)' }}
                >
                  {data.profile.contactEmail}
                </a>
              </div>
            )}
            <div className="font-mono text-xs">
              <div style={{ color: 'var(--os-text-dim)' }}>Location</div>
              <div className="mt-0.5" style={{ color: 'var(--os-text)' }}>
                {data.profile?.location ?? 'India'}
              </div>
            </div>
            <div className="font-mono text-xs">
              <div style={{ color: 'var(--os-text-dim)' }}>Availability</div>
              <div className="mt-0.5" style={{ color: 'var(--os-text)' }}>
                {data.profile?.availabilityStatus ?? 'Available'}
              </div>
            </div>
          </div>

          <div className="os-panel p-5">
            <h2 className="font-mono text-sm font-semibold border-b pb-2 mb-3" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
              Social Profiles
            </h2>
            <div className="space-y-2">
              {data.socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border px-3 py-2 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                  style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
                >
                  <span>{link.label}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-8 os-panel p-6 space-y-4" aria-label="Contact message form">
          <div className="border-b pb-2.5 font-mono text-xs" style={{ borderColor: 'var(--os-border)', color: 'var(--os-accent)' }}>
            Send Message
          </div>

          {/* Honeypot field hidden from human users */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Leave empty</label>
            <input
              id="contact-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="mb-1.5 block font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full border px-3 py-2.5 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
                style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                Email *
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full border px-3 py-2.5 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
                style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-subject" className="mb-1.5 block font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              Subject *
            </label>
            <input
              id="contact-subject"
              type="text"
              required
              minLength={2}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Research collaboration, project inquiry..."
              className="w-full border px-3 py-2.5 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
              style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
            />
          </div>

          <div>
            <label htmlFor="contact-message" className="mb-1.5 block font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              Message *
            </label>
            <textarea
              id="contact-message"
              required
              minLength={10}
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message here (minimum 10 characters)..."
              className="w-full border px-3 py-2.5 font-mono text-xs leading-relaxed focus:border-[var(--os-accent)] focus:outline-none"
              style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
            />
          </div>

          {feedback && (
            <div
              role="status"
              className="flex items-start gap-2.5 border p-3 font-mono text-xs"
              style={{
                borderColor: feedback.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
                backgroundColor: 'var(--os-bg)',
                color: feedback.kind === 'success' ? 'var(--os-accent)' : 'var(--os-danger)',
              }}
            >
              {feedback.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 border px-5 py-2.5 font-mono text-xs font-medium transition-opacity disabled:opacity-60 cursor-pointer"
              style={{
                backgroundColor: 'var(--os-accent)',
                borderColor: 'var(--os-accent)',
                color: 'var(--os-bg)',
              }}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
