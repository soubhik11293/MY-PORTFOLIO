import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, authFetch, logOut } from '../../lib/firebase';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminControlCenter } from './AdminControlCenter';

export function AdminPortalRoute() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifySession = async (currentUser: User | null) => {
    if (!currentUser) {
      setAuthorizedEmail(null);
      setChecking(false);
      return;
    }
    setChecking(true);
    setAuthError(null);
    try {
      const res = await authFetch('/api/admin/session');
      if (res.ok) {
        const json = (await res.json()) as { email?: string };
        setAuthorizedEmail(json.email || currentUser.email || 'Administrator');
      } else {
        const err = (await res.json()) as { error?: string };
        setAuthorizedEmail(null);
        setAuthError(err.error || 'Access denied. Administrator role is required.');
        await logOut();
      }
    } catch {
      setAuthorizedEmail(null);
      setAuthError('Could not verify administrator session.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      void verifySession(fbUser);
    });
    return () => unsub();
  }, []);

  if (checking) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6 os-grid-bg"
        style={{ backgroundColor: 'var(--os-bg)', color: 'var(--os-accent)' }}
      >
        <div className="font-mono text-xs">Verifying administrator session...</div>
      </div>
    );
  }

  if (!user || !authorizedEmail) {
    return (
      <AdminAuthGate
        authError={authError}
        onSuccess={() => {
          if (auth.currentUser) void verifySession(auth.currentUser);
        }}
      />
    );
  }

  return (
    <AdminControlCenter
      adminEmail={authorizedEmail}
      onSignedOut={() => {
        setAuthorizedEmail(null);
        setUser(null);
      }}
    />
  );
}
