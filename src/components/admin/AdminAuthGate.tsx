import { useState } from 'react';
import { Shield, LogIn, KeyRound, AlertCircle } from 'lucide-react';
import {
  signInWithGoogle,
  signInWithEmail,
  requestPasswordReset,
} from '../../lib/firebase';

interface AdminAuthGateProps {
  onSuccess: () => void;
  authError?: string | null;
}

export function AdminAuthGate({ onSuccess, authError }: AdminAuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'reset') {
        await requestPasswordReset(email.trim());
        setNotice('If this email is registered, a password reset link has been sent.');
      } else {
        await signInWithEmail(email.trim(), password);
        onSuccess();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        setError('Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In above.');
      } else {
        setError(msg.replace('Firebase: ', ''));
      }
    } finally {
      setBusy(false);
    }
  };

  const displayedError = error || authError;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 os-grid-bg" style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}>
      <div className="w-full max-w-md os-panel-elevated p-6 sm:p-8 os-subtle-glow">
        <div className="flex items-center gap-3 border-b pb-4 mb-6" style={{ borderColor: 'var(--os-border-strong)' }}>
          <Shield className="h-5 w-5" style={{ color: 'var(--os-accent)' }} />
          <div>
            <h1 className="font-mono text-base font-bold tracking-tight" style={{ color: 'var(--os-text)' }}>
              Administrator Control Center
            </h1>
            <p className="font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
              Single-owner access — only the authorized account can sign in
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 border px-4 py-2.5 font-mono text-xs font-semibold transition-opacity disabled:opacity-60 cursor-pointer"
          style={{
            backgroundColor: 'var(--os-accent)',
            borderColor: 'var(--os-accent)',
            color: 'var(--os-bg)',
          }}
        >
          <LogIn className="h-4 w-4" />
          <span>{busy ? 'Verifying...' : 'Sign in with Google'}</span>
        </button>

        <div className="my-5 flex items-center gap-3 font-mono text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
          <span className="h-px flex-1" style={{ backgroundColor: 'var(--os-border)' }} />
          <span>OR EMAIL / PASSWORD</span>
          <span className="h-px flex-1" style={{ backgroundColor: 'var(--os-border)' }} />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="admin-email" className="mb-1 block font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@domain.com"
              className="w-full border px-3 py-2 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
              style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
            />
          </div>

          {mode === 'login' && (
            <div>
              <label htmlFor="admin-password" className="mb-1 block font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full border px-3 py-2 font-mono text-xs focus:border-[var(--os-accent)] focus:outline-none"
                style={{ borderColor: 'var(--os-border-strong)', backgroundColor: 'var(--os-bg)', color: 'var(--os-text)' }}
              />
            </div>
          )}

          {displayedError && (
            <div className="flex items-start gap-2 border p-3 font-mono text-xs" style={{ borderColor: 'var(--os-danger)', color: 'var(--os-danger)', backgroundColor: 'var(--os-bg)' }}>
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          {notice && (
            <div className="border p-3 font-mono text-xs" style={{ borderColor: 'var(--os-accent)', color: 'var(--os-accent)', backgroundColor: 'var(--os-bg)' }}>
              {notice}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 border px-4 py-2 font-mono text-xs transition-colors hover:border-[var(--os-accent)] hover:text-[var(--os-accent)] disabled:opacity-60 cursor-pointer"
            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{mode === 'reset' ? 'Send Password Reset Link' : 'Sign in with Email'}</span>
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between font-mono text-[11px]" style={{ color: 'var(--os-text-muted)' }}>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'reset' : 'login');
              setError(null);
              setNotice(null);
            }}
            className="underline underline-offset-4 hover:text-[var(--os-accent)] cursor-pointer"
          >
            {mode === 'login' ? 'Reset password' : 'Back to login'}
          </button>
          <a href="/" className="hover:text-[var(--os-accent)]">
            Return to portfolio →
          </a>
        </div>
      </div>
    </div>
  );
}
