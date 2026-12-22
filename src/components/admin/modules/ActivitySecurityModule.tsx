import { useCallback, useEffect, useState } from 'react';
import { LogOut, RefreshCw, ShieldCheck, Trash2, Users } from 'lucide-react';
import { authFetch } from '../../../lib/firebase';
import type { AdminAccountSummary, AdminActivityLogData } from '../../../types/portfolio';
import { AdminSectionHeader, ConfirmDialog, EmptyState, StatusBadge } from '../AdminPrimitives';

function formatTimestamp(raw: string): string {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ActivitySecurityModule({
  adminEmail,
  onSignOut,
  notify,
}: {
  adminEmail: string;
  onSignOut: () => void;
  notify: (kind: 'success' | 'error', text: string) => void;
}) {
  const [logs, setLogs] = useState<AdminActivityLogData[]>([]);
  const [admins, setAdmins] = useState<AdminAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokeTarget, setRevokeTarget] = useState<AdminAccountSummary | null>(null);
  const [revoking, setRevoking] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [logRes, adminRes] = await Promise.all([
        authFetch('/api/admin/audit-logs'),
        authFetch('/api/admin/admins'),
      ]);
      if (logRes.ok) setLogs((await logRes.json()) as AdminActivityLogData[]);
      if (adminRes.ok) setAdmins((await adminRes.json()) as AdminAccountSummary[]);
    } catch {
      notify('error', 'Failed to load security audit data.');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      const res = await authFetch(`/api/admin/admins/${revokeTarget.id}`, { method: 'DELETE' });
      if (res.ok) {
        notify('success', `Revoked admin access for ${revokeTarget.email}.`);
        setRevokeTarget(null);
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        notify('error', err.error || 'Could not revoke administrator access.');
      }
    } catch {
      notify('error', 'Failed to revoke administrator access.');
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="os-panel p-6 space-y-5">
        <AdminSectionHeader
          title="Activity & Security"
          description="Verify your active authenticated session, authorized administrator accounts, and database audit trail."
          actions={
            <button
              type="button"
              onClick={() => void loadData()}
              className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border p-4 space-y-3" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
            <div className="flex items-center gap-2 font-mono text-xs font-semibold" style={{ color: 'var(--os-accent)' }}>
              <ShieldCheck className="h-4 w-4" />
              <span>Active Session</span>
            </div>
            <div className="font-mono text-xs space-y-1">
              <div style={{ color: 'var(--os-text-muted)' }}>
                Signed in as: <span style={{ color: 'var(--os-text)' }}>{adminEmail}</span>
              </div>
              <div style={{ color: 'var(--os-text-muted)' }}>
                Verification: <span style={{ color: 'var(--os-accent)' }}>Server-side Firebase ID token check</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs cursor-pointer hover:border-[var(--os-danger)] hover:text-[var(--os-danger)]"
              style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text)' }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out of session</span>
            </button>
          </div>

          <div className="border p-4 space-y-3" style={{ borderColor: 'var(--os-border)', backgroundColor: 'var(--os-bg)' }}>
            <div className="flex items-center gap-2 font-mono text-xs font-semibold" style={{ color: 'var(--os-accent)' }}>
              <Users className="h-4 w-4" />
              <span>Authorized Administrators ({admins.length})</span>
            </div>
            {loading ? (
              <div className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>Loading...</div>
            ) : admins.length === 0 ? (
              <div className="font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
                No administrator records returned.
              </div>
            ) : (
              <div className="space-y-2">
                <p className="font-mono text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                  Only verified accounts listed below can sign in and edit content. Remove any extra Google address to keep single-owner access.
                </p>
                {admins.map((a) => {
                  const isCurrent = a.email.toLowerCase() === adminEmail.toLowerCase();
                  return (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 border px-3 py-2 font-mono text-xs"
                      style={{ borderColor: 'var(--os-border)' }}
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {a.email}
                          {isCurrent && (
                            <span className="ml-2 text-[10px]" style={{ color: 'var(--os-accent)' }}>
                              (you)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px]" style={{ color: 'var(--os-text-dim)' }}>
                          Last sign-in: {formatTimestamp(a.lastLoginAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge tone="active">{a.role}</StatusBadge>
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(a)}
                            className="inline-flex items-center gap-1 border px-2 py-1 text-[10px] cursor-pointer hover:border-[var(--os-danger)]"
                            style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-danger)' }}
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="os-panel p-6 space-y-4">
        <div className="font-mono text-sm font-bold">Database Audit Log ({logs.length})</div>
        {loading ? (
          <div className="py-8 text-center font-mono text-xs" style={{ color: 'var(--os-text-muted)' }}>
            Loading audit entries...
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            title="No audit events recorded yet"
            message="Every profile, settings, media upload, and navigation change performed in the Admin Control Center is logged here automatically."
          />
        ) : (
          <div className="overflow-x-auto os-scroll">
            <table className="w-full font-mono text-xs text-left border-collapse">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--os-border-strong)', color: 'var(--os-text-muted)' }}>
                  <th className="py-2 pr-4 font-medium">When</th>
                  <th className="py-2 pr-4 font-medium">Actor</th>
                  <th className="py-2 pr-4 font-medium">Module</th>
                  <th className="py-2 pr-4 font-medium">Action</th>
                  <th className="py-2 font-medium">Summary</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id} className="border-b" style={{ borderColor: 'var(--os-border)' }}>
                    <td className="py-2 pr-4 whitespace-nowrap tabular-nums" style={{ color: 'var(--os-text-dim)' }}>
                      {formatTimestamp(entry.createdAt)}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap" style={{ color: 'var(--os-text-muted)' }}>
                      {entry.actorEmail}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap" style={{ color: 'var(--os-accent)' }}>
                      {entry.module}
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap uppercase text-[10px]">
                      <StatusBadge tone={entry.action === 'delete' ? 'danger' : 'muted'}>
                        {entry.action}
                      </StatusBadge>
                    </td>
                    <td className="py-2" style={{ color: 'var(--os-text)' }}>
                      {entry.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Remove Administrator Access"
        description={
          revokeTarget
            ? `Permanently revoke admin access for "${revokeTarget.email}"? They will be blocked from signing in to /admin immediately.`
            : ''
        }
        confirmLabel="Revoke access"
        busy={revoking}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => void handleConfirmRevoke()}
      />
    </div>
  );
}
